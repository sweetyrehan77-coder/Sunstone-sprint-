import * as THREE from 'three';

export interface TempleTextureSet {
  roadAlbedo: THREE.CanvasTexture;
  roadBump: THREE.CanvasTexture;
  roadNormal: THREE.CanvasTexture;
  roadRoughness: THREE.CanvasTexture;
  wallAlbedo: THREE.CanvasTexture;
  wallBump: THREE.CanvasTexture;
  wallNormal: THREE.CanvasTexture;
  woodAlbedo: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  woodNormal: THREE.CanvasTexture;
  hazardAlbedo: THREE.CanvasTexture;
  shadowDisc: THREE.CanvasTexture;
  glowSprite: THREE.CanvasTexture;
  skyGradient: THREE.CanvasTexture;
  sunCorona: THREE.CanvasTexture;
  cloudSprite: THREE.CanvasTexture;
  godRay: THREE.CanvasTexture;
  waterNormal: THREE.CanvasTexture;
  cliffAlbedo: THREE.CanvasTexture;
  cliffBump: THREE.CanvasTexture;
  cliffNormal: THREE.CanvasTexture;
  fabricBump: THREE.CanvasTexture;
  leatherBump: THREE.CanvasTexture;
  coinBump: THREE.CanvasTexture;
  dispose: () => void;
}

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function configureTexture(
  tex: THREE.CanvasTexture,
  anisotropy: number,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function heightCanvasToNormalTexture(
  heightCanvas: HTMLCanvasElement,
  anisotropy: number,
  strength = 2.6,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d')!;
  const src = srcCtx.getImageData(0, 0, w, h).data;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const outCtx = outCanvas.getContext('2d')!;
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x: number, y: number): number => {
    const cx = (x + w) % w;
    const cy = (y + h) % h;
    return src[(cy * w + cx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const u = sample(x, y - 1);
      const d = sample(x, y + 1);
      const dx = (l - r) * strength;
      const dy = (u - d) * strength;
      const dz = 1;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);
      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((dx * invLen * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  outCtx.putImageData(outImg, 0, 0);
  return configureTexture(new THREE.CanvasTexture(outCanvas), anisotropy, false, repeatX, repeatY);
}

function createRoadTextures(anisotropy: number): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const size = 1024;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  const rand = seededRandom(4219);

  // Base mortar color
  ctx.fillStyle = '#4e3e2f';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#252525';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#e0e0e0';
  rCtx.fillRect(0, 0, size, size);

  // Three-lane stone paving grid
  const rows = 8;
  const rowH = size / rows;
  const cols = 6;
  const colW = size / cols;

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : colW * 0.5;
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset;
      const y = r * rowH;
      const pad = 4;

      const shade = Math.floor((rand() - 0.5) * 26);
      const red = Math.min(255, Math.max(0, 186 + shade));
      const green = Math.min(255, Math.max(0, 152 + Math.floor(shade * 0.85)));
      const blue = Math.min(255, Math.max(0, 112 + Math.floor(shade * 0.65)));

      ctx.fillStyle = `rgb(${red},${green},${blue})`;
      ctx.fillRect(x + pad, y + pad, colW - pad * 2, rowH - pad * 2);

      // Subtle beveled light edge
      ctx.fillStyle = 'rgba(255, 232, 194, 0.14)';
      ctx.fillRect(x + pad, y + pad, colW - pad * 2, 4);
      ctx.fillStyle = 'rgba(42, 28, 18, 0.22)';
      ctx.fillRect(x + pad, y + rowH - pad - 4, colW - pad * 2, 4);

      const bumpVal = 175 + Math.floor((rand() - 0.5) * 40);
      bCtx.fillStyle = `rgb(${bumpVal},${bumpVal},${bumpVal})`;
      bCtx.fillRect(x + pad, y + pad, colW - pad * 2, rowH - pad * 2);

      const roughVal = 170 + Math.floor((rand() - 0.5) * 45);
      rCtx.fillStyle = `rgb(${roughVal},${roughVal},${roughVal})`;
      rCtx.fillRect(x + pad, y + pad, colW - pad * 2, rowH - pad * 2);

      // Occasional stone chips / speckle
      for (let k = 0; k < 18; k++) {
        const sx = x + pad + rand() * (colW - pad * 2);
        const sy = y + pad + rand() * (rowH - pad * 2);
        const sr = 1 + rand() * 3.5;
        ctx.fillStyle = rand() > 0.5 ? 'rgba(65, 48, 34, 0.15)' : 'rgba(244, 224, 184, 0.14)';
        ctx.fillRect(sx, sy, sr, sr);
        bCtx.fillStyle = rand() > 0.5 ? 'rgba(90,90,90,0.35)' : 'rgba(235,235,235,0.28)';
        bCtx.fillRect(sx, sy, sr, sr);
      }
    }
  }

  // Carved darker lane divider tracks so the 3 lanes read cleanly at high speed
  const dividerXs = [size * 0.348, size * 0.652];
  for (const dx of dividerXs) {
    ctx.fillStyle = 'rgba(64, 46, 29, 0.58)';
    ctx.fillRect(dx - 8, 0, 16, size);
    ctx.fillStyle = 'rgba(218, 178, 108, 0.52)';
    ctx.fillRect(dx - 2, 0, 4, size);

    bCtx.fillStyle = '#404040';
    bCtx.fillRect(dx - 8, 0, 16, size);
    rCtx.fillStyle = '#909090';
    rCtx.fillRect(dx - 4, 0, 8, size);
  }

  // Subtle carved border moss along outer edges
  const edgeW = 36;
  const leftGrad = ctx.createLinearGradient(0, 0, edgeW, 0);
  leftGrad.addColorStop(0, 'rgba(48, 76, 38, 0.72)');
  leftGrad.addColorStop(1, 'rgba(48, 76, 38, 0)');
  ctx.fillStyle = leftGrad;
  ctx.fillRect(0, 0, edgeW, size);

  const rightGrad = ctx.createLinearGradient(size, 0, size - edgeW, 0);
  rightGrad.addColorStop(0, 'rgba(48, 76, 38, 0.72)');
  rightGrad.addColorStop(1, 'rgba(48, 76, 38, 0)');
  ctx.fillStyle = rightGrad;
  ctx.fillRect(size - edgeW, 0, edgeW, size);

  // Subtle inlaid brass sunstone medallions in center lane for rich sunlit depth
  ctx.strokeStyle = 'rgba(222, 182, 92, 0.36)';
  ctx.lineWidth = 6;
  for (let i = 0; i < 2; i++) {
    const cy = 256 + i * 512;
    ctx.beginPath();
    ctx.moveTo(size * 0.5 - 48, cy + 32);
    ctx.lineTo(size * 0.5, cy - 26);
    ctx.lineTo(size * 0.5 + 48, cy + 32);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(246, 214, 128, 0.22)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(size * 0.5, cy + 12, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(222, 182, 92, 0.36)';
    ctx.lineWidth = 6;
  }

  return {
    albedo: configureTexture(new THREE.CanvasTexture(albedoCanvas), anisotropy, true, 1, 2.4),
    bump: configureTexture(new THREE.CanvasTexture(bumpCanvas), anisotropy, false, 1, 2.4),
    normal: heightCanvasToNormalTexture(bumpCanvas, anisotropy, 3.2, 1, 2.4),
    roughness: configureTexture(new THREE.CanvasTexture(roughCanvas), anisotropy, false, 1, 2.4),
  };
}

function createWallTextures(anisotropy: number): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
} {
  const size = 512;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const rand = seededRandom(8871);

  ctx.fillStyle = '#47392b';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#242424';
  bCtx.fillRect(0, 0, size, size);

  const rows = 4;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 3;
    const colW = size / cols;
    const offset = r % 2 === 0 ? 0 : colW * 0.5;
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset;
      const y = r * rowH;
      const pad = 3;
      const v = Math.floor((rand() - 0.5) * 28);
      ctx.fillStyle = `rgb(${156 + v},${128 + Math.floor(v * 0.85)},${92 + Math.floor(v * 0.65)})`;
      ctx.fillRect(x + pad, y + pad, colW - pad * 2, rowH - pad * 2);

      const bv = 175 + Math.floor((rand() - 0.5) * 35);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x + pad, y + pad, colW - pad * 2, rowH - pad * 2);
    }
  }

  // Carved horizontal temple frieze band
  ctx.fillStyle = 'rgba(72, 50, 32, 0.55)';
  ctx.fillRect(0, size * 0.42, size, 36);
  ctx.strokeStyle = 'rgba(214, 174, 108, 0.42)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const gx = i * 32 + 6;
    ctx.strokeRect(gx, size * 0.42 + 8, 20, 20);
  }
  bCtx.fillStyle = '#555555';
  bCtx.fillRect(0, size * 0.42, size, 36);
  bCtx.strokeStyle = '#ececec';
  bCtx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const gx = i * 32 + 6;
    bCtx.strokeRect(gx, size * 0.42 + 8, 20, 20);
  }

  // Moss patches creeping from the top and bottom
  for (let m = 0; m < 28; m++) {
    const mx = rand() * size;
    const my = rand() > 0.5 ? rand() * 44 : size - rand() * 44;
    const mr = 6 + rand() * 14;
    ctx.fillStyle = `rgba(${46 + Math.floor(rand() * 26)}, ${82 + Math.floor(rand() * 34)}, ${40 + Math.floor(rand() * 16)}, 0.48)`;
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
  }

  return {
    albedo: configureTexture(new THREE.CanvasTexture(albedoCanvas), anisotropy, true, 1, 1),
    bump: configureTexture(new THREE.CanvasTexture(bumpCanvas), anisotropy, false, 1, 1),
    normal: heightCanvasToNormalTexture(bumpCanvas, anisotropy, 3.4, 1, 1),
  };
}

function createWoodTextures(anisotropy: number): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
} {
  const size = 512;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const rand = seededRandom(1337);

  ctx.fillStyle = '#5c3c24';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 3) {
    const tone = Math.floor((rand() - 0.5) * 32);
    ctx.fillStyle = `rgb(${94 + tone}, ${62 + Math.floor(tone * 0.7)}, ${38 + Math.floor(tone * 0.5)})`;
    ctx.fillRect(0, y, size, 3 + (rand() > 0.7 ? 2 : 0));

    const bt = 115 + Math.floor((rand() - 0.5) * 80);
    bCtx.fillStyle = `rgb(${bt},${bt},${bt})`;
    bCtx.fillRect(0, y, size, 2);
  }

  return {
    albedo: configureTexture(new THREE.CanvasTexture(albedoCanvas), anisotropy, true, 1, 1),
    bump: configureTexture(new THREE.CanvasTexture(bumpCanvas), anisotropy, false, 1, 1),
    normal: heightCanvasToNormalTexture(bumpCanvas, anisotropy, 2.5, 1, 1),
  };
}

function createHazardTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Terracotta sandstone base with crisp carved crimson/gold warning chevron band
  ctx.fillStyle = '#8d4329';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = '#f2b84b';
  for (let x = -size; x < size * 2; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 28, 0);
    ctx.lineTo(x + 28 - size * 0.5, size);
    ctx.lineTo(x - size * 0.5, size);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle carved horizontal grime border
  ctx.fillStyle = 'rgba(42, 22, 12, 0.45)';
  ctx.fillRect(0, 0, size, 22);
  ctx.fillRect(0, size - 22, size, 22);

  return configureTexture(new THREE.CanvasTexture(canvas), anisotropy, true, 2, 1);
}

function createShadowDiscTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(20, 12, 6, 0.65)');
  grad.addColorStop(0.55, 'rgba(20, 12, 6, 0.30)');
  grad.addColorStop(1, 'rgba(20, 12, 6, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createGlowSpriteTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 244, 196, 1)');
  grad.addColorStop(0.35, 'rgba(255, 168, 56, 0.72)');
  grad.addColorStop(0.7, 'rgba(232, 82, 26, 0.22)');
  grad.addColorStop(1, 'rgba(232, 82, 26, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSkyGradientTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(5519);

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#0a4da6'); // Rich cerulean zenith
  grad.addColorStop(0.24, '#1b77d9'); // Vivid sky blue upper sky
  grad.addColorStop(0.41, '#48a4f2'); // Crisp bright sky blue mid sky
  grad.addColorStop(0.51, '#84ccf8'); // Airy horizon sky blue
  grad.addColorStop(0.58, '#c9e8ff'); // Soft sunlit pale blue horizon haze
  grad.addColorStop(0.69, '#9fd0f0'); // Cool atmospheric valley mist
  grad.addColorStop(1.0, '#4f7a9e'); // Distant canyon atmospheric shadow

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Soft sunlit white cumulus & high wispy cirrus clouds across upper/mid sky
  for (let i = 0; i < 64; i++) {
    const cx = rand() * w;
    const cy = h * (0.14 + rand() * 0.35);
    const rx = 38 + rand() * 124;
    const ry = 8 + rand() * 28;
    const nearHorizon = (cy / h - 0.14) / 0.35;

    // Subtle cool sky-blue cloud underside shadow for realistic volume
    const underGrad = ctx.createRadialGradient(cx, cy + ry * 0.36, 2, cx, cy + ry * 0.36, rx * 0.94);
    underGrad.addColorStop(0, `rgba(112, 168, 222, ${0.22 + nearHorizon * 0.08})`);
    underGrad.addColorStop(1, 'rgba(112, 168, 222, 0)');
    ctx.save();
    ctx.translate(cx, cy + ry * 0.36);
    ctx.scale(1, (ry * 0.82) / rx);
    ctx.fillStyle = underGrad;
    ctx.beginPath();
    ctx.arc(0, 0, rx * 0.94, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Crisp sunlit white cloud puff
    const cloudGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, rx);
    cloudGrad.addColorStop(0, `rgba(255, 255, 255, ${0.46 + (1 - nearHorizon) * 0.18})`);
    cloudGrad.addColorStop(0.52, `rgba(232, 246, 255, ${0.25 + nearHorizon * 0.08})`);
    cloudGrad.addColorStop(1, 'rgba(220, 242, 255, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = cloudGrad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Luminous atmospheric scattering band along the horizon
  const hazeGrad = ctx.createLinearGradient(0, h * 0.45, 0, h * 0.62);
  hazeGrad.addColorStop(0, 'rgba(228, 246, 255, 0)');
  hazeGrad.addColorStop(0.5, 'rgba(235, 249, 255, 0.36)');
  hazeGrad.addColorStop(1, 'rgba(165, 214, 248, 0)');
  ctx.fillStyle = hazeGrad;
  ctx.fillRect(0, h * 0.45, w, h * 0.17);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createSunCoronaTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;

  const grad = ctx.createRadialGradient(half, half, 4, half, half, half);
  grad.addColorStop(0.0, 'rgba(255, 255, 252, 1)');
  grad.addColorStop(0.16, 'rgba(255, 248, 224, 0.88)');
  grad.addColorStop(0.36, 'rgba(195, 232, 255, 0.36)');
  grad.addColorStop(0.68, 'rgba(130, 202, 255, 0.1)');
  grad.addColorStop(1.0, 'rgba(130, 202, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createCliffTextures(anisotropy: number): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
} {
  const size = 512;
  const aCanvas = document.createElement('canvas');
  aCanvas.width = size;
  aCanvas.height = size;
  const ctx = aCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;
  const rand = seededRandom(6123);

  ctx.fillStyle = '#9c6842';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#7c7c7c';
  bCtx.fillRect(0, 0, size, size);

  // Rich geological terracotta & ochre sedimentary sandstone strata
  for (let y = 0; y < size; ) {
    const bandH = 8 + Math.floor(rand() * 26);
    const shift = Math.floor((rand() - 0.5) * 52);
    const warm = rand() > 0.65 ? 24 : 0;
    const r = Math.min(255, Math.max(0, 152 + shift + warm));
    const g = Math.min(255, Math.max(0, 98 + Math.floor(shift * 0.72) + Math.floor(warm * 0.4)));
    const b = Math.min(255, Math.max(0, 62 + Math.floor(shift * 0.55)));
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(0, y, size, bandH);

    // Dark recessed overhang crevice between sedimentary layers
    ctx.fillStyle = 'rgba(42, 22, 10, 0.38)';
    ctx.fillRect(0, y + bandH - 3, size, 3);
    ctx.fillStyle = 'rgba(244, 206, 154, 0.16)';
    ctx.fillRect(0, y, size, 2);

    const bv = Math.min(255, Math.max(0, 128 + shift * 1.7));
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(0, y, size, bandH);
    bCtx.fillStyle = '#242424';
    bCtx.fillRect(0, y + bandH - 3, size, 3);
    y += bandH;
  }

  // Dramatic vertical erosion fissures & desert varnish streaks
  for (let i = 0; i < 120; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const h = 16 + rand() * 58;
    ctx.fillStyle = rand() > 0.38 ? 'rgba(48, 28, 16, 0.25)' : 'rgba(218, 168, 112, 0.18)';
    ctx.fillRect(x, y, 2 + rand() * 4, h);
    bCtx.fillStyle = 'rgba(34, 34, 34, 0.42)';
    bCtx.fillRect(x, y, 2 + rand() * 2, h);
  }

  return {
    albedo: configureTexture(new THREE.CanvasTexture(aCanvas), anisotropy, true, 2, 1.5),
    bump: configureTexture(new THREE.CanvasTexture(bCanvas), anisotropy, false, 2, 1.5),
    normal: heightCanvasToNormalTexture(bCanvas, anisotropy, 3.6, 2, 1.5),
  };
}

function createFabricBumpTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(7731);

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  // Subtle cross-hatch linen weave
  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) {
      const warp = ((x + y) & 2) === 0 ? 18 : -16;
      const noise = Math.floor((rand() - 0.5) * 20);
      const v = Math.min(255, Math.max(0, 128 + warp + noise));
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }

  return configureTexture(new THREE.CanvasTexture(canvas), anisotropy, false, 3, 3);
}

function createLeatherBumpTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(9923);

  ctx.fillStyle = '#6c6c6c';
  ctx.fillRect(0, 0, size, size);

  // Fine pebbled grain + light worn creases
  for (let i = 0; i < 420; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const r = 1.2 + rand() * 2.6;
    const v = 135 + Math.floor(rand() * 75);
    ctx.fillStyle = `rgba(${v},${v},${v},0.42)`;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(40,40,40,0.35)';
  ctx.lineWidth = 1;
  for (let c = 0; c < 18; c++) {
    const sx = rand() * size;
    const sy = rand() * size;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + (rand() - 0.5) * 28, sy + (rand() - 0.5) * 22);
    ctx.stroke();
  }

  return configureTexture(new THREE.CanvasTexture(canvas), anisotropy, false, 2, 2);
}

function createCoinBumpTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;

  ctx.fillStyle = '#7a7a7a';
  ctx.fillRect(0, 0, size, size);

  // Raised concentric milled rim
  ctx.strokeStyle = '#f2f2f2';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.arc(half, half, half * 0.78, 0, Math.PI * 2);
  ctx.stroke();

  // Inner beaded relief ring
  ctx.fillStyle = '#dcdcdc';
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(half + Math.cos(a) * half * 0.64, half + Math.sin(a) * half * 0.64, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Carved sunstone star emblem
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r = i % 2 === 0 ? half * 0.44 : half * 0.2;
    const px = half + Math.cos(a) * r;
    const py = half + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  return configureTexture(new THREE.CanvasTexture(canvas), anisotropy, false, 1, 1);
}

function createCloudSpriteTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(3187);

  // Soft cool blue shaded cloud base
  for (let i = 0; i < 16; i++) {
    const cx = 46 + rand() * (w - 92);
    const cy = h * (0.58 + rand() * 0.16);
    const rx = 24 + rand() * 36;
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, rx);
    g.addColorStop(0, 'rgba(176, 212, 240, 0.38)');
    g.addColorStop(1, 'rgba(176, 212, 240, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, rx, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sunlit fluffy white cumulus billowing puffs
  for (let i = 0; i < 22; i++) {
    const t = i / 21;
    const cx = 40 + t * (w - 80) + (rand() - 0.5) * 26;
    const arch = Math.sin(t * Math.PI);
    const cy = h * (0.56 - arch * 0.22 + (rand() - 0.5) * 0.12);
    const rx = 22 + arch * 26 + rand() * 14;
    const g = ctx.createRadialGradient(cx, cy - rx * 0.18, 2, cx, cy, rx);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.62)');
    g.addColorStop(0.5, 'rgba(240, 249, 255, 0.32)');
    g.addColorStop(1, 'rgba(232, 246, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, rx, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createGodRayTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const horiz = ctx.createLinearGradient(0, 0, w, 0);
  horiz.addColorStop(0, 'rgba(255, 250, 224, 0)');
  horiz.addColorStop(0.45, 'rgba(255, 250, 228, 0.32)');
  horiz.addColorStop(0.55, 'rgba(255, 252, 236, 0.38)');
  horiz.addColorStop(1, 'rgba(255, 250, 224, 0)');
  ctx.fillStyle = horiz;
  ctx.fillRect(0, 0, w, h);

  // Fade top & bottom smoothly
  ctx.globalCompositeOperation = 'destination-in';
  const vert = ctx.createLinearGradient(0, 0, 0, h);
  vert.addColorStop(0, 'rgba(255,255,255,0)');
  vert.addColorStop(0.18, 'rgba(255,255,255,0.95)');
  vert.addColorStop(0.65, 'rgba(255,255,255,0.38)');
  vert.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = vert;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createWaterNormalTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const hCanvas = document.createElement('canvas');
  hCanvas.width = size;
  hCanvas.height = size;
  const ctx = hCanvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      const wave =
        Math.sin(u * 4 + Math.cos(v * 3)) * 0.35 +
        Math.sin(v * 6 - u * 2) * 0.3 +
        Math.cos(u * 8 + v * 5) * 0.2;
      const val = Math.max(0, Math.min(255, Math.round(128 + wave * 90)));
      const idx = (y * size + x) * 4;
      d[idx] = val;
      d[idx + 1] = val;
      d[idx + 2] = val;
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return heightCanvasToNormalTexture(hCanvas, anisotropy, 2.2, 2, 3);
}

export function createTempleTextures(anisotropy: number): TempleTextureSet {
  const safeAniso = Math.max(1, anisotropy);
  const road = createRoadTextures(safeAniso);
  const wall = createWallTextures(safeAniso);
  const wood = createWoodTextures(safeAniso);
  const cliff = createCliffTextures(safeAniso);
  const hazardAlbedo = createHazardTexture(safeAniso);
  const shadowDisc = createShadowDiscTexture();
  const glowSprite = createGlowSpriteTexture();
  const skyGradient = createSkyGradientTexture();
  const sunCorona = createSunCoronaTexture();
  const cloudSprite = createCloudSpriteTexture();
  const godRay = createGodRayTexture();
  const waterNormal = createWaterNormalTexture(safeAniso);
  const fabricBump = createFabricBumpTexture(safeAniso);
  const leatherBump = createLeatherBumpTexture(safeAniso);
  const coinBump = createCoinBumpTexture(safeAniso);

  return {
    roadAlbedo: road.albedo,
    roadBump: road.bump,
    roadNormal: road.normal,
    roadRoughness: road.roughness,
    wallAlbedo: wall.albedo,
    wallBump: wall.bump,
    wallNormal: wall.normal,
    woodAlbedo: wood.albedo,
    woodBump: wood.bump,
    woodNormal: wood.normal,
    hazardAlbedo,
    shadowDisc,
    glowSprite,
    skyGradient,
    sunCorona,
    cloudSprite,
    godRay,
    waterNormal,
    cliffAlbedo: cliff.albedo,
    cliffBump: cliff.bump,
    cliffNormal: cliff.normal,
    fabricBump,
    leatherBump,
    coinBump,
    dispose() {
      road.albedo.dispose();
      road.bump.dispose();
      road.normal.dispose();
      road.roughness.dispose();
      wall.albedo.dispose();
      wall.bump.dispose();
      wall.normal.dispose();
      wood.albedo.dispose();
      wood.bump.dispose();
      wood.normal.dispose();
      cliff.albedo.dispose();
      cliff.bump.dispose();
      cliff.normal.dispose();
      hazardAlbedo.dispose();
      shadowDisc.dispose();
      glowSprite.dispose();
      skyGradient.dispose();
      sunCorona.dispose();
      cloudSprite.dispose();
      godRay.dispose();
      waterNormal.dispose();
      fabricBump.dispose();
      leatherBump.dispose();
      coinBump.dispose();
    },
  };
}
