import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CHUNK_LENGTH, CharacterPreset, LANE_WIDTH, PowerUpType, TRACK_WIDTH } from './types';
import { TempleTextureSet } from './textures';

export interface MaterialLibrary {
  road: THREE.MeshStandardMaterial;
  wall: THREE.MeshStandardMaterial;
  wallDark: THREE.MeshStandardMaterial;
  moss: THREE.MeshStandardMaterial;
  foliageDark: THREE.MeshStandardMaterial;
  foliageLight: THREE.MeshStandardMaterial;
  trunk: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  hazard: THREE.MeshStandardMaterial;
  bronze: THREE.MeshStandardMaterial;
  iron: THREE.MeshStandardMaterial;
  goldCoin: THREE.MeshStandardMaterial;
  jadeGem: THREE.MeshStandardMaterial;
  magnetGlow: THREE.MeshStandardMaterial;
  speedGlow: THREE.MeshStandardMaterial;
  doubleGlow: THREE.MeshStandardMaterial;
  flameSprite: THREE.SpriteMaterial;
  shadowDisc: THREE.MeshBasicMaterial;
  runnerShadow: THREE.MeshBasicMaterial;
  cliff: THREE.MeshStandardMaterial;
  water: THREE.MeshStandardMaterial;
  mountain: THREE.MeshStandardMaterial;
  chasmFog: THREE.MeshBasicMaterial;
  sunCoronaSprite: THREE.SpriteMaterial;
  cloudSpriteMat: THREE.SpriteMaterial;
  godRayMat: THREE.MeshBasicMaterial;
  powerUpHaloShield: THREE.SpriteMaterial;
  powerUpHaloMagnet: THREE.SpriteMaterial;
  powerUpHaloSpeed: THREE.SpriteMaterial;
  powerUpHaloDouble: THREE.SpriteMaterial;
  dispose: () => void;
}

export function createMaterials(textures: TempleTextureSet): MaterialLibrary {
  const road = new THREE.MeshStandardMaterial({
    map: textures.roadAlbedo,
    normalMap: textures.roadNormal,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: textures.roadRoughness,
    roughness: 0.84,
    metalness: 0.06,
    envMapIntensity: 1.05,
  });

  const wall = new THREE.MeshStandardMaterial({
    map: textures.wallAlbedo,
    normalMap: textures.wallNormal,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughness: 0.86,
    metalness: 0.05,
    envMapIntensity: 0.9,
  });

  const wallDark = new THREE.MeshStandardMaterial({
    map: textures.wallAlbedo,
    normalMap: textures.wallNormal,
    normalScale: new THREE.Vector2(1.0, 1.0),
    color: new THREE.Color(0x887462),
    roughness: 0.9,
    metalness: 0.04,
    envMapIntensity: 0.82,
  });

  const moss = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x416434),
    roughness: 0.94,
    metalness: 0.0,
  });

  const foliageDark = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x2a4a2c),
    roughness: 0.9,
    metalness: 0.0,
  });

  const foliageLight = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x4f7836),
    roughness: 0.86,
    metalness: 0.0,
  });

  const trunk = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x523926),
    normalMap: textures.woodNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.94,
    metalness: 0.0,
  });

  const wood = new THREE.MeshStandardMaterial({
    map: textures.woodAlbedo,
    normalMap: textures.woodNormal,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughness: 0.82,
    metalness: 0.04,
  });

  const hazard = new THREE.MeshStandardMaterial({
    map: textures.hazardAlbedo,
    roughness: 0.7,
    metalness: 0.12,
    emissive: new THREE.Color(0x3a1406),
    emissiveIntensity: 0.35,
  });

  const bronze = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0xc89852),
    roughness: 0.22,
    metalness: 0.93,
    envMapIntensity: 1.55,
  });

  const iron = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x524e48),
    roughness: 0.3,
    metalness: 0.89,
    envMapIntensity: 1.35,
  });

  const goldCoin = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0xfcd256),
    bumpMap: textures.coinBump,
    bumpScale: 0.032,
    emissive: new THREE.Color(0x9a5d07),
    emissiveIntensity: 0.32,
    roughness: 0.13,
    metalness: 0.97,
    envMapIntensity: 1.75,
  });

  const jadeGem = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x28d6a3),
    emissive: new THREE.Color(0x0d7a5b),
    emissiveIntensity: 0.65,
    roughness: 0.18,
    metalness: 0.42,
  });

  const magnetGlow = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x38bdf8),
    emissive: new THREE.Color(0x0c6fa8),
    emissiveIntensity: 0.7,
    roughness: 0.22,
    metalness: 0.65,
  });

  const speedGlow = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0xfef08a),
    emissive: new THREE.Color(0xeab308),
    emissiveIntensity: 0.85,
    roughness: 0.16,
    metalness: 0.78,
  });

  const doubleGlow = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0xf97316),
    emissive: new THREE.Color(0xa83206),
    emissiveIntensity: 0.7,
    roughness: 0.22,
    metalness: 0.6,
  });

  const flameSprite = new THREE.SpriteMaterial({
    map: textures.glowSprite,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const shadowDisc = new THREE.MeshBasicMaterial({
    map: textures.shadowDisc,
    transparent: true,
    depthWrite: false,
    opacity: 0.55,
  });

  const runnerShadow = new THREE.MeshBasicMaterial({
    map: textures.shadowDisc,
    transparent: true,
    depthWrite: false,
    opacity: 0.68,
  });

  const cliff = new THREE.MeshStandardMaterial({
    map: textures.cliffAlbedo,
    normalMap: textures.cliffNormal,
    normalScale: new THREE.Vector2(1.3, 1.3),
    roughness: 0.93,
    metalness: 0.02,
    envMapIntensity: 0.8,
  });

  const water = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x1b96be),
    normalMap: textures.waterNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.14,
    metalness: 0.78,
    envMapIntensity: 1.8,
  });

  const mountain = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x6398c2),
    roughness: 0.95,
    metalness: 0.0,
    envMapIntensity: 0.45,
  });

  const chasmFog = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0x98d4f8),
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  });

  const sunCoronaSprite = new THREE.SpriteMaterial({
    map: textures.sunCorona,
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
  });

  const cloudSpriteMat = new THREE.SpriteMaterial({
    map: textures.cloudSprite,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    fog: false,
  });

  const godRayMat = new THREE.MeshBasicMaterial({
    map: textures.godRay,
    color: new THREE.Color(0xfff1cf),
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
  });

  const makeHalo = (hex: number) =>
    new THREE.SpriteMaterial({
      map: textures.sunCorona,
      color: new THREE.Color(hex),
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
  const powerUpHaloShield = makeHalo(0x2de0ab);
  const powerUpHaloMagnet = makeHalo(0x38bdf8);
  const powerUpHaloSpeed = makeHalo(0xfde047);
  const powerUpHaloDouble = makeHalo(0xf97316);

  const all: THREE.Material[] = [
    road,
    wall,
    wallDark,
    moss,
    foliageDark,
    foliageLight,
    trunk,
    wood,
    hazard,
    bronze,
    iron,
    goldCoin,
    jadeGem,
    magnetGlow,
    speedGlow,
    doubleGlow,
    flameSprite,
    shadowDisc,
    runnerShadow,
    cliff,
    water,
    mountain,
    chasmFog,
    sunCoronaSprite,
    cloudSpriteMat,
    godRayMat,
    powerUpHaloShield,
    powerUpHaloMagnet,
    powerUpHaloSpeed,
    powerUpHaloDouble,
  ];

  return {
    road,
    wall,
    wallDark,
    moss,
    foliageDark,
    foliageLight,
    trunk,
    wood,
    hazard,
    bronze,
    iron,
    goldCoin,
    jadeGem,
    magnetGlow,
    speedGlow,
    doubleGlow,
    flameSprite,
    shadowDisc,
    runnerShadow,
    cliff,
    water,
    mountain,
    chasmFog,
    sunCoronaSprite,
    cloudSpriteMat,
    godRayMat,
    powerUpHaloShield,
    powerUpHaloMagnet,
    powerUpHaloSpeed,
    powerUpHaloDouble,
    dispose() {
      all.forEach((m) => m.dispose());
    },
  };
}

function normalizeForMerge(raw: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = raw.index ? raw.toNonIndexed() : raw.clone();
  if (!g.getAttribute('normal')) {
    g.computeVertexNormals();
  }
  if (!g.getAttribute('uv')) {
    const count = g.getAttribute('position').count;
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  // Keep only common PBR attributes so mergeGeometries never fails
  for (const key of Object.keys(g.attributes)) {
    if (key !== 'position' && key !== 'normal' && key !== 'uv') {
      g.deleteAttribute(key);
    }
  }
  return g;
}

function safeMergeGeometries(geos: THREE.BufferGeometry[]): THREE.BufferGeometry | null {
  if (geos.length === 0) return null;
  if (geos.length === 1) return geos[0];
  const normalized = geos.map(normalizeForMerge);
  const merged = mergeGeometries(normalized, false);
  for (const n of normalized) n.dispose();
  return merged;
}

function addTransformed(
  bucket: Map<THREE.Material, THREE.BufferGeometry[]>,
  mat: THREE.Material,
  geo: THREE.BufferGeometry,
  matrix: THREE.Matrix4,
): void {
  const copy = normalizeForMerge(geo);
  copy.applyMatrix4(matrix);
  geo.dispose();
  let arr = bucket.get(mat);
  if (!arr) {
    arr = [];
    bucket.set(mat, arr);
  }
  arr.push(copy);
}

// Reusable temp matrix/object for static chunk batching
const _tmpObj = new THREE.Object3D();

// Shared reusable geometries for pooled dynamic entities (zero allocations during gameplay!)
export interface SharedEntityGeometries {
  coin: THREE.BufferGeometry;
  powerUpRing: THREE.BufferGeometry;
  shieldGem: THREE.BufferGeometry;
  magnetArc: THREE.BufferGeometry;
  speedBolt: THREE.BufferGeometry;
  doubleStar: THREE.BufferGeometry;
  lowBarrierWall: THREE.BufferGeometry;
  lowBarrierHazard: THREE.BufferGeometry;
  lowBarrierBronze: THREE.BufferGeometry;
  highBeamDark: THREE.BufferGeometry;
  highBeamWood: THREE.BufferGeometry;
  highBeamHazard: THREE.BufferGeometry;
  highBeamMoss: THREE.BufferGeometry;
  highBeamGuide: THREE.BufferGeometry;
  pillarDark: THREE.BufferGeometry;
  pillarWall: THREE.BufferGeometry;
  pillarHazard: THREE.BufferGeometry;
  pillarBronze: THREE.BufferGeometry;
  pillarMoss: THREE.BufferGeometry;
  spikeWood: THREE.BufferGeometry;
  spikeIron: THREE.BufferGeometry;
  spikeHazard: THREE.BufferGeometry;
  dispose: () => void;
}

function buildSculptedCoinGeometry(): THREE.BufferGeometry {
  // Lathe profile for a realistic thick temple coin with beveled raised rim
  const pts = [
    new THREE.Vector2(0.0, -0.042),
    new THREE.Vector2(0.28, -0.042),
    new THREE.Vector2(0.32, -0.062),
    new THREE.Vector2(0.41, -0.062),
    new THREE.Vector2(0.44, -0.036),
    new THREE.Vector2(0.44, 0.036),
    new THREE.Vector2(0.41, 0.062),
    new THREE.Vector2(0.32, 0.062),
    new THREE.Vector2(0.28, 0.042),
    new THREE.Vector2(0.0, 0.042),
  ];
  const g = new THREE.LatheGeometry(pts, 18);
  g.rotateX(Math.PI / 2);
  g.computeVertexNormals();
  return g;
}

function bakeParts(parts: Array<{ geo: THREE.BufferGeometry; x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; sx?: number; sy?: number; sz?: number }>): THREE.BufferGeometry {
  const transformed: THREE.BufferGeometry[] = [];
  for (const p of parts) {
    _tmpObj.position.set(p.x ?? 0, p.y ?? 0, p.z ?? 0);
    _tmpObj.rotation.set(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0);
    _tmpObj.scale.set(p.sx ?? 1, p.sy ?? 1, p.sz ?? 1);
    _tmpObj.updateMatrix();
    const g = normalizeForMerge(p.geo);
    g.applyMatrix4(_tmpObj.matrix);
    p.geo.dispose();
    transformed.push(g);
  }
  const merged = mergeGeometries(transformed, false);
  for (const g of transformed) g.dispose();
  if (!merged) {
    throw new Error('Failed to merge shared entity geometries');
  }
  return merged;
}

export function createSharedEntityGeometries(): SharedEntityGeometries {
  const coin = buildSculptedCoinGeometry();
  const powerUpRing = new THREE.TorusGeometry(0.58, 0.06, 8, 22);
  const shieldGem = new THREE.OctahedronGeometry(0.38, 0);
  const magnetArc = new THREE.TorusGeometry(0.32, 0.11, 8, 16, Math.PI * 1.2);
  magnetArc.rotateZ(Math.PI * 0.9);
  const speedBolt = bakeParts([
    { geo: new THREE.ConeGeometry(0.24, 0.56, 4), x: 0.08, y: 0.14, rz: -0.35 },
    { geo: new THREE.ConeGeometry(0.24, 0.56, 4), x: -0.08, y: -0.14, rz: Math.PI - 0.35 },
  ]);
  const doubleStar = bakeParts([
    { geo: new THREE.BoxGeometry(0.48, 0.48, 0.16) },
    { geo: new THREE.BoxGeometry(0.48, 0.48, 0.16), rz: Math.PI / 4 },
  ]);

  // Low barrier: weathered stepped sandstone barricade + carved end piers + diagonal bronze braces + rubble
  const lowBarrierWall = bakeParts([
    { geo: new THREE.BoxGeometry(2.26, 0.22, 0.98), y: 0.11 }, // stepped plinth
    { geo: new THREE.BoxGeometry(2.04, 0.62, 0.72), y: 0.53 }, // carved main wall
    { geo: new THREE.BoxGeometry(2.14, 0.14, 0.84), y: 0.9 },  // beveled cap stone
    { geo: new THREE.BoxGeometry(0.28, 0.22, 0.26), x: -0.78, y: 0.09, z: 0.52, ry: 0.35 }, // rubble
    { geo: new THREE.BoxGeometry(0.22, 0.16, 0.2), x: 0.66, y: 0.07, z: 0.54, ry: -0.4 },
  ]);
  const lowBarrierHazard = bakeParts([
    { geo: new THREE.BoxGeometry(1.74, 0.26, 0.77), y: 0.56 },
  ]);
  const lowBarrierBronze = bakeParts([
    { geo: new THREE.BoxGeometry(0.32, 1.04, 0.92), x: -0.96, y: 0.52 },
    { geo: new THREE.BoxGeometry(0.32, 1.04, 0.92), x: 0.96, y: 0.52 },
    { geo: new THREE.BoxGeometry(0.4, 0.14, 1.02), x: -0.96, y: 1.06 },
    { geo: new THREE.BoxGeometry(0.4, 0.14, 1.02), x: 0.96, y: 1.06 },
    { geo: new THREE.CylinderGeometry(0.055, 0.055, 0.42, 6), x: -0.62, y: 0.42, z: 0.46, rx: 0.55 },
    { geo: new THREE.CylinderGeometry(0.055, 0.055, 0.42, 6), x: 0.62, y: 0.42, z: 0.46, rx: 0.55 },
  ]);

  // High beam: fluted temple gate columns + heavy bound timber lintel + hanging vines
  const clearH = 1.24;
  const highBeamDark = bakeParts([
    { geo: new THREE.BoxGeometry(0.56, 0.28, 0.72), x: -1.16, y: 0.14 }, // left plinth
    { geo: new THREE.BoxGeometry(0.56, 0.28, 0.72), x: 1.16, y: 0.14 },  // right plinth
    { geo: new THREE.CylinderGeometry(0.18, 0.22, 2.75, 8), x: -1.16, y: 1.65 }, // fluted column
    { geo: new THREE.CylinderGeometry(0.18, 0.22, 2.75, 8), x: 1.16, y: 1.65 },
    { geo: new THREE.BoxGeometry(0.54, 0.28, 0.7), x: -1.16, y: 3.05 }, // column capital
    { geo: new THREE.BoxGeometry(0.54, 0.28, 0.7), x: 1.16, y: 3.05 },
    { geo: new THREE.BoxGeometry(2.74, 0.22, 0.88), y: clearH + 1.02 }, // top stone cap
  ]);
  const highBeamWood = bakeParts([
    { geo: new THREE.CylinderGeometry(0.46, 0.48, 2.66, 10), y: clearH + 0.48, rz: Math.PI / 2 }, // rough timber log
    { geo: new THREE.BoxGeometry(2.58, 0.72, 0.68), y: clearH + 0.48 },
  ]);
  const highBeamHazard = bakeParts([
    { geo: new THREE.BoxGeometry(2.12, 0.22, 0.96), y: clearH + 0.16 },
    { geo: new THREE.TorusGeometry(0.48, 0.04, 6, 10), x: -0.92, y: clearH + 0.48, ry: Math.PI / 2 },
    { geo: new THREE.TorusGeometry(0.48, 0.04, 6, 10), x: 0.92, y: clearH + 0.48, ry: Math.PI / 2 },
  ]);
  const highBeamMoss = bakeParts([
    { geo: new THREE.ConeGeometry(0.055, 0.34, 5), x: -0.78, y: clearH - 0.1, z: 0.34, rx: Math.PI },
    { geo: new THREE.ConeGeometry(0.045, 0.26, 5), x: -0.35, y: clearH - 0.08, z: 0.36, rx: Math.PI },
    { geo: new THREE.ConeGeometry(0.06, 0.38, 5), x: 0.12, y: clearH - 0.12, z: 0.35, rx: Math.PI },
    { geo: new THREE.ConeGeometry(0.05, 0.28, 5), x: 0.76, y: clearH - 0.09, z: 0.34, rx: Math.PI },
    { geo: new THREE.BoxGeometry(0.55, 0.12, 0.5), x: -0.58, y: clearH + 1.15, z: 0.12 },
  ]);
  const highBeamGuide = bakeParts([
    { geo: new THREE.PlaneGeometry(1.92, 1.4), y: 0.025, rx: -Math.PI / 2 },
  ]);

  // Tall pillar: monumental stepped guardian obelisk + recessed rune frieze + sculpted lotus sun-idol
  const pillarDark = bakeParts([
    { geo: new THREE.BoxGeometry(2.26, 0.34, 2.02), y: 0.17 },
    { geo: new THREE.BoxGeometry(1.98, 0.38, 1.76), y: 0.53 },
    { geo: new THREE.BoxGeometry(2.08, 0.32, 1.82), y: 3.38 },
    { geo: new THREE.BoxGeometry(1.76, 0.22, 1.54), y: 3.64 },
    { geo: new THREE.BoxGeometry(0.32, 0.24, 0.26), x: -0.82, y: 0.12, z: 1.02, ry: 0.25 },
  ]);
  const pillarWall = bakeParts([
    { geo: new THREE.CylinderGeometry(0.76, 0.94, 2.55, 4), y: 1.98, ry: Math.PI / 4 }, // tapered obelisk shaft
    { geo: new THREE.BoxGeometry(1.66, 2.48, 1.38), y: 1.96 },
  ]);
  const pillarHazard = bakeParts([
    { geo: new THREE.BoxGeometry(1.78, 0.34, 1.52), y: 1.66 },
    { geo: new THREE.BoxGeometry(1.74, 0.16, 1.48), y: 2.55 },
  ]);
  const pillarBronze = bakeParts([
    { geo: new THREE.CylinderGeometry(0.38, 0.26, 0.22, 8), y: 3.84 }, // lotus base
    { geo: new THREE.OctahedronGeometry(0.46, 0), y: 4.3 },           // sunstone idol
    { geo: new THREE.TorusGeometry(0.56, 0.055, 6, 16), y: 4.3 },     // golden halo ring
  ]);
  const pillarMoss = bakeParts([
    { geo: new THREE.BoxGeometry(1.18, 0.15, 1.05), x: -0.26, y: 3.58, z: 0.14 },
    { geo: new THREE.BoxGeometry(0.52, 0.14, 0.56), x: 0.68, y: 0.72, z: 0.62 },
  ]);

  // Spike gate: reinforced ancient timber log + forged iron strap collars + tapered spear spikes + stone anchors
  const spikeWood = bakeParts([
    { geo: new THREE.CylinderGeometry(0.24, 0.26, 2.15, 10), y: 0.26, rz: Math.PI / 2 },
    { geo: new THREE.BoxGeometry(2.14, 0.32, 0.44), y: 0.18 },
  ]);
  const spikeParts: Array<{ geo: THREE.BufferGeometry; x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; sx?: number; sy?: number; sz?: number }> = [
    { geo: new THREE.BoxGeometry(0.34, 0.58, 0.68), x: -1.04, y: 0.29 }, // iron anchor left
    { geo: new THREE.BoxGeometry(0.34, 0.58, 0.68), x: 1.04, y: 0.29 },  // iron anchor right
  ];
  for (let s = -0.82; s <= 0.85; s += 0.41) {
    spikeParts.push({ geo: new THREE.CylinderGeometry(0.11, 0.15, 0.16, 6), x: s, y: 0.48 }); // socket collar
    spikeParts.push({ geo: new THREE.ConeGeometry(0.105, 0.72, 4), x: s, y: 0.88, ry: Math.PI / 4 }); // forged spear spike
  }
  const spikeIron = bakeParts(spikeParts);
  const spikeHazard = bakeParts([
    { geo: new THREE.BoxGeometry(2.04, 0.14, 0.56), y: 0.36 },
  ]);

  const all: THREE.BufferGeometry[] = [
    coin,
    powerUpRing,
    shieldGem,
    magnetArc,
    speedBolt,
    doubleStar,
    lowBarrierWall,
    lowBarrierHazard,
    lowBarrierBronze,
    highBeamDark,
    highBeamWood,
    highBeamHazard,
    highBeamMoss,
    highBeamGuide,
    pillarDark,
    pillarWall,
    pillarHazard,
    pillarBronze,
    pillarMoss,
    spikeWood,
    spikeIron,
    spikeHazard,
  ];

  return {
    coin,
    powerUpRing,
    shieldGem,
    magnetArc,
    speedBolt,
    doubleStar,
    lowBarrierWall,
    lowBarrierHazard,
    lowBarrierBronze,
    highBeamDark,
    highBeamWood,
    highBeamHazard,
    highBeamMoss,
    highBeamGuide,
    pillarDark,
    pillarWall,
    pillarHazard,
    pillarBronze,
    pillarMoss,
    spikeWood,
    spikeIron,
    spikeHazard,
    dispose() {
      all.forEach((g) => g.dispose());
    },
  };
}

export interface RunnerRig {
  root: THREE.Group;
  body: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group;
  forearmL: THREE.Group;
  armR: THREE.Group;
  forearmR: THREE.Group;
  legL: THREE.Group;
  shinL: THREE.Group;
  legR: THREE.Group;
  shinR: THREE.Group;
  scarf1: THREE.Group;
  scarf2: THREE.Group;
  hairTail: THREE.Group;
  shieldAura: THREE.Mesh;
  magnetRing: THREE.Mesh;
  boostRing: THREE.Mesh;
  shadow: THREE.Mesh;
  shadowMat: THREE.MeshBasicMaterial;
  applyAppearance: (preset: CharacterPreset, accentHex: string) => void;
  dispose: () => void;
}

function createSculptedHeadGeometry(): THREE.BufferGeometry {
  // High-segment vertex-sculpted human cranium with smooth jawline, tapered chin, cheek volume, and subtle brow
  const geo = new THREE.SphereGeometry(0.155, 28, 22);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Elongate head slightly vertically and front-to-back like real human proportions
    y *= 1.18;
    z *= 1.04;

    // Face faces -Z (runner runs toward -Z!)
    if (y < -0.02) {
      const t = Math.min(1, (-y - 0.02) / 0.16);
      // Taper jaw width downward
      x *= 1 - t * 0.28;
      // Subtle chin push forward (-Z) on lower front face
      if (z < 0) {
        z *= 1 - t * 0.12;
        if (Math.abs(x) < 0.06 && y < -0.1) {
          z -= 0.017 * t;
        }
      } else {
        // Tuck back of jaw under skull cleanly
        z *= 1 - t * 0.36;
      }
    }

    // Subtle brow ridge & flattened eye sockets
    if (z < -0.09 && y > 0.015 && y < 0.075 && Math.abs(x) > 0.02 && Math.abs(x) < 0.085) {
      z += 0.015;
    } else if (z < -0.1 && y >= 0.075 && y < 0.11) {
      z -= 0.008;
    }

    // Subtle cheekbones
    if (z < -0.06 && y > -0.05 && y < 0.01 && Math.abs(x) > 0.055 && Math.abs(x) < 0.11) {
      x *= 1.065;
      z -= 0.007;
    }

    // Slightly flatter back skull base
    if (z > 0.09 && y < 0.02) {
      z *= 0.94;
    }

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createSculptedTorsoGeometry(): THREE.BufferGeometry {
  // High-segment athletic V-tapered ribcage/waist lathe scaled into anatomical elliptical cross-section
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.148, 0.0),
    new THREE.Vector2(0.155, 0.06),
    new THREE.Vector2(0.142, 0.16), // slim athletic waist
    new THREE.Vector2(0.168, 0.3),  // lower ribcage flare
    new THREE.Vector2(0.196, 0.44), // broad chest / lats
    new THREE.Vector2(0.19, 0.52),  // upper chest
    new THREE.Vector2(0.115, 0.57), // trapezius slope
    new THREE.Vector2(0.065, 0.59),
    new THREE.Vector2(0.0, 0.59),
  ];
  const geo = new THREE.LatheGeometry(pts, 24);
  geo.scale(1.18, 1.0, 0.72);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedLimbGeometry(topR: number, midR: number, botR: number, length: number): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(topR * 0.94, -0.02),
    new THREE.Vector2(topR, -length * 0.16),
    new THREE.Vector2(midR, -length * 0.44),
    new THREE.Vector2(botR * 1.06, -length * 0.78),
    new THREE.Vector2(botR, -length * 0.95),
    new THREE.Vector2(0.0, -length),
  ];
  const geo = new THREE.LatheGeometry(pts, 18);
  geo.computeVertexNormals();
  return geo;
}

export function buildRunnerRig(mats: MaterialLibrary, textures: TempleTextureSet): RunnerRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // Calibrated PBR character materials with tactile roughness contrast
  const skinMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xc99268,
      roughness: 0.56,
      metalness: 0.03,
    }),
  );
  const lipMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x9b5a4d,
      roughness: 0.45,
      metalness: 0.0,
    }),
  );
  const hairMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x2b1b12,
      roughness: 0.68,
      metalness: 0.05,
    }),
  );
  const scleraMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf4f2ee,
      roughness: 0.12,
      metalness: 0.0,
    }),
  );
  const irisMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x2c2017,
      roughness: 0.06,
      metalness: 0.15,
    }),
  );
  const tunicMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xcab897,
      bumpMap: textures.fabricBump,
      bumpScale: 0.02,
      roughness: 0.9,
      metalness: 0.02,
    }),
  );
  const vestMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x5d4029,
      bumpMap: textures.leatherBump,
      bumpScale: 0.025,
      roughness: 0.42,
      metalness: 0.12,
      envMapIntensity: 1.35,
    }),
  );
  const packMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x5d4029,
      bumpMap: textures.leatherBump,
      bumpScale: 0.03,
      roughness: 0.56,
      metalness: 0.06,
    }),
  );
  const bedrollMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x5c7349,
      bumpMap: textures.fabricBump,
      bumpScale: 0.022,
      roughness: 0.92,
      metalness: 0.0,
    }),
  );
  const pantMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3f4c3d,
      bumpMap: textures.fabricBump,
      bumpScale: 0.02,
      roughness: 0.86,
      metalness: 0.02,
    }),
  );
  const bootMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x2c1e15,
      bumpMap: textures.leatherBump,
      bumpScale: 0.024,
      roughness: 0.32,
      metalness: 0.2,
      envMapIntensity: 1.35,
    }),
  );
  const soleMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1a1715,
      roughness: 0.88,
      metalness: 0.04,
    }),
  );
  const scarfMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xc94228,
      bumpMap: textures.fabricBump,
      bumpScale: 0.02,
      roughness: 0.84,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
  );
  const hatMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x6b4728,
      bumpMap: textures.leatherBump,
      bumpScale: 0.022,
      roughness: 0.55,
      metalness: 0.08,
    }),
  );
  const bandMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe6b450,
      roughness: 0.26,
      metalness: 0.86,
    }),
  );

  // Pelvis / Hips group (pivot at center of hips y = 0.94)
  const hips = new THREE.Group();
  hips.position.set(0, 0.94, 0);
  body.add(hips);

  const pelvisMesh = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.145, 0.12, 8, 14)),
    pantMat,
  );
  pelvisMesh.rotation.z = Math.PI / 2;
  pelvisMesh.scale.set(1, 1.02, 0.85);
  pelvisMesh.position.set(0, -0.02, 0);
  pelvisMesh.castShadow = true;
  hips.add(pelvisMesh);

  // Heavy leather utility belt + beveled bronze buckle + hip pouch & canteen
  const belt = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.185, 0.19, 0.075, 18)),
    bootMat,
  );
  belt.scale.set(1.06, 1, 0.78);
  belt.position.set(0, 0.04, 0);
  hips.add(belt);

  const bucklePlate = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.1, 0.085, 0.032)),
    mats.bronze,
  );
  bucklePlate.position.set(0, 0.04, -0.15);
  hips.add(bucklePlate);

  const pouchGeo = track(new THREE.CapsuleGeometry(0.048, 0.06, 5, 10));
  const hipPouch = new THREE.Mesh(pouchGeo, packMat);
  hipPouch.position.set(0.205, -0.01, -0.02);
  hipPouch.rotation.z = 0.12;
  hips.add(hipPouch);

  const canteen = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.065, 0.065, 0.055, 12)),
    mats.bronze,
  );
  canteen.rotation.z = Math.PI / 2;
  canteen.position.set(-0.21, -0.015, 0.02);
  hips.add(canteen);

  // Torso group pivoted at lower waist above hips
  const torso = new THREE.Group();
  torso.position.set(0, 0.05, 0);
  hips.add(torso);

  const chestMesh = new THREE.Mesh(track(createSculptedTorsoGeometry()), tunicMat);
  chestMesh.castShadow = true;
  chestMesh.receiveShadow = true;
  torso.add(chestMesh);

  // Sculpted fitted leather vest overlaying mid/upper torso
  const vestPts = [
    new THREE.Vector2(0.0, 0.04),
    new THREE.Vector2(0.16, 0.04),
    new THREE.Vector2(0.152, 0.16),
    new THREE.Vector2(0.18, 0.31),
    new THREE.Vector2(0.202, 0.43),
    new THREE.Vector2(0.188, 0.49),
    new THREE.Vector2(0.145, 0.49),
    new THREE.Vector2(0.145, 0.04),
  ];
  const vestGeo = track(new THREE.LatheGeometry(vestPts, 18));
  vestGeo.scale(1.08, 1.0, 0.74);
  const vest = new THREE.Mesh(vestGeo, vestMat);
  vest.castShadow = true;
  torso.add(vest);

  // V-neck collar inset showing subtle skin at throat
  const collarV = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.075, 0.14, 10)),
    skinMat,
  );
  collarV.rotation.x = Math.PI;
  collarV.scale.set(1.0, 1.0, 0.42);
  collarV.position.set(0, 0.47, -0.128);
  torso.add(collarV);

  // Crossed diagonal leather expedition strap with brass chest clasp
  const strapGeo = track(new THREE.BoxGeometry(0.052, 0.52, 0.296));
  const strap = new THREE.Mesh(strapGeo, bootMat);
  strap.position.set(0, 0.285, -0.008);
  strap.rotation.z = -0.58;
  torso.add(strap);

  const clasp = new THREE.Mesh(track(new THREE.CylinderGeometry(0.032, 0.032, 0.025, 10)), mats.bronze);
  clasp.rotation.x = Math.PI / 2;
  clasp.position.set(-0.08, 0.38, -0.145);
  torso.add(clasp);

  // Accent woven waist sash (cleanly seated around waist above belt, zero vest clipping)
  const sash = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.194, 0.2, 0.068, 20)),
    scarfMat,
  );
  sash.scale.set(1.1, 1.0, 0.78);
  sash.position.set(0, 0.075, 0);
  torso.add(sash);

  // Rounded shoulder deltoid caps + bronze-riveted leather shoulder epaulettes
  const shoulderGeo = track(new THREE.SphereGeometry(0.082, 16, 14));
  const pauldronGeo = track(new THREE.SphereGeometry(0.086, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.48));
  const rivetGeo = track(new THREE.SphereGeometry(0.011, 8, 6));
  for (const s of [-1, 1]) {
    const sh = new THREE.Mesh(shoulderGeo, tunicMat);
    sh.position.set(s * 0.242, 0.455, 0);
    sh.scale.set(1.02, 0.96, 0.92);
    torso.add(sh);

    const pauldron = new THREE.Mesh(pauldronGeo, vestMat);
    pauldron.position.set(s * 0.242, 0.478, 0);
    pauldron.rotation.z = s * -0.42;
    pauldron.scale.set(1.06, 0.8, 1.02);
    torso.add(pauldron);

    const rivet = new THREE.Mesh(rivetGeo, mats.bronze);
    rivet.position.set(s * 0.274, 0.505, -0.042);
    torso.add(rivet);
  }

  // Hanging golden sunstone chest amulet (visible in close-up showcase!)
  const chestGem = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.024, 0)), bandMat);
  chestGem.position.set(0, 0.39, -0.155);
  chestGem.scale.set(0.85, 1.2, 0.55);
  torso.add(chestGem);

  // Expedition Leather Backpack (detailed rear silhouette visible throughout gameplay!)
  const packGroup = new THREE.Group();
  packGroup.position.set(0, 0.27, 0.18);
  torso.add(packGroup);

  const packBody = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.142, 0.19, 10, 18)),
    packMat,
  );
  packBody.scale.set(1.16, 1.0, 0.66);
  packBody.castShadow = true;
  packGroup.add(packBody);

  const packFlap = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.158, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52)),
    bootMat,
  );
  packFlap.scale.set(1.08, 0.64, 0.68);
  packFlap.position.set(0, 0.125, 0.01);
  packGroup.add(packFlap);

  // Mounted side brass explorer spyglass / lantern cylinder
  const spyglass = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.032, 0.026, 0.24, 12)),
    mats.bronze,
  );
  spyglass.position.set(0.182, 0.03, 0.025);
  spyglass.rotation.z = -0.12;
  packGroup.add(spyglass);

  const spyLens = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.025, 0.025, 0.016, 10)),
    mats.magnetGlow,
  );
  spyLens.position.set(0.196, 0.145, 0.025);
  spyLens.rotation.z = -0.12;
  packGroup.add(spyLens);

  // Left-side leather scroll / map tube with bronze end-cap
  const scrollTube = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.028, 0.028, 0.25, 10)),
    bedrollMat,
  );
  scrollTube.position.set(-0.182, 0.04, 0.025);
  scrollTube.rotation.z = 0.14;
  packGroup.add(scrollTube);

  const scrollCap = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.032, 0.032, 0.028, 10)),
    mats.bronze,
  );
  scrollCap.position.set(-0.198, 0.16, 0.025);
  scrollCap.rotation.z = 0.14;
  packGroup.add(scrollCap);

  // Brass pack buckles + coiled rope + glowing sky-blue trail charm on back
  for (const bx of [-0.085, 0.085]) {
    const bStrap = new THREE.Mesh(track(new THREE.BoxGeometry(0.032, 0.34, 0.03)), bootMat);
    bStrap.position.set(bx, 0.0, 0.09);
    packGroup.add(bStrap);
    const bBuckle = new THREE.Mesh(track(new THREE.BoxGeometry(0.046, 0.042, 0.036)), mats.bronze);
    bBuckle.position.set(bx, -0.02, 0.098);
    packGroup.add(bBuckle);
  }

  const ropeCoil = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.072, 0.02, 10, 22)),
    bedrollMat,
  );
  ropeCoil.position.set(0, -0.05, 0.108);
  packGroup.add(ropeCoil);

  const trailCharm = new THREE.Mesh(
    track(new THREE.OctahedronGeometry(0.032, 0)),
    mats.magnetGlow,
  );
  trailCharm.position.set(0, -0.05, 0.125);
  packGroup.add(trailCharm);

  // Bedroll strapped neatly above backpack with dual leather ties & bronze buckles
  const bedroll = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.068, 0.068, 0.39, 16)),
    bedrollMat,
  );
  bedroll.rotation.z = Math.PI / 2;
  bedroll.position.set(0, 0.245, 0.0);
  bedroll.castShadow = true;
  packGroup.add(bedroll);

  for (const tx of [-0.12, 0.12]) {
    const tie = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.071, 0.013, 8, 16)),
      bootMat,
    );
    tie.rotation.y = Math.PI / 2;
    tie.position.set(tx, 0.245, 0.0);
    packGroup.add(tie);
  }

  // Flowing neck scarf collar + multi-segment dynamic ribbon tails with gold trim stripe
  const neckScarf = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.115, 0.042, 12, 22)),
    scarfMat,
  );
  neckScarf.rotation.x = Math.PI / 2;
  neckScarf.scale.set(1.08, 0.92, 0.95);
  neckScarf.position.set(0, 0.565, 0.01);
  torso.add(neckScarf);

  const scarf1 = new THREE.Group();
  scarf1.position.set(0.06, 0.545, 0.12);
  torso.add(scarf1);
  const scarfSeg1 = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.112, 0.02, 0.33)),
    scarfMat,
  );
  scarfSeg1.position.set(0, 0, 0.165);
  scarf1.add(scarfSeg1);

  const scarf2 = new THREE.Group();
  scarf2.position.set(0, 0, 0.32);
  scarf1.add(scarf2);
  const scarfSeg2 = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.092, 0.016, 0.35)),
    scarfMat,
  );
  scarfSeg2.position.set(0, -0.01, 0.165);
  scarf2.add(scarfSeg2);

  const scarfGoldTrim = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.094, 0.018, 0.055)),
    bandMat,
  );
  scarfGoldTrim.position.set(0, -0.01, 0.31);
  scarf2.add(scarfGoldTrim);

  // Realistic Sculpted Neck & Head
  const neck = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.066, 0.078, 0.13, 14)),
    skinMat,
  );
  neck.position.set(0, 0.6, 0);
  torso.add(neck);

  const head = new THREE.Group();
  head.position.set(0, 0.66, -0.005);
  torso.add(head);

  const cranium = new THREE.Mesh(track(createSculptedHeadGeometry()), skinMat);
  cranium.position.set(0, 0.125, 0);
  cranium.castShadow = true;
  head.add(cranium);

  // Sculpted Ears
  const earGeo = track(new THREE.SphereGeometry(0.036, 10, 8));
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.scale.set(0.45, 1.15, 0.72);
    ear.position.set(s * 0.148, 0.125, 0.015);
    head.add(ear);
  }

  // Sculpted Nose bridge + tip
  const nose = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.025, 0.078, 8)),
    skinMat,
  );
  nose.rotation.x = -Math.PI * 0.32;
  nose.scale.set(0.85, 1.0, 0.9);
  nose.position.set(0, 0.105, -0.165);
  head.add(nose);

  // Expressive realistic eyes (recessed sclera + dark iris + upper eyelid + subtle catchlight)
  const scleraGeo = track(new THREE.SphereGeometry(0.025, 10, 8));
  const irisGeo = track(new THREE.SphereGeometry(0.0155, 10, 8));
  const lidGeo = track(new THREE.BoxGeometry(0.056, 0.012, 0.022));
  const glintGeo = track(new THREE.SphereGeometry(0.0045, 6, 6));
  const browGeo = track(new THREE.BoxGeometry(0.056, 0.013, 0.02));
  const glintMat = track(new THREE.MeshBasicMaterial({ color: 0xffffff }));

  for (const s of [-1, 1]) {
    const sclera = new THREE.Mesh(scleraGeo, scleraMat);
    sclera.scale.set(1.08, 0.72, 0.52);
    sclera.position.set(s * 0.055, 0.145, -0.136);
    head.add(sclera);

    const iris = new THREE.Mesh(irisGeo, irisMat);
    iris.scale.set(1.0, 0.95, 0.42);
    iris.position.set(s * 0.055, 0.144, -0.146);
    head.add(iris);

    // Sculpted upper eyelid gives confident, focused, heroic expression
    const upperLid = new THREE.Mesh(lidGeo, hairMat);
    upperLid.position.set(s * 0.055, 0.159, -0.145);
    upperLid.rotation.z = s * -0.08;
    upperLid.rotation.y = s * -0.2;
    head.add(upperLid);

    const glint = new THREE.Mesh(glintGeo, glintMat);
    glint.position.set(s * 0.055 + 0.005, 0.149, -0.153);
    head.add(glint);

    // Subtle secondary catchlight for lifelike eye sparkle in close-up showcase
    const glint2 = new THREE.Mesh(glintGeo, glintMat);
    glint2.scale.setScalar(0.55);
    glint2.position.set(s * 0.055 - 0.005, 0.139, -0.152);
    head.add(glint2);

    const brow = new THREE.Mesh(browGeo, hairMat);
    brow.position.set(s * 0.055, 0.184, -0.143);
    brow.rotation.z = s * -0.09;
    brow.rotation.y = s * -0.22;
    head.add(brow);
  }

  // Subtle sculpted warm mouth
  const lips = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.0075, 0.032, 6, 10)),
    lipMat,
  );
  lips.rotation.z = Math.PI / 2;
  lips.scale.set(1.0, 0.65, 0.55);
  lips.position.set(0, 0.052, -0.14);
  head.add(lips);

  // Base sculpted hair cap (raised cleanly above brow ridge) + layered swept temple side locks
  const hairCap = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.163, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.52)),
    hairMat,
  );
  hairCap.scale.set(1.02, 1.12, 1.06);
  hairCap.position.set(0, 0.165, 0.024);
  hairCap.rotation.x = 0.22;
  head.add(hairCap);

  const sideLockGeo = track(new THREE.CapsuleGeometry(0.024, 0.09, 6, 10));
  for (const s of [-1, 1]) {
    const lock = new THREE.Mesh(sideLockGeo, hairMat);
    lock.position.set(s * 0.136, 0.11, -0.035);
    lock.rotation.z = s * 0.12;
    lock.rotation.x = -0.15;
    head.add(lock);
  }

  // Hair dynamic tail / plume pivot (swings cleanly during run!)
  const hairTail = new THREE.Group();
  hairTail.position.set(0, 0.14, 0.165);
  head.add(hairTail);

  // 1) Aria: Curved Explorer Fedora + Flowing Braided Ponytail
  const fedoraGroup = new THREE.Group();
  const brimCurve = [
    new THREE.Vector2(0.135, 0.0),
    new THREE.Vector2(0.24, -0.012),
    new THREE.Vector2(0.32, 0.008),
    new THREE.Vector2(0.315, 0.022),
    new THREE.Vector2(0.14, 0.012),
  ];
  const brimGeo = track(new THREE.LatheGeometry(brimCurve, 26));
  const brim = new THREE.Mesh(brimGeo, hatMat);
  brim.scale.set(0.95, 1.0, 1.08);
  brim.position.set(0, 0.255, 0.005);
  brim.rotation.x = -0.08;
  brim.castShadow = true;

  const crown = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.128, 0.162, 0.155, 18)),
    hatMat,
  );
  crown.scale.set(0.95, 1.0, 1.08);
  crown.position.set(0, 0.33, 0.01);
  crown.rotation.x = -0.08;
  crown.castShadow = true;

  const hatBand = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.156, 0.164, 0.036, 18)),
    bandMat,
  );
  hatBand.scale.set(0.96, 1.0, 1.09);
  hatBand.position.set(0, 0.278, 0.006);
  hatBand.rotation.x = -0.08;

  const ariaBraid = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.042, 0.24, 6, 10)),
    hairMat,
  );
  ariaBraid.position.set(0, -0.1, 0.03);
  ariaBraid.rotation.x = 0.22;

  const ariaTie = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.044, 0.012, 6, 12)),
    scarfMat,
  );
  ariaTie.rotation.x = Math.PI / 2;
  ariaTie.position.set(0, -0.02, 0.01);
  ariaBraid.add(ariaTie);
  hairTail.add(ariaBraid);

  fedoraGroup.add(brim, crown, hatBand);
  head.add(fedoraGroup);

  // 2) Kael: Sun Guardian War Circlet + Bronze Crest + Sweeping Plume
  const crestGroup = new THREE.Group();
  const circlet = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.162, 0.024, 8, 22)),
    hatMat,
  );
  circlet.rotation.x = Math.PI / 2;
  circlet.scale.set(0.98, 1.08, 1.0);
  circlet.position.set(0, 0.24, 0.005);

  const sunSpike = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.055, 0.18, 4)),
    bandMat,
  );
  sunSpike.position.set(0, 0.34, -0.145);
  sunSpike.rotation.x = -0.15;

  const crestFin = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.045, 0.11, 0.26)),
    bandMat,
  );
  crestFin.position.set(0, 0.335, 0.04);

  const kaelPlume = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.085, 0.36, 10)),
    scarfMat,
  );
  kaelPlume.rotation.x = -2.15;
  kaelPlume.position.set(0, 0.19, 0.14);

  crestGroup.add(circlet, sunSpike, crestFin, kaelPlume);
  crestGroup.visible = false;
  head.add(crestGroup);

  // 3) Mina: Draped Curved Ranger Hood + Sleek Side Locks
  const hoodGroup = new THREE.Group();
  const hoodOuter = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.205, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.68)),
    hatMat,
  );
  hoodOuter.scale.set(1.0, 1.15, 1.14);
  hoodOuter.position.set(0, 0.165, 0.04);
  hoodOuter.rotation.x = 0.52;
  hoodOuter.castShadow = true;

  const hoodPoint = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.14, 0.26, 10)),
    hatMat,
  );
  hoodPoint.position.set(0, 0.24, 0.22);
  hoodPoint.rotation.x = 1.95;

  const hoodTrim = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.168, 0.022, 8, 22, Math.PI * 1.18)),
    bandMat,
  );
  hoodTrim.rotation.z = -Math.PI * 0.09;
  hoodTrim.position.set(0, 0.155, -0.1);

  hoodGroup.add(hoodOuter, hoodPoint, hoodTrim);
  hoodGroup.visible = false;
  head.add(hoodGroup);

  // 4) Orin: Multi-Layered Wrapped Desert Turban + Turquoise/Gold Medallion
  const turbanGroup = new THREE.Group();
  const wrapLow = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.16, 0.068, 10, 22)),
    hatMat,
  );
  wrapLow.rotation.x = Math.PI / 2 - 0.1;
  wrapLow.scale.set(1.02, 1.08, 1.0);
  wrapLow.position.set(0, 0.245, 0.01);

  const wrapTop = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.185, 18, 14)),
    hatMat,
  );
  wrapTop.scale.set(1.06, 0.72, 1.04);
  wrapTop.position.set(0, 0.295, 0.02);

  const medallion = new THREE.Mesh(
    track(new THREE.OctahedronGeometry(0.056, 0)),
    bandMat,
  );
  medallion.scale.set(0.8, 1.15, 0.55);
  medallion.position.set(0, 0.27, -0.2);

  turbanGroup.add(wrapLow, wrapTop, medallion);
  turbanGroup.visible = false;
  head.add(turbanGroup);

  // Articulated 2-Segment Arms (Shoulder -> Upper Arm -> Elbow -> Forearm -> Glove/Hand)
  const upperArmGeo = track(createSculptedLimbGeometry(0.068, 0.058, 0.05, 0.28));
  const forearmGeo = track(createSculptedLimbGeometry(0.052, 0.048, 0.038, 0.25));
  const sleeveCuffGeo = track(new THREE.TorusGeometry(0.059, 0.016, 8, 14));
  const bracerGeo = track(new THREE.CylinderGeometry(0.05, 0.044, 0.11, 12));
  const gloveGeo = track(new THREE.CapsuleGeometry(0.038, 0.035, 6, 10));
  const thumbGeo = track(new THREE.CapsuleGeometry(0.014, 0.026, 4, 8));

  const makeArm = (side: -1 | 1): { shoulder: THREE.Group; elbow: THREE.Group } => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.252, 0.455, 0);

    const upper = new THREE.Mesh(upperArmGeo, tunicMat);
    upper.castShadow = true;
    shoulder.add(upper);

    // Rolled linen sleeve cuff
    const cuff = new THREE.Mesh(sleeveCuffGeo, tunicMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(0, -0.22, 0);
    shoulder.add(cuff);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.27, 0);
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(forearmGeo, skinMat);
    forearm.castShadow = true;
    elbow.add(forearm);

    // Leather wrist bracer & accent band
    const bracer = new THREE.Mesh(bracerGeo, bootMat);
    bracer.position.set(0, -0.175, 0);
    elbow.add(bracer);

    const accentWrap = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.048, 0.011, 6, 12)),
      scarfMat,
    );
    accentWrap.rotation.x = Math.PI / 2;
    accentWrap.position.set(0, -0.125, 0);
    elbow.add(accentWrap);

    // Sculpted fingerless leather hand/fist with bronze knuckle guard
    const hand = new THREE.Mesh(gloveGeo, bootMat);
    hand.position.set(0, -0.27, -0.005);
    hand.scale.set(0.88, 1.0, 1.05);
    elbow.add(hand);

    const knuckle = new THREE.Mesh(track(new THREE.BoxGeometry(0.056, 0.018, 0.026)), mats.bronze);
    knuckle.position.set(0, -0.258, -0.038);
    elbow.add(knuckle);

    const thumb = new THREE.Mesh(thumbGeo, skinMat);
    thumb.position.set(-side * 0.032, -0.25, -0.025);
    thumb.rotation.x = 0.6;
    elbow.add(thumb);

    return { shoulder, elbow };
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  torso.add(leftArm.shoulder, rightArm.shoulder);

  // Articulated 2-Segment Legs (Hip -> Thigh -> Knee -> Calf/Shin -> Sculpted Laced Boot)
  const thighGeo = track(createSculptedLimbGeometry(0.1, 0.088, 0.072, 0.43));
  const shinGeo = track(createSculptedLimbGeometry(0.072, 0.078, 0.052, 0.39));
  const kneeGeo = track(new THREE.SphereGeometry(0.07, 12, 10));
  const bootShaftGeo = track(new THREE.CylinderGeometry(0.068, 0.058, 0.2, 14));
  const bootFootGeo = track(new THREE.CapsuleGeometry(0.056, 0.13, 6, 12));
  const bootSoleGeo = track(new THREE.BoxGeometry(0.125, 0.036, 0.255));

  const makeLeg = (side: -1 | 1): { hip: THREE.Group; knee: THREE.Group } => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.115, -0.03, 0);

    const thigh = new THREE.Mesh(thighGeo, pantMat);
    thigh.castShadow = true;
    hip.add(thigh);

    // Knee joint & leather knee guard
    const knee = new THREE.Group();
    knee.position.set(0, -0.42, 0);
    hip.add(knee);

    const kneeCap = new THREE.Mesh(kneeGeo, pantMat);
    knee.add(kneeCap);

    const kneePad = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.058, 10, 8)),
      vestMat,
    );
    kneePad.position.set(0, 0.0, -0.052);
    kneePad.scale.set(0.9, 0.92, 0.42);
    knee.add(kneePad);

    const shin = new THREE.Mesh(shinGeo, pantMat);
    shin.castShadow = true;
    knee.add(shin);

    // Rugged Expedition Boot
    const bootShaft = new THREE.Mesh(bootShaftGeo, bootMat);
    bootShaft.position.set(0, -0.32, 0);
    bootShaft.castShadow = true;
    knee.add(bootShaft);

    const bootCuff = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.068, 0.016, 6, 14)),
      vestMat,
    );
    bootCuff.rotation.x = Math.PI / 2;
    bootCuff.position.set(0, -0.225, 0);
    knee.add(bootCuff);

    const bootFoot = new THREE.Mesh(bootFootGeo, bootMat);
    bootFoot.rotation.x = Math.PI / 2;
    bootFoot.scale.set(1.06, 1.0, 0.88);
    bootFoot.position.set(0, -0.435, -0.055);
    bootFoot.castShadow = true;
    knee.add(bootFoot);

    const bootSole = new THREE.Mesh(bootSoleGeo, soleMat);
    bootSole.position.set(0, -0.47, -0.055);
    knee.add(bootSole);

    return { hip, knee };
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  hips.add(leftLeg.hip, rightLeg.hip);

  // Power-Up Auras (hidden until active)
  const shieldAura = new THREE.Mesh(
    track(new THREE.SphereGeometry(1.18, 20, 14)),
    track(
      new THREE.MeshBasicMaterial({
        color: 0x2de0ab,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      }),
    ),
  );
  shieldAura.position.set(0, 1.0, 0);
  shieldAura.visible = false;
  root.add(shieldAura);

  const magnetRing = new THREE.Mesh(
    track(new THREE.TorusGeometry(1.02, 0.045, 8, 24)),
    track(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      }),
    ),
  );
  magnetRing.rotation.x = Math.PI / 2;
  magnetRing.position.set(0, 0.9, 0);
  magnetRing.visible = false;
  root.add(magnetRing);

  const boostRing = new THREE.Mesh(
    track(new THREE.ConeGeometry(1.08, 2.2, 16, 1, true)),
    track(
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    ),
  );
  boostRing.rotation.x = -Math.PI / 2;
  boostRing.position.set(0, 1.0, 0.45);
  boostRing.visible = false;
  root.add(boostRing);

  // Dedicated grounded contact shadow disc (does NOT mutate shared obstacle shadow material)
  const shadowMat = mats.runnerShadow;
  const shadow = new THREE.Mesh(track(new THREE.PlaneGeometry(1.45, 1.45)), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, 0.03, 0);
  root.add(shadow);

  const applyAppearance = (preset: CharacterPreset, accentHex: string): void => {
    skinMat.color.setHex(preset.skin);
    tunicMat.color.setHex(preset.tunic);
    vestMat.color.setHex(preset.vest);
    packMat.color.setHex(preset.pack);
    bedrollMat.color.setHex(preset.bedroll);
    pantMat.color.setHex(preset.pants);
    bootMat.color.setHex(preset.boots);
    hatMat.color.setHex(preset.hat);
    bandMat.color.setHex(preset.hatBand);
    scarfMat.color.set(accentHex);

    // Character-specific natural hair color tint
    if (preset.id === 'aria') hairMat.color.setHex(0x3a2417);
    else if (preset.id === 'kael') hairMat.color.setHex(0x1b1512);
    else if (preset.id === 'mina') hairMat.color.setHex(0x171c22);
    else hairMat.color.setHex(0x281b14);
    lipMat.color.setHex(preset.skin).offsetHSL(0, 0.08, -0.14);

    fedoraGroup.visible = preset.headgear === 'fedora';
    crestGroup.visible = preset.headgear === 'crest';
    hoodGroup.visible = preset.headgear === 'hood';
    turbanGroup.visible = preset.headgear === 'turban';
    ariaBraid.visible = preset.headgear === 'fedora';
  };

  return {
    root,
    body,
    hips,
    torso,
    head,
    armL: leftArm.shoulder,
    forearmL: leftArm.elbow,
    armR: rightArm.shoulder,
    forearmR: rightArm.elbow,
    legL: leftLeg.hip,
    shinL: leftLeg.knee,
    legR: rightLeg.hip,
    shinR: rightLeg.knee,
    scarf1,
    scarf2,
    hairTail,
    shieldAura,
    magnetRing,
    boostRing,
    shadow,
    shadowMat,
    applyAppearance,
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}

function appendBrazier(
  bucket: Map<THREE.Material, THREE.BufferGeometry[]>,
  mats: MaterialLibrary,
  x: number,
  y: number,
  z: number,
): THREE.Sprite {
  const push = (mat: THREE.Material, geo: THREE.BufferGeometry, oy: number) => {
    _tmpObj.position.set(x, y + oy, z);
    _tmpObj.rotation.set(0, 0, 0);
    _tmpObj.scale.set(1, 1, 1);
    _tmpObj.updateMatrix();
    addTransformed(bucket, mat, geo, _tmpObj.matrix);
  };

  push(mats.wallDark, new THREE.BoxGeometry(0.65, 0.4, 0.65), 0.2);
  push(mats.bronze, new THREE.CylinderGeometry(0.18, 0.26, 0.75, 8), 0.72);
  push(mats.bronze, new THREE.CylinderGeometry(0.42, 0.2, 0.24, 10), 1.15);
  push(mats.hazard, new THREE.CylinderGeometry(0.32, 0.26, 0.08, 8), 1.24);

  // Share the single flameSprite material across ALL braziers (no redundant clones!)
  const flame = new THREE.Sprite(mats.flameSprite);
  flame.scale.set(0.95, 1.35, 1);
  flame.position.set(x, y + 1.65, z);
  return flame;
}

function jitterOrganicGeometry(
  geo: THREE.BufferGeometry,
  amount: number,
  seed: number,
): THREE.BufferGeometry {
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const hash = Math.sin(vx * 5.17 + vy * 3.89 + vz * 7.23 + seed * 11.41) * 43758.5453;
    const frac = hash - Math.floor(hash);
    const offset = 1 + (frac - 0.5) * 2 * amount;
    pos.setXYZ(i, vx * offset, vy * offset, vz * offset);
  }
  geo.computeVertexNormals();
  return geo;
}

function appendJungleTree(
  bucket: Map<THREE.Material, THREE.BufferGeometry[]>,
  mats: MaterialLibrary,
  x: number,
  y: number,
  z: number,
  rotY: number,
  scale: number,
  seed = 1,
): void {
  const parentMat = new THREE.Matrix4();
  _tmpObj.position.set(x, y, z);
  _tmpObj.rotation.set(0, rotY, 0);
  _tmpObj.scale.setScalar(scale);
  _tmpObj.updateMatrix();
  parentMat.copy(_tmpObj.matrix);

  const pushPart = (
    mat: THREE.Material,
    geo: THREE.BufferGeometry,
    px: number,
    py: number,
    pz: number,
    sx: number,
    sy: number,
    sz: number,
    rx = 0,
    rz = 0,
  ) => {
    _tmpObj.position.set(px, py, pz);
    _tmpObj.rotation.set(rx, 0, rz);
    _tmpObj.scale.set(sx, sy, sz);
    _tmpObj.updateMatrix();
    const combined = parentMat.clone().multiply(_tmpObj.matrix);
    addTransformed(bucket, mat, geo, combined);
  };

  // Multi-layered lush organic jungle tree with flared roots, forked limbs & jittered leafy canopy
  pushPart(mats.trunk, new THREE.CylinderGeometry(0.24, 0.62, 1.25, 7), 0, 0.6, 0, 1, 1, 1);
  pushPart(mats.trunk, new THREE.CylinderGeometry(0.22, 0.42, 4.5, 8), 0, 2.4, 0, 1, 1, 1);
  pushPart(mats.trunk, new THREE.CylinderGeometry(0.08, 0.17, 1.85, 6), 0.42, 3.85, 0.12, 1, 1, 1, 0.1, -0.58);
  pushPart(mats.trunk, new THREE.CylinderGeometry(0.07, 0.15, 1.65, 6), -0.38, 3.75, -0.15, 1, 1, 1, -0.14, 0.56);

  pushPart(
    mats.foliageDark,
    jitterOrganicGeometry(new THREE.DodecahedronGeometry(2.35, 1), 0.24, seed),
    0,
    4.8,
    0,
    1.34,
    0.62,
    1.3,
  );
  pushPart(
    mats.foliageLight,
    jitterOrganicGeometry(new THREE.DodecahedronGeometry(1.78, 1), 0.26, seed + 2.3),
    0.85,
    5.55,
    0.45,
    1.22,
    0.55,
    1.18,
  );
  pushPart(
    mats.foliageLight,
    jitterOrganicGeometry(new THREE.DodecahedronGeometry(1.56, 1), 0.26, seed + 5.7),
    -0.88,
    5.24,
    -0.48,
    1.16,
    0.54,
    1.12,
  );
  pushPart(
    mats.foliageLight,
    jitterOrganicGeometry(new THREE.DodecahedronGeometry(1.24, 1), 0.28, seed + 9.1),
    0.05,
    6.18,
    -0.15,
    1.1,
    0.48,
    1.05,
  );
  pushPart(
    mats.foliageDark,
    jitterOrganicGeometry(new THREE.DodecahedronGeometry(1.15, 1), 0.25, seed + 13.4),
    -0.95,
    4.45,
    0.72,
    1.15,
    0.46,
    1.08,
  );
}

export interface TrackChunk {
  group: THREE.Group;
  deck: THREE.Group;
  gapMarker: THREE.Group;
  flames: THREE.Sprite[];
  isGap: boolean;
  zStart: number;
}

export function buildTrackChunk(mats: MaterialLibrary, chunkIndex: number): TrackChunk {
  const group = new THREE.Group();
  const flames: THREE.Sprite[] = [];

  // 1) Deck bucket (hidden when chunk is a chasm gap)
  const deck = new THREE.Group();
  const deckBucket = new Map<THREE.Material, THREE.BufferGeometry[]>();

  _tmpObj.position.set(0, -0.6, -CHUNK_LENGTH / 2);
  _tmpObj.rotation.set(0, 0, 0);
  _tmpObj.scale.set(1, 1, 1);
  _tmpObj.updateMatrix();
  addTransformed(deckBucket, mats.road, new THREE.BoxGeometry(TRACK_WIDTH, 1.2, CHUNK_LENGTH), _tmpObj.matrix);

  for (const pz of [-CHUNK_LENGTH * 0.25, -CHUNK_LENGTH * 0.75]) {
    _tmpObj.position.set(0, -10.2, pz);
    _tmpObj.updateMatrix();
    addTransformed(deckBucket, mats.wallDark, new THREE.BoxGeometry(TRACK_WIDTH + 1.1, 18, 2.2), _tmpObj.matrix);
  }

  for (const [mat, list] of deckBucket.entries()) {
    const merged = safeMergeGeometries(list);
    list.forEach((g) => g.dispose());
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, mat);
    mesh.receiveShadow = mat === mats.road;
    deck.add(mesh);
  }
  group.add(deck);

  // 2) Gap marker bucket (shown only when chunk contains a bridge jump gap)
  const gapMarker = new THREE.Group();
  gapMarker.visible = false;
  const gapBucket = new Map<THREE.Material, THREE.BufferGeometry[]>();

  _tmpObj.rotation.set(0, 0, 0);
  _tmpObj.scale.set(1, 1, 1);
  _tmpObj.position.set(0, -0.6, -4.1);
  _tmpObj.updateMatrix();
  addTransformed(gapBucket, mats.road, new THREE.BoxGeometry(TRACK_WIDTH, 1.2, 8.2), _tmpObj.matrix);

  _tmpObj.position.set(0, -0.6, -CHUNK_LENGTH + 4.1);
  _tmpObj.updateMatrix();
  addTransformed(gapBucket, mats.road, new THREE.BoxGeometry(TRACK_WIDTH, 1.2, 8.2), _tmpObj.matrix);

  _tmpObj.position.set(0, 0.04, -7.85);
  _tmpObj.updateMatrix();
  addTransformed(gapBucket, mats.hazard, new THREE.BoxGeometry(TRACK_WIDTH, 0.16, 0.85), _tmpObj.matrix);

  _tmpObj.position.set(0, 0.04, -CHUNK_LENGTH + 7.85);
  _tmpObj.updateMatrix();
  addTransformed(gapBucket, mats.hazard, new THREE.BoxGeometry(TRACK_WIDTH, 0.16, 0.85), _tmpObj.matrix);

  _tmpObj.position.set(0, -1.6, -CHUNK_LENGTH / 2);
  _tmpObj.rotation.set(-Math.PI / 2, 0, 0);
  _tmpObj.updateMatrix();
  addTransformed(gapBucket, mats.chasmFog, new THREE.PlaneGeometry(TRACK_WIDTH + 1.4, 7.6), _tmpObj.matrix);

  for (const [mat, list] of gapBucket.entries()) {
    const merged = safeMergeGeometries(list);
    list.forEach((g) => g.dispose());
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, mat);
    mesh.receiveShadow = mat === mats.road;
    gapMarker.add(mesh);
  }
  group.add(gapMarker);

  // 3) Static framing bucket (curbs, posts, cliffs, trees, arch, obelisks, braziers)
  // Merged by material -> drops ~50 meshes/chunk down to ~8 draw calls/chunk!
  const staticBucket = new Map<THREE.Material, THREE.BufferGeometry[]>();

  for (const side of [-1, 1]) {
    const curbX = side * (TRACK_WIDTH / 2 + 0.45);
    _tmpObj.rotation.set(0, 0, 0);
    _tmpObj.scale.set(1, 1, 1);
    _tmpObj.position.set(curbX, 0.16, -CHUNK_LENGTH / 2);
    _tmpObj.updateMatrix();
    addTransformed(staticBucket, mats.wall, new THREE.BoxGeometry(0.95, 0.72, CHUNK_LENGTH), _tmpObj.matrix);

    for (let pz = -3; pz > -CHUNK_LENGTH; pz -= 6) {
      _tmpObj.position.set(curbX, 0.52, pz);
      _tmpObj.updateMatrix();
      addTransformed(staticBucket, mats.wallDark, new THREE.BoxGeometry(1.15, 1.35, 1.15), _tmpObj.matrix);

      if ((Math.abs(pz) + chunkIndex) % 12 === 3) {
        _tmpObj.position.set(curbX, 1.24, pz);
        _tmpObj.updateMatrix();
        addTransformed(staticBucket, mats.moss, new THREE.BoxGeometry(0.9, 0.18, 0.9), _tmpObj.matrix);
      }

      // Scattered weathered sandstone curb pebbles for lived-in archaeological detail
      if ((Math.abs(pz) + chunkIndex * 3) % 6 === 0) {
        const pebSeed = chunkIndex * 17 + Math.abs(pz) * 3 + side;
        _tmpObj.position.set(curbX - side * 0.62, 0.07, pz - 1.8);
        _tmpObj.rotation.set(0.2, pebSeed, 0.1);
        _tmpObj.scale.set(0.32, 0.16, 0.28);
        _tmpObj.updateMatrix();
        addTransformed(
          staticBucket,
          mats.wallDark,
          jitterOrganicGeometry(new THREE.DodecahedronGeometry(0.65, 0), 0.28, pebSeed),
          _tmpObj.matrix,
        );
      }
    }

    // Sun-glinting turquoise canyon river flowing alongside and beneath the temple causeway
    _tmpObj.position.set(side * (TRACK_WIDTH / 2 + 8.6), -4.55, -CHUNK_LENGTH / 2);
    _tmpObj.rotation.set(-Math.PI / 2, 0, 0);
    _tmpObj.scale.set(1, 1, 1);
    _tmpObj.updateMatrix();
    addTransformed(staticBucket, mats.water, new THREE.PlaneGeometry(18.5, CHUNK_LENGTH + 0.3), _tmpObj.matrix);

    // Low riverbank sandstone terrace framing the far shore of the oasis river
    _tmpObj.rotation.set(0, 0, 0);
    _tmpObj.position.set(side * (TRACK_WIDTH / 2 + 16.5), -4.1, -CHUNK_LENGTH / 2);
    _tmpObj.updateMatrix();
    addTransformed(staticBucket, mats.wallDark, new THREE.BoxGeometry(7.2, 2.2, CHUNK_LENGTH + 0.3), _tmpObj.matrix);

    // Canyon cliff ledges set back behind the oasis riverbank
    _tmpObj.position.set(side * (TRACK_WIDTH / 2 + 25.5), -9.6, -CHUNK_LENGTH / 2);
    _tmpObj.updateMatrix();
    addTransformed(staticBucket, mats.cliff, new THREE.BoxGeometry(20, 16, CHUNK_LENGTH + 0.4), _tmpObj.matrix);

    // Weathered half-submerged boulders seated firmly in the turquoise river
    for (let b = 0; b < 3; b++) {
      const bSeed = chunkIndex * 29 + b * 7 + (side > 0 ? 11 : 3);
      const bx = side * (TRACK_WIDTH / 2 + 3.4 + (b % 3) * 3.6 + ((chunkIndex + b) % 2) * 0.9);
      const bz = -3.5 - b * 8.2 - ((chunkIndex * 5) % 4);
      const bScale = 0.78 + ((bSeed * 13) % 8) * 0.13;
      _tmpObj.position.set(bx, -4.82 + bScale * 0.14, bz);
      _tmpObj.rotation.set(bSeed * 0.25, bSeed * 1.3, 0);
      _tmpObj.scale.set(1.25 * bScale, 0.88 * bScale, 1.05 * bScale);
      _tmpObj.updateMatrix();
      addTransformed(
        staticBucket,
        mats.wallDark,
        jitterOrganicGeometry(new THREE.DodecahedronGeometry(1.12, 1), 0.24, bSeed),
        _tmpObj.matrix,
      );
    }

    // Lush riverside mossy shrubs near inner sandbar rocks
    const bushSeed = chunkIndex * 19 + (side > 0 ? 4 : 9);
    _tmpObj.position.set(side * (TRACK_WIDTH / 2 + 2.35), -3.55, -8 - ((chunkIndex * 5) % 10));
    _tmpObj.rotation.set(0, bushSeed, 0);
    _tmpObj.scale.set(1.3, 0.65, 1.2);
    _tmpObj.updateMatrix();
    addTransformed(
      staticBucket,
      mats.foliageLight,
      jitterOrganicGeometry(new THREE.DodecahedronGeometry(1.3, 1), 0.28, bushSeed),
      _tmpObj.matrix,
    );

    // Flank jungle trees rooted along the far sandstone riverbank
    for (let t = 0; t < 2; t++) {
      const tx = side * (TRACK_WIDTH / 2 + 13.8 + ((chunkIndex + t * 3) % 3) * 1.7);
      const tz = -5 - t * 11.5 - ((chunkIndex * 3) % 4);
      const scale = 0.92 + ((chunkIndex * 7 + t * 13 + (side > 0 ? 5 : 0)) % 10) * 0.06;
      appendJungleTree(
        staticBucket,
        mats,
        tx,
        -3.2,
        tz,
        (chunkIndex + t) * 1.4,
        scale,
        chunkIndex * 11 + t * 5 + side,
      );
    }
  }

  // Grand carved archway + bronze braziers on every other chunk
  if (chunkIndex % 2 === 0) {
    const archZ = -CHUNK_LENGTH * 0.5;
    for (const side of [-1, 1]) {
      const colX = side * (TRACK_WIDTH / 2 + 0.95);
      _tmpObj.rotation.set(0, 0, 0);
      _tmpObj.scale.set(1, 1, 1);
      _tmpObj.position.set(colX, 4.3, archZ);
      _tmpObj.updateMatrix();
      addTransformed(staticBucket, mats.wall, new THREE.BoxGeometry(1.5, 8.6, 1.5), _tmpObj.matrix);

      _tmpObj.position.set(colX, 0.45, archZ);
      _tmpObj.updateMatrix();
      addTransformed(staticBucket, mats.wallDark, new THREE.BoxGeometry(1.9, 0.9, 1.9), _tmpObj.matrix);

      const flame = appendBrazier(staticBucket, mats, side * (TRACK_WIDTH / 2 + 0.45), 1.15, archZ + 3.2);
      group.add(flame);
      flames.push(flame);
    }

    _tmpObj.rotation.set(0, 0, 0);
    _tmpObj.scale.set(1, 1, 1);
    _tmpObj.position.set(0, 8.6, archZ);
    _tmpObj.updateMatrix();
    addTransformed(staticBucket, mats.wall, new THREE.BoxGeometry(TRACK_WIDTH + 4.2, 1.35, 1.9), _tmpObj.matrix);

    _tmpObj.position.set(0, 9.45, archZ);
    _tmpObj.updateMatrix();
    addTransformed(staticBucket, mats.wallDark, new THREE.BoxGeometry(TRACK_WIDTH + 5.0, 0.48, 2.35), _tmpObj.matrix);

    _tmpObj.position.set(0, 8.6, archZ + 1.0);
    _tmpObj.rotation.set(Math.PI / 2, 0, 0);
    _tmpObj.updateMatrix();
    addTransformed(staticBucket, mats.bronze, new THREE.CylinderGeometry(0.68, 0.68, 0.25, 12), _tmpObj.matrix);

    _tmpObj.rotation.set(0, 0, 0);
    for (let v = -2; v <= 2; v++) {
      if (v === 0) continue;
      const vineH = 1.1 + ((Math.abs(v) * 7 + chunkIndex) % 3) * 0.48;
      _tmpObj.position.set(v * 2.05, 7.95 - vineH / 2, archZ + 0.72);
      _tmpObj.updateMatrix();
      addTransformed(staticBucket, mats.moss, new THREE.CylinderGeometry(0.05, 0.03, vineH, 5), _tmpObj.matrix);
    }
  } else {
    for (const side of [-1, 1]) {
      const obX = side * (TRACK_WIDTH / 2 + 3.5);
      _tmpObj.rotation.set(0, 0, 0);
      _tmpObj.scale.set(1, 1, 1);
      _tmpObj.position.set(obX, 1.2, -CHUNK_LENGTH * 0.5);
      _tmpObj.updateMatrix();
      addTransformed(staticBucket, mats.wallDark, new THREE.BoxGeometry(1.4, 5.2, 1.4), _tmpObj.matrix);

      _tmpObj.position.set(obX, 4.45, -CHUNK_LENGTH * 0.5);
      _tmpObj.rotation.set(0, Math.PI / 4, 0);
      _tmpObj.updateMatrix();
      addTransformed(staticBucket, mats.bronze, new THREE.ConeGeometry(1.0, 1.35, 4), _tmpObj.matrix);
    }
  }

  for (const [mat, list] of staticBucket.entries()) {
    const merged = safeMergeGeometries(list);
    list.forEach((g) => g.dispose());
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, mat);
    // Keep shadow reception on sandstone surfaces; skip heavy static shadow casting for faster FPS
    mesh.receiveShadow = mat === mats.wall || mat === mats.wallDark;
    mesh.castShadow = false;
    group.add(mesh);
  }

  return { group, deck, gapMarker, flames, isGap: false, zStart: 0 };
}

export function buildSkyAndBackdrop(textures: TempleTextureSet, mats: MaterialLibrary): THREE.Group {
  const backdrop = new THREE.Group();

  const skyGeo = new THREE.SphereGeometry(240, 24, 16);
  const skyMat = new THREE.MeshBasicMaterial({
    map: textures.skyGradient,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  backdrop.add(new THREE.Mesh(skyGeo, skyMat));

  // Luminous soft atmospheric sun corona offset upper-left so title stays razor-crisp
  const sunGlow = new THREE.Sprite(mats.sunCoronaSprite);
  sunGlow.position.set(-44, 48, -195);
  sunGlow.scale.set(76, 76, 1);
  backdrop.add(sunGlow);

  // Merge distant stepped temple pyramid & stratified canyon mesas -> 3 draw calls total!
  const bucket = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const tiers = 5;
  for (let i = 0; i < tiers; i++) {
    const w = 52 - i * 8.5;
    const h = 7.2;
    _tmpObj.position.set(0, -14 + i * h + h / 2, -165);
    _tmpObj.rotation.set(0, 0, 0);
    _tmpObj.scale.set(1, 1, 1);
    _tmpObj.updateMatrix();
    addTransformed(bucket, mats.wallDark, new THREE.BoxGeometry(w, h, w * 0.72), _tmpObj.matrix);
  }
  _tmpObj.position.set(0, -14 + tiers * 7.2 + 4, -165);
  _tmpObj.updateMatrix();
  addTransformed(bucket, mats.wall, new THREE.BoxGeometry(10, 8, 9), _tmpObj.matrix);

  // Layered desert sandstone canyon mesas (realistic stepped geological plateaus + capstone crowns)
  for (const side of [-1, 1]) {
    const mesaConfigs = [
      { x: side * 78, y: -12, z: -145, rt: 22, rb: 38, h: 48 },
      { x: side * 98, y: -12, z: -118, rt: 16, rb: 32, h: 36 },
      { x: side * 56, y: -14, z: -128, rt: 12, rb: 26, h: 28 },
    ];
    for (let mi = 0; mi < mesaConfigs.length; mi++) {
      const m = mesaConfigs[mi];
      _tmpObj.position.set(m.x, m.y + m.h / 2, m.z);
      _tmpObj.rotation.set(0, side * 0.45, 0);
      _tmpObj.scale.set(1.25, 1, 0.88);
      _tmpObj.updateMatrix();
      addTransformed(
        bucket,
        mats.cliff,
        jitterOrganicGeometry(new THREE.CylinderGeometry(m.rt, m.rb, m.h, 12, 3), 0.11, side * 17 + mi * 5),
        _tmpObj.matrix,
      );

      // Stepped sunlit eroded capstone rim for crisp geological realism
      _tmpObj.position.set(m.x, m.y + m.h + 1.8, m.z);
      _tmpObj.scale.set(1.18, 1, 0.84);
      _tmpObj.updateMatrix();
      addTransformed(
        bucket,
        mats.wall,
        jitterOrganicGeometry(new THREE.CylinderGeometry(m.rt * 0.92, m.rt * 1.04, 3.6, 12), 0.08, side * 23 + mi * 7),
        _tmpObj.matrix,
      );
    }

    // Lush multi-tiered organic canyon grove silhouettes flanking base of cliffs
    _tmpObj.position.set(side * 58, -10, -96);
    _tmpObj.rotation.set(0, side * 0.6, 0);
    _tmpObj.scale.set(1.3, 0.58, 1.1);
    _tmpObj.updateMatrix();
    addTransformed(
      bucket,
      mats.foliageDark,
      jitterOrganicGeometry(new THREE.DodecahedronGeometry(22, 1), 0.22, side > 0 ? 3 : 7),
      _tmpObj.matrix,
    );

    _tmpObj.position.set(side * 48, -8, -112);
    _tmpObj.scale.set(1.15, 0.52, 1.0);
    _tmpObj.updateMatrix();
    addTransformed(
      bucket,
      mats.foliageLight,
      jitterOrganicGeometry(new THREE.DodecahedronGeometry(16, 1), 0.24, side > 0 ? 15 : 21),
      _tmpObj.matrix,
    );
  }

  // Far jagged mountain peaks fading naturally into sunlit blue aerial perspective
  const peaks = [
    { x: -135, r: 44, h: 68, z: -206 },
    { x: -82, r: 38, h: 54, z: -214 },
    { x: -34, r: 34, h: 42, z: -218 },
    { x: 42, r: 36, h: 48, z: -216 },
    { x: 94, r: 46, h: 64, z: -210 },
    { x: 146, r: 42, h: 72, z: -202 },
  ];
  for (let i = 0; i < peaks.length; i++) {
    const pk = peaks[i];
    _tmpObj.position.set(pk.x, -14 + pk.h / 2, pk.z);
    _tmpObj.rotation.set(0, i * 0.85, 0);
    _tmpObj.scale.set(1.35, 1, 0.72);
    _tmpObj.updateMatrix();
    addTransformed(
      bucket,
      mats.mountain,
      jitterOrganicGeometry(new THREE.ConeGeometry(pk.r, pk.h, 7), 0.16, 30 + i * 7),
      _tmpObj.matrix,
    );
  }

  for (const [mat, list] of bucket.entries()) {
    const merged = safeMergeGeometries(list);
    list.forEach((g) => g.dispose());
    if (!merged) continue;
    backdrop.add(new THREE.Mesh(merged, mat));
  }

  // Airy layered translucent backlit cumulus cloud sprites framing the rich sky-blue canvas
  const cloudSprites: THREE.Sprite[] = [];
  const cloudConfigs = [
    { x: -86, y: 44, z: -156, sx: 64, sy: 24 },
    { x: -34, y: 62, z: -176, sx: 68, sy: 24 },
    { x: 54, y: 52, z: -165, sx: 66, sy: 25 },
    { x: 96, y: 38, z: -146, sx: 54, sy: 22 },
    { x: -116, y: 34, z: -140, sx: 52, sy: 20 },
    { x: 18, y: 64, z: -188, sx: 70, sy: 24 },
    { x: 118, y: 56, z: -172, sx: 58, sy: 22 },
  ];
  for (const cl of cloudConfigs) {
    const sprite = new THREE.Sprite(mats.cloudSpriteMat);
    sprite.position.set(cl.x, cl.y, cl.z);
    sprite.scale.set(cl.sx, cl.sy, 1);
    backdrop.add(sprite);
    cloudSprites.push(sprite);
  }

  // Subtle diagonal volumetric sunlit god-ray shafts slanting from the sun corona
  const godRays: THREE.Mesh[] = [];
  const rayGeo = new THREE.PlaneGeometry(22, 130);
  const rayConfigs = [
    { x: -28, y: 20, z: -102, rotZ: -0.44, sx: 1.0, sy: 1.0 },
    { x: -6, y: 26, z: -110, rotZ: -0.4, sx: 0.9, sy: 1.08 },
    { x: 18, y: 24, z: -118, rotZ: -0.36, sx: 1.05, sy: 1.0 },
    { x: -50, y: 18, z: -94, rotZ: -0.48, sx: 0.85, sy: 0.94 },
  ];
  for (const rc of rayConfigs) {
    const ray = new THREE.Mesh(rayGeo, mats.godRayMat);
    ray.position.set(rc.x, rc.y, rc.z);
    ray.rotation.z = rc.rotZ;
    ray.scale.set(rc.sx, rc.sy, 1);
    backdrop.add(ray);
    godRays.push(ray);
  }

  // Subtle soaring canyon bird silhouettes gliding high in the warm sunlit breeze
  const birds: THREE.Group[] = [];
  const birdMat = new THREE.MeshBasicMaterial({
    color: 0x263848,
    side: THREE.DoubleSide,
    fog: false,
  });
  const wingGeo = new THREE.PlaneGeometry(1.15, 0.28);
  const birdSeeds = [
    { x: -24, y: 28, z: -88, speed: 0.9, phase: 0.4, scale: 1.0 },
    { x: -18, y: 31, z: -96, speed: 1.05, phase: 1.9, scale: 0.88 },
    { x: 26, y: 26, z: -104, speed: 0.82, phase: 3.1, scale: 1.1 },
    { x: 10, y: 34, z: -116, speed: 0.95, phase: 4.5, scale: 0.82 },
    { x: -6, y: 24, z: -80, speed: 1.12, phase: 2.2, scale: 0.92 },
  ];
  for (const bs of birdSeeds) {
    const bird = new THREE.Group();
    const leftWing = new THREE.Mesh(wingGeo, birdMat);
    leftWing.position.set(-0.52, 0, 0);
    leftWing.rotation.z = 0.24;
    const rightWing = new THREE.Mesh(wingGeo, birdMat);
    rightWing.position.set(0.52, 0, 0);
    rightWing.rotation.z = -0.24;
    bird.add(leftWing, rightWing);
    bird.position.set(bs.x, bs.y, bs.z);
    bird.scale.setScalar(bs.scale);
    bird.userData = {
      baseX: bs.x,
      baseY: bs.y,
      baseZ: bs.z,
      speed: bs.speed,
      phase: bs.phase,
      leftWing,
      rightWing,
    };
    backdrop.add(bird);
    birds.push(bird);
  }

  backdrop.userData.godRays = godRays;
  backdrop.userData.birds = birds;
  backdrop.userData.clouds = cloudSprites;

  return backdrop;
}

export type ObstacleKind = 'lowBarrier' | 'highBeam' | 'tallPillar' | 'spikeGate';

export interface ObstacleEntity {
  kind: ObstacleKind;
  mesh: THREE.Group;
  lane: number;
  width: number;
  halfDepth: number;
  minY: number;
  maxY: number;
  z: number;
  active: boolean;
  passed: boolean;
  nearMissed: boolean;
}

export function buildObstacleMesh(
  kind: ObstacleKind,
  mats: MaterialLibrary,
  geos: SharedEntityGeometries,
): THREE.Group {
  const g = new THREE.Group();

  if (kind === 'lowBarrier') {
    const wall = new THREE.Mesh(geos.lowBarrierWall, mats.wall);
    wall.castShadow = true;
    wall.receiveShadow = true;
    g.add(wall);
    g.add(new THREE.Mesh(geos.lowBarrierHazard, mats.hazard));
    g.add(new THREE.Mesh(geos.lowBarrierBronze, mats.bronze));
  } else if (kind === 'highBeam') {
    const posts = new THREE.Mesh(geos.highBeamDark, mats.wallDark);
    posts.castShadow = true;
    g.add(posts);
    const beam = new THREE.Mesh(geos.highBeamWood, mats.wood);
    beam.castShadow = true;
    g.add(beam);
    g.add(new THREE.Mesh(geos.highBeamHazard, mats.hazard));
    g.add(new THREE.Mesh(geos.highBeamMoss, mats.moss));
    g.add(new THREE.Mesh(geos.highBeamGuide, mats.shadowDisc));
  } else if (kind === 'tallPillar') {
    const dark = new THREE.Mesh(geos.pillarDark, mats.wallDark);
    dark.castShadow = true;
    g.add(dark);
    const shaft = new THREE.Mesh(geos.pillarWall, mats.wall);
    shaft.castShadow = true;
    g.add(shaft);
    g.add(new THREE.Mesh(geos.pillarHazard, mats.hazard));
    g.add(new THREE.Mesh(geos.pillarBronze, mats.bronze));
    g.add(new THREE.Mesh(geos.pillarMoss, mats.moss));
  } else if (kind === 'spikeGate') {
    const wood = new THREE.Mesh(geos.spikeWood, mats.wood);
    wood.castShadow = true;
    g.add(wood);
    const spikes = new THREE.Mesh(geos.spikeIron, mats.iron);
    spikes.castShadow = true;
    g.add(spikes);
    g.add(new THREE.Mesh(geos.spikeHazard, mats.hazard));
  }

  return g;
}

export function buildCoinMesh(mats: MaterialLibrary, geos: SharedEntityGeometries): THREE.Mesh {
  return new THREE.Mesh(geos.coin, mats.goldCoin);
}

export function buildPowerUpMesh(
  type: PowerUpType,
  mats: MaterialLibrary,
  geos: SharedEntityGeometries,
): THREE.Group {
  const g = new THREE.Group();
  const mat =
    type === 'shield'
      ? mats.jadeGem
      : type === 'magnet'
        ? mats.magnetGlow
        : type === 'speed'
          ? mats.speedGlow
          : mats.doubleGlow;

  g.add(new THREE.Mesh(geos.powerUpRing, mats.bronze));
  const coreGeo =
    type === 'shield'
      ? geos.shieldGem
      : type === 'magnet'
        ? geos.magnetArc
        : type === 'speed'
          ? geos.speedBolt
          : geos.doubleStar;
  g.add(new THREE.Mesh(coreGeo, mat));
  const haloMat =
    type === 'shield'
      ? mats.powerUpHaloShield
      : type === 'magnet'
        ? mats.powerUpHaloMagnet
        : type === 'speed'
          ? mats.powerUpHaloSpeed
          : mats.powerUpHaloDouble;
  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(2.05, 2.05, 1);
  g.add(halo);
  return g;
}

export function laneToX(lane: number): number {
  return lane * LANE_WIDTH;
}
