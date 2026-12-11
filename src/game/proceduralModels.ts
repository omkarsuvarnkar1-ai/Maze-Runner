import * as THREE from 'three';
import { FruitItem, PowerUpType } from './types';

/**
 * Procedural Cartoon Textures
 */
export function createFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // 1. Vibrant lush cartoon meadow base
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(0, 0, 512, 512);

  // Soft grass color blotches
  for (let i = 0; i < 40; i++) {
    const gx = Math.random() * 512;
    const gy = Math.random() * 512;
    const gr = 25 + Math.random() * 45;
    const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
    grad.addColorStop(0, Math.random() > 0.5 ? 'rgba(74, 222, 128, 0.45)' : 'rgba(22, 163, 74, 0.4)');
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Rounded cartoon stone pavers running down the center
  const tileSize = 64;
  for (let y = 0; y < 512; y += tileSize) {
    for (let x = 0; x < 512; x += tileSize) {
      // Rounded stepping paver
      const px = x + 6;
      const py = y + 6;
      const pw = tileSize - 12;
      const ph = tileSize - 12;
      const r = 10;

      // Soft shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.beginPath();
      ctx.roundRect(px + 2, py + 3, pw, ph, r);
      ctx.fill();

      // Warm sandstone paver
      const tone = 230 + Math.floor(Math.sin(x * y) * 15);
      ctx.fillStyle = `rgb(${tone}, ${tone - 12}, ${tone - 35})`;
      ctx.beginPath();
      ctx.roundRect(px, py, pw, ph, r);
      ctx.fill();

      // Specular cartoon top highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.beginPath();
      ctx.roundRect(px + 3, py + 3, pw - 6, 8, [6, 6, 2, 2]);
      ctx.fill();

      // Tiny playful flower or clover in grass corners
      if ((x + y) % 128 === 0) {
        ctx.fillStyle = '#fef08a'; // Daisy center
        ctx.beginPath();
        ctx.arc(x + 2, y + 2, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff'; // Petals
        for (let a = 0; a < Math.PI * 2; a += Math.PI / 3) {
          ctx.beginPath();
          ctx.arc(x + 2 + Math.cos(a) * 4, y + 2 + Math.sin(a) * 4, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createWallTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // 1. Warm honey-gold sandstone cartoon wall base
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 0, 512, 512);

  const rows = 6;
  const rowHeight = 512 / rows;

  for (let r = 0; r < rows; r++) {
    const cols = 3;
    const colWidth = 512 / cols;
    const isStaggered = r % 2 === 1;
    const offsetX = isStaggered ? colWidth / 2 : 0;

    for (let c = -1; c <= cols; c++) {
      const bx = c * colWidth + offsetX + 4;
      const by = r * rowHeight + 4;
      const bw = colWidth - 8;
      const bh = rowHeight - 8;
      const radius = 12;

      // Deep groove shadow
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.roundRect(bx + 2, by + 3, bw, bh, radius);
      ctx.fill();

      // Rounded sunny brick
      const bColor = r % 2 === 0 ? '#fbbf24' : '#fde047';
      ctx.fillStyle = bColor;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, radius);
      ctx.fill();

      // Soft top bevel highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.roundRect(bx + 4, by + 3, bw - 8, bh * 0.35, [8, 8, 4, 4]);
      ctx.fill();

      // Climbing cartoon ivy leaf decal
      if ((r + c) % 3 === 0) {
        ctx.fillStyle = '#16a34a';
        ctx.beginPath();
        ctx.arc(bx + bw - 10, by + bh - 10, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.arc(bx + bw - 12, by + bh - 12, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Top wooden coping runner
  ctx.fillStyle = '#854d0e';
  ctx.fillRect(0, 0, 512, 16);
  ctx.fillStyle = '#a16207';
  ctx.fillRect(0, 2, 512, 10);
  ctx.fillStyle = '#ca8a04';
  ctx.fillRect(0, 2, 512, 3);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Cartoon Hero Runner ("Dash"):
 * Articulated cartoon proportions with big expressive eyes,
 * hoodie, white runner gloves, baseball cap, and chunky sneakers.
 */
export interface RunnerEntity {
  group: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  animTime: number;
}

export function createRunnerModel(): RunnerEntity {
  const group = new THREE.Group();

  // Vibrant cartoon materials with smooth specular sheen
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xffd5b8, // warm healthy cartoon skin
    roughness: 0.45,
    metalness: 0.05,
  });

  const hoodieMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4, // bright electric cyan
    roughness: 0.35,
    metalness: 0.1,
  });

  const shortsMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a8a, // deep royal navy
    roughness: 0.4,
  });

  const capMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e, // vibrant cherry coral
    roughness: 0.3,
  });

  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x78350f, // warm chestnut brown
    roughness: 0.5,
  });

  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0xe11d48, // cherry red sneakers
    roughness: 0.25,
  });

  const whiteTrimMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.2,
  });

  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const irisMat = new THREE.MeshBasicMaterial({ color: 0x0284c7 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

  // 1. Torso Group (Hoodie with sports stripe)
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 0.82;

  const torsoGeo = new THREE.CylinderGeometry(0.24, 0.2, 0.48, 16);
  const torsoMesh = new THREE.Mesh(torsoGeo, hoodieMat);
  torsoMesh.castShadow = true;
  torsoGroup.add(torsoMesh);

  // Front zipper/star emblem
  const starEmblem = new THREE.Mesh(new THREE.CircleGeometry(0.08, 5), whiteTrimMat);
  starEmblem.position.set(0, 0.06, 0.24);
  torsoGroup.add(starEmblem);

  // White waist ribbing
  const ribGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.08, 16);
  const ribMesh = new THREE.Mesh(ribGeo, whiteTrimMat);
  ribMesh.position.y = -0.22;
  torsoGroup.add(ribMesh);

  group.add(torsoGroup);

  // 2. Head Group (Natural facial proportions with detailed 3D features)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.28, 0);

  // Main cranium with natural proportions (balanced cranium with tapered lower face)
  const headGeo = new THREE.SphereGeometry(0.235, 24, 22);
  headGeo.scale(0.96, 1.02, 0.98);
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Soft rounded chin and jawline for appealing facial structure
  const chinGeo = new THREE.SphereGeometry(0.095, 16, 14);
  chinGeo.scale(0.95, 0.82, 0.9);
  const chinMesh = new THREE.Mesh(chinGeo, skinMat);
  chinMesh.position.set(0, -0.145, 0.115);
  chinMesh.castShadow = true;
  headGroup.add(chinMesh);

  // Cheeks: Warm, subtle rosy blush that gives natural appeal and friendly youthfulness
  const blushMat = new THREE.MeshStandardMaterial({
    color: 0xf87171,
    roughness: 0.65,
    metalness: 0.0,
    transparent: true,
    opacity: 0.35,
  });
  const cheekGeo = new THREE.SphereGeometry(0.065, 14, 12);
  cheekGeo.scale(1.1, 0.8, 0.5);

  const leftCheek = new THREE.Mesh(cheekGeo, blushMat);
  leftCheek.position.set(-0.118, -0.025, 0.185);
  leftCheek.rotation.y = -0.3;
  leftCheek.rotation.z = -0.15;
  headGroup.add(leftCheek);

  const rightCheek = new THREE.Mesh(cheekGeo, blushMat);
  rightCheek.position.set(0.118, -0.025, 0.185);
  rightCheek.rotation.y = 0.3;
  rightCheek.rotation.z = 0.15;
  headGroup.add(rightCheek);

  // Left & Right Ears (Anatomical cartoon ears with outer helix and inner recess)
  const skinShadeMat = new THREE.MeshStandardMaterial({
    color: 0xf5b896,
    roughness: 0.55,
  });
  const makeEar = (xSign: number) => {
    const earGroup = new THREE.Group();
    earGroup.position.set(0.232 * xSign, 0.015, -0.02);
    earGroup.rotation.y = 0.22 * xSign;
    earGroup.rotation.z = -0.08 * xSign;

    const earOuterGeo = new THREE.SphereGeometry(0.068, 14, 14);
    earOuterGeo.scale(0.35, 1.0, 0.72);
    const earOuter = new THREE.Mesh(earOuterGeo, skinMat);
    earOuter.castShadow = true;
    earGroup.add(earOuter);

    const earInnerGeo = new THREE.SphereGeometry(0.042, 10, 10);
    earInnerGeo.scale(0.28, 0.75, 0.52);
    const earInner = new THREE.Mesh(earInnerGeo, skinShadeMat);
    earInner.position.set(0.012 * xSign, 0.005, 0.01);
    earGroup.add(earInner);

    headGroup.add(earGroup);
  };
  makeEar(-1);
  makeEar(1);

  // Clear, Well-Shaped 3D Nose with natural bridge, rounded tip, and subtle nostrils
  const noseTipMat = new THREE.MeshStandardMaterial({
    color: 0xfcb499,
    roughness: 0.48,
  });
  const noseGroup = new THREE.Group();
  noseGroup.position.set(0, 0.005, 0.222);

  // Bridge connecting smoothly from between eyes down to tip
  const bridgeGeo = new THREE.CylinderGeometry(0.014, 0.022, 0.075, 10);
  bridgeGeo.scale(0.85, 1.0, 0.65);
  const bridgeMesh = new THREE.Mesh(bridgeGeo, skinMat);
  bridgeMesh.position.set(0, 0.032, -0.005);
  bridgeMesh.rotation.x = 0.28;
  noseGroup.add(bridgeMesh);

  // Softly rounded nose tip with natural shading
  const tipGeo = new THREE.SphereGeometry(0.028, 14, 12);
  tipGeo.scale(1.0, 0.92, 0.95);
  const tipMesh = new THREE.Mesh(tipGeo, noseTipMat);
  tipMesh.position.set(0, -0.002, 0.026);
  tipMesh.castShadow = true;
  noseGroup.add(tipMesh);

  // Subtle nostril wings
  const alarGeo = new THREE.SphereGeometry(0.016, 8, 8);
  alarGeo.scale(0.85, 0.8, 0.8);
  const leftAlar = new THREE.Mesh(alarGeo, skinMat);
  leftAlar.position.set(-0.022, -0.008, 0.016);
  noseGroup.add(leftAlar);

  const rightAlar = new THREE.Mesh(alarGeo, skinMat);
  rightAlar.position.set(0.022, -0.008, 0.016);
  noseGroup.add(rightAlar);

  headGroup.add(noseGroup);

  // Well-Shaped Eyes (Left & Right) with depth, limbal ring, iris gradient, and dual catchlights
  const limbalRingMat = new THREE.MeshStandardMaterial({
    color: 0x034977,
    roughness: 0.18,
  });
  const irisHighlightMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.12,
  });
  const catchlightMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
  });
  const lashLineMat = new THREE.MeshStandardMaterial({
    color: 0x3b1d11,
    roughness: 0.35,
  });

  const makePolishedEye = (xSign: number) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(0.082 * xSign, 0.045, 0.210);
    eyeGroup.rotation.y = 0.16 * xSign;
    eyeGroup.rotation.z = -0.04 * xSign;

    // Sclera with natural almond curvature
    const eyeBaseGeo = new THREE.SphereGeometry(0.056, 16, 16);
    eyeBaseGeo.scale(1.02, 1.08, 0.48);
    const eyeBase = new THREE.Mesh(eyeBaseGeo, eyeWhiteMat);
    eyeGroup.add(eyeBase);

    // Outer limbal ring for rich depth and crisp graphic definition
    const limbalGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.01, 16);
    limbalGeo.scale(1.0, 0.5, 1.0);
    const limbalRing = new THREE.Mesh(limbalGeo, limbalRingMat);
    limbalRing.position.set(0.002 * xSign, -0.002, 0.023);
    limbalRing.rotation.x = Math.PI / 2;
    eyeGroup.add(limbalRing);

    // Radiant vibrant iris
    const iGeo = new THREE.CylinderGeometry(0.033, 0.033, 0.012, 16);
    iGeo.scale(1.0, 0.5, 1.0);
    const iris = new THREE.Mesh(iGeo, irisMat);
    iris.position.set(0.002 * xSign, -0.002, 0.025);
    iris.rotation.x = Math.PI / 2;
    eyeGroup.add(iris);

    // Bright cyan inner iris highlight accent
    const innerIrisGeo = new THREE.CylinderGeometry(0.023, 0.023, 0.013, 12);
    innerIrisGeo.scale(1.0, 0.5, 1.0);
    const innerIris = new THREE.Mesh(innerIrisGeo, irisHighlightMat);
    innerIris.position.set(0.002 * xSign, -0.006, 0.026);
    innerIris.rotation.x = Math.PI / 2;
    eyeGroup.add(innerIris);

    // Deep inky pupil
    const pGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.014, 14);
    pGeo.scale(1.0, 0.5, 1.0);
    const pupil = new THREE.Mesh(pGeo, pupilMat);
    pupil.position.set(0.002 * xSign, -0.002, 0.027);
    pupil.rotation.x = Math.PI / 2;
    eyeGroup.add(pupil);

    // Dual glossy specular catchlights
    const primaryGlint = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), catchlightMat);
    primaryGlint.position.set(0.012 * (xSign > 0 ? 1 : 0.6), 0.012, 0.033);
    eyeGroup.add(primaryGlint);

    const secondaryGlint = new THREE.Mesh(new THREE.SphereGeometry(0.005, 6, 6), catchlightMat);
    secondaryGlint.position.set(-0.008 * (xSign > 0 ? 1 : 0.6), -0.008, 0.032);
    eyeGroup.add(secondaryGlint);

    // Upper eyelid lash contour
    const upperLidGeo = new THREE.TorusGeometry(0.046, 0.007, 6, 12, Math.PI * 0.72);
    const upperLid = new THREE.Mesh(upperLidGeo, lashLineMat);
    upperLid.position.set(0.002 * xSign, 0.014, 0.024);
    upperLid.rotation.z = (Math.PI * 0.14) * (xSign > 0 ? 1 : -1) - Math.PI * 0.86;
    eyeGroup.add(upperLid);

    // Soft eyelid crease fold
    const creaseGeo = new THREE.TorusGeometry(0.049, 0.004, 5, 10, Math.PI * 0.6);
    const crease = new THREE.Mesh(creaseGeo, skinShadeMat);
    crease.position.set(0.002 * xSign, 0.026, 0.022);
    crease.rotation.z = (Math.PI * 0.14) * (xSign > 0 ? 1 : -1) - Math.PI * 0.8;
    eyeGroup.add(crease);

    headGroup.add(eyeGroup);
  };
  makePolishedEye(-1);
  makePolishedEye(1);

  // Expressive Eyebrows: Confident, friendly hero arch framing the gaze
  const browMat = new THREE.MeshStandardMaterial({
    color: 0x451a03,
    roughness: 0.45,
  });
  const makeEyebrow = (xSign: number) => {
    const browGroup = new THREE.Group();
    browGroup.position.set(0.086 * xSign, 0.108, 0.208);
    browGroup.rotation.y = 0.18 * xSign;
    browGroup.rotation.z = -0.16 * xSign;

    const browGeo = new THREE.TorusGeometry(0.052, 0.0085, 6, 14, Math.PI * 0.62);
    browGeo.scale(1.2, 0.7, 0.8);
    const browMesh = new THREE.Mesh(browGeo, browMat);
    browMesh.rotation.z = Math.PI * 0.19 * (xSign > 0 ? 1 : -1) + Math.PI * 0.08;
    browGroup.add(browMesh);

    const browPeak = new THREE.Mesh(new THREE.ConeGeometry(0.01, 0.04, 5), browMat);
    browPeak.position.set(0.015 * xSign, 0.012, 0.002);
    browPeak.rotation.z = -0.8 * xSign;
    browGroup.add(browPeak);

    headGroup.add(browGroup);
  };
  makeEyebrow(-1);
  makeEyebrow(1);

  // Appealing, Friendly, Confident Smile & Mouth
  const lipMat = new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    roughness: 0.4,
  });
  const mouthInteriorMat = new THREE.MeshStandardMaterial({
    color: 0x881337,
    roughness: 0.5,
  });
  const teethMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.15,
  });

  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, -0.078, 0.218);

  // Philtrum indentation between nose and mouth
  const philtrumGeo = new THREE.BoxGeometry(0.014, 0.024, 0.01);
  const philtrum = new THREE.Mesh(philtrumGeo, skinShadeMat);
  philtrum.position.set(0, 0.024, -0.003);
  mouthGroup.add(philtrum);

  // Smiling mouth cavity with warm ruby interior
  const cavityGeo = new THREE.SphereGeometry(0.048, 14, 12, 0, Math.PI, 0, Math.PI);
  cavityGeo.scale(1.15, 0.52, 0.4);
  const cavity = new THREE.Mesh(cavityGeo, mouthInteriorMat);
  cavity.rotation.x = Math.PI * 0.45;
  cavity.position.set(0, 0, 0.004);
  mouthGroup.add(cavity);

  // Pearly clean white upper teeth bar
  const teethGeo = new THREE.BoxGeometry(0.054, 0.014, 0.012);
  const teethMesh = new THREE.Mesh(teethGeo, teethMat);
  teethMesh.position.set(0, 0.012, 0.012);
  mouthGroup.add(teethMesh);

  // Upper lip curve: confident cheerful smile
  const upperLipGeo = new THREE.TorusGeometry(0.046, 0.0065, 6, 14, Math.PI * 0.85);
  const upperLip = new THREE.Mesh(upperLipGeo, lipMat);
  upperLip.position.set(0, 0.008, 0.014);
  upperLip.rotation.x = -0.3;
  mouthGroup.add(upperLip);

  // Soft lower lip highlight
  const lowerLipGeo = new THREE.SphereGeometry(0.026, 12, 8);
  lowerLipGeo.scale(1.2, 0.45, 0.6);
  const lowerLip = new THREE.Mesh(lowerLipGeo, lipMat);
  lowerLip.position.set(0, -0.016, 0.014);
  mouthGroup.add(lowerLip);

  // Cheerful dimples / mouth corner accents
  const dimpleGeo = new THREE.SphereGeometry(0.007, 6, 6);
  const leftDimple = new THREE.Mesh(dimpleGeo, skinShadeMat);
  leftDimple.position.set(-0.044, 0.006, 0.008);
  mouthGroup.add(leftDimple);

  const rightDimple = new THREE.Mesh(dimpleGeo, skinShadeMat);
  rightDimple.position.set(0.044, 0.006, 0.008);
  mouthGroup.add(rightDimple);

  headGroup.add(mouthGroup);

  // Layered front hair bangs styled beneath the cap
  const bangsGroup = new THREE.Group();
  bangsGroup.position.set(0, 0.15, 0.18);

  const hairConfigs = [
    { x: -0.11, y: 0.0, z: 0.02, rx: -0.5, rz: 0.35, s: 1.0 },
    { x: -0.05, y: 0.02, z: 0.035, rx: -0.65, rz: 0.15, s: 1.15 },
    { x: 0.02, y: 0.015, z: 0.038, rx: -0.6, rz: -0.2, s: 1.2 },
    { x: 0.09, y: -0.005, z: 0.025, rx: -0.55, rz: -0.35, s: 0.95 },
  ];

  hairConfigs.forEach((cfg) => {
    const lock = new THREE.Mesh(new THREE.ConeGeometry(0.042 * cfg.s, 0.13 * cfg.s, 6), hairMat);
    lock.position.set(cfg.x, cfg.y, cfg.z);
    lock.rotation.x = cfg.rx;
    lock.rotation.z = cfg.rz;
    lock.castShadow = true;
    bangsGroup.add(lock);
  });

  // Sideburns in front of ears
  const leftSideburn = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.08, 0.05), hairMat);
  leftSideburn.position.set(-0.21, -0.03, 0.04);
  leftSideburn.rotation.z = 0.2;
  bangsGroup.add(leftSideburn);

  const rightSideburn = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.08, 0.05), hairMat);
  rightSideburn.position.set(0.21, -0.03, 0.04);
  rightSideburn.rotation.z = -0.2;
  bangsGroup.add(rightSideburn);

  headGroup.add(bangsGroup);

  // Sporty backward baseball cap
  const capGeo = new THREE.SphereGeometry(0.245, 20, 20, 0, Math.PI * 2, 0, Math.PI / 1.82);
  const capMesh = new THREE.Mesh(capGeo, capMat);
  capMesh.position.y = 0.055;
  capMesh.castShadow = true;
  headGroup.add(capMesh);

  // Cap top button
  const capButton = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), capMat);
  capButton.position.set(0, 0.285, 0);
  headGroup.add(capButton);

  // Curved visor pointing backward
  const visorGroup = new THREE.Group();
  visorGroup.position.set(0, 0.085, -0.24);
  visorGroup.rotation.x = -0.22;

  const visorGeo = new THREE.BoxGeometry(0.22, 0.035, 0.18);
  const visorMesh = new THREE.Mesh(visorGeo, capMat);
  visorMesh.castShadow = true;
  visorGroup.add(visorMesh);

  // White trim along the visor edge
  const visorTrimGeo = new THREE.BoxGeometry(0.224, 0.038, 0.02);
  const visorTrim = new THREE.Mesh(visorTrimGeo, whiteTrimMat);
  visorTrim.position.set(0, 0, -0.09);
  visorGroup.add(visorTrim);

  headGroup.add(visorGroup);

  group.add(headGroup);

  // 3. Arms with White Gloves & Cuffs
  const armGeo = new THREE.CylinderGeometry(0.065, 0.055, 0.36, 10);
  const cuffGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.06, 10);
  const gloveGeo = new THREE.SphereGeometry(0.075, 12, 12);
  gloveGeo.scale(1.0, 1.15, 0.9);

  // Left Arm
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.32, 0.98, 0);
  const lArmMesh = new THREE.Mesh(armGeo, hoodieMat);
  lArmMesh.position.y = -0.16;
  lArmMesh.castShadow = true;
  leftArm.add(lArmMesh);

  const lCuff = new THREE.Mesh(cuffGeo, whiteTrimMat);
  lCuff.position.y = -0.32;
  leftArm.add(lCuff);

  const lGlove = new THREE.Mesh(gloveGeo, whiteTrimMat);
  lGlove.position.y = -0.4;
  lGlove.castShadow = true;
  leftArm.add(lGlove);
  group.add(leftArm);

  // Right Arm
  const rightArm = new THREE.Group();
  rightArm.position.set(0.32, 0.98, 0);
  const rArmMesh = new THREE.Mesh(armGeo, hoodieMat);
  rArmMesh.position.y = -0.16;
  rArmMesh.castShadow = true;
  rightArm.add(rArmMesh);

  const rCuff = new THREE.Mesh(cuffGeo, whiteTrimMat);
  rCuff.position.y = -0.32;
  rightArm.add(rCuff);

  const rGlove = new THREE.Mesh(gloveGeo, whiteTrimMat);
  rGlove.position.y = -0.4;
  rGlove.castShadow = true;
  rightArm.add(rGlove);
  group.add(rightArm);

  // 4. Legs with Big Cartoon Sneakers
  const legGeo = new THREE.CylinderGeometry(0.08, 0.07, 0.42, 10);

  // Left Leg
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.14, 0.55, 0);
  const lLegMesh = new THREE.Mesh(legGeo, shortsMat);
  lLegMesh.position.y = -0.2;
  lLegMesh.castShadow = true;
  leftLeg.add(lLegMesh);

  // Chunky red sneaker with white rubber toe and sole
  const lShoeGroup = new THREE.Group();
  lShoeGroup.position.set(0, -0.44, 0.06);

  const shoeBody = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.12, 0.26), shoeMat);
  shoeBody.castShadow = true;
  lShoeGroup.add(shoeBody);

  const shoeToe = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), whiteTrimMat);
  shoeToe.scale.set(1.0, 0.8, 1.2);
  shoeToe.position.set(0, -0.01, 0.11);
  lShoeGroup.add(shoeToe);

  const shoeSole = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.04, 0.28), whiteTrimMat);
  shoeSole.position.y = -0.06;
  lShoeGroup.add(shoeSole);

  leftLeg.add(lShoeGroup);
  group.add(leftLeg);

  // Right Leg
  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.14, 0.55, 0);
  const rLegMesh = new THREE.Mesh(legGeo, shortsMat);
  rLegMesh.position.y = -0.2;
  rLegMesh.castShadow = true;
  rightLeg.add(rLegMesh);

  const rShoeGroup = lShoeGroup.clone();
  rightLeg.add(rShoeGroup);
  group.add(rightLeg);

  // Soft round contact shadow beneath hero
  const shadowGeo = new THREE.CircleGeometry(0.38, 16);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x000000,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.02;
  group.add(shadowMesh);

  return {
    group,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    torso: torsoGroup,
    head: headGroup,
    animTime: 0,
  };
}

export function animateRunner(
  runner: RunnerEntity,
  dt: number,
  isMoving: boolean,
  state: 'NORMAL' | 'WIN' | 'CAUGHT'
) {
  runner.animTime += dt;

  if (state === 'WIN') {
    // Joyful backflip & victory celebration
    const jumpCycle = Math.sin(runner.animTime * 7);
    runner.group.position.y = Math.max(0, jumpCycle * 0.5);
    runner.group.rotation.y += dt * 4.5;

    runner.leftArm.rotation.x = Math.PI * 0.9;
    runner.rightArm.rotation.x = Math.PI * 0.9;
    runner.leftArm.rotation.z = -0.5;
    runner.rightArm.rotation.z = 0.5;

    runner.leftLeg.rotation.x = 0.2;
    runner.rightLeg.rotation.x = -0.2;
    return;
  }

  if (state === 'CAUGHT') {
    // Comical cartoon stumble & fall
    runner.group.position.y = Math.max(0, 0.2 - runner.animTime * 0.3);
    runner.group.rotation.x = Math.min(Math.PI / 2, runner.animTime * 2.8);
    runner.leftArm.rotation.x = 0.6;
    runner.rightArm.rotation.x = 0.6;
    return;
  }

  if (isMoving) {
    const strideFreq = 14;
    const swing = Math.sin(runner.animTime * strideFreq);

    runner.leftLeg.rotation.x = swing * 0.9;
    runner.rightLeg.rotation.x = -swing * 0.9;

    runner.leftArm.rotation.x = -swing * 0.9;
    runner.rightArm.rotation.x = swing * 0.9;

    // Cartoon squash-and-stretch: bounce vertically
    const targetY = Math.abs(Math.cos(runner.animTime * strideFreq)) * 0.1;
    runner.group.position.y = THREE.MathUtils.damp(runner.group.position.y, targetY, 16, dt);
    runner.torso.rotation.x = THREE.MathUtils.damp(runner.torso.rotation.x, 0.18, 14, dt);
    runner.head.rotation.x = THREE.MathUtils.damp(runner.head.rotation.x, -0.08, 14, dt);
  } else {
    // Idle cheerful breathing bob: smoothly damp pose to prevent jolting when stopping
    const breath = Math.sin(runner.animTime * 3);
    runner.leftLeg.rotation.x = THREE.MathUtils.damp(runner.leftLeg.rotation.x, 0, 12, dt);
    runner.rightLeg.rotation.x = THREE.MathUtils.damp(runner.rightLeg.rotation.x, 0, 12, dt);
    runner.leftArm.rotation.x = THREE.MathUtils.damp(runner.leftArm.rotation.x, breath * 0.06, 12, dt);
    runner.rightArm.rotation.x = THREE.MathUtils.damp(runner.rightArm.rotation.x, -breath * 0.06, 12, dt);
    runner.torso.rotation.x = THREE.MathUtils.damp(runner.torso.rotation.x, 0, 12, dt);
    runner.head.rotation.x = THREE.MathUtils.damp(runner.head.rotation.x, breath * 0.02, 12, dt);
    runner.group.position.y = THREE.MathUtils.damp(runner.group.position.y, breath * 0.025, 12, dt);
  }
}

/**
 * Cartoon Rival Monster ("Grumble"):
 * A lovable, funny, plump cartoon rival in vibrant magenta/purple
 * with big round googly eyes, goofy horns, and waddling stomp.
 */
export interface MonsterEntity {
  group: THREE.Group;
  jaw: THREE.Group;
  leftHorn: THREE.Mesh;
  rightHorn: THREE.Mesh;
  leftEye: THREE.Mesh;
  rightEye: THREE.Mesh;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  bodyMesh: THREE.Mesh;
  bellyMesh: THREE.Mesh;
  starsGroup: THREE.Group;
  skinMat: THREE.MeshStandardMaterial;
  bellyMat: THREE.MeshStandardMaterial;
  hornMat: THREE.MeshStandardMaterial;
  eyeGlowMat: THREE.MeshStandardMaterial;
  animTime: number;
}

export function createMonsterModel(): MonsterEntity {
  const group = new THREE.Group();

  // Vibrant, friendly cartoon materials
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0x9333ea, // bright royal purple
    roughness: 0.4,
    metalness: 0.05,
  });

  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0xf472b6, // friendly bubblegum pink belly
    roughness: 0.5,
  });

  const hornMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24, // golden honey horns
    roughness: 0.25,
    metalness: 0.2,
  });

  const eyeGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    roughness: 0.2,
    emissive: 0xfde047,
    emissiveIntensity: 0.5,
  });

  const teethMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.2,
  });

  // 1. Chunky pear-shaped body
  const bodyGeo = new THREE.SphereGeometry(0.5, 18, 18);
  bodyGeo.scale(1.0, 1.18, 0.96);
  const bodyMesh = new THREE.Mesh(bodyGeo, skinMat);
  bodyMesh.position.y = 0.88;
  bodyMesh.castShadow = true;
  group.add(bodyMesh);

  // Soft pink belly patch
  const bellyGeo = new THREE.SphereGeometry(0.38, 14, 14);
  bellyGeo.scale(0.85, 1.0, 0.38);
  const belly = new THREE.Mesh(bellyGeo, bellyMat);
  belly.position.set(0, 0.8, 0.32);
  group.add(belly);

  // 2. Goofy curved horns with rounded tips
  const hornGeo = new THREE.ConeGeometry(0.12, 0.38, 8);

  const leftHorn = new THREE.Mesh(hornGeo, hornMat);
  leftHorn.position.set(-0.32, 1.4, -0.04);
  leftHorn.rotation.z = 0.45;
  leftHorn.rotation.x = -0.2;
  leftHorn.castShadow = true;
  group.add(leftHorn);

  const rightHorn = new THREE.Mesh(hornGeo, hornMat);
  rightHorn.position.set(0.32, 1.4, -0.04);
  rightHorn.rotation.z = -0.45;
  rightHorn.rotation.x = -0.2;
  rightHorn.castShadow = true;
  group.add(rightHorn);

  // 3. Big googly cartoon eyes
  const eyeGeo = new THREE.SphereGeometry(0.12, 14, 14);
  const leftEye = new THREE.Mesh(eyeGeo, eyeGlowMat);
  leftEye.position.set(-0.18, 1.1, 0.38);
  group.add(leftEye);

  const rightEye = new THREE.Mesh(eyeGeo, eyeGlowMat);
  rightEye.position.set(0.18, 1.1, 0.38);
  group.add(rightEye);

  // Googly pupils that look around
  const pupilGeo = new THREE.SphereGeometry(0.05, 8, 8);
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x09090b });
  const pL = new THREE.Mesh(pupilGeo, pupilMat);
  pL.position.set(-0.18, 1.1, 0.48);
  group.add(pL);

  const pR = new THREE.Mesh(pupilGeo, pupilMat);
  pR.position.set(0.18, 1.1, 0.48);
  group.add(pR);

  // Cute white specular glints on eyes
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const glintL = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), glintMat);
  glintL.position.set(-0.16, 1.13, 0.51);
  group.add(glintL);

  const glintR = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), glintMat);
  glintR.position.set(0.2, 1.13, 0.51);
  group.add(glintR);

  // 4. Goofy smiling chomping jaw with rounded teeth
  const jawGroup = new THREE.Group();
  jawGroup.position.set(0, 0.68, 0.22);

  const jawGeo = new THREE.BoxGeometry(0.44, 0.18, 0.32);
  const jawMesh = new THREE.Mesh(jawGeo, skinMat);
  jawMesh.position.set(0, -0.05, 0.1);
  jawMesh.castShadow = true;
  jawGroup.add(jawMesh);

  // Rounded friendly teeth
  for (let t = -0.16; t <= 0.16; t += 0.08) {
    const toothGeo = new THREE.ConeGeometry(0.035, 0.08, 6);
    const tooth = new THREE.Mesh(toothGeo, teethMat);
    tooth.position.set(t, 0.05, 0.22);
    tooth.rotation.x = 0.15;
    jawGroup.add(tooth);
  }
  group.add(jawGroup);

  // 5. Rounded dorsal spine ridge
  for (let s = 0; s < 3; s++) {
    const spikeGeo = new THREE.ConeGeometry(0.07, 0.22, 6);
    const spike = new THREE.Mesh(spikeGeo, hornMat);
    spike.position.set(0, 1.18 - s * 0.22, -0.42 + s * 0.06);
    spike.rotation.x = -0.7;
    spike.castShadow = true;
    group.add(spike);
  }

  // 6. Chunky waddling feet with rounded purple toes
  const footGeo = new THREE.CylinderGeometry(0.15, 0.18, 0.46, 10);

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.26, 0.42, 0);
  const lLegMesh = new THREE.Mesh(footGeo, skinMat);
  lLegMesh.position.y = -0.19;
  lLegMesh.castShadow = true;
  leftLeg.add(lLegMesh);

  // Foot pad
  const lFoot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.24), skinMat);
  lFoot.position.set(0, -0.38, 0.06);
  leftLeg.add(lFoot);
  group.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.26, 0.42, 0);
  const rLegMesh = new THREE.Mesh(footGeo, skinMat);
  rLegMesh.position.y = -0.19;
  rLegMesh.castShadow = true;
  rightLeg.add(rLegMesh);

  const rFoot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.24), skinMat);
  rFoot.position.set(0, -0.38, 0.06);
  rightLeg.add(rFoot);
  group.add(rightLeg);

  // 7. Orbiting cartoon dizzy stars when stunned
  const starsGroup = new THREE.Group();
  starsGroup.position.set(0, 1.68, 0);
  starsGroup.visible = false;
  const starGeo = new THREE.OctahedronGeometry(0.1, 0);
  const starMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  for (let s = 0; s < 4; s++) {
    const angle = (s / 4) * Math.PI * 2;
    const star = new THREE.Mesh(starGeo, starMat);
    star.position.set(Math.cos(angle) * 0.45, Math.sin(angle * 2) * 0.07, Math.sin(angle) * 0.45);
    starsGroup.add(star);
  }
  group.add(starsGroup);

  // Soft contact shadow
  const shadowGeo = new THREE.CircleGeometry(0.55, 16);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x000000,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.02;
  group.add(shadowMesh);

  return {
    group,
    jaw: jawGroup,
    leftHorn,
    rightHorn,
    leftEye,
    rightEye,
    leftLeg,
    rightLeg,
    bodyMesh,
    bellyMesh: belly,
    starsGroup,
    skinMat,
    bellyMat,
    hornMat,
    eyeGlowMat,
    animTime: 0,
  };
}

export function animateMonster(
  monster: MonsterEntity,
  dt: number,
  isSleeping: boolean,
  isMoving: boolean,
  powerUp: PowerUpType = 'NONE'
) {
  monster.animTime += dt;

  if (powerUp === 'STUN') {
    // Comical frozen cartoon stun
    monster.skinMat.color.setHex(0x38bdf8);
    monster.bellyMat.color.setHex(0xbae6fd);
    monster.hornMat.color.setHex(0xe0f2fe);
    monster.eyeGlowMat.color.setHex(0x93c5fd);
    monster.starsGroup.visible = true;
    monster.starsGroup.rotation.y += dt * 4.5;

    // Goofy frozen pose with mouth open
    monster.jaw.rotation.x = 0.32;
    monster.leftLeg.rotation.x = 0.18;
    monster.rightLeg.rotation.x = -0.18;
    return;
  }

  if (powerUp === 'FRIGHTEN') {
    // Comical scared blue cartoon
    monster.skinMat.color.setHex(0x2563eb);
    monster.bellyMat.color.setHex(0x93c5fd);
    monster.hornMat.color.setHex(0x60a5fa);
    monster.eyeGlowMat.color.setHex(0xfef08a);
    monster.starsGroup.visible = false;

    // Funny shivering knees and trembling mouth
    const shiver = Math.sin(monster.animTime * 36) * 0.04;
    monster.group.position.x += shiver;
    monster.jaw.rotation.x = 0.35 + Math.sin(monster.animTime * 22) * 0.14;

    if (isMoving) {
      const runStride = Math.sin(monster.animTime * 18) * 0.85;
      monster.leftLeg.rotation.x = runStride;
      monster.rightLeg.rotation.x = -runStride;
    }
    return;
  }

  // Normal friendly purple rival
  monster.skinMat.color.setHex(0x9333ea);
  monster.bellyMat.color.setHex(0xf472b6);
  monster.hornMat.color.setHex(0xfbbf24);
  monster.eyeGlowMat.color.setHex(0xfef08a);
  monster.starsGroup.visible = false;

  if (isSleeping) {
    // Sleeping cute breathing
    const breath = Math.sin(monster.animTime * 2.5);
    monster.group.scale.set(1.0 + breath * 0.05, 0.85 - breath * 0.04, 1.0);
    monster.jaw.rotation.x = 0.06;
    monster.leftLeg.rotation.x = 0;
    monster.rightLeg.rotation.x = 0;
    return;
  }

  monster.group.scale.set(1.0, 1.0, 1.0);

  if (isMoving) {
    // Waddling heavy-footed cartoon chase stomp
    const stompFreq = 12;
    const stride = Math.sin(monster.animTime * stompFreq);
    monster.leftLeg.rotation.x = stride * 0.75;
    monster.rightLeg.rotation.x = -stride * 0.75;

    // Jaw chomp
    monster.jaw.rotation.x = Math.max(0, Math.sin(monster.animTime * 13) * 0.38);

    // Bouncy belly lurch
    monster.group.position.y = Math.abs(Math.sin(monster.animTime * stompFreq)) * 0.14;
    monster.leftHorn.rotation.x = -0.2 + Math.sin(monster.animTime * 8) * 0.12;
    monster.rightHorn.rotation.x = -0.2 + Math.sin(monster.animTime * 8) * 0.12;
  } else {
    // Idle alert sniff
    monster.jaw.rotation.x = 0.08;
    monster.leftLeg.rotation.x = 0;
    monster.rightLeg.rotation.x = 0;
  }
}

/**
 * Whimsical Miniature Props:
 * Mushrooms, Flowers, and Whimsical Signs
 */
export function createCartoonMushroom(): THREE.Group {
  const group = new THREE.Group();

  // White rounded stalk
  const stalkGeo = new THREE.CylinderGeometry(0.06, 0.08, 0.22, 10);
  const stalkMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.5 });
  const stalk = new THREE.Mesh(stalkGeo, stalkMat);
  stalk.position.y = 0.11;
  stalk.castShadow = true;
  group.add(stalk);

  // Red mushroom cap with white polka-dots
  const capGeo = new THREE.SphereGeometry(0.18, 12, 12, 0, Math.PI * 2, 0, Math.PI / 1.7);
  const capMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 });
  const cap = new THREE.Mesh(capGeo, capMat);
  cap.position.y = 0.2;
  cap.castShadow = true;
  group.add(cap);

  // White polka-dots on cap
  const dotMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const dotGeo = new THREE.SphereGeometry(0.035, 6, 6);
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2;
    const dot = new THREE.Mesh(dotGeo, dotMat);
    dot.position.set(Math.cos(angle) * 0.13, 0.27, Math.sin(angle) * 0.13);
    group.add(dot);
  }

  return group;
}

export function createCartoonFlower(color: number = 0xfacc15): THREE.Group {
  const group = new THREE.Group();

  const stemGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.18, 6);
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x22c55e });
  const stem = new THREE.Mesh(stemGeo, stemMat);
  stem.position.y = 0.09;
  group.add(stem);

  // Center disk
  const centerGeo = new THREE.SphereGeometry(0.05, 8, 8);
  const centerMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.4 });
  const center = new THREE.Mesh(centerGeo, centerMat);
  center.position.y = 0.18;
  group.add(center);

  // Petals
  const petalGeo = new THREE.SphereGeometry(0.04, 6, 6);
  petalGeo.scale(1.0, 1.4, 0.4);
  const petalMat = new THREE.MeshStandardMaterial({ color, roughness: 0.3 });
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 3) {
    const petal = new THREE.Mesh(petalGeo, petalMat);
    petal.position.set(Math.cos(a) * 0.08, 0.18, Math.sin(a) * 0.08);
    petal.rotation.z = a;
    group.add(petal);
  }

  return group;
}

export function createCartoonSignpost(angle: number = 0): THREE.Group {
  const group = new THREE.Group();

  // Wooden post
  const postGeo = new THREE.CylinderGeometry(0.04, 0.05, 0.75, 8);
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x854d0e,
    roughness: 0.6,
  });
  const post = new THREE.Mesh(postGeo, woodMat);
  post.position.y = 0.375;
  post.castShadow = true;
  group.add(post);

  // Arrow board
  const boardGeo = new THREE.BoxGeometry(0.38, 0.14, 0.04);
  const boardMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    roughness: 0.4,
  });
  const board = new THREE.Mesh(boardGeo, boardMat);
  board.position.set(0.08, 0.62, 0);
  board.castShadow = true;
  group.add(board);

  // Pointed arrow tip
  const arrowTipGeo = new THREE.ConeGeometry(0.09, 0.14, 3);
  const tipMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.4,
  });
  const arrowTip = new THREE.Mesh(arrowTipGeo, tipMat);
  arrowTip.rotation.z = -Math.PI / 2;
  arrowTip.position.set(0.32, 0.62, 0);
  group.add(arrowTip);

  group.rotation.y = angle;
  return group;
}

/**
 * Procedural Collectible Fruits & Super Power-Up Models
 */
export interface FruitEntity {
  group: THREE.Group;
  item: FruitItem;
  meshGroup: THREE.Group;
  haloRing: THREE.Mesh | null;
  animTime: number;
  isCollected: boolean;
  collectAnim: number;
}

export function createFruitModel(item: FruitItem): FruitEntity {
  const group = new THREE.Group();
  group.position.set(item.x + 0.5, 0, item.z + 0.5);

  const meshGroup = new THREE.Group();
  group.add(meshGroup);

  let haloRing: THREE.Mesh | null = null;

  if (item.type === 'cherry') {
    // Glossy twin cherries with green stem and leaf
    const cherryMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      roughness: 0.18,
      metalness: 0.15,
    });
    const stemMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      roughness: 0.4,
    });

    const c1 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 14), cherryMat);
    c1.position.set(-0.09, 0.14, 0);
    c1.castShadow = true;
    meshGroup.add(c1);

    const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 14), cherryMat);
    c2.position.set(0.09, 0.16, 0.03);
    c2.castShadow = true;
    meshGroup.add(c2);

    const stemGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.24, 6);
    const stem1 = new THREE.Mesh(stemGeo, stemMat);
    stem1.position.set(-0.04, 0.28, 0);
    stem1.rotation.z = -0.32;
    meshGroup.add(stem1);

    const stem2 = new THREE.Mesh(stemGeo, stemMat);
    stem2.position.set(0.04, 0.29, 0.02);
    stem2.rotation.z = 0.32;
    meshGroup.add(stem2);

    const leafGeo = new THREE.ConeGeometry(0.07, 0.16, 4);
    leafGeo.scale(1.0, 1.0, 0.25);
    const leaf = new THREE.Mesh(leafGeo, stemMat);
    leaf.position.set(0.06, 0.4, 0);
    leaf.rotation.z = 1.2;
    meshGroup.add(leaf);
  } else if (item.type === 'orange') {
    // Juicy cartoon orange
    const orangeMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      roughness: 0.3,
      metalness: 0.05,
    });
    const stemMat = new THREE.MeshStandardMaterial({
      color: 0x15803d,
      roughness: 0.5,
    });

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 16), orangeMat);
    body.position.y = 0.2;
    body.castShadow = true;
    meshGroup.add(body);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.09, 6), stemMat);
    stem.position.set(0, 0.41, 0);
    meshGroup.add(stem);

    const leafGeo = new THREE.ConeGeometry(0.08, 0.18, 4);
    leafGeo.scale(1.0, 1.0, 0.2);
    const leaf = new THREE.Mesh(leafGeo, stemMat);
    leaf.position.set(0.08, 0.41, 0);
    leaf.rotation.z = 1.1;
    meshGroup.add(leaf);
  } else if (item.type === 'stun_star') {
    // Super Star (STUN): Extruded golden star with glowing sparkle halo
    const starShape = new THREE.Shape();
    const points = 5;
    const outerRadius = 0.26;
    const innerRadius = 0.12;

    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outerRadius : innerRadius;
      const angle = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
      const sx = Math.cos(angle) * r;
      const sy = Math.sin(angle) * r;
      if (i === 0) starShape.moveTo(sx, sy);
      else starShape.lineTo(sx, sy);
    }
    starShape.closePath();

    const starGeo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.09,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.02,
      bevelThickness: 0.02,
    });
    starGeo.center();

    const starMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xeab308,
      emissiveIntensity: 0.9,
      roughness: 0.2,
      metalness: 0.3,
    });
    const starMesh = new THREE.Mesh(starGeo, starMat);
    starMesh.position.y = 0.24;
    starMesh.castShadow = true;
    meshGroup.add(starMesh);

    // Glowing outer halo ring
    const haloGeo = new THREE.TorusGeometry(0.38, 0.03, 12, 24);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.85,
    });
    haloRing = new THREE.Mesh(haloGeo, haloMat);
    haloRing.position.y = 0.24;
    meshGroup.add(haloRing);
  } else if (item.type === 'frighten_berry') {
    // Ghost Berry (FRIGHTEN): Glowing cyan berry with spirit rings
    const berryMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.95,
      roughness: 0.15,
      metalness: 0.1,
      transmission: 0.7,
      thickness: 0.5,
    });

    const core = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), berryMat);
    core.position.y = 0.24;
    core.castShadow = true;
    meshGroup.add(core);

    const ringGeo = new THREE.TorusGeometry(0.36, 0.025, 12, 24);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.9,
    });
    haloRing = new THREE.Mesh(ringGeo, ringMat);
    haloRing.position.y = 0.24;
    meshGroup.add(haloRing);
  }

  // Soft contact shadow
  const shadowGeo = new THREE.CircleGeometry(0.3, 16);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x000000,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  });
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  return {
    group,
    item,
    meshGroup,
    haloRing,
    animTime: Math.random() * Math.PI * 2,
    isCollected: false,
    collectAnim: 0,
  };
}

export function animateFruit(fruit: FruitEntity, dt: number) {
  fruit.animTime += dt;

  if (fruit.isCollected) {
    fruit.collectAnim += dt * 4.5;
    const progress = Math.min(1, fruit.collectAnim);
    const s = Math.max(0, (1 - progress) * 1.35);
    fruit.meshGroup.scale.set(s, s, s);
    fruit.meshGroup.position.y += dt * 2.2;
    fruit.group.rotation.y += dt * 8;
    return;
  }

  fruit.meshGroup.position.y = 0.4 + Math.sin(fruit.animTime * 3.5) * 0.08;
  fruit.meshGroup.rotation.y += dt * 1.8;

  if (fruit.haloRing) {
    fruit.haloRing.rotation.x += dt * 1.5;
    fruit.haloRing.rotation.z += dt * 1.2;
  }
}

/**
 * Whimsical Magical Star Portal (The Goal)
 */
export interface ExitPortalEntity {
  group: THREE.Group;
  coreStar: THREE.Mesh;
  haloRing1: THREE.Mesh;
  haloRing2: THREE.Mesh;
  particles: THREE.Points;
  light: THREE.PointLight;
  animTime: number;
}

export function createExitPortal(): ExitPortalEntity {
  const group = new THREE.Group();

  // 1. Rainbow-edged golden stone plinth
  const plinthGeo = new THREE.CylinderGeometry(0.75, 0.85, 0.16, 24);
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    roughness: 0.3,
    metalness: 0.4,
  });
  const plinth = new THREE.Mesh(plinthGeo, plinthMat);
  plinth.position.y = 0.08;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Outer glowing runic circle
  const ringDecalGeo = new THREE.RingGeometry(0.55, 0.72, 32);
  const ringDecalMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    side: THREE.DoubleSide,
  });
  const ringDecal = new THREE.Mesh(ringDecalGeo, ringDecalMat);
  ringDecal.rotation.x = -Math.PI / 2;
  ringDecal.position.y = 0.17;
  group.add(ringDecal);

  // 2. Swirling glowing portal rings
  const haloGeo = new THREE.TorusGeometry(0.7, 0.045, 16, 32);
  const haloMat1 = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 1.2,
    roughness: 0.2,
  });
  const haloRing1 = new THREE.Mesh(haloGeo, haloMat1);
  haloRing1.position.y = 1.05;
  group.add(haloRing1);

  const haloMat2 = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: 0xdb2777,
    emissiveIntensity: 1.1,
    roughness: 0.2,
  });
  const haloRing2 = new THREE.Mesh(haloGeo, haloMat2);
  haloRing2.position.y = 1.05;
  haloRing2.rotation.y = Math.PI / 2;
  group.add(haloRing2);

  // 3. Central giant spinning golden Power Star
  const starShape = new THREE.Shape();
  const points = 5;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? 0.35 : 0.16;
    const angle = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const sx = Math.cos(angle) * r;
    const sy = Math.sin(angle) * r;
    if (i === 0) starShape.moveTo(sx, sy);
    else starShape.lineTo(sx, sy);
  }
  starShape.closePath();

  const starGeo = new THREE.ExtrudeGeometry(starShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.03,
    bevelThickness: 0.03,
  });
  starGeo.center();

  const starMat = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.8,
    roughness: 0.15,
    metalness: 0.2,
    clearcoat: 1.0,
  });
  const coreStar = new THREE.Mesh(starGeo, starMat);
  coreStar.position.y = 1.05;
  group.add(coreStar);

  // 4. Ascending golden sparkle star particles
  const particleCount = 45;
  const particleGeo = new THREE.BufferGeometry();
  const positions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 0.2 + Math.random() * 0.45;
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = 0.2 + Math.random() * 1.6;
    positions[i * 3 + 2] = Math.sin(angle) * radius;
  }
  particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const particleMat = new THREE.PointsMaterial({
    color: 0xfde047,
    size: 0.1,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
  });
  const particles = new THREE.Points(particleGeo, particleMat);
  group.add(particles);

  // 5. Point light casting cheerful golden aura
  const light = new THREE.PointLight(0xfacc15, 3.5, 7.0);
  light.position.y = 1.3;
  group.add(light);

  return {
    group,
    coreStar,
    haloRing1,
    haloRing2,
    particles,
    light,
    animTime: 0,
  };
}

export function animateExitPortal(portal: ExitPortalEntity, dt: number) {
  portal.animTime += dt;

  // Spin Power Star and bob vertically
  portal.coreStar.rotation.y += dt * 2.0;
  portal.coreStar.rotation.z = Math.sin(portal.animTime * 2.0) * 0.12;
  portal.coreStar.position.y = 1.05 + Math.sin(portal.animTime * 2.5) * 0.14;

  // Spin halo rings
  portal.haloRing1.rotation.x = Math.sin(portal.animTime * 1.5) * 0.3;
  portal.haloRing1.rotation.y += dt * 1.2;

  portal.haloRing2.rotation.z = Math.cos(portal.animTime * 1.5) * 0.3;
  portal.haloRing2.rotation.y -= dt * 0.9;

  // Ascend sparkle particles
  const posAttr = portal.particles.geometry.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    let y = posAttr.getY(i) + dt * 0.9;
    if (y > 2.2) {
      y = 0.2;
    }
    posAttr.setY(i, y);
  }
  posAttr.needsUpdate = true;
}
