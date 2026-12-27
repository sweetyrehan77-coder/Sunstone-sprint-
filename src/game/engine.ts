import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ActivePowerUp,
  CHARACTER_PRESETS,
  CHUNK_LENGTH,
  CharacterId,
  GamePhase,
  HudSnapshot,
  LANES,
  PowerUpType,
  StoredRecords,
  loadRecords,
  saveRecords,
} from './types';
import { TempleTextureSet, createTempleTextures } from './textures';
import {
  MaterialLibrary,
  ObstacleEntity,
  ObstacleKind,
  RunnerRig,
  SharedEntityGeometries,
  TrackChunk,
  buildObstacleMesh,
  buildPowerUpMesh,
  buildRunnerRig,
  buildSkyAndBackdrop,
  buildTrackChunk,
  createMaterials,
  createSharedEntityGeometries,
  laneToX,
} from './models';
import {
  BASE_SPEED,
  MAX_SPEED,
  checkObstacleOverlap,
  clampDeltaTime,
  computeMultiplier,
  computeRunnerHeight,
  computeScoreDelta,
  computeTargetSpeed,
  computeWaveSpacing,
  isZOverGapRange,
} from './rules';
import { SoundEngine } from './audio';

interface CoinEntity {
  lane: number;
  x: number;
  y: number;
  baseY: number;
  z: number;
  rotY: number;
  collected: boolean;
  attracted: boolean;
}

interface PowerUpEntity {
  type: PowerUpType;
  mesh: THREE.Group;
  lane: number;
  z: number;
  collected: boolean;
}

interface PooledParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  life: number;
  maxLife: number;
  gravity: number;
  color: THREE.Color;
}

const CHUNK_COUNT = 7;
const GRAVITY = -42;
const JUMP_VELOCITY = 14.8;
const SLIDE_DURATION = 0.62;
const SHIELD_MAX = 18;
const MAGNET_MAX = 11;
const SPEED_MAX = 6.5;
const DOUBLE_MAX = 12;
const RUNNER_Z = 0;
const PARTICLE_POOL_SIZE = 96;

// Pre-allocated scratch helpers (zero GC inside animation loop)
const _vec3 = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _hiddenMat4 = new THREE.Matrix4().makeScale(0, 0, 0);
const _tmpColor = new THREE.Color();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class TempleRunnerEngine {
  private container: HTMLElement;
  private onHud: (snapshot: HudSnapshot) => void;
  private isSoftwareGl: boolean;
  private prefersReducedMotion: boolean;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private sunLight!: THREE.DirectionalLight;
  private textures!: TempleTextureSet;
  private mats!: MaterialLibrary;
  private geos!: SharedEntityGeometries;
  private runner!: RunnerRig;
  private backdrop!: THREE.Group;
  private godRays: THREE.Mesh[] = [];
  private birds: THREE.Group[] = [];
  private clouds: THREE.Sprite[] = [];
  private sound: SoundEngine;

  private chunks: TrackChunk[] = [];
  private obstacles: ObstacleEntity[] = [];
  private coins: CoinEntity[] = [];
  private powerUps: PowerUpEntity[] = [];

  // Reusable object pools (zero GPU allocations/leaks during runs!)
  private coinInstanced!: THREE.InstancedMesh;
  private obstaclePools: Record<ObstacleKind, THREE.Group[]> = {
    lowBarrier: [],
    highBeam: [],
    tallPillar: [],
    spikeGate: [],
  };
  private powerUpPools: Record<PowerUpType, THREE.Group[]> = {
    shield: [],
    magnet: [],
    speed: [],
    double: [],
  };

  // Single-draw-call InstancedMesh particle ring buffer
  private particleMesh!: THREE.InstancedMesh;
  private particlePool: PooledParticle[] = [];
  private particleCursor = 0;

  private dustMotes!: THREE.Points;
  private dustPositions!: Float32Array;

  // Game state
  private phase: GamePhase = 'title';
  private records: StoredRecords;
  private score = 0;
  private distance = 0;
  private runCoins = 0;
  private streak = 0;
  private streakTimer = 0;
  private speed = BASE_SPEED;
  private isNewBest = false;
  private deathReason = '';
  private milestoneText: string | null = null;
  private milestoneTimer = 0;
  private nextMilestone = 250;
  private runElapsed = 0;

  // Runner kinematics
  private targetLane = 0;
  private runnerX = 0;
  private runnerY = 0;
  private runnerVy = 0;
  private grounded = true;
  private coyoteTimer = 0;
  private slideTimer = 0;
  private jumpBufferTimer = 0;
  private slideBufferTimer = 0;
  private runCycle = 0;
  private lastStepCount = -1;
  private stumbleTimer = 0;
  private invulnTimer = 0;
  private fallingOut = false;
  private squashY = 1;

  // Power-ups
  private activeShield = false;
  private shieldRemaining = 0;
  private magnetRemaining = 0;
  private speedBoostRemaining = 0;
  private doubleRemaining = 0;
  private boostSparkTimer = 0;

  // Customization showcase
  private showcaseMode = false;
  private showcaseAngle = 0;
  private showcaseUserYaw = 0;
  private showcaseDragging = false;
  private showcaseLastX = 0;

  // Spawner state
  private nextSpawnZ = -28;
  private waveCount = 0;
  private lastGapChunk = -10;
  private chunkCounter = CHUNK_COUNT;

  // Camera & Juice
  private camShake = 0;
  private camBank = 0;
  private camLookX = 0;
  private globalTime = 0;
  private hudEmitTimer = 0;
  private webglError: string | null = null;
  private contextLost = false;
  private pausedDirty = false;

  // Loop management
  private frameId = 0;
  private bestScoreSoundTimer: number | null = null;
  private lastFrameTime = 0;
  private disposed = false;

  // Swipe tracking
  private touchStartX = 0;
  private touchStartY = 0;
  private touchActive = false;

  // Bound handlers
  private handleResizeBound: () => void;
  private handleKeyDownBound: (e: KeyboardEvent) => void;
  private handlePointerDownBound: (e: PointerEvent) => void;
  private handlePointerMoveBound: (e: PointerEvent) => void;
  private handlePointerUpBound: (e: PointerEvent) => void;
  private handleBlurBound: () => void;
  private handleContextLostBound: (e: Event) => void;
  private handleContextRestoredBound: () => void;

  constructor(container: HTMLElement, onHud: (snapshot: HudSnapshot) => void) {
    this.container = container;
    this.onHud = onHud;
    this.records = loadRecords();
    this.sound = new SoundEngine({
      muted: this.records.muted,
      sfxVolume: this.records.sfxVolume,
      musicVolume: this.records.musicVolume,
    });
    this.isSoftwareGl = detectSoftwareGl();
    this.prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    this.handleResizeBound = this.handleResize.bind(this);
    this.handleKeyDownBound = this.handleKeyDown.bind(this);
    this.handlePointerDownBound = this.handlePointerDown.bind(this);
    this.handlePointerMoveBound = this.handlePointerMove.bind(this);
    this.handlePointerUpBound = this.handlePointerUp.bind(this);
    this.handleBlurBound = this.handleBlur.bind(this);
    this.handleContextLostBound = this.handleContextLost.bind(this);
    this.handleContextRestoredBound = this.handleContextRestored.bind(this);

    try {
      this.initScene();
      this.bindEvents();

      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        this.startRun(false);
      } else {
        this.syncBodyState();
        this.emitHud();
      }

      this.lastFrameTime = performance.now();
      this.scheduleNextFrame();
    } catch {
      this.webglError = '3D graphics could not be initialized on this browser.';
      this.emitHud();
    }
  }

  private initScene(): void {
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    // Max crispness up to 2x DPR on real GPUs while keeping software GL lightweight
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    this.container.appendChild(canvas);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x52adf2);
    this.scene.fog = new THREE.FogExp2(0x88cbfa, 0.0052);

    // Studio environment reflection for gleaming gold coins, bronze braziers, eyes & leather
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(60, width / height, 0.2, 300);
    this.camera.position.set(0, 4.4, 8.2);
    this.camera.lookAt(0, 1.8, -12);

    // Bright daylight sky-blue & sandstone canyon 4-point lighting rig
    const hemi = new THREE.HemisphereLight(0xc2e8ff, 0x86684a, 1.08);
    this.scene.add(hemi);

    this.sunLight = new THREE.DirectionalLight(0xfff4df, 2.35);
    this.sunLight.position.set(-14, 24, -10);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 62;
    this.sunLight.shadow.camera.left = -12;
    this.sunLight.shadow.camera.right = 12;
    this.sunLight.shadow.camera.top = 20;
    this.sunLight.shadow.camera.bottom = -12;
    this.sunLight.shadow.bias = -0.00035;
    this.sunLight.shadow.normalBias = 0.018;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);
    this.sunLight.target.position.set(0, 0, -10);

    // Crisp sky-blue rear rim light to separate runner silhouette cleanly from the sandstone track
    const rimLight = new THREE.DirectionalLight(0x82d2ff, 0.9);
    rimLight.position.set(12, 8, 16);
    this.scene.add(rimLight);

    // Subtle warm sunlit stone bounce fill light (zero shadow cost) so character gear & faces pop
    const fillLight = new THREE.DirectionalLight(0xffead2, 0.42);
    fillLight.position.set(8, 3, -12);
    this.scene.add(fillLight);

    // Procedural PBR textures, shared materials & shared entity geometries
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createTempleTextures(maxAniso);
    this.mats = createMaterials(this.textures);
    this.geos = createSharedEntityGeometries();

    // Sky dome + merged distant stepped temple pyramid, mountains, soft clouds, god rays & birds
    this.backdrop = buildSkyAndBackdrop(this.textures, this.mats);
    this.godRays = (this.backdrop.userData.godRays as THREE.Mesh[]) ?? [];
    this.birds = (this.backdrop.userData.birds as THREE.Group[]) ?? [];
    this.clouds = (this.backdrop.userData.clouds as THREE.Sprite[]) ?? [];
    this.scene.add(this.backdrop);

    // Initial causeway chunks (merged static geometry -> ~8 draw calls per chunk!)
    for (let i = 0; i < CHUNK_COUNT; i++) {
      const chunk = buildTrackChunk(this.mats, i);
      chunk.zStart = 12 - i * CHUNK_LENGTH;
      chunk.group.position.z = chunk.zStart;
      this.scene.add(chunk.group);
      this.chunks.push(chunk);
    }

    // Realistic sculpted articulated runner
    this.runner = buildRunnerRig(this.mats, this.textures);
    this.applySavedAppearance();
    this.runner.root.position.set(0, 0, RUNNER_Z);
    this.scene.add(this.runner.root);

    // Pre-allocated single-draw-call coin instanced mesh (replaces 50+ individual draw calls!)
    this.coinInstanced = new THREE.InstancedMesh(this.geos.coin, this.mats.goldCoin, 96);
    this.coinInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.coinInstanced.frustumCulled = false;
    this.coinInstanced.count = 0;
    this.scene.add(this.coinInstanced);

    // Pre-allocated single-draw-call particle ring buffer
    this.initParticlePool();

    // Floating golden dust motes
    this.initDustMotes();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private initParticlePool(): void {
    const geo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleMesh = new THREE.InstancedMesh(geo, mat, PARTICLE_POOL_SIZE);
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleMesh.frustumCulled = false;

    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particlePool.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        life: 0,
        maxLife: 1,
        gravity: -18,
        color: new THREE.Color(0xffffff),
      });
      this.particleMesh.setMatrixAt(i, _hiddenMat4);
      this.particleMesh.setColorAt(i, _tmpColor);
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) {
      this.particleMesh.instanceColor.needsUpdate = true;
    }
    this.scene.add(this.particleMesh);
  }

  private initDustMotes(): void {
    // 4 repeating 24-unit Z tiles -> seamless GPU-only scrolling with zero per-frame buffer uploads!
    const perTile = 16;
    const tiles = 4;
    const count = perTile * tiles;
    this.dustPositions = new Float32Array(count * 3);
    for (let i = 0; i < perTile; i++) {
      const bx = (Math.random() - 0.5) * 18;
      const by = 0.9 + Math.random() * 8.2;
      const bz = -Math.random() * 24;
      for (let t = 0; t < tiles; t++) {
        const idx = (t * perTile + i) * 3;
        this.dustPositions[idx] = bx;
        this.dustPositions[idx + 1] = by;
        this.dustPositions[idx + 2] = bz - t * 24;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.dustPositions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xeef8ff,
      size: 0.16,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    });
    this.dustMotes = new THREE.Points(geo, mat);
    this.scene.add(this.dustMotes);
  }

  private acquireObstacleMesh(kind: ObstacleKind): THREE.Group {
    const pooled = this.obstaclePools[kind].pop();
    if (pooled) {
      pooled.visible = true;
      return pooled;
    }
    const mesh = buildObstacleMesh(kind, this.mats, this.geos);
    this.scene.add(mesh);
    return mesh;
  }

  private releaseObstacleMesh(kind: ObstacleKind, mesh: THREE.Group): void {
    mesh.visible = false;
    this.obstaclePools[kind].push(mesh);
  }

  private acquirePowerUpMesh(type: PowerUpType): THREE.Group {
    const pooled = this.powerUpPools[type].pop();
    if (pooled) {
      pooled.visible = true;
      return pooled;
    }
    const mesh = buildPowerUpMesh(type, this.mats, this.geos);
    this.scene.add(mesh);
    return mesh;
  }

  private releasePowerUpMesh(type: PowerUpType, mesh: THREE.Group): void {
    mesh.visible = false;
    this.powerUpPools[type].push(mesh);
  }

  private syncBodyState(): void {
    document.body.dataset.state = this.phase;
    document.body.dataset.score = String(Math.floor(this.score));
    document.body.dataset.distance = String(Math.floor(this.distance));
    if (this.renderer) {
      document.body.dataset.drawCalls = String(this.renderer.info.render.calls);
    }
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResizeBound);
    window.addEventListener('keydown', this.handleKeyDownBound);
    window.addEventListener('blur', this.handleBlurBound);
    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', this.handlePointerDownBound);
    canvas.addEventListener('pointermove', this.handlePointerMoveBound);
    canvas.addEventListener('pointerup', this.handlePointerUpBound);
    canvas.addEventListener('pointercancel', this.handlePointerUpBound);
    canvas.addEventListener('webglcontextlost', this.handleContextLostBound);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestoredBound);
  }

  private handleBlur(): void {
    this.touchActive = false;
    this.showcaseDragging = false;
  }

  private handleResize(): void {
    if (this.disposed || !this.renderer) return;
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.pausedDirty = true;
  }

  private handleContextLost(e: Event): void {
    e.preventDefault();
    this.contextLost = true;
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.syncBodyState();
      this.emitHud();
    }
  }

  private handleContextRestored(): void {
    this.contextLost = false;
    this.pausedDirty = true;
    this.emitHud();
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (
      e.repeat &&
      (e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'KeyW' ||
        e.code === 'KeyS' ||
        e.code === 'KeyA' ||
        e.code === 'KeyD' ||
        e.code === 'Space')
    ) {
      return;
    }

    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }

    this.sound.unlock();

    if (e.code === 'KeyM') {
      this.toggleMute();
      return;
    }

    if (this.phase === 'title') {
      if (e.code === 'Space' || e.code === 'Enter') {
        this.startRun();
      }
      return;
    }

    if (this.phase === 'gameover') {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyR') {
        this.startRun();
      }
      return;
    }

    if (e.code === 'KeyP' || e.code === 'Escape') {
      this.togglePause();
      return;
    }

    if (this.phase !== 'playing') return;

    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      this.queueLaneShift(-1);
    } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      this.queueLaneShift(1);
    } else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
      this.queueJump();
    } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      this.queueSlide();
    } else if (e.code === 'KeyR') {
      this.startRun();
    }
  }

  private handlePointerDown(e: PointerEvent): void {
    this.sound.unlock();
    if (this.phase === 'title' && this.showcaseMode) {
      this.showcaseDragging = true;
      this.showcaseLastX = e.clientX;
      return;
    }
    if (this.phase !== 'playing') return;
    this.touchStartX = e.clientX;
    this.touchStartY = e.clientY;
    this.touchActive = true;
  }

  private handlePointerMove(e: PointerEvent): void {
    if (this.showcaseDragging && this.showcaseMode && this.phase === 'title') {
      const dx = e.clientX - this.showcaseLastX;
      this.showcaseLastX = e.clientX;
      this.showcaseUserYaw += dx * 0.012;
    }
  }

  private handlePointerUp(e: PointerEvent): void {
    if (this.showcaseDragging) {
      this.showcaseDragging = false;
      return;
    }
    if (!this.touchActive || this.phase !== 'playing') return;
    this.touchActive = false;
    const dx = e.clientX - this.touchStartX;
    const dy = e.clientY - this.touchStartY;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    const minSwipe = 28;
    if (Math.max(absX, absY) < minSwipe) return;

    if (absX > absY) {
      this.queueLaneShift(dx > 0 ? 1 : -1);
    } else if (dy < 0) {
      this.queueJump();
    } else {
      this.queueSlide();
    }
  }

  public startRun(fromUserGesture = true): void {
    if (this.bestScoreSoundTimer !== null) {
      window.clearTimeout(this.bestScoreSoundTimer);
      this.bestScoreSoundTimer = null;
    }
    if (fromUserGesture) {
      this.sound.unlock();
      this.sound.playStartRun();
    }
    this.sound.setPhase('playing');
    this.clearEntities();

    this.phase = 'playing';
    this.score = 0;
    this.distance = 0;
    this.runCoins = 0;
    this.streak = 0;
    this.streakTimer = 0;
    this.speed = BASE_SPEED;
    this.isNewBest = false;
    this.deathReason = '';
    this.milestoneText = null;
    this.milestoneTimer = 0;
    this.nextMilestone = 250;
    this.runElapsed = 0;

    this.targetLane = 0;
    this.runnerX = 0;
    this.runnerY = 0;
    this.runnerVy = 0;
    this.grounded = true;
    this.coyoteTimer = 0;
    this.slideTimer = 0;
    this.jumpBufferTimer = 0;
    this.slideBufferTimer = 0;
    this.runCycle = 0;
    this.lastStepCount = -1;
    this.stumbleTimer = 0;
    this.invulnTimer = 0;
    this.fallingOut = false;
    this.squashY = 1;

    this.activeShield = false;
    this.shieldRemaining = 0;
    this.magnetRemaining = 0;
    this.speedBoostRemaining = 0;
    this.doubleRemaining = 0;
    this.showcaseMode = false;
    this.showcaseDragging = false;
    this.runner.root.rotation.y = 0;
    this.runner.shieldAura.visible = false;
    this.runner.magnetRing.visible = false;
    this.runner.boostRing.visible = false;

    this.camShake = 0;
    this.camBank = 0;
    this.camLookX = 0;
    this.pausedDirty = false;

    for (let i = 0; i < this.chunks.length; i++) {
      const c = this.chunks[i];
      c.zStart = 12 - i * CHUNK_LENGTH;
      c.group.position.z = c.zStart;
      c.isGap = false;
      c.deck.visible = true;
      c.gapMarker.visible = false;
    }

    this.lastGapChunk = -10;
    this.chunkCounter = this.chunks.length;
    this.waveCount = 0;
    this.nextSpawnZ = -26;

    // Opening coin ribbon down center lane
    for (let i = 0; i < 5; i++) {
      this.spawnCoin(0, -14 - i * 2.1, 0.95);
    }

    while (this.nextSpawnZ > -135) {
      this.spawnNextWave();
    }

    this.runner.root.position.set(0, 0, RUNNER_Z);
    this.runner.root.rotation.set(0, 0, 0);
    this.runner.body.position.set(0, 0, 0);
    this.runner.body.rotation.set(0, 0, 0);
    this.runner.body.scale.set(1, 1, 1);

    this.syncBodyState();
    this.emitHud();
  }

  public togglePause(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.pausedDirty = true;
      this.sound.setPhase('paused');
      this.sound.playPause(true);
      this.syncBodyState();
      this.emitHud();
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
      this.lastFrameTime = performance.now();
      this.sound.setPhase('playing');
      this.sound.playPause(false);
      this.syncBodyState();
      this.emitHud();
    }
  }

  public returnToTitle(): void {
    if (this.bestScoreSoundTimer !== null) {
      window.clearTimeout(this.bestScoreSoundTimer);
      this.bestScoreSoundTimer = null;
    }
    this.clearEntities();
    this.phase = 'title';
    this.sound.setPhase('title');
    this.targetLane = 0;
    this.runnerX = 0;
    this.runnerY = 0;
    this.runnerVy = 0;
    this.grounded = true;
    this.slideTimer = 0;
    this.fallingOut = false;
    this.squashY = 1;
    this.activeShield = false;
    this.shieldRemaining = 0;
    this.magnetRemaining = 0;
    this.speedBoostRemaining = 0;
    this.doubleRemaining = 0;
    this.runner.shieldAura.visible = false;
    this.runner.magnetRing.visible = false;
    this.runner.boostRing.visible = false;
    this.runner.root.position.set(0, 0, RUNNER_Z);
    this.runner.body.rotation.set(0, 0, 0);
    this.runner.body.scale.set(1, 1, 1);
    for (let i = 0; i < this.chunks.length; i++) {
      const c = this.chunks[i];
      c.isGap = false;
      c.deck.visible = true;
      c.gapMarker.visible = false;
    }
    this.syncBodyState();
    this.emitHud();
  }

  private applySavedAppearance(): void {
    const preset = CHARACTER_PRESETS.find((c) => c.id === this.records.characterId) ?? CHARACTER_PRESETS[0];
    this.runner.applyAppearance(preset, this.records.accentColor);
  }

  public setCharacter(id: CharacterId, resetAccentToDefault = true): string {
    this.sound.unlock();
    const preset = CHARACTER_PRESETS.find((c) => c.id === id) ?? CHARACTER_PRESETS[0];
    this.records.characterId = preset.id;
    if (resetAccentToDefault) {
      this.records.accentColor = preset.defaultAccent;
    }
    saveRecords(this.records);
    this.runner.applyAppearance(preset, this.records.accentColor);
    this.spawnBurst(this.runnerX, 1.05, RUNNER_Z, new THREE.Color(this.records.accentColor).getHex(), 10, 4.2);
    this.sound.playUiClick();
    return this.records.accentColor;
  }

  public setAccentColor(hex: string): void {
    if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return;
    this.sound.unlock();
    this.records.accentColor = hex;
    saveRecords(this.records);
    this.applySavedAppearance();
    this.sound.playUiClick();
    this.spawnBurst(this.runnerX, 1.15, RUNNER_Z, new THREE.Color(hex).getHex(), 8, 3.6);
  }

  public setShowcaseMode(enabled: boolean): void {
    this.showcaseMode = enabled;
    this.showcaseDragging = false;
    if (enabled) {
      this.showcaseUserYaw = 0;
      this.showcaseAngle = 0;
      document.body.dataset.state = 'showcase';
    } else {
      this.runner.root.rotation.y = 0;
      this.syncBodyState();
    }
  }

  public getCustomization(): { characterId: CharacterId; accentColor: string } {
    return {
      characterId: this.records.characterId,
      accentColor: this.records.accentColor,
    };
  }

  public toggleMute(): void {
    this.sound.unlock();
    const nextMuted = this.sound.toggleMute();
    this.records.muted = nextMuted;
    saveRecords(this.records);
    if (!nextMuted) this.sound.playUiClick();
    this.emitHud();
  }

  public setSfxVolume(volume: number): void {
    this.sound.unlock();
    this.sound.setSfxVolume(volume);
    this.records.sfxVolume = this.sound.getSfxVolume();
    saveRecords(this.records);
    this.emitHud();
  }

  public setMusicVolume(volume: number): void {
    this.sound.unlock();
    this.sound.setMusicVolume(volume);
    this.records.musicVolume = this.sound.getMusicVolume();
    saveRecords(this.records);
    this.emitHud();
  }

  public playUiClick(): void {
    this.sound.unlock();
    this.sound.playUiClick();
  }

  public triggerAction(action: 'left' | 'right' | 'jump' | 'slide'): void {
    this.sound.unlock();
    if (this.phase !== 'playing') return;
    if (action === 'left') this.queueLaneShift(-1);
    else if (action === 'right') this.queueLaneShift(1);
    else if (action === 'jump') this.queueJump();
    else if (action === 'slide') this.queueSlide();
  }

  private queueLaneShift(dir: -1 | 1): void {
    const next = Math.max(-1, Math.min(1, this.targetLane + dir));
    if (next !== this.targetLane) {
      this.targetLane = next;
      this.sound.playLaneShift();
    }
  }

  private queueJump(): void {
    this.jumpBufferTimer = 0.16;
  }

  private queueSlide(): void {
    this.slideBufferTimer = 0.16;
    if (!this.grounded && !this.fallingOut) {
      this.runnerVy = Math.min(this.runnerVy, -26);
    }
  }

  private executeJump(): void {
    this.grounded = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.slideTimer = 0;
    this.runnerVy = JUMP_VELOCITY;
    this.squashY = 1.18;
    this.sound.playJump();
    this.spawnBurst(this.runnerX, 0.2, RUNNER_Z, 0xd8b888, 6, 3.2);
  }

  private executeSlide(): void {
    this.slideTimer = SLIDE_DURATION;
    this.slideBufferTimer = 0;
    this.squashY = 0.86;
    this.sound.playSlide();
    this.spawnBurst(this.runnerX, 0.15, RUNNER_Z + 0.3, 0xcab08a, 5, 2.5);
  }

  private clearEntities(): void {
    for (const o of this.obstacles) this.releaseObstacleMesh(o.kind, o.mesh);
    for (const p of this.powerUps) this.releasePowerUpMesh(p.type, p.mesh);
    this.obstacles = [];
    this.coins = [];
    this.powerUps = [];
    this.coinInstanced.count = 0;

    // Clear instanced particle pool cleanly
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particlePool[i].active = false;
      this.particleMesh.setMatrixAt(i, _hiddenMat4);
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
  }

  private spawnObstacle(kind: ObstacleKind, lane: number, z: number): void {
    const mesh = this.acquireObstacleMesh(kind);
    mesh.position.set(laneToX(lane), 0, z);

    let width = 0.92;
    let halfDepth = 0.42;
    let minY = 0;
    let maxY = 1.0;

    if (kind === 'lowBarrier') {
      width = 0.96;
      halfDepth = 0.4;
      minY = 0;
      maxY = 0.95;
    } else if (kind === 'spikeGate') {
      width = 0.96;
      halfDepth = 0.32;
      minY = 0;
      maxY = 1.02;
    } else if (kind === 'highBeam') {
      width = 1.0;
      halfDepth = 0.38;
      minY = 1.18;
      maxY = 2.4;
    } else if (kind === 'tallPillar') {
      width = 0.9;
      halfDepth = 0.78;
      minY = 0;
      maxY = 4.2;
    }

    this.obstacles.push({
      kind,
      mesh,
      lane,
      width,
      halfDepth,
      minY,
      maxY,
      z,
      active: true,
      passed: false,
      nearMissed: false,
    });
  }

  private spawnCoin(lane: number, z: number, y = 0.95): void {
    if (this.coins.length >= 96) return;
    this.coins.push({
      lane,
      x: laneToX(lane),
      y,
      baseY: y,
      z,
      rotY: z * 0.25,
      collected: false,
      attracted: false,
    });
  }

  private spawnCoinArc(lane: number, centerZ: number): void {
    const count = 5;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const z = centerZ + 4.4 - t * 8.8;
      const archY = 1.0 + Math.sin(t * Math.PI) * 1.95;
      this.spawnCoin(lane, z, archY);
    }
  }

  private spawnCoinLine(lane: number, startZ: number, count: number, y = 0.95): void {
    for (let i = 0; i < count; i++) {
      this.spawnCoin(lane, startZ - i * 2.15, y);
    }
  }

  private spawnPowerUp(type: PowerUpType, lane: number, z: number): void {
    const mesh = this.acquirePowerUpMesh(type);
    mesh.position.set(laneToX(lane), 1.35, z);
    this.powerUps.push({ type, mesh, lane, z, collected: false });
  }

  private isNearGap(z: number, padding = 7.5): boolean {
    for (const c of this.chunks) {
      if (!c.isGap) continue;
      if (isZOverGapRange(z, c.zStart, 8.2 - padding)) {
        return true;
      }
    }
    return false;
  }

  private spawnNextWave(): void {
    const z = this.nextSpawnZ;
    this.waveCount++;
    this.nextSpawnZ -= computeWaveSpacing(this.distance, this.speed, Math.random());

    if (this.isNearGap(z, 6.5)) {
      const bonusLane = LANES[Math.floor(Math.random() * 3)];
      this.spawnCoinArc(bonusLane, z);
      return;
    }

    const difficulty = Math.min(1, this.distance / 1100);
    const r = Math.random();
    const pickRandomLane = () => LANES[Math.floor(Math.random() * LANES.length)];

    if (this.waveCount <= 2) {
      const lane = pickRandomLane();
      this.spawnObstacle('lowBarrier', lane, z);
      this.spawnCoinArc(lane, z);
      return;
    }

    if (r < 0.24) {
      const lane = pickRandomLane();
      const kind: ObstacleKind = Math.random() < 0.45 && this.distance > 120 ? 'spikeGate' : 'lowBarrier';
      this.spawnObstacle(kind, lane, z);
      this.spawnCoinArc(lane, z);
      const otherLane = LANES.find((l) => l !== lane) ?? 0;
      if (Math.random() < 0.55) {
        this.spawnObstacle('tallPillar', otherLane, z);
      }
    } else if (r < 0.46) {
      const beamLane = pickRandomLane();
      this.spawnObstacle('highBeam', beamLane, z);
      this.spawnCoinLine(beamLane, z + 3.0, 4, 0.58);
      if (difficulty > 0.15 && Math.random() < 0.65) {
        const other = LANES.find((l) => l !== beamLane) ?? 0;
        this.spawnObstacle('tallPillar', other, z);
      }
    } else if (r < 0.72) {
      const openLane = pickRandomLane();
      for (const l of LANES) {
        if (l !== openLane) {
          this.spawnObstacle('tallPillar', l, z);
        }
      }
      this.spawnCoinLine(openLane, z + 4, 5, 0.95);
    } else {
      const shuffled = [...LANES].sort(() => Math.random() - 0.5);
      this.spawnObstacle('tallPillar', shuffled[0], z);
      this.spawnObstacle(Math.random() < 0.5 ? 'lowBarrier' : 'spikeGate', shuffled[1], z);
      this.spawnCoinArc(shuffled[1], z);
      if (Math.random() < 0.7) {
        this.spawnObstacle('highBeam', shuffled[2], z);
        this.spawnCoinLine(shuffled[2], z + 2.6, 3, 0.58);
      } else {
        this.spawnCoinLine(shuffled[2], z + 3.2, 4, 0.95);
      }
    }

    if (this.waveCount === 2 || this.waveCount % 4 === 0 || Math.random() < 0.14) {
      const pLane = pickRandomLane();
      const roll = Math.random();
      const pType: PowerUpType =
        roll < 0.28 ? 'magnet' : roll < 0.56 ? 'shield' : roll < 0.82 ? 'speed' : 'double';
      this.spawnPowerUp(pType, pLane, z - 6.8);
    }
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: number, count: number, force = 5.5): void {
    _tmpColor.setHex(colorHex);
    for (let i = 0; i < count; i++) {
      const p = this.particlePool[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;

      const angle = Math.random() * Math.PI * 2;
      const spd = force * (0.4 + Math.random() * 0.7);
      p.active = true;
      p.x = x;
      p.y = y;
      p.z = z;
      p.vx = Math.cos(angle) * spd;
      p.vy = 2.4 + Math.random() * force * 0.82;
      p.vz = Math.sin(angle) * spd + (this.phase === 'playing' ? this.speed * 0.12 : 0);
      p.rx = Math.random() * Math.PI;
      p.ry = Math.random() * Math.PI;
      p.life = 0;
      p.maxLife = 0.36 + Math.random() * 0.26;
      p.gravity = -18;
      p.color.copy(_tmpColor);
      this.particleMesh.setColorAt(this.particleCursor === 0 ? PARTICLE_POOL_SIZE - 1 : this.particleCursor - 1, p.color);
    }
    if (this.particleMesh.instanceColor) {
      this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  private updateParticles(dt: number): void {
    let anyActive = false;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const p = this.particlePool[i];
      if (!p.active) continue;
      anyActive = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        this.particleMesh.setMatrixAt(i, _hiddenMat4);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.rx += dt * 7;
      p.ry += dt * 6;
      const ratio = 1 - p.life / p.maxLife;
      _vec3.set(p.x, p.y, p.z);
      _euler.set(p.rx, p.ry, 0);
      _quat.setFromEuler(_euler);
      _scale.setScalar(ratio);
      _mat4.compose(_vec3, _quat, _scale);
      this.particleMesh.setMatrixAt(i, _mat4);
    }
    if (anyActive) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
    }
  }

  private getActivePowerUps(): ActivePowerUp[] {
    const list: ActivePowerUp[] = [];
    if (this.activeShield && this.shieldRemaining > 0) {
      list.push({ type: 'shield', remaining: this.shieldRemaining, duration: SHIELD_MAX });
    }
    if (this.magnetRemaining > 0) {
      list.push({ type: 'magnet', remaining: this.magnetRemaining, duration: MAGNET_MAX });
    }
    if (this.speedBoostRemaining > 0) {
      list.push({ type: 'speed', remaining: this.speedBoostRemaining, duration: SPEED_MAX });
    }
    if (this.doubleRemaining > 0) {
      list.push({ type: 'double', remaining: this.doubleRemaining, duration: DOUBLE_MAX });
    }
    return list;
  }

  private emitHud(): void {
    const mult = computeMultiplier(this.doubleRemaining > 0, this.streak);
    this.syncBodyState();
    this.onHud({
      phase: this.phase,
      score: Math.floor(this.score),
      distance: Math.floor(this.distance),
      coins: this.runCoins,
      multiplier: mult,
      streak: this.streak,
      speed: Math.round(this.speed),
      bestScore: this.records.bestScore,
      bestDistance: this.records.bestDistance,
      totalCoins: this.records.totalCoins,
      isNewBest: this.isNewBest,
      activePowerUps: this.getActivePowerUps(),
      deathReason: this.deathReason,
      milestoneText: this.milestoneText,
      muted: this.sound.isMuted(),
      sfxVolume: this.sound.getSfxVolume(),
      musicVolume: this.sound.getMusicVolume(),
      webglError: this.webglError,
      showHint: this.phase === 'playing' && this.runElapsed < 6.5,
    });
  }

  private handleObstacleHit(obs: ObstacleEntity): void {
    if (this.speedBoostRemaining > 0) {
      obs.active = false;
      this.releaseObstacleMesh(obs.kind, obs.mesh);
      this.score += 35;
      this.camShake = 0.24;
      this.sound.playObstacleSmash();
      this.spawnBurst(laneToX(obs.lane), 1.0, obs.z, 0xfde047, 14, 7.5);
      return;
    }
    if (this.invulnTimer > 0) return;

    if (this.activeShield) {
      this.activeShield = false;
      this.shieldRemaining = 0;
      this.invulnTimer = 1.05;
      this.stumbleTimer = 0.28;
      this.camShake = 0.42;
      this.runner.shieldAura.visible = false;
      obs.active = false;
      this.releaseObstacleMesh(obs.kind, obs.mesh);
      this.sound.playShieldBreak();
      this.spawnBurst(this.runnerX, this.runnerY + 1.0, RUNNER_Z, 0x2de0ab, 18, 7.2);
      this.emitHud();
      return;
    }

    const reasonMap: Record<ObstacleKind, string> = {
      lowBarrier: 'Caught on a sandstone barrier',
      spikeGate: 'Struck the iron spike barricade',
      highBeam: 'Clipped an overhead temple beam',
      tallPillar: 'Ran into a carved stone pillar',
    };
    this.triggerGameOver(reasonMap[obs.kind]);
  }

  private triggerGameOver(reason: string): void {
    if (this.phase === 'gameover') return;
    this.phase = 'gameover';
    this.sound.setPhase('gameover');
    this.deathReason = reason;
    this.camShake = 0.55;
    if (this.fallingOut) {
      this.sound.playChasmFall();
    } else {
      this.sound.playCrash();
    }
    this.spawnBurst(this.runnerX, Math.max(0.5, this.runnerY + 0.8), RUNNER_Z, 0xf2b84b, 16, 6.4);

    const finalScore = Math.floor(this.score);
    const finalDist = Math.floor(this.distance);
    this.isNewBest = finalScore > this.records.bestScore;
    if (this.isNewBest) {
      this.records.bestScore = finalScore;
      this.bestScoreSoundTimer = window.setTimeout(() => {
        this.bestScoreSoundTimer = null;
        if (!this.disposed && this.phase === 'gameover') {
          this.sound.playNewBest();
        }
      }, 360);
    }
    if (finalDist > this.records.bestDistance) this.records.bestDistance = finalDist;
    this.records.totalCoins += this.runCoins;
    saveRecords(this.records);

    this.emitHud();
  }

  private isOverGap(z: number): boolean {
    for (const c of this.chunks) {
      if (!c.isGap) continue;
      if (isZOverGapRange(z, c.zStart, 8.4)) {
        return true;
      }
    }
    return false;
  }

  private updateWorld(dt: number): void {
    this.globalTime += dt;

    // Subtle flame flicker on bronze braziers
    for (const c of this.chunks) {
      for (const fl of c.flames) {
        const flick = 0.9 + Math.sin(this.globalTime * 14 + fl.position.x * 5 + c.zStart * 0.2) * 0.14;
        fl.scale.set(0.9 * flick, 1.32 * flick, 1);
      }
    }

    // Living canyon river ripples (zero-cost UV normal map scroll)
    if (this.textures?.waterNormal) {
      this.textures.waterNormal.offset.y = (this.textures.waterNormal.offset.y + dt * 0.18) % 1;
      this.textures.waterNormal.offset.x = Math.sin(this.globalTime * 0.25) * 0.08;
    }

    // Gentle sunlit god-ray shimmer
    if (this.godRays.length > 0 && !this.prefersReducedMotion) {
      this.mats.godRayMat.opacity = 0.24 + Math.sin(this.globalTime * 0.65) * 0.04;
    }

    // Subtle slow cloud drift across the sky-blue horizon
    if (!this.prefersReducedMotion) {
      for (let i = 0; i < this.clouds.length; i++) {
        const cl = this.clouds[i];
        cl.position.x += dt * (0.28 + (i % 3) * 0.1);
        if (cl.position.x > 138) cl.position.x = -138;
      }
    }

    // Soaring canyon birds gliding smoothly with gentle wingbeats
    if (!this.prefersReducedMotion) {
      for (const bird of this.birds) {
        const d = bird.userData;
        const t = this.globalTime * d.speed + d.phase;
        bird.position.x = d.baseX + Math.sin(t * 0.34) * 14;
        bird.position.y = d.baseY + Math.sin(t * 0.72) * 1.4;
        bird.position.z = d.baseZ + Math.cos(t * 0.28) * 6;
        const flap = Math.sin(t * 4.2) * 0.42;
        if (d.leftWing && d.rightWing) {
          d.leftWing.rotation.z = 0.18 + flap;
          d.rightWing.rotation.z = -0.18 - flap;
        }
      }
    }

    // Seamless sunlit air motes (translate mesh only -> zero CPU->GPU buffer upload!)
    const scrollSpeed = this.phase === 'playing' ? this.speed : this.phase === 'title' ? 5.5 : 0;
    this.dustMotes.position.z += scrollSpeed * 0.48 * dt;
    if (this.dustMotes.position.z >= 24) {
      this.dustMotes.position.z -= 24;
    }
    this.dustMotes.position.y = Math.sin(this.globalTime * 1.15) * 0.25;

    // Zero-GC instanced particles
    this.updateParticles(dt);

    if (this.phase === 'title') {
      if (this.showcaseMode) {
        // Close-up 3/4 character showcase showing sculpted face, clothing, backpack & boots
        this.runCycle += dt * 1.8;
        this.animateRunner(dt, true, true);
        if (!this.showcaseDragging) {
          this.showcaseAngle += dt * 0.36;
        }
        const targetYaw = Math.PI + Math.sin(this.showcaseAngle) * 0.36 + this.showcaseUserYaw;
        this.runner.root.rotation.y = THREE.MathUtils.damp(this.runner.root.rotation.y, targetYaw, 8, dt);
        this.camera.position.set(
          THREE.MathUtils.damp(this.camera.position.x, 0.42, 6, dt),
          THREE.MathUtils.damp(this.camera.position.y, 1.48, 6, dt),
          THREE.MathUtils.damp(this.camera.position.z, 3.65, 6, dt),
        );
        _vec3.set(0, 0.88, 0);
        this.camera.lookAt(_vec3);
        return;
      }

      // Live scenic temple jog behind title overlay
      this.runner.root.rotation.y = THREE.MathUtils.damp(this.runner.root.rotation.y, 0, 8, dt);
      this.advanceChunks(5.5 * dt, false);
      this.runCycle += dt * 6.5;
      this.animateRunner(dt, true, false);
      const swayX = Math.sin(this.globalTime * 0.38) * 1.15;
      this.camera.position.set(
        THREE.MathUtils.damp(this.camera.position.x, swayX, 4, dt),
        THREE.MathUtils.damp(this.camera.position.y, 3.45 + Math.sin(this.globalTime * 0.55) * 0.16, 4, dt),
        THREE.MathUtils.damp(this.camera.position.z, 6.8, 4, dt),
      );
      _vec3.set(0, 1.65, -16);
      this.camera.lookAt(_vec3);
      return;
    }

    if (this.phase === 'gameover') {
      if (this.fallingOut) {
        this.runnerVy += GRAVITY * dt;
        this.runnerY = Math.max(-14, this.runnerY + this.runnerVy * dt);
        this.runner.root.position.y = this.runnerY;
        this.runner.body.rotation.x += dt * 2.4;
      } else {
        this.runner.body.rotation.x = THREE.MathUtils.damp(this.runner.body.rotation.x, -1.35, 8, dt);
        this.runner.body.position.y = THREE.MathUtils.damp(this.runner.body.position.y, 0.25, 8, dt);
      }
      if (this.camShake > 0) this.camShake = Math.max(0, this.camShake - dt * 1.4);
      const sx = this.prefersReducedMotion ? 0 : (Math.random() - 0.5) * this.camShake * 0.9;
      const sy = this.prefersReducedMotion ? 0 : (Math.random() - 0.5) * this.camShake * 0.6;
      this.camera.position.set(
        THREE.MathUtils.damp(this.camera.position.x, this.runnerX * 0.5 + 1.8, 4, dt) + sx,
        THREE.MathUtils.damp(this.camera.position.y, 4.9, 4, dt) + sy,
        THREE.MathUtils.damp(this.camera.position.z, 9.2, 4, dt),
      );
      _vec3.set(this.runnerX * 0.6, Math.max(-2, this.runnerY + 1.0), -2);
      this.camera.lookAt(_vec3);
      return;
    }

    // --- ACTIVE PLAYING LOOP ---
    this.runElapsed += dt;
    const targetSpeed = computeTargetSpeed(this.distance, this.speedBoostRemaining > 0);
    this.speed = THREE.MathUtils.damp(this.speed, targetSpeed, 5.5, dt);
    this.sound.updateSpeed((this.speed - BASE_SPEED) / Math.max(1, MAX_SPEED - BASE_SPEED));
    const moveDist = this.speed * dt;
    this.distance += moveDist;

    const doubleOn = this.doubleRemaining > 0;
    const mult = computeMultiplier(doubleOn, this.streak);
    this.score += computeScoreDelta(moveDist, doubleOn, this.streak);

    if (this.distance >= this.nextMilestone) {
      this.milestoneText = `${this.nextMilestone}m Reached`;
      this.milestoneTimer = 2.2;
      this.nextMilestone += 250;
      this.score += 100;
      this.sound.playMilestone();
      this.emitHud();
    }
    if (this.milestoneTimer > 0) {
      this.milestoneTimer -= dt;
      if (this.milestoneTimer <= 0) {
        this.milestoneText = null;
      }
    }

    if (this.streak > 0) {
      this.streakTimer -= dt;
      if (this.streakTimer <= 0) this.streak = 0;
    }

    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.stumbleTimer > 0) this.stumbleTimer = Math.max(0, this.stumbleTimer - dt);
    if (this.jumpBufferTimer > 0) this.jumpBufferTimer -= dt;
    if (this.slideBufferTimer > 0) this.slideBufferTimer -= dt;

    if (this.activeShield) {
      this.shieldRemaining -= dt;
      if (this.shieldRemaining <= 0) {
        this.activeShield = false;
        this.shieldRemaining = 0;
        this.runner.shieldAura.visible = false;
      }
    }
    if (this.magnetRemaining > 0) {
      this.magnetRemaining = Math.max(0, this.magnetRemaining - dt);
      this.runner.magnetRing.visible = this.magnetRemaining > 0;
    }
    if (this.speedBoostRemaining > 0) {
      this.speedBoostRemaining = Math.max(0, this.speedBoostRemaining - dt);
      this.runner.boostRing.visible = this.speedBoostRemaining > 0;
      this.boostSparkTimer -= dt;
      if (this.boostSparkTimer <= 0) {
        this.boostSparkTimer = 0.065;
        this.spawnBurst(
          this.runnerX + (Math.random() - 0.5) * 0.8,
          this.runnerY + 0.8 + Math.random() * 0.6,
          RUNNER_Z + 0.7,
          0xfde047,
          2,
          2.2,
        );
      }
    }
    if (this.doubleRemaining > 0) {
      this.doubleRemaining = Math.max(0, this.doubleRemaining - dt);
    }

    // Smooth crisp exponential lane switching tuned for faster running speed
    const prevX = this.runnerX;
    this.runnerX = THREE.MathUtils.damp(this.runnerX, laneToX(this.targetLane), 18.5, dt);
    const vx = (this.runnerX - prevX) / Math.max(0.001, dt);

    // Buffered jump & slide execution
    if (this.jumpBufferTimer > 0 && (this.grounded || this.coyoteTimer > 0)) {
      this.executeJump();
    }
    if (this.slideBufferTimer > 0 && this.grounded && this.slideTimer <= 0) {
      this.executeSlide();
    }
    if (this.slideTimer > 0) {
      this.slideTimer = Math.max(0, this.slideTimer - dt);
    }

    // Vertical physics + gap check
    const overGap = this.isOverGap(RUNNER_Z);
    if (this.grounded) {
      if (overGap) {
        this.grounded = false;
        this.coyoteTimer = 0.08;
      } else {
        this.coyoteTimer = 0.1;
      }
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      this.runnerVy += GRAVITY * dt;
      this.runnerY += this.runnerVy * dt;

      if (this.runnerY <= 0 && !overGap && !this.fallingOut) {
        this.runnerY = 0;
        this.runnerVy = 0;
        this.grounded = true;
        this.squashY = 0.82;
        this.sound.playLand();
        this.spawnBurst(this.runnerX, 0.08, RUNNER_Z, 0xcab08a, 5, 2.2);
        if (this.slideBufferTimer > 0) {
          this.executeSlide();
        }
      } else if (this.runnerY < -1.15 && overGap) {
        this.fallingOut = true;
        this.triggerGameOver('Fell into the temple chasm');
        return;
      }
    }

    // Scroll world chunks
    this.advanceChunks(moveDist, true);
    this.nextSpawnZ += moveDist;
    while (this.nextSpawnZ > -135) {
      this.spawnNextWave();
    }

    // Obstacles
    const isSliding = this.slideTimer > 0 && this.grounded;
    const { bottom: runnerBottom, top: runnerTop } = computeRunnerHeight(this.runnerY, isSliding);
    const runnerHalfW = 0.36;

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.z += moveDist;
      obs.mesh.position.z = obs.z;

      if (obs.active) {
        if (
          checkObstacleOverlap(
            { x: this.runnerX, halfWidth: runnerHalfW, bottom: runnerBottom, top: runnerTop, z: RUNNER_Z, halfDepth: 0.34 },
            { lane: obs.lane, halfWidth: obs.width, minY: obs.minY, maxY: obs.maxY, z: obs.z, halfDepth: obs.halfDepth },
          )
        ) {
          this.handleObstacleHit(obs);
          if ((this.phase as GamePhase) !== 'playing') return;
        }

        const dx = Math.abs(laneToX(obs.lane) - this.runnerX);
        if (!obs.nearMissed && obs.z > RUNNER_Z + 0.8 && obs.z < RUNNER_Z + 2.2 && dx < obs.width + 0.9 && dx >= obs.width + runnerHalfW) {
          obs.nearMissed = true;
          this.score += 15;
          this.sound.playNearMiss();
        }
      }

      if (obs.z > 16) {
        if (obs.active) {
          this.releaseObstacleMesh(obs.kind, obs.mesh);
        }
        this.obstacles.splice(i, 1);
      }
    }

    // Coins (updated into single InstancedMesh -> 1 draw call for all coins!)
    const magnetOn = this.magnetRemaining > 0;
    let instanceCount = 0;
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      c.z += moveDist;
      c.rotY += dt * 3.8;
      const bob = Math.sin(this.globalTime * 4.5 + i * 0.8) * 0.14;

      if (!c.collected) {
        if (magnetOn && Math.abs(c.z - RUNNER_Z) < 15.5) {
          c.attracted = true;
        }
        if (c.attracted) {
          c.x = THREE.MathUtils.damp(c.x, this.runnerX, 14, dt);
          c.y = THREE.MathUtils.damp(c.y, this.runnerY + 1.0, 14, dt);
          c.z = THREE.MathUtils.damp(c.z, RUNNER_Z, 14, dt);
        } else {
          c.x = laneToX(c.lane);
          c.y = c.baseY + bob;
        }

        const cdx = Math.abs(c.x - this.runnerX);
        const cdy = Math.abs(c.y - (this.runnerY + (isSliding ? 0.48 : 0.98)));
        const cdz = Math.abs(c.z - RUNNER_Z);
        if (cdx < 0.92 && cdy < 1.15 && cdz < 1.08) {
          c.collected = true;
          this.runCoins++;
          this.streak++;
          this.streakTimer = 2.6;
          this.score += 10 * mult;
          this.sound.playCoin();
          this.spawnBurst(c.x, c.y, c.z, 0xf7c548, 5, 3.8);
          this.coins.splice(i, 1);
          continue;
        }
      }

      if (c.z > 14) {
        this.coins.splice(i, 1);
        continue;
      }

      _vec3.set(c.x, c.y, c.z);
      _euler.set(0, c.rotY, 0);
      _quat.setFromEuler(_euler);
      _scale.set(1, 1, 1);
      _mat4.compose(_vec3, _quat, _scale);
      this.coinInstanced.setMatrixAt(instanceCount++, _mat4);
    }
    this.coinInstanced.count = instanceCount;
    this.coinInstanced.instanceMatrix.needsUpdate = true;

    // Power-ups
    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const p = this.powerUps[i];
      p.z += moveDist;
      p.mesh.position.z = p.z;
      p.mesh.position.y = 1.35 + Math.sin(this.globalTime * 3.5 + i) * 0.2;
      p.mesh.rotation.y += dt * 2.6;

      if (!p.collected) {
        const pdx = Math.abs(laneToX(p.lane) - this.runnerX);
        const pdz = Math.abs(p.z - RUNNER_Z);
        if (pdx < 1.05 && pdz < 1.25 && this.runnerY < 2.2) {
          p.collected = true;
          this.sound.playPowerUp(p.type);
          this.score += 50;
          if (p.type === 'shield') {
            this.activeShield = true;
            this.shieldRemaining = SHIELD_MAX;
            this.runner.shieldAura.visible = true;
            this.spawnBurst(this.runnerX, this.runnerY + 1.0, RUNNER_Z, 0x2de0ab, 12, 5.5);
          } else if (p.type === 'magnet') {
            this.magnetRemaining = MAGNET_MAX;
            this.runner.magnetRing.visible = true;
            this.spawnBurst(this.runnerX, this.runnerY + 1.0, RUNNER_Z, 0x38bdf8, 12, 5.5);
          } else if (p.type === 'speed') {
            this.speedBoostRemaining = SPEED_MAX;
            this.runner.boostRing.visible = true;
            this.spawnBurst(this.runnerX, this.runnerY + 1.0, RUNNER_Z, 0xfde047, 16, 6.5);
          } else {
            this.doubleRemaining = DOUBLE_MAX;
            this.spawnBurst(this.runnerX, this.runnerY + 1.0, RUNNER_Z, 0xf97316, 12, 5.5);
          }
          this.releasePowerUpMesh(p.type, p.mesh);
          this.powerUps.splice(i, 1);
          this.emitHud();
          continue;
        }
      }

      if (p.z > 14) {
        this.releasePowerUpMesh(p.type, p.mesh);
        this.powerUps.splice(i, 1);
      }
    }

    // Runner transforms & athletic biomechanics
    this.squashY = THREE.MathUtils.damp(this.squashY, 1, 14, dt);
    const invSqrt = 1 / Math.sqrt(Math.max(0.5, this.squashY));
    this.runner.body.scale.set(invSqrt, this.squashY, invSqrt);

    this.runner.root.position.set(this.runnerX, 0, RUNNER_Z);
    this.runner.body.position.y = this.runnerY;
    this.runner.body.rotation.z = THREE.MathUtils.damp(
      this.runner.body.rotation.z,
      THREE.MathUtils.clamp(-vx * 0.028, -0.26, 0.26),
      14,
      dt,
    );

    this.runCycle += dt * (8.8 + (this.speed - BASE_SPEED) * 0.28);
    if (this.grounded && !isSliding) {
      const stepCount = Math.floor(this.runCycle / Math.PI);
      if (stepCount !== this.lastStepCount) {
        this.lastStepCount = stepCount;
        this.sound.playFootstep(stepCount);
      }
    }
    this.animateRunner(dt, false, false);

    // Dynamic chase camera
    const boostFov = this.speedBoostRemaining > 0 ? 10 : 0;
    const targetFov = this.prefersReducedMotion
      ? 60
      : 60 + Math.min(12, ((this.speed - BASE_SPEED) / (MAX_SPEED - BASE_SPEED)) * 11) + boostFov;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 4, dt);
      this.camera.updateProjectionMatrix();
    }

    if (this.camShake > 0) this.camShake = Math.max(0, this.camShake - dt * 1.8);
    const shakeX = this.prefersReducedMotion ? 0 : (Math.random() - 0.5) * this.camShake * 0.7;
    const shakeY = this.prefersReducedMotion ? 0 : (Math.random() - 0.5) * this.camShake * 0.5;

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.runnerX * 0.72, 7.5, dt) + shakeX;
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, 4.1 + this.runnerY * 0.36, 6.5, dt) + shakeY;
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, 7.5 + (this.speed - BASE_SPEED) * 0.02, 5, dt);

    this.camLookX = THREE.MathUtils.damp(this.camLookX, this.runnerX * 0.55, 8, dt);
    _vec3.set(this.camLookX, 1.55 + this.runnerY * 0.28, -11);
    this.camera.lookAt(_vec3);

    this.camBank = THREE.MathUtils.damp(
      this.camBank,
      this.prefersReducedMotion ? 0 : THREE.MathUtils.clamp(-vx * 0.0045, -0.04, 0.04),
      8,
      dt,
    );
    this.camera.rotation.z += this.camBank;

    // Emit HUD at ~10 Hz to keep React reconciliation featherlight
    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.095) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private advanceChunks(dz: number, allowGaps: boolean): void {
    let minZ = Infinity;
    for (const c of this.chunks) {
      c.zStart += dz;
      c.group.position.z = c.zStart;
      if (c.zStart < minZ) minZ = c.zStart;
    }

    for (const c of this.chunks) {
      if (c.zStart > CHUNK_LENGTH + 14) {
        c.zStart = minZ - CHUNK_LENGTH;
        minZ = c.zStart;
        c.group.position.z = c.zStart;
        this.chunkCounter++;

        const shouldBeGap =
          allowGaps &&
          this.distance > 110 &&
          this.chunkCounter - this.lastGapChunk >= 5 &&
          Math.random() < 0.26;
        c.isGap = shouldBeGap;
        c.deck.visible = !shouldBeGap;
        c.gapMarker.visible = shouldBeGap;
        if (shouldBeGap) {
          this.lastGapChunk = this.chunkCounter;
        }
      }
    }
  }

  private animateRunner(dt: number, idlePreview: boolean, showcaseStand: boolean): void {
    const isSliding = this.slideTimer > 0 && this.grounded && !idlePreview;
    const s = Math.sin(this.runCycle);
    const c = Math.cos(this.runCycle);

    if (showcaseStand) {
      // Heroic relaxed breathing stance in character turntable showcase
      const breath = Math.sin(this.globalTime * 2.4) * 0.014;
      this.runner.body.rotation.x = THREE.MathUtils.damp(this.runner.body.rotation.x, 0, 10, dt);
      this.runner.body.position.y = THREE.MathUtils.damp(this.runner.body.position.y, 0, 10, dt);
      this.runner.hips.position.y = 0.94 + breath * 0.5;
      this.runner.hips.rotation.y = THREE.MathUtils.damp(this.runner.hips.rotation.y, 0.14, 8, dt);
      this.runner.torso.rotation.x = THREE.MathUtils.damp(this.runner.torso.rotation.x, -0.02 + breath, 8, dt);
      this.runner.torso.rotation.y = THREE.MathUtils.damp(this.runner.torso.rotation.y, -0.1, 8, dt);
      this.runner.head.rotation.x = THREE.MathUtils.damp(this.runner.head.rotation.x, 0.03, 8, dt);
      this.runner.head.rotation.y = THREE.MathUtils.damp(this.runner.head.rotation.y, Math.sin(this.globalTime * 0.8) * 0.12, 8, dt);

      this.runner.legL.rotation.x = THREE.MathUtils.damp(this.runner.legL.rotation.x, 0.06, 8, dt);
      this.runner.shinL.rotation.x = THREE.MathUtils.damp(this.runner.shinL.rotation.x, -0.08, 8, dt);
      this.runner.legR.rotation.x = THREE.MathUtils.damp(this.runner.legR.rotation.x, -0.05, 8, dt);
      this.runner.shinR.rotation.x = THREE.MathUtils.damp(this.runner.shinR.rotation.x, -0.04, 8, dt);

      this.runner.armL.rotation.x = THREE.MathUtils.damp(this.runner.armL.rotation.x, 0.08, 8, dt);
      this.runner.armL.rotation.z = THREE.MathUtils.damp(this.runner.armL.rotation.z, 0.12, 8, dt);
      this.runner.forearmL.rotation.x = THREE.MathUtils.damp(this.runner.forearmL.rotation.x, 0.35, 8, dt);

      this.runner.armR.rotation.x = THREE.MathUtils.damp(this.runner.armR.rotation.x, -0.1, 8, dt);
      this.runner.armR.rotation.z = THREE.MathUtils.damp(this.runner.armR.rotation.z, -0.12, 8, dt);
      this.runner.forearmR.rotation.x = THREE.MathUtils.damp(this.runner.forearmR.rotation.x, 0.42, 8, dt);
    } else if (isSliding) {
      // Athletic low bent-knee slide with bracing arms
      this.runner.body.rotation.x = THREE.MathUtils.damp(this.runner.body.rotation.x, 1.02, 16, dt);
      this.runner.body.position.y = THREE.MathUtils.damp(this.runner.body.position.y, -0.34, 16, dt);
      this.runner.hips.rotation.y = THREE.MathUtils.damp(this.runner.hips.rotation.y, 0.18, 12, dt);
      this.runner.torso.rotation.x = THREE.MathUtils.damp(this.runner.torso.rotation.x, 0.22, 12, dt);
      this.runner.torso.rotation.y = THREE.MathUtils.damp(this.runner.torso.rotation.y, -0.12, 12, dt);
      this.runner.head.rotation.x = THREE.MathUtils.damp(this.runner.head.rotation.x, -0.58, 12, dt);

      this.runner.legL.rotation.x = THREE.MathUtils.damp(this.runner.legL.rotation.x, -0.18, 14, dt);
      this.runner.shinL.rotation.x = THREE.MathUtils.damp(this.runner.shinL.rotation.x, -0.12, 14, dt);
      this.runner.legR.rotation.x = THREE.MathUtils.damp(this.runner.legR.rotation.x, 0.65, 14, dt);
      this.runner.shinR.rotation.x = THREE.MathUtils.damp(this.runner.shinR.rotation.x, -1.45, 14, dt);

      this.runner.armL.rotation.x = THREE.MathUtils.damp(this.runner.armL.rotation.x, 0.65, 14, dt);
      this.runner.forearmL.rotation.x = THREE.MathUtils.damp(this.runner.forearmL.rotation.x, 0.55, 14, dt);
      this.runner.armR.rotation.x = THREE.MathUtils.damp(this.runner.armR.rotation.x, -0.75, 14, dt);
      this.runner.forearmR.rotation.x = THREE.MathUtils.damp(this.runner.forearmR.rotation.x, 0.9, 14, dt);
    } else if (!this.grounded && !idlePreview) {
      // Heroic tucked airborne leap pose
      this.runner.body.rotation.x = THREE.MathUtils.damp(this.runner.body.rotation.x, 0, 14, dt);
      this.runner.hips.rotation.y = THREE.MathUtils.damp(this.runner.hips.rotation.y, 0.08, 12, dt);
      this.runner.torso.rotation.x = THREE.MathUtils.damp(this.runner.torso.rotation.x, -0.26, 12, dt);
      this.runner.torso.rotation.y = THREE.MathUtils.damp(this.runner.torso.rotation.y, -0.12, 12, dt);
      this.runner.head.rotation.x = THREE.MathUtils.damp(this.runner.head.rotation.x, 0.22, 12, dt);

      this.runner.legL.rotation.x = THREE.MathUtils.damp(this.runner.legL.rotation.x, 1.05, 12, dt);
      this.runner.shinL.rotation.x = THREE.MathUtils.damp(this.runner.shinL.rotation.x, -1.35, 12, dt);
      this.runner.legR.rotation.x = THREE.MathUtils.damp(this.runner.legR.rotation.x, -0.58, 12, dt);
      this.runner.shinR.rotation.x = THREE.MathUtils.damp(this.runner.shinR.rotation.x, -0.65, 12, dt);

      this.runner.armL.rotation.x = THREE.MathUtils.damp(this.runner.armL.rotation.x, -0.95, 12, dt);
      this.runner.forearmL.rotation.x = THREE.MathUtils.damp(this.runner.forearmL.rotation.x, 1.25, 12, dt);
      this.runner.armR.rotation.x = THREE.MathUtils.damp(this.runner.armR.rotation.x, 0.82, 12, dt);
      this.runner.forearmR.rotation.x = THREE.MathUtils.damp(this.runner.forearmR.rotation.x, 1.15, 12, dt);
    } else {
      // Biomechanically realistic 2-segment sprint cycle!
      const swing = idlePreview ? 0.56 : 0.96;
      const bounce = Math.abs(c) * (idlePreview ? 0.045 : 0.11);

      this.runner.body.rotation.x = THREE.MathUtils.damp(this.runner.body.rotation.x, 0, 14, dt);
      this.runner.hips.position.y = 0.94 + bounce;
      // Counter-rotating pelvis & chest for natural athletic gait
      this.runner.hips.rotation.y = s * (idlePreview ? 0.1 : 0.19);
      this.runner.torso.rotation.x = THREE.MathUtils.damp(this.runner.torso.rotation.x, idlePreview ? -0.09 : -0.22, 12, dt);
      this.runner.torso.rotation.y = -s * (idlePreview ? 0.12 : 0.24);
      // Stabilize head downrange
      this.runner.head.rotation.x = idlePreview ? 0.08 : 0.2;
      this.runner.head.rotation.y = s * (idlePreview ? 0.04 : 0.09);

      // Thighs swing cleanly
      this.runner.legL.rotation.x = s * swing;
      this.runner.legR.rotation.x = -s * swing;

      // Realistic knee flexion: bends backward sharply during recovery & heel-kick
      const kneeBendL = 0.22 + Math.max(0, -c) * (idlePreview ? 0.62 : 1.08) + Math.max(0, s) * 0.25;
      const kneeBendR = 0.22 + Math.max(0, c) * (idlePreview ? 0.62 : 1.08) + Math.max(0, -s) * 0.25;
      this.runner.shinL.rotation.x = -kneeBendL;
      this.runner.shinR.rotation.x = -kneeBendR;

      // Bent athletic elbow pump opposite legs
      this.runner.armL.rotation.x = -s * swing * 0.88;
      this.runner.armR.rotation.x = s * swing * 0.88;
      this.runner.armL.rotation.z = THREE.MathUtils.damp(this.runner.armL.rotation.z, 0.08, 10, dt);
      this.runner.armR.rotation.z = THREE.MathUtils.damp(this.runner.armR.rotation.z, -0.08, 10, dt);
      this.runner.forearmL.rotation.x = (idlePreview ? 1.15 : 1.48) + Math.max(0, -s) * 0.28;
      this.runner.forearmR.rotation.x = (idlePreview ? 1.15 : 1.48) + Math.max(0, s) * 0.28;
    }

    // Dynamic fluttering scarf ribbon & braided ponytail physics
    const flutterFreq = showcaseStand ? 3.2 : idlePreview ? 7.5 : 18;
    const flutterAmp = showcaseStand ? 0.06 : idlePreview ? 0.14 : 0.2;
    const flutter = Math.sin(this.globalTime * flutterFreq);
    this.runner.scarf1.rotation.y = flutter * flutterAmp;
    // Drape cleanly downward behind backpack when standing; trail smoothly when running
    this.runner.scarf1.rotation.x = (showcaseStand ? 1.08 : 0.24) + Math.cos(this.globalTime * flutterFreq * 0.8) * 0.06;
    this.runner.scarf2.rotation.y = Math.sin(this.globalTime * flutterFreq - 0.8) * flutterAmp * 1.35;
    this.runner.scarf2.rotation.x = showcaseStand ? 0.25 : 0.08;
    this.runner.hairTail.rotation.x = (showcaseStand ? 0.04 : 0.28) + Math.abs(c) * 0.14;
    this.runner.hairTail.rotation.z = flutter * (showcaseStand ? 0.04 : 0.15);

    if (this.runner.shieldAura.visible) {
      this.runner.shieldAura.scale.setScalar(1 + Math.sin(this.globalTime * 5) * 0.05);
    }
    if (this.runner.magnetRing.visible) {
      this.runner.magnetRing.rotation.z += dt * 4.5;
    }

    // Dedicated contact shadow material (does NOT affect highBeam slide guides!)
    const overGap = this.isOverGap(RUNNER_Z);
    this.runner.shadow.visible = !overGap && this.runnerY > -0.5;
    if (this.runner.shadow.visible) {
      const shadowScale = Math.max(0.45, 1 - this.runnerY * 0.14);
      this.runner.shadow.scale.setScalar(shadowScale);
      this.runner.shadowMat.opacity = Math.max(0.18, 0.68 - this.runnerY * 0.12);
    }

    this.runner.body.visible = this.invulnTimer <= 0 || Math.floor(this.invulnTimer * 18) % 2 === 0;
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const dt = clampDeltaTime((now - this.lastFrameTime) / 1000);
    this.lastFrameTime = now;

    if (!this.contextLost) {
      if (this.phase === 'paused') {
        // Avoid wasting CPU/GPU redrawing identical paused frames
        if (this.pausedDirty) {
          this.pausedDirty = false;
          this.renderer.render(this.scene, this.camera);
        }
      } else {
        this.updateWorld(dt);
        this.renderer.render(this.scene, this.camera);
      }
    }

    this.scheduleNextFrame();
  };

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    if (this.bestScoreSoundTimer !== null) {
      window.clearTimeout(this.bestScoreSoundTimer);
      this.bestScoreSoundTimer = null;
    }

    window.removeEventListener('resize', this.handleResizeBound);
    window.removeEventListener('keydown', this.handleKeyDownBound);
    window.removeEventListener('blur', this.handleBlurBound);
    if (this.renderer?.domElement) {
      const canvas = this.renderer.domElement;
      canvas.removeEventListener('pointerdown', this.handlePointerDownBound);
      canvas.removeEventListener('pointermove', this.handlePointerMoveBound);
      canvas.removeEventListener('pointerup', this.handlePointerUpBound);
      canvas.removeEventListener('pointercancel', this.handlePointerUpBound);
      canvas.removeEventListener('webglcontextlost', this.handleContextLostBound);
      canvas.removeEventListener('webglcontextrestored', this.handleContextRestoredBound);
      if (canvas.parentElement === this.container) {
        this.container.removeChild(canvas);
      }
    }

    this.clearEntities();
    this.runner?.dispose();
    if (this.coinInstanced) {
      this.scene.remove(this.coinInstanced);
    }
    this.particleMesh?.geometry.dispose();
    (this.particleMesh?.material as THREE.Material | undefined)?.dispose();
    this.dustMotes?.geometry.dispose();
    (this.dustMotes?.material as THREE.Material | undefined)?.dispose();
    this.geos?.dispose();
    this.textures?.dispose();
    this.mats?.dispose();
    this.sound.dispose();
    this.renderer?.dispose();
  }
}
