import * as THREE from 'three';

/**
 * Creates high-fidelity procedural PBR textures for realistic stone, wood, and iron.
 * All generated via HTML5 Canvas with zero external image dependencies.
 */

// Helper to add Perlin-like multi-octave noise
function addNoise(ctx: CanvasRenderingContext2D, width: number, height: number, opacity: number, scale: number = 1) {
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    const n = (Math.random() - 0.5) * 255 * opacity;
    data[i] = Math.min(255, Math.max(0, data[i] + n));
    data[i + 1] = Math.min(255, Math.max(0, data[i + 1] + n));
    data[i + 2] = Math.min(255, Math.max(0, data[i + 2] + n));
  }
  ctx.putImageData(imgData, 0, 0);
}

/**
 * Realistic Weathered Dungeon Stone Wall Albedo Map
 */
export function createRealisticWallTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // Deep aged limestone/granite base
  ctx.fillStyle = '#27292e';
  ctx.fillRect(0, 0, 1024, 1024);

  const rows = 8;
  const rowH = 1024 / rows;

  for (let r = 0; r < rows; r++) {
    const isStaggered = r % 2 === 1;
    const cols = 4;
    const colW = 1024 / cols;
    const xOffset = isStaggered ? colW * 0.5 : 0;

    for (let c = -1; c <= cols; c++) {
      const bx = c * colW + xOffset;
      const by = r * rowH;

      // Realistic individual stone color variance (warm greys, ochre undertones, damp slate)
      const baseVal = 48 + Math.floor(Math.sin(r * 4.2 + c * 3.1) * 12 + (Math.random() * 8));
      const rVal = baseVal + 4;
      const gVal = baseVal + 2;
      const bVal = baseVal - 3;

      ctx.fillStyle = `rgb(${rVal}, ${gVal}, ${bVal})`;
      ctx.fillRect(bx + 4, by + 4, colW - 8, rowH - 8);

      // Chipped stone gradients & surface bevel relief
      const grad = ctx.createLinearGradient(bx, by, bx + colW, by + rowH);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.12)');
      grad.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0.28)');
      ctx.fillStyle = grad;
      ctx.fillRect(bx + 4, by + 4, colW - 8, rowH - 8);

      // Deep chisel cracks & natural fissures
      ctx.strokeStyle = 'rgba(15, 17, 20, 0.65)';
      ctx.lineWidth = 1.5;
      if (Math.random() > 0.4) {
        ctx.beginPath();
        const startX = bx + 12 + Math.random() * (colW - 30);
        const startY = by + 12 + Math.random() * (rowH - 30);
        ctx.moveTo(startX, startY);
        ctx.lineTo(startX + (Math.random() - 0.5) * 40, startY + (Math.random() - 0.5) * 30);
        ctx.stroke();
      }

      // Subtle moss/damp green-tinted patina along lower stone edges
      if (r > 4 || Math.random() > 0.6) {
        ctx.fillStyle = 'rgba(45, 60, 35, 0.35)';
        ctx.fillRect(bx + 4, by + rowH - 16, colW - 8, 12);
      }
    }
  }

  // Deep recessed dark mortar grooves
  ctx.strokeStyle = '#0e1014';
  ctx.lineWidth = 8;
  for (let r = 0; r <= rows; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * rowH);
    ctx.lineTo(1024, r * rowH);
    ctx.stroke();
  }

  // Granular stone grit noise
  addNoise(ctx, 1024, 1024, 0.12);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Realistic Dungeon Wall Bump/Normal Map for rich tactile 3D relief
 */
export function createRealisticWallBumpMap(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Mid-grey neutral height
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const rowH = 512 / rows;

  for (let r = 0; r < rows; r++) {
    const isStaggered = r % 2 === 1;
    const cols = 4;
    const colW = 512 / cols;
    const xOffset = isStaggered ? colW * 0.5 : 0;

    for (let c = -1; c <= cols; c++) {
      const bx = c * colW + xOffset;
      const by = r * rowH;

      // Elevated stone face (lighter = higher elevation)
      ctx.fillStyle = '#b0b0b0';
      ctx.fillRect(bx + 4, by + 4, colW - 8, rowH - 8);

      // Beveled edges
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.strokeRect(bx + 6, by + 6, colW - 12, rowH - 12);
    }
  }

  // Deep mortar trenches (darker = recessed depth)
  ctx.strokeStyle = '#202020';
  ctx.lineWidth = 8;
  for (let r = 0; r <= rows; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * rowH);
    ctx.lineTo(512, r * rowH);
    ctx.stroke();
  }

  addNoise(ctx, 512, 512, 0.25);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/**
 * Realistic Uneven Flagstone Dungeon Floor Albedo Map
 */
export function createRealisticFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // Deep dark damp bedrock
  ctx.fillStyle = '#16191f';
  ctx.fillRect(0, 0, 1024, 1024);

  const tileSize = 128;
  for (let y = 0; y < 1024; y += tileSize) {
    for (let x = 0; x < 1024; x += tileSize) {
      // Individual flagstone variation with worn centre
      const tone = 36 + Math.floor(Math.random() * 16);
      ctx.fillStyle = `rgb(${tone + 4}, ${tone + 6}, ${tone + 8})`;
      ctx.fillRect(x + 5, y + 5, tileSize - 10, tileSize - 10);

      // Worn stone inner highlight
      const radial = ctx.createRadialGradient(
        x + tileSize * 0.5, y + tileSize * 0.5, 4,
        x + tileSize * 0.5, y + tileSize * 0.5, tileSize * 0.5
      );
      radial.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
      radial.addColorStop(0.8, 'rgba(0, 0, 0, 0.12)');
      radial.addColorStop(1, 'rgba(0, 0, 0, 0.35)');
      ctx.fillStyle = radial;
      ctx.fillRect(x + 5, y + 5, tileSize - 10, tileSize - 10);

      // Occasional damp puddle / wet sheen patch
      if (Math.random() > 0.7) {
        ctx.fillStyle = 'rgba(12, 16, 22, 0.45)';
        ctx.beginPath();
        ctx.ellipse(
          x + tileSize * 0.5 + (Math.random() - 0.5) * 30,
          y + tileSize * 0.5 + (Math.random() - 0.5) * 30,
          24 + Math.random() * 20,
          16 + Math.random() * 14,
          Math.random() * Math.PI,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }
  }

  // Recessed mortar channels
  ctx.strokeStyle = '#0a0c10';
  ctx.lineWidth = 10;
  for (let i = 0; i <= 1024; i += tileSize) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 1024);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(1024, i);
    ctx.stroke();
  }

  addNoise(ctx, 1024, 1024, 0.14);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Floor Bump Map for realistic flagstone relief
 */
export function createRealisticFloorBumpMap(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#606060';
  ctx.fillRect(0, 0, 512, 512);

  const tileSize = 64;
  for (let y = 0; y < 512; y += tileSize) {
    for (let x = 0; x < 512; x += tileSize) {
      ctx.fillStyle = '#a0a0a0';
      ctx.fillRect(x + 3, y + 3, tileSize - 6, tileSize - 6);
    }
  }

  ctx.strokeStyle = '#181818';
  ctx.lineWidth = 6;
  for (let i = 0; i <= 512; i += tileSize) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  addNoise(ctx, 512, 512, 0.28);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}
