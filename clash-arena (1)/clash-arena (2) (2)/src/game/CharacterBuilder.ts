import * as THREE from 'three';
import type { FighterConfig } from '../types.ts';

export const FIGHTER_BASE_SCALE = 1.32;

export interface FighterRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  pelvis: THREE.Group;
  torso: THREE.Group;
  neck: THREE.Group;
  head: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  leftFistTip: THREE.Object3D;
  rightFistTip: THREE.Object3D;
  leftFootTip: THREE.Object3D;
  rightFootTip: THREE.Object3D;
  torsoCenter: THREE.Object3D;
  strikeGlows: {
    leftFist: THREE.Mesh;
    rightFist: THREE.Mesh;
    rightFoot: THREE.Mesh;
  };
  ponytailOrExtra: THREE.Object3D | null;
  tailPivot?: THREE.Group;
  isBeast?: boolean;
  blockShield: THREE.Mesh;
  specialAura: THREE.Mesh;
  contactShadow: THREE.Mesh;
  flashMaterials: THREE.MeshStandardMaterial[];
  baseEmissives: THREE.Color[];
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
    textures: THREE.Texture[];
  };
}

export interface FaceShapeProfile {
  shapeLabel: string;
  craniumScale: [number, number, number];
  jawScale: [number, number, number];
  jawOffsetY: number;
  jawOffsetZ: number;
  chinWidth: number;
  chinDrop: number;
  cheekProminence: number;
  browDepth: number;
  browHeight: number;
  noseWidth: number;
  noseLength: number;
  noseProjection: number;
  eyeSpacing: number;
  eyeWidth: number;
  eyeHeight: number;
  eyeTilt: number;
  eyeY: number;
  browThick: number;
  browAngle: number;
  browArch: number;
  browAsymmetry: number;
  irisHex: string;
  lipHex: string;
  mouthStyle: 'smirk' | 'focused' | 'fierce' | 'calm' | 'grin' | 'mischief' | 'stern' | 'hearty';
  hairlineDrop: number;
  facialHair:
    | 'none'
    | 'stubble'
    | 'boss_mustache'
    | 'goatee'
    | 'sideburns'
    | 'gurjar_full'
    | 'darshil_beard';
}

export const FACE_SHAPE_PROFILES: Record<FighterConfig['id'], FaceShapeProfile> = {
  DARSHIL: {
    shapeLabel: 'Chiseled Tailored Jaw',
    craniumScale: [0.94, 1.06, 0.98],
    jawScale: [0.95, 0.86, 0.94],
    jawOffsetY: -0.095,
    jawOffsetZ: 0.05,
    chinWidth: 0.082,
    chinDrop: -0.16,
    cheekProminence: 0.022,
    browDepth: 0.028,
    browHeight: 0.055,
    noseWidth: 0.024,
    noseLength: 0.058,
    noseProjection: 0.177,
    eyeSpacing: 39,
    eyeWidth: 15.8,
    eyeHeight: 9.0,
    eyeTilt: -0.09,
    eyeY: 117,
    browThick: 8.4,
    browAngle: 12,
    browArch: -3,
    browAsymmetry: 2,
    irisHex: '#23160f',
    lipHex: '#8a4a3f',
    mouthStyle: 'stern',
    hairlineDrop: 44,
    facialHair: 'darshil_beard',
  },
  SMRT: {
    shapeLabel: 'Lean Chiseled Oval',
    craniumScale: [0.89, 1.11, 0.98],
    jawScale: [0.86, 0.84, 0.92],
    jawOffsetY: -0.098,
    jawOffsetZ: 0.044,
    chinWidth: 0.068,
    chinDrop: -0.164,
    cheekProminence: 0.018,
    browDepth: 0.016,
    browHeight: 0.056,
    noseWidth: 0.021,
    noseLength: 0.058,
    noseProjection: 0.172,
    eyeSpacing: 38,
    eyeWidth: 15.6,
    eyeHeight: 9.8,
    eyeTilt: -0.04,
    eyeY: 118,
    browThick: 6.4,
    browAngle: 4,
    browArch: -6,
    browAsymmetry: -2,
    irisHex: '#1f2937',
    lipHex: '#7d3b32',
    mouthStyle: 'focused',
    hairlineDrop: 42,
    facialHair: 'none',
  },
  DRSHTI: {
    shapeLabel: 'Sleek Athletic V-Taper',
    craniumScale: [0.87, 1.05, 0.95],
    jawScale: [0.76, 0.78, 0.88],
    jawOffsetY: -0.09,
    jawOffsetZ: 0.042,
    chinWidth: 0.052,
    chinDrop: -0.154,
    cheekProminence: 0.024,
    browDepth: 0.008,
    browHeight: 0.054,
    noseWidth: 0.018,
    noseLength: 0.048,
    noseProjection: 0.165,
    eyeSpacing: 41,
    eyeWidth: 17.5,
    eyeHeight: 11.4,
    eyeTilt: 0.12,
    eyeY: 117,
    browThick: 4.8,
    browAngle: 5,
    browArch: -10,
    browAsymmetry: 0,
    irisHex: '#7c2d12',
    lipHex: '#be2d58',
    mouthStyle: 'fierce',
    hairlineDrop: 52,
    facialHair: 'none',
  },
  GNJN: {
    shapeLabel: 'Sculpted High-Cheekbone Diamond',
    craniumScale: [0.85, 1.09, 0.94],
    jawScale: [0.74, 0.8, 0.86],
    jawOffsetY: -0.094,
    jawOffsetZ: 0.04,
    chinWidth: 0.048,
    chinDrop: -0.158,
    cheekProminence: 0.028,
    browDepth: 0.009,
    browHeight: 0.055,
    noseWidth: 0.017,
    noseLength: 0.052,
    noseProjection: 0.164,
    eyeSpacing: 40,
    eyeWidth: 16.8,
    eyeHeight: 10.2,
    eyeTilt: 0.16,
    eyeY: 116,
    browThick: 4.4,
    browAngle: 7,
    browArch: -9,
    browAsymmetry: 0,
    irisHex: '#047857',
    lipHex: '#9f284c',
    mouthStyle: 'calm',
    hairlineDrop: 48,
    facialHair: 'none',
  },
  'DU-SANT': {
    shapeLabel: 'Sharp Charismatic Street-Oval',
    craniumScale: [0.94, 1.08, 0.99],
    jawScale: [0.92, 0.85, 0.94],
    jawOffsetY: -0.096,
    jawOffsetZ: 0.048,
    chinWidth: 0.076,
    chinDrop: -0.16,
    cheekProminence: 0.02,
    browDepth: 0.019,
    browHeight: 0.055,
    noseWidth: 0.024,
    noseLength: 0.056,
    noseProjection: 0.175,
    eyeSpacing: 39,
    eyeWidth: 15.8,
    eyeHeight: 9.6,
    eyeTilt: -0.06,
    eyeY: 117,
    browThick: 7.0,
    browAngle: 5,
    browArch: -5,
    browAsymmetry: 7,
    irisHex: '#3f2314',
    lipHex: '#6c2d23',
    mouthStyle: 'grin',
    hairlineDrop: 44,
    facialHair: 'goatee',
  },
  'C-YAN': {
    shapeLabel: 'Full-Cheeked Broad Hearty Frame',
    craniumScale: [1.04, 1.02, 1.02],
    jawScale: [1.06, 0.88, 0.98],
    jawOffsetY: -0.088,
    jawOffsetZ: 0.048,
    chinWidth: 0.092,
    chinDrop: -0.15,
    cheekProminence: 0.032,
    browDepth: 0.018,
    browHeight: 0.052,
    noseWidth: 0.029,
    noseLength: 0.054,
    noseProjection: 0.179,
    eyeSpacing: 42,
    eyeWidth: 16.4,
    eyeHeight: 10.6,
    eyeTilt: 0.04,
    eyeY: 118,
    browThick: 7.4,
    browAngle: -2,
    browArch: -8,
    browAsymmetry: 0,
    irisHex: '#0891b2',
    lipHex: '#7c342b',
    mouthStyle: 'hearty',
    hairlineDrop: 45,
    facialHair: 'sideburns',
  },
  'CHO-2': {
    shapeLabel: 'Compact Youthful Triangular',
    craniumScale: [0.91, 1.0, 0.96],
    jawScale: [0.82, 0.76, 0.9],
    jawOffsetY: -0.084,
    jawOffsetZ: 0.044,
    chinWidth: 0.06,
    chinDrop: -0.144,
    cheekProminence: 0.022,
    browDepth: 0.014,
    browHeight: 0.052,
    noseWidth: 0.02,
    noseLength: 0.046,
    noseProjection: 0.168,
    eyeSpacing: 40,
    eyeWidth: 17.0,
    eyeHeight: 11.4,
    eyeTilt: 0.06,
    eyeY: 119,
    browThick: 6.0,
    browAngle: -3,
    browArch: -9,
    browAsymmetry: 8,
    irisHex: '#3b2416',
    lipHex: '#7a3529',
    mouthStyle: 'mischief',
    hairlineDrop: 50,
    facialHair: 'none',
  },
  MNOJ: {
    shapeLabel: 'Heavy Rugged Block Jaw',
    craniumScale: [1.06, 1.06, 1.03],
    jawScale: [1.14, 0.9, 1.0],
    jawOffsetY: -0.098,
    jawOffsetZ: 0.056,
    chinWidth: 0.112,
    chinDrop: -0.164,
    cheekProminence: 0.026,
    browDepth: 0.032,
    browHeight: 0.052,
    noseWidth: 0.031,
    noseLength: 0.064,
    noseProjection: 0.184,
    eyeSpacing: 37,
    eyeWidth: 14.4,
    eyeHeight: 8.2,
    eyeTilt: -0.15,
    eyeY: 115,
    browThick: 9.2,
    browAngle: 12,
    browArch: -2,
    browAsymmetry: 0,
    irisHex: '#1c120d',
    lipHex: '#5c261d',
    mouthStyle: 'stern',
    hairlineDrop: 48,
    facialHair: 'gurjar_full',
  },
  'BALLU MAMA': {
    shapeLabel: 'Expressive Playful Cheek & Jaw',
    craniumScale: [0.97, 1.07, 0.99],
    jawScale: [0.96, 0.85, 0.95],
    jawOffsetY: -0.094,
    jawOffsetZ: 0.049,
    chinWidth: 0.082,
    chinDrop: -0.158,
    cheekProminence: 0.024,
    browDepth: 0.02,
    browHeight: 0.056,
    noseWidth: 0.025,
    noseLength: 0.057,
    noseProjection: 0.176,
    eyeSpacing: 40,
    eyeWidth: 16.4,
    eyeHeight: 10.4,
    eyeTilt: 0.03,
    eyeY: 117,
    browThick: 7.2,
    browAngle: -1,
    browArch: -9,
    browAsymmetry: 9,
    irisHex: '#312e81',
    lipHex: '#733128',
    mouthStyle: 'grin',
    hairlineDrop: 43,
    facialHair: 'goatee',
  },
};

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function gaussian2D(dx: number, dy: number, sx: number, sy: number): number {
  return Math.exp(-(dx * dx) / (2 * sx * sx) - (dy * dy) / (2 * sy * sy));
}

function evalSculptedHeadPoint(
  ux: number,
  uy: number,
  uz: number,
  fp: FaceShapeProfile,
  isFemale: boolean,
): [number, number, number] {
  const rx = 0.158 * fp.craniumScale[0];
  const ry = 0.184 * fp.craniumScale[1];
  const rz = 0.172 * fp.craniumScale[2];

  let px = ux * rx;
  let py = uy * ry;
  let pz = uz * rz;

  const absX = Math.abs(ux);
  const signX = ux >= 0 ? 1 : -1;
  const frontMask = smoothstep(0.05, 0.65, uz);

  // 1. Human cranium occiput & temple narrowing (replaces ball silhouette in side/3-4 views)
  const backCranium =
    smoothstep(-0.1, -0.75, uz) * smoothstep(-0.22, 0.35, uy);
  pz -= 0.011 * backCranium;

  const templeFactor =
    smoothstep(0.42, 0.88, absX) *
    Math.max(0, 1 - Math.abs(uy - 0.3) / 0.36) *
    smoothstep(-0.2, 0.45, uz);
  px -= signX * 0.01 * templeFactor;

  // 2. Smooth brow & forehead plane (no boxy browRidge)
  const browWeight =
    smoothstep(0.5, 0.88, uz) *
    Math.exp(-Math.pow((uy - 0.25) / 0.11, 2)) *
    (1 - smoothstep(0.32, 0.72, absX));
  pz += (0.003 + fp.browDepth * 0.22) * browWeight;

  // 3. Soft recessed eye sockets so eyes sit naturally under the brow
  const eyeSocket =
    gaussian2D(absX - 0.33, uy - 0.06, 0.15, 0.095) *
    smoothstep(0.68, 0.92, uz);
  pz -= 0.0075 * eyeSocket;

  // 4. Smooth continuous sculpted cheekbones (wide surface transition, zero spherical bumps)
  const cheekPlane =
    gaussian2D(absX - 0.56, uy + 0.05, 0.25, 0.14) *
    smoothstep(0.15, 0.78, uz);
  const cheekBroaden = (isFemale ? 0.0035 : 0.0045) + fp.cheekProminence * 0.18;
  px += signX * cheekBroaden * cheekPlane;
  pz += 0.0035 * cheekPlane;

  // 5. Smooth integrated 3D nose bridge & tip directly sculpted from head vertices
  if (uz > 0.55 && uy > -0.22 && uy < 0.26 && absX < 0.26) {
    const noseSpan = 0.085 + fp.noseWidth * 1.4;
    const bridgeRidge = Math.exp(-Math.pow(ux / noseSpan, 2));
    const bridgeVertical =
      smoothstep(0.22, 0.08, uy) * smoothstep(-0.19, -0.08, uy);
    const tipBump =
      gaussian2D(ux, uy + 0.135, noseSpan * 1.15, 0.052) *
      smoothstep(0.75, 0.96, uz);
    const noseProj =
      (fp.noseProjection - 0.158) * 0.55 + (isFemale ? 0.011 : 0.014);
    pz += (0.0075 * bridgeRidge * bridgeVertical + noseProj * tipBump) * frontMask;

    // Subtle nostril flare at nasal base
    const nostril =
      gaussian2D(absX - noseSpan * 0.95, uy + 0.145, 0.048, 0.032) *
      smoothstep(0.78, 0.95, uz);
    px += signX * 0.003 * nostril;
    pz += 0.004 * nostril;
  }

  // 6. Smooth lower-face plane, subtle natural lips, smooth under-lip hollow, and tapered jawline/chin
  if (uy < -0.08) {
    const lowerFactor = smoothstep(-0.08, -0.82, uy);
    const jawRatio = THREE.MathUtils.clamp(
      fp.jawScale[0] / fp.craniumScale[0],
      0.78,
      1.12,
    );

    // Subtle facial taper from cheek to jaw angle, then smooth convergence toward chin
    const chinConvergence = smoothstep(0.15, 0.85, uz) * smoothstep(-0.24, -0.85, uy);
    const chinWidthNorm = THREE.MathUtils.clamp(fp.chinWidth / 0.112, 0.44, 1.0);
    const widthMult =
      1 +
      (jawRatio - 1) * lowerFactor * 0.52 -
      (0.28 - 0.14 * chinWidthNorm) * chinConvergence;
    px *= widthMult;

    // Gentle flattening across lower-front mouth/chin plane so head doesn't read like a sphere
    const lowerFrontFlat =
      smoothstep(0.55, 0.92, uz) *
      smoothstep(-0.12, -0.3, uy) *
      smoothstep(-0.88, -0.58, uy) *
      (1 - smoothstep(0.38, 0.72, absX));
    pz -= 0.006 * lowerFrontFlat;

    // Delicate lip plane (very subtle, cleanly blending into cheeks)
    const lipContour =
      gaussian2D(ux, uy + 0.34, 0.15, 0.045) * smoothstep(0.76, 0.95, uz);
    pz += 0.0032 * lipContour;

    // Smooth mentolabial hollow directly below lower lip (prevents any ball-like bump!)
    const underLipHollow =
      gaussian2D(ux, uy + 0.46, 0.19, 0.065) * smoothstep(0.72, 0.94, uz);
    pz -= 0.0045 * underLipHollow;

    // Natural subtle chin forward & downward contour at bottom of jaw
    const chinContour =
      gaussian2D(ux, uy + 0.68, 0.2 + 0.08 * chinWidthNorm, 0.14) *
      smoothstep(0.55, 0.9, uz);
    pz += 0.0075 * chinContour;
    py -= 0.011 * smoothstep(-0.42, -0.92, uy) * (0.5 + 0.5 * frontMask);

    // Smoothly tuck rear underside of jaw into the neck for crisp side/3-4 silhouette
    const underJawTuck = smoothstep(-0.62, -0.96, uy) * smoothstep(0.5, -0.25, uz);
    py += 0.018 * underJawTuck;
    pz += 0.012 * underJawTuck * smoothstep(0.0, 0.6, uz);
  }

  return [px, py, pz];
}

function createSculptedHeadGeometry(
  fp: FaceShapeProfile,
  isFemale: boolean,
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, 56, 44);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i);
    const uy = pos.getY(i);
    const uz = pos.getZ(i);

    const [px, py, pz] = evalSculptedHeadPoint(ux, uy, uz, fp, isFemale);
    pos.setXYZ(i, px, py, pz);

    // Clean continuous UV mapping: front hemisphere maps smoothly onto face texture,
    // side/back hemisphere tapers smoothly into the pure-skin margin so zero seams appear.
    const yaw = Math.atan2(ux, Math.max(0.001, uz));
    const theta = Math.acos(THREE.MathUtils.clamp(uy, -1, 1));
    const frontBlend = smoothstep(-0.08, 0.25, uz);
    const rawU = 0.5 + yaw / (0.72 * Math.PI);
    const rawV = 1 - (theta - 0.2 * Math.PI) / (0.62 * Math.PI);

    const sideU = ux >= 0 ? 0.985 : 0.015;
    const clampedU = THREE.MathUtils.clamp(rawU, 0.015, 0.985);
    const clampedV = THREE.MathUtils.clamp(rawV, 0.02, 0.98);

    const finalU = THREE.MathUtils.lerp(sideU, clampedU, frontBlend);
    const finalV = THREE.MathUtils.lerp(0.5, clampedV, frontBlend);
    uv.setXY(i, finalU, finalV);
  }

  pos.needsUpdate = true;
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createFittedBeardGeometry(
  fp: FaceShapeProfile,
  isFemale: boolean,
): THREE.BufferGeometry {
  // Lower-hemisphere shell conformed strictly to the sculpted jaw & chin vertices
  const geo = new THREE.SphereGeometry(
    1,
    40,
    20,
    0,
    Math.PI * 2,
    Math.PI * 0.57,
    Math.PI * 0.4,
  );
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i);
    const uy = pos.getY(i);
    const uz = pos.getZ(i);
    const [px, py, pz] = evalSculptedHeadPoint(ux, uy, uz, fp, isFemale);

    // Keep upper mouth / under-lip center open so beard frames chin & jawline cleanly
    const centerMouthMask =
      smoothstep(0.65, 0.92, uz) * smoothstep(-0.48, -0.22, uy) * (1 - smoothstep(0.16, 0.38, Math.abs(ux)));
    const offset = 0.0038 * (1 - centerMouthMask);
    pos.setXYZ(
      i,
      px + ux * offset,
      py + uy * offset * 0.4,
      pz + Math.max(0, uz) * offset * 0.85,
    );
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createFaceTexture(config: FighterConfig): THREE.CanvasTexture {
  const fp = FACE_SHAPE_PROFILES[config.id];
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);

  const skinHex = '#' + config.appearance.skinTone.toString(16).padStart(6, '0');
  const hairHex = '#' + config.appearance.hairColor.toString(16).padStart(6, '0');
  ctx.fillStyle = skinHex;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle tonal modeling strictly inside the central face oval + crisp nose-bridge sheen
  const grad = ctx.createRadialGradient(128, 114, 16, 128, 124, 108);
  grad.addColorStop(0, 'rgba(255,252,246,0.2)');
  grad.addColorStop(0.55, 'rgba(255,244,232,0.05)');
  grad.addColorStop(1, 'rgba(38,16,8,0.06)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const noseHighlight = ctx.createLinearGradient(124, 108, 132, 146);
  noseHighlight.addColorStop(0, 'rgba(255,250,245,0.24)');
  noseHighlight.addColorStop(1, 'rgba(255,250,245,0)');
  ctx.fillStyle = noseHighlight;
  ctx.fillRect(124, 108, 8, 36);

  // Subtle forehead hairline contour
  ctx.fillStyle = hairHex;
  ctx.globalAlpha = 0.22;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(236, 0);
  ctx.lineTo(236, fp.hairlineDrop + 4);
  ctx.quadraticCurveTo(128, fp.hairlineDrop - 14, 20, fp.hairlineDrop + 4);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  // Soft natural cheek warmth (no bright round spots or dark circles)
  const cheekX = 128 - fp.eyeSpacing - 6;
  const cheekX2 = 128 + fp.eyeSpacing + 6;
  ctx.fillStyle =
    config.gender === 'female' ? 'rgba(225,95,120,0.12)' : 'rgba(165,78,52,0.07)';
  ctx.beginPath();
  ctx.ellipse(cheekX, fp.eyeY + 24, 20, 9, -0.15, 0, Math.PI * 2);
  ctx.ellipse(cheekX2, fp.eyeY + 24, 20, 9, 0.15, 0, Math.PI * 2);
  ctx.fill();

  // Expressive per-character eyes
  const eyeY = fp.eyeY;
  const eyePairs: Array<{ ex: number; side: -1 | 1 }> = [
    { ex: 128 - fp.eyeSpacing, side: -1 },
    { ex: 128 + fp.eyeSpacing, side: 1 },
  ];
  for (const { ex, side } of eyePairs) {
    ctx.save();
    ctx.translate(ex, eyeY);
    ctx.rotate(side * fp.eyeTilt);

    // Orbital socket depth
    ctx.fillStyle = 'rgba(42,18,10,0.18)';
    ctx.beginPath();
    ctx.ellipse(0, -2, fp.eyeWidth + 5, fp.eyeHeight + 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bright sclera
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, 0, fp.eyeWidth, fp.eyeHeight, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rich iris + limbal ring
    const irisR = Math.min(fp.eyeHeight * 0.84, 8.2);
    ctx.fillStyle = fp.irisHex;
    ctx.beginPath();
    ctx.arc(0, 0, irisR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(12,8,6,0.62)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Pupil + dual catchlights
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(0, 0, irisR * 0.54, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-2.5, -2.5, 2.4, 0, Math.PI * 2);
    ctx.arc(2.3, 2.1, 1.1, 0, Math.PI * 2);
    ctx.fill();

    // Upper lash line (with winged liner for female fighters)
    ctx.strokeStyle = '#120f16';
    ctx.lineWidth = config.gender === 'female' ? 4.6 : 3.6;
    ctx.beginPath();
    ctx.ellipse(0, 0.5, fp.eyeWidth + 0.5, fp.eyeHeight + 0.5, 0, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();

    if (config.gender === 'female') {
      ctx.beginPath();
      ctx.moveTo(side * fp.eyeWidth, -1);
      ctx.lineTo(side * (fp.eyeWidth + 5.5), -5);
      ctx.stroke();
    }

    // Subtle lower lid (subtle Indian kajal definition for female fighters)
    ctx.strokeStyle =
      config.gender === 'female' ? 'rgba(20,12,18,0.62)' : 'rgba(30,20,24,0.34)';
    ctx.lineWidth = config.gender === 'female' ? 2.2 : 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, fp.eyeWidth - 0.5, fp.eyeHeight, 0, Math.PI * 0.16, Math.PI * 0.84);
    ctx.stroke();

    ctx.restore();
  }

  // Sculpted per-character eyebrows (width, thickness, angle, arch, asymmetry)
  ctx.strokeStyle = hairHex;
  ctx.lineWidth = fp.browThick;
  ctx.lineCap = 'round';
  const browBaseY = eyeY - fp.eyeHeight - 10;
  // Left eyebrow
  ctx.beginPath();
  ctx.moveTo(128 - fp.eyeSpacing - 22, browBaseY - fp.browAngle * 0.5);
  ctx.quadraticCurveTo(
    128 - fp.eyeSpacing,
    browBaseY + fp.browArch,
    128 - fp.eyeSpacing + 20,
    browBaseY + fp.browAngle * 0.5,
  );
  ctx.stroke();
  // Right eyebrow (supports cocky raised eyebrow asymmetry!)
  const rAsym = -fp.browAsymmetry;
  ctx.beginPath();
  ctx.moveTo(128 + fp.eyeSpacing + 22, browBaseY - fp.browAngle * 0.5 + rAsym);
  ctx.quadraticCurveTo(
    128 + fp.eyeSpacing,
    browBaseY + fp.browArch + rAsym,
    128 + fp.eyeSpacing - 20,
    browBaseY + fp.browAngle * 0.5 + rAsym * 0.3,
  );
  ctx.stroke();

  // Brow furrow crease for fierce/heavy characters
  if (config.id === 'MNOJ' || config.id === 'DARSHIL') {
    // Brow furrow crease for fierce/focused characters
    ctx.strokeStyle = 'rgba(55,26,14,0.35)';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(123, browBaseY + 2);
    ctx.lineTo(123, browBaseY + 12);
    ctx.moveTo(133, browBaseY + 2);
    ctx.lineTo(133, browBaseY + 12);
    ctx.stroke();

    // Traditional saffron-kumkum tilak strictly for MNOJ (DARSHIL photo reference has a clean forehead)
    if (config.id === 'MNOJ') {
      ctx.strokeStyle = '#ea580c';
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(128, 70);
      ctx.lineTo(128, 88);
      ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(128, 86, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (config.id === 'BALLU MAMA') {
    // Crisp energetic desi kumkum tilak dot between brows
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(128, 83, 3.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.arc(128, 83, 1.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (config.gender === 'female') {
    // Delicate authentic Indian bindi between brows for DRSHTI & GNJN
    ctx.fillStyle = config.id === 'DRSHTI' ? '#be123c' : '#047857';
    ctx.beginPath();
    ctx.arc(128, 86, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(128, 86, 1.0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Nose bridge highlight & nostrils shadow
  const noseLenPx = fp.noseLength * 420;
  const noseW = fp.noseWidth * 320;
  ctx.strokeStyle = 'rgba(255,248,238,0.26)';
  ctx.lineWidth = Math.max(2.2, noseW * 0.34);
  ctx.beginPath();
  ctx.moveTo(128, eyeY + 1);
  ctx.lineTo(128, eyeY + noseLenPx);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(62,30,16,0.4)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(128 - noseW * 0.72, eyeY + noseLenPx + 3);
  ctx.quadraticCurveTo(128, eyeY + noseLenPx + 9, 128 + noseW * 0.72, eyeY + noseLenPx + 3);
  ctx.stroke();

  // Character-specific facial hair & jawline detailing
  if (fp.facialHair === 'gurjar_full') {
    // MNOJ: iconic curled desi mustache + full sculpted beard
    ctx.fillStyle = '#171210';
    ctx.beginPath();
    ctx.moveTo(82, 165);
    ctx.quadraticCurveTo(106, 146, 128, 154);
    ctx.quadraticCurveTo(150, 146, 174, 165);
    ctx.quadraticCurveTo(152, 173, 128, 164);
    ctx.quadraticCurveTo(104, 173, 82, 165);
    ctx.fill();

    ctx.fillStyle = 'rgba(22,16,14,0.92)';
    ctx.beginPath();
    ctx.ellipse(128, 198, 52, 30, 0, 0, Math.PI);
    ctx.fill();
  } else if (fp.facialHair === 'goatee') {
    // DU-SANT: crisp stylish chin goatee & faint mustache line
    ctx.fillStyle = 'rgba(24,18,15,0.68)';
    ctx.beginPath();
    ctx.ellipse(128, 190, 22, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(24,18,15,0.58)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(108, 162);
    ctx.quadraticCurveTo(128, 156, 148, 162);
    ctx.stroke();
  } else if (fp.facialHair === 'boss_mustache') {
    // DARSHIL: rugged square-jaw stubble contour + bold confident Indian mustache
    ctx.fillStyle = 'rgba(28,20,16,0.22)';
    ctx.beginPath();
    ctx.ellipse(128, 191, 48, 28, 0, 0, Math.PI);
    ctx.fill();

    ctx.fillStyle = hairHex;
    ctx.beginPath();
    ctx.moveTo(88, 162);
    ctx.quadraticCurveTo(108, 146, 128, 153);
    ctx.quadraticCurveTo(148, 146, 168, 162);
    ctx.quadraticCurveTo(149, 169, 128, 162);
    ctx.quadraticCurveTo(107, 169, 88, 162);
    ctx.fill();
  } else if (fp.facialHair === 'stubble') {
    // Rugged square-jaw stubble contour
    ctx.fillStyle = 'rgba(28,20,16,0.22)';
    ctx.beginPath();
    ctx.ellipse(128, 191, 48, 28, 0, 0, Math.PI);
    ctx.fill();
  } else if (fp.facialHair === 'darshil_beard') {
    // Photo-matched DARSHIL grooming: clean sharp sideburns tapering into sculpted boxed jaw beard, chin goatee & neat mustache
    ctx.fillStyle = 'rgba(22,15,12,0.78)';
    ctx.beginPath();
    ctx.moveTo(46, 134);
    ctx.quadraticCurveTo(56, 178, 88, 206);
    ctx.quadraticCurveTo(128, 228, 168, 206);
    ctx.quadraticCurveTo(200, 178, 210, 134);
    ctx.lineTo(198, 138);
    ctx.quadraticCurveTo(186, 176, 158, 194);
    ctx.quadraticCurveTo(128, 204, 98, 194);
    ctx.quadraticCurveTo(70, 176, 58, 138);
    ctx.closePath();
    ctx.fill();

    // Sculpted chin goatee & soul-patch framing the lower lip naturally
    ctx.fillStyle = 'rgba(20,14,11,0.86)';
    ctx.beginPath();
    ctx.moveTo(106, 192);
    ctx.quadraticCurveTo(128, 178, 150, 192);
    ctx.quadraticCurveTo(146, 218, 128, 222);
    ctx.quadraticCurveTo(110, 218, 106, 192);
    ctx.fill();

    // Clean groomed mustache following upper-lip arch
    ctx.fillStyle = '#18110e';
    ctx.beginPath();
    ctx.moveTo(96, 166);
    ctx.quadraticCurveTo(112, 153, 128, 158);
    ctx.quadraticCurveTo(144, 153, 160, 166);
    ctx.quadraticCurveTo(144, 169, 128, 164);
    ctx.quadraticCurveTo(112, 169, 96, 166);
    ctx.fill();
  } else if (fp.facialHair === 'sideburns') {
    // C-YAN: bold street sideburns & light chin shadow
    ctx.fillStyle = hairHex;
    ctx.fillRect(36, 108, 14, 48);
    ctx.fillRect(206, 108, 14, 48);
    ctx.fillStyle = 'rgba(30,22,18,0.14)';
    ctx.beginPath();
    ctx.ellipse(128, 193, 42, 22, 0, 0, Math.PI);
    ctx.fill();
  }

  // Distinct per-character natural lips & expression (zero harsh dark ring below lower lip)
  ctx.strokeStyle = fp.lipHex;
  ctx.lineWidth = config.gender === 'female' ? 4.4 : 3.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (fp.mouthStyle === 'grin' || fp.mouthStyle === 'mischief') {
    // Wide charismatic / mischievous smile with crisp tooth glint
    ctx.fillStyle = '#fffaf5';
    ctx.beginPath();
    ctx.moveTo(106, 166);
    ctx.quadraticCurveTo(128, 181, 152, 165);
    ctx.quadraticCurveTo(128, 171, 106, 166);
    ctx.fill();
    ctx.stroke();
  } else if (fp.mouthStyle === 'hearty') {
    ctx.moveTo(106, 167);
    ctx.quadraticCurveTo(128, 178, 150, 166);
    ctx.stroke();
  } else if (fp.mouthStyle === 'smirk') {
    ctx.moveTo(109, 170);
    ctx.quadraticCurveTo(128, 173, 149, 164);
    ctx.stroke();
  } else if (fp.mouthStyle === 'fierce') {
    ctx.moveTo(110, 170);
    ctx.quadraticCurveTo(128, 175, 147, 166);
    ctx.stroke();
  } else if (fp.mouthStyle === 'stern') {
    ctx.moveTo(109, 172);
    ctx.quadraticCurveTo(128, 168, 147, 172);
    ctx.stroke();
  } else if (fp.mouthStyle === 'calm') {
    ctx.moveTo(113, 170);
    ctx.quadraticCurveTo(128, 172, 143, 169);
    ctx.stroke();
  } else {
    // focused
    ctx.moveTo(111, 170);
    ctx.quadraticCurveTo(128, 173, 145, 167);
    ctx.stroke();
  }

  // Soft lower-lip fullness tint (smooth transition toward chin)
  ctx.fillStyle = fp.lipHex;
  ctx.globalAlpha = config.gender === 'female' ? 0.34 : 0.2;
  ctx.beginPath();
  ctx.ellipse(128, 174, 13, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0,0,0,0.62)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.3)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

function createOutfitFabricTexture(
  baseColor: number,
  secondaryColor: number,
  accentColor: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const baseHex = '#' + baseColor.toString(16).padStart(6, '0');
  const secHex = '#' + secondaryColor.toString(16).padStart(6, '0');
  const accHex = '#' + accentColor.toString(16).padStart(6, '0');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Diagonal woven sportswear / jacket twill grain
  ctx.strokeStyle = 'rgba(255,255,255,0.045)';
  ctx.lineWidth = 2;
  for (let i = -256; i < 512; i += 8) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 256, 256);
    ctx.stroke();
  }

  // Subtle horizontal chest yoke panel, athletic pec-fold vignette & stitched seam
  const torsoDepth = ctx.createLinearGradient(0, 0, 0, 256);
  torsoDepth.addColorStop(0, 'rgba(255,255,255,0.12)');
  torsoDepth.addColorStop(0.42, 'rgba(255,255,255,0.02)');
  torsoDepth.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = torsoDepth;
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = secHex;
  ctx.globalAlpha = 0.24;
  ctx.fillRect(0, 0, 256, 62);
  ctx.globalAlpha = 1;

  // Dual sporty accent piping stripes
  ctx.fillStyle = accHex;
  ctx.fillRect(114, 0, 14, 256);
  ctx.fillRect(132, 0, 6, 256);

  // Dark seam outlines for crisp jacket tailoring
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(111, 0, 3, 256);
  ctx.fillRect(138, 0, 3, 256);
  ctx.fillRect(0, 61, 256, 3);

  // Subtle hem ribbing at bottom of torso
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(0, 232, 256, 24);
  ctx.fillStyle = accHex;
  ctx.fillRect(0, 228, 256, 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPantsTexture(
  pantsColor: number,
  accentColor: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const baseHex = '#' + pantsColor.toString(16).padStart(6, '0');
  const accHex = '#' + accentColor.toString(16).padStart(6, '0');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Fine denim / cargo weave
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  for (let y = 0; y < 256; y += 5) {
    ctx.fillRect(0, y, 256, 2);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let x = 0; x < 256; x += 6) {
    ctx.fillRect(x, 0, 2, 256);
  }

  // Athletic side stripe + knee panel stitching
  ctx.fillStyle = accHex;
  ctx.fillRect(122, 0, 10, 256);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(119, 0, 3, 256);
  ctx.fillRect(132, 0, 3, 256);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 104, 88, 44);
  ctx.strokeRect(150, 104, 88, 44);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBlazerFabricTexture(baseColor: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const baseHex = '#' + baseColor.toString(16).padStart(6, '0');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Fine matte woven wool/cotton suiting twill grain (zero sporty stripes)
  ctx.strokeStyle = 'rgba(255,244,230,0.035)';
  ctx.lineWidth = 1.5;
  for (let i = -256; i < 512; i += 6) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 256, 256);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(20,10,6,0.06)';
  ctx.lineWidth = 1.2;
  for (let y = 0; y < 256; y += 8) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  // Subtle vertical tailored princess-seam tailoring lines
  ctx.strokeStyle = 'rgba(38,16,8,0.18)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(76, 16);
  ctx.lineTo(72, 240);
  ctx.moveTo(180, 16);
  ctx.lineTo(184, 240);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTailoredTrouserTexture(pantsColor: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const baseHex = '#' + pantsColor.toString(16).padStart(6, '0');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle dark charcoal tailored weave (clean formal slacks without cargo patches/stripes)
  ctx.fillStyle = 'rgba(255,255,255,0.025)';
  for (let y = 0; y < 256; y += 4) {
    ctx.fillRect(0, y, 256, 1.5);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let x = 0; x < 256; x += 6) {
    ctx.fillRect(x, 0, 1.5, 256);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildFighterRig(config: FighterConfig): FighterRig {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const flashMaterials: THREE.MeshStandardMaterial[] = [];
  const baseEmissives: THREE.Color[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T, flashable = true): T => {
    materials.push(m);
    if (flashable && m instanceof THREE.MeshStandardMaterial) {
      flashMaterials.push(m);
      baseEmissives.push(m.emissive.clone());
    }
    return m;
  };

  const a = config.appearance;
  const isFemale = config.gender === 'female';
  const isTailoredBlazer = config.id === 'DARSHIL';

  const outfitTex = isTailoredBlazer
    ? createBlazerFabricTexture(a.primaryColor)
    : createOutfitFabricTexture(a.primaryColor, a.secondaryColor, a.accentColor);
  const pantsTex = isTailoredBlazer
    ? createTailoredTrouserTexture(a.pantsColor)
    : createPantsTexture(a.pantsColor, a.accentColor);
  const faceTex = createFaceTexture(config);
  const shadowTex = createContactShadowTexture();
  textures.push(outfitTex, pantsTex, faceTex, shadowTex);

  // Subtle procedural micro-weave bump maps for Tekken-style cloth, leather & skin sheen under rim lights
  const makeMicroBump = (contrast: number, grainSize: number) => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const cx = c.getContext('2d')!;
    cx.fillStyle = '#808080';
    cx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += grainSize) {
      for (let x = 0; x < 128; x += grainSize) {
        const delta = Math.floor((Math.random() - 0.5) * contrast);
        const v = Math.max(0, Math.min(255, 128 + delta));
        cx.fillStyle = `rgb(${v},${v},${v})`;
        cx.fillRect(x, y, grainSize, grainSize);
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(4, 4);
    textures.push(t);
    return t;
  };
  const clothBump = makeMicroBump(46, 2);
  const leatherBump = makeMicroBump(32, 3);
  const skinBump = makeMicroBump(18, 2);

  // Calibrated PBR material separation (roughness contrast + subtle sweat/sheen highlights)
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: a.skinTone,
      bumpMap: skinBump,
      bumpScale: 0.004,
      roughness: 0.4,
      metalness: 0.05,
      envMapIntensity: 1.18,
      emissive: new THREE.Color(a.skinTone).multiplyScalar(0.05),
    }),
  );
  const faceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: faceTex,
      bumpMap: skinBump,
      bumpScale: 0.003,
      roughness: 0.42,
      metalness: 0.04,
      envMapIntensity: 1.12,
      emissive: new THREE.Color(a.skinTone).multiplyScalar(0.06),
    }),
  );
  const primaryMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: outfitTex,
      bumpMap: clothBump,
      bumpScale: isTailoredBlazer ? 0.012 : 0.016,
      roughness: isTailoredBlazer ? 0.72 : 0.68,
      metalness: isTailoredBlazer ? 0.04 : 0.07,
    }),
  );
  const secondaryMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: a.secondaryColor,
      bumpMap: clothBump,
      bumpScale: 0.01,
      roughness: isTailoredBlazer ? 0.58 : 0.38,
      metalness: isTailoredBlazer ? 0.06 : 0.24,
    }),
  );
  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: a.accentColor,
      roughness: isTailoredBlazer ? 0.54 : 0.24,
      metalness: isTailoredBlazer ? 0.14 : 0.62,
      emissive: new THREE.Color(a.accentColor).multiplyScalar(
        isTailoredBlazer ? 0.02 : 0.18,
      ),
    }),
  );
  const pantsMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: pantsTex,
      bumpMap: clothBump,
      bumpScale: 0.015,
      roughness: isTailoredBlazer ? 0.7 : 0.76,
      metalness: 0.04,
    }),
  );
  const shoeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: a.shoeColor,
      bumpMap: leatherBump,
      bumpScale: 0.012,
      roughness: isTailoredBlazer ? 0.36 : 0.32,
      metalness: isTailoredBlazer ? 0.08 : 0.22,
    }),
  );
  const soleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isTailoredBlazer ? 0xffffff : 0xf4f4f5,
      roughness: 0.62,
      metalness: 0.05,
    }),
  );
  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: a.hairColor,
      roughness: isTailoredBlazer ? 0.56 : 0.42,
      metalness: isTailoredBlazer ? 0.08 : 0.16,
    }),
  );
  const metalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.18,
      metalness: 0.92,
    }),
  );
  const silverMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.22,
      metalness: 0.88,
    }),
  );
  const kalawaMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.72,
      metalness: 0.05,
    }),
  );

  const root = new THREE.Group();
  root.name = `Fighter_${config.id}`;

  // Grounded contact shadow scaled to heroic fighter footprint
  const contactShadow = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.02, 1.38)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      }),
      false,
    ),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.025;
  root.add(contactShadow);

  // Special-ready energy aura ring around feet
  const specialAura = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.68, 0.96, 32)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: a.vfxColor,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
      false,
    ),
  );
  specialAura.rotation.x = -Math.PI / 2;
  specialAura.position.y = 0.04;
  root.add(specialAura);

  // Heroic commanding fighting stature (1.32x athletic presence with balanced 1:7.2 head-to-body ratio)
  const bodyPivot = new THREE.Group();
  bodyPivot.scale.setScalar(a.heightScale * FIGHTER_BASE_SCALE);
  root.add(bodyPivot);

  // Pelvis (center of articulated hierarchy)
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 1.1, 0);
  bodyPivot.add(pelvis);

  // Sculpted pelvis/hips using LatheGeometry
  const hipLathePts = [
    new THREE.Vector2(0.01, -0.14),
    new THREE.Vector2(0.205 * a.hipWidth, -0.115),
    new THREE.Vector2(0.245 * a.hipWidth, 0.0),
    new THREE.Vector2(0.215 * a.waistWidth, 0.145),
    new THREE.Vector2(0.01, 0.155),
  ];
  const pelvisMesh = new THREE.Mesh(
    trackGeo(new THREE.LatheGeometry(hipLathePts, 20)),
    pantsMat,
  );
  pelvisMesh.scale.set(1.06, 1.0, 0.75);
  pelvisMesh.castShadow = true;
  pelvisMesh.receiveShadow = true;
  pelvis.add(pelvisMesh);

  // Layered belt, buckle & hip tailoring
  if (isTailoredBlazer) {
    // Sleek black leather belt + rectangular brushed silver pin-buckle (matching reference)
    const leatherBeltMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0e0f12,
        roughness: 0.34,
        metalness: 0.16,
      }),
    );
    const belt = new THREE.Mesh(
      trackGeo(
        new THREE.CylinderGeometry(
          0.22 * a.waistWidth,
          0.228 * a.hipWidth,
          0.058,
          20,
        ),
      ),
      leatherBeltMat,
    );
    belt.scale.set(1.06, 1, 0.77);
    belt.position.y = 0.118;
    belt.castShadow = true;
    pelvis.add(belt);

    const silverBuckle = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.082, 0.068, 0.036)),
      silverMat,
    );
    silverBuckle.position.set(0, 0.118, 0.172);
    pelvis.add(silverBuckle);

    const buckleInner = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.048, 0.042, 0.04)),
      leatherBeltMat,
    );
    buckleInner.position.set(0, 0.118, 0.174);
    pelvis.add(buckleInner);

    // Tailored blazer lower coat skirt flaps (open at front over belt, fitted sides + center back vent)
    for (const side of [-1, 1] as const) {
      const coatSide = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.145, 0.21, 0.19)),
        primaryMat,
      );
      coatSide.position.set(side * 0.168 * a.hipWidth, 0.05, -0.025);
      coatSide.rotation.set(0.04, side * -0.14, side * -0.06);
      coatSide.castShadow = true;
      pelvis.add(coatSide);

      const coatBackTail = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.155, 0.22, 0.068)),
        primaryMat,
      );
      coatBackTail.position.set(side * 0.088 * a.hipWidth, 0.045, -0.145);
      coatBackTail.rotation.set(0.08, side * 0.08, 0);
      coatBackTail.castShadow = true;
      pelvis.add(coatBackTail);
    }
  } else {
    const belt = new THREE.Mesh(
      trackGeo(
        new THREE.CylinderGeometry(
          0.225 * a.waistWidth,
          0.235 * a.hipWidth,
          0.082,
          20,
        ),
      ),
      secondaryMat,
    );
    belt.scale.set(1.06, 1, 0.77);
    belt.position.y = 0.115;
    belt.castShadow = true;
    pelvis.add(belt);

    const buckle = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.118, 0.09, 0.052)),
      metalMat,
    );
    buckle.position.set(0, 0.115, 0.18);
    pelvis.add(buckle);

    const buckleCore = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.068, 0.048, 0.058)),
      accentMat,
    );
    buckleCore.position.set(0, 0.115, 0.184);
    pelvis.add(buckleCore);

    // Side belt loops / utility accent trim
    const hipTrimGeo = trackGeo(new THREE.BoxGeometry(0.048, 0.095, 0.095));
    for (const side of [-1, 1] as const) {
      const trim = new THREE.Mesh(hipTrimGeo, accentMat);
      trim.position.set(side * 0.235 * a.hipWidth, 0.1, 0.02);
      pelvis.add(trim);
    }
  }

  // Subtle traditional Indian akhada waist patka trim for MNOJ
  if (config.id === 'MNOJ') {
    const patkaBand = new THREE.Mesh(
      trackGeo(
        new THREE.CylinderGeometry(
          0.232 * a.waistWidth,
          0.242 * a.hipWidth,
          0.036,
          20,
        ),
      ),
      metalMat,
    );
    patkaBand.scale.set(1.065, 1, 0.78);
    patkaBand.position.y = 0.072;
    pelvis.add(patkaBand);
  }

  // TORSO
  const torso = new THREE.Group();
  torso.position.set(0, 0.14, 0);
  pelvis.add(torso);

  const torsoCenter = new THREE.Object3D();
  torsoCenter.position.set(0, 0.34, 0);
  torso.add(torsoCenter);

  // Sculpted athletic upper body (tapered V-frame for male, poised athletic silhouette for female)
  const chestPts = isFemale
    ? [
        new THREE.Vector2(0.01, 0.0),
        new THREE.Vector2(0.182 * a.waistWidth, 0.02),
        new THREE.Vector2(0.168 * a.waistWidth, 0.16),
        new THREE.Vector2(0.242 * a.torsoWidth, 0.36),
        new THREE.Vector2(0.262 * a.shoulderScale, 0.49),
        new THREE.Vector2(0.185 * a.shoulderScale, 0.565),
        new THREE.Vector2(0.082, 0.585),
      ]
    : [
        new THREE.Vector2(0.01, 0.0),
        new THREE.Vector2(0.205 * a.waistWidth, 0.02),
        new THREE.Vector2(0.218 * a.waistWidth, 0.165),
        new THREE.Vector2(0.305 * a.torsoWidth, 0.39),
        new THREE.Vector2(0.332 * a.shoulderScale, 0.515),
        new THREE.Vector2(0.235 * a.shoulderScale, 0.595),
        new THREE.Vector2(0.105, 0.615),
      ];
  const torsoMesh = new THREE.Mesh(
    trackGeo(new THREE.LatheGeometry(chestPts, 22)),
    primaryMat,
  );
  torsoMesh.scale.set(1.08, 1.0, 0.74);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torso.add(torsoMesh);

  if (isTailoredBlazer) {
    // DARSHIL Photo-Matched Outfit: crisp black collared button-down shirt inside open cognac blazer
    const innerShirt = new THREE.Mesh(
      trackGeo(
        new THREE.CylinderGeometry(
          0.135 * a.torsoWidth,
          0.112 * a.waistWidth,
          0.54,
          16,
        ),
      ),
      secondaryMat,
    );
    innerShirt.position.set(0, 0.31, 0.116);
    innerShirt.scale.set(1.02, 1, 0.64);
    torso.add(innerShirt);

    // Subtle front dress shirt placket & metallic dark buttons
    const shirtPlacket = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.032, 0.44, 0.014)),
      secondaryMat,
    );
    shirtPlacket.position.set(0, 0.25, 0.206);
    torso.add(shirtPlacket);

    const buttonGeo = trackGeo(new THREE.CylinderGeometry(0.009, 0.009, 0.008, 10));
    const btnMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b2a20,
        roughness: 0.35,
        metalness: 0.35,
      }),
    );
    for (const by of [0.39, 0.31, 0.23, 0.15]) {
      const btn = new THREE.Mesh(buttonGeo, btnMat);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(0, by, 0.214);
      torso.add(btn);
    }

    // Open V-neck dress shirt collar points flanking the neck
    for (const side of [-1, 1] as const) {
      const shirtCollarWing = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.068, 0.095, 0.035)),
        secondaryMat,
      );
      shirtCollarWing.position.set(side * 0.072, 0.545, 0.112);
      shirtCollarWing.rotation.set(0.18, side * 0.34, side * -0.42);
      torso.add(shirtCollarWing);
    }

    // Tailored cognac blazer notched lapels & lower coat pocket flaps
    const lapelGeo = trackGeo(new THREE.BoxGeometry(0.068, 0.38, 0.044));
    for (const side of [-1, 1] as const) {
      const lapel = new THREE.Mesh(lapelGeo, primaryMat);
      lapel.position.set(side * 0.105 * a.torsoWidth, 0.355, 0.178);
      lapel.rotation.set(0.08, side * 0.22, side * -0.2);
      lapel.castShadow = true;
      torso.add(lapel);

      const notch = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.056, 0.088, 0.038)),
        primaryMat,
      );
      notch.position.set(side * 0.118 * a.torsoWidth, 0.515, 0.125);
      notch.rotation.set(0.24, side * 0.32, side * -0.32);
      torso.add(notch);

      const pocketFlap = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.085, 0.022, 0.018)),
        primaryMat,
      );
      pocketFlap.position.set(side * 0.175 * a.torsoWidth, 0.12, 0.195);
      pocketFlap.rotation.y = side * 0.32;
      torso.add(pocketFlap);
    }

    // Single-breasted blazer front buttons
    for (const by of [0.16, 0.07]) {
      const bBtn = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.013, 0.013, 0.01, 12)),
        btnMat,
      );
      bBtn.rotation.x = Math.PI / 2;
      bBtn.position.set(0.062, by, 0.218);
      torso.add(bBtn);
    }

    // Clean cognac blazer neck collar wrap at back/sides + tailored blazer shoulders (no armor/piping)
    const blazerNeckCollar = new THREE.Mesh(
      trackGeo(
        new THREE.TorusGeometry(
          0.146 * a.torsoWidth,
          0.034,
          10,
          20,
          Math.PI * 1.35,
        ),
      ),
      primaryMat,
    );
    blazerNeckCollar.rotation.x = Math.PI / 2 - 0.18;
    blazerNeckCollar.rotation.z = -Math.PI * 0.675;
    blazerNeckCollar.position.set(0, 0.575, -0.015);
    torso.add(blazerNeckCollar);

    const blazerShoulderGeo = trackGeo(
      new THREE.SphereGeometry(0.132 * a.shoulderScale, 16, 12),
    );
    for (const side of [-1, 1] as const) {
      const cap = new THREE.Mesh(blazerShoulderGeo, primaryMat);
      cap.position.set(side * 0.315 * a.shoulderScale, 0.495, 0);
      cap.scale.set(1.06, 0.86, 0.94);
      cap.castShadow = true;
      torso.add(cap);
    }
  } else {
    // Layered jacket front lapels + inner V-shirt + metallic zipper/chest emblem
    const innerShirt = new THREE.Mesh(
      trackGeo(
        new THREE.CylinderGeometry(
          0.132 * a.torsoWidth,
          0.108 * a.waistWidth,
          0.48,
          14,
        ),
      ),
      secondaryMat,
    );
    innerShirt.position.set(0, 0.31, 0.115);
    innerShirt.scale.set(1.0, 1, 0.66);
    torso.add(innerShirt);

    const lapelGeo = trackGeo(new THREE.BoxGeometry(0.068, 0.42, 0.055));
    for (const side of [-1, 1] as const) {
      const lapel = new THREE.Mesh(lapelGeo, secondaryMat);
      lapel.position.set(side * 0.115 * a.torsoWidth, 0.34, 0.18);
      lapel.rotation.set(0.08, side * 0.28, side * -0.14);
      lapel.castShadow = true;
      torso.add(lapel);
    }

    // Stylized chest crest / streetwear badge
    const chestBadge = new THREE.Mesh(
      trackGeo(new THREE.OctahedronGeometry(0.042, 0)),
      accentMat,
    );
    chestBadge.position.set(0.11 * a.torsoWidth, 0.43, 0.215);
    chestBadge.scale.set(1, 1.2, 0.45);
    torso.add(chestBadge);

    // Sculpted raised jacket collar (with subtle bandhgala gold piping for SMRT & C-YAN)
    const collar = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.145 * a.torsoWidth, 0.044, 12, 22)),
      secondaryMat,
    );
    collar.rotation.x = Math.PI / 2 - 0.2;
    collar.position.set(0, 0.565, 0.01);
    torso.add(collar);

    if (config.id === 'SMRT' || config.id === 'C-YAN') {
      const collarPiping = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.148 * a.torsoWidth, 0.011, 8, 22)),
        metalMat,
      );
      collarPiping.rotation.x = Math.PI / 2 - 0.2;
      collarPiping.position.set(0, 0.596, 0.016);
      torso.add(collarPiping);
    }

    // Sculpted athletic deltoid / jacket shoulder caps with accent piping
    const shoulderCapGeo = trackGeo(
      new THREE.SphereGeometry(0.138 * a.shoulderScale, 16, 12),
    );
    const shoulderTrimGeo = trackGeo(
      new THREE.TorusGeometry(0.12 * a.shoulderScale, 0.018, 8, 16),
    );
    for (const side of [-1, 1] as const) {
      const cap = new THREE.Mesh(shoulderCapGeo, secondaryMat);
      cap.position.set(side * 0.32 * a.shoulderScale, 0.495, 0);
      cap.scale.set(1.08, 0.88, 0.94);
      cap.castShadow = true;
      torso.add(cap);

      const pipe = new THREE.Mesh(shoulderTrimGeo, accentMat);
      pipe.position.set(side * 0.33 * a.shoulderScale, 0.495, 0);
      pipe.rotation.y = Math.PI / 2;
      torso.add(pipe);
    }
  }

  // Torso accessories
  if (a.accessory === 'gold_chain') {
    const chain = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.162, 0.025, 12, 24)),
      metalMat,
    );
    chain.position.set(0, 0.445, 0.168);
    chain.rotation.x = 0.65;
    torso.add(chain);
    const pendant = new THREE.Mesh(
      trackGeo(new THREE.OctahedronGeometry(0.06, 0)),
      metalMat,
    );
    pendant.position.set(0, 0.305, 0.248);
    torso.add(pendant);
  } else if (a.accessory === 'headphones') {
    const band = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.165, 0.026, 10, 22, Math.PI * 1.4)),
      accentMat,
    );
    band.rotation.x = Math.PI / 2 + 0.35;
    band.rotation.z = -0.6;
    band.position.set(0, 0.525, 0.032);
    torso.add(band);
    const cupGeo = trackGeo(new THREE.CylinderGeometry(0.058, 0.058, 0.044, 14));
    for (const side of [-1, 1] as const) {
      const cup = new THREE.Mesh(cupGeo, secondaryMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(side * 0.155, 0.485, 0.128);
      torso.add(cup);
    }
  } else if (a.accessory === 'shoulder_guards') {
    const guardGeo = trackGeo(new THREE.BoxGeometry(0.185, 0.075, 0.24));
    for (const side of [-1, 1] as const) {
      const g = new THREE.Mesh(guardGeo, accentMat);
      g.position.set(side * 0.355 * a.shoulderScale, 0.565, 0);
      g.rotation.z = side * -0.32;
      g.castShadow = true;
      torso.add(g);
    }
  } else if (a.accessory === 'arcade_scarf') {
    // Original flowing desi-otaku martial-arts scarf draped cleanly around the neck collar
    const scarfRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.168 * a.torsoWidth, 0.042, 12, 24)),
      accentMat,
    );
    scarfRing.rotation.x = Math.PI / 2 - 0.14;
    scarfRing.position.set(0, 0.545, 0.015);
    torso.add(scarfRing);

    const scarfFront = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.088, 0.36, 0.028)),
      accentMat,
    );
    scarfFront.position.set(-0.085, 0.34, 0.215);
    scarfFront.rotation.set(-0.08, 0.08, 0.14);
    scarfFront.castShadow = true;
    torso.add(scarfFront);

    const scarfTrim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.094, 0.046, 0.032)),
      primaryMat,
    );
    scarfTrim.position.set(-0.108, 0.175, 0.228);
    scarfTrim.rotation.set(-0.08, 0.08, 0.14);
    torso.add(scarfTrim);
  }

  // Flowing skirt/kurta hem with golden embroidered border for GNJN
  if (config.id === 'GNJN') {
    const hem = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.215, 0.3, 0.28, 20, 1, true)),
      primaryMat,
    );
    hem.position.set(0, -0.02, 0);
    hem.scale.set(1.03, 1, 0.8);
    hem.material.side = THREE.DoubleSide;
    pelvis.add(hem);

    const hemTrim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.296, 0.013, 8, 24)),
      metalMat,
    );
    hemTrim.rotation.x = Math.PI / 2;
    hemTrim.position.set(0, -0.156, 0);
    hemTrim.scale.set(1.03, 0.8, 1);
    pelvis.add(hemTrim);
  }

  // NECK & HEAD (Individually sculpted 3D cranium, jawline, cheekbones, brow ridge, nose & hairline per fighter)
  const fp = FACE_SHAPE_PROFILES[config.id];
  const neck = new THREE.Group();
  neck.position.set(0, 0.585, 0);
  torso.add(neck);

  const neckMesh = new THREE.Mesh(
    trackGeo(
      new THREE.CylinderGeometry(
        isFemale ? 0.066 : 0.078,
        isFemale ? 0.082 : 0.098,
        0.148,
        14,
      ),
    ),
    skinMat,
  );
  neckMesh.position.y = 0.052;
  neck.add(neckMesh);

  const head = new THREE.Group();
  head.name = `Head_${config.id}`;
  head.position.set(0, 0.21, 0.01);
  neck.add(head);

  // Single continuous sculpted 3D head mesh (smooth cheekbones, brow, integrated nose, jawline, chin — zero ball bumps!)
  const sculptedHeadGeo = trackGeo(createSculptedHeadGeometry(fp, isFemale));
  const headMesh = new THREE.Mesh(sculptedHeadGeo, faceMat);
  headMesh.name = `SculptedHead_${config.id}`;
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  head.add(headMesh);

  // Sculpted 3D beard & mustache fitted smoothly to jaw/upper lip (MNOJ & DARSHIL)
  if (fp.facialHair === 'darshil_beard') {
    const fittedBeard = new THREE.Mesh(
      trackGeo(createFittedBeardGeometry(fp, isFemale)),
      hairMat,
    );
    head.add(fittedBeard);
  }
  if (config.id === 'MNOJ' || config.id === 'DARSHIL') {
    const isBoss = config.id === 'DARSHIL';
    const stacheGeo = trackGeo(
      new THREE.CapsuleGeometry(isBoss ? 0.0085 : 0.013, isBoss ? 0.044 : 0.064, 5, 8),
    );
    for (const side of [-1, 1] as const) {
      const half = new THREE.Mesh(stacheGeo, hairMat);
      half.position.set(
        side * (isBoss ? 0.032 : 0.042),
        isBoss ? -0.044 : -0.045,
        isBoss ? 0.161 : 0.168,
      );
      half.rotation.set(
        isBoss ? 0.12 : 0.16,
        side * (isBoss ? -0.22 : -0.26),
        side * (isBoss ? 1.24 : 1.24),
      );
      head.add(half);
    }
  }

  // Stylized sculpted human ears flush against temples (with subtle Indian ear jewelry)
  const earHelixGeo = trackGeo(new THREE.TorusGeometry(0.024, 0.009, 8, 14, Math.PI * 1.35));
  const earConchaGeo = trackGeo(new THREE.CylinderGeometry(0.019, 0.017, 0.014, 10));
  for (const side of [-1, 1] as const) {
    const earGroup = new THREE.Group();
    earGroup.position.set(side * 0.153 * fp.craniumScale[0], -0.008, -0.01);
    earGroup.rotation.set(0.14, side * 0.2, 0);

    const earBase = new THREE.Mesh(earConchaGeo, skinMat);
    earBase.rotation.z = Math.PI / 2;
    earBase.scale.set(1.25, 1.0, 0.85);

    const earRim = new THREE.Mesh(earHelixGeo, skinMat);
    earRim.rotation.set(0, Math.PI / 2, 0);
    earRim.scale.set(0.85, 1.25, 0.9);

    earGroup.add(earBase, earRim);

    if (isFemale) {
      // Subtle traditional jhumka stud & tiny drop bead below earlobes
      const eMat = config.id === 'DRSHTI' ? metalMat : silverMat;
      const stud = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.0085, 8, 8)),
        eMat,
      );
      stud.position.set(side * 0.006, -0.024, 0.004);
      const drop = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.01, 0.018, 8)),
        eMat,
      );
      drop.position.set(side * 0.006, -0.038, 0.004);
      earGroup.add(stud, drop);
    } else if (config.id === 'DU-SANT' && side === -1) {
      // Single subtle gold baali hoop on left ear
      const baali = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.011, 0.0028, 6, 12)),
        metalMat,
      );
      baali.rotation.y = Math.PI / 2;
      baali.position.set(-0.005, -0.028, 0.004);
      earGroup.add(baali);
    }

    head.add(earGroup);
  }

  // Distinct hairstyles & headwear fitted cleanly to each character's sculpted cranium
  let ponytailOrExtra: THREE.Object3D | null = null;
  const hairCap = new THREE.Mesh(
    trackGeo(
      new THREE.SphereGeometry(0.172, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
    ),
    hairMat,
  );
  hairCap.position.set(0, 0.032, -0.012);
  hairCap.scale.set(
    fp.craniumScale[0] * 0.99,
    fp.craniumScale[1] * 1.01,
    fp.craniumScale[2] * 1.03,
  );
  hairCap.castShadow = true;
  head.add(hairCap);

  if (a.hairStyle === 'spiky') {
    const spikeGeo = trackGeo(new THREE.ConeGeometry(0.054, 0.165, 8));
    const spikeCoords: [number, number, number, number, number][] = [
      [0, 0.22, 0.06, 0.35, 0],
      [-0.08, 0.2, 0.04, 0.25, 0.35],
      [0.08, 0.2, 0.04, 0.25, -0.35],
      [0, 0.23, -0.04, -0.2, 0],
      [-0.1, 0.18, -0.05, -0.25, 0.45],
      [0.1, 0.18, -0.05, -0.25, -0.45],
    ];
    for (const [sx, sy, sz, rx, rz] of spikeCoords) {
      const spike = new THREE.Mesh(spikeGeo, hairMat);
      spike.position.set(sx, sy, sz);
      spike.rotation.set(rx, 0, rz);
      head.add(spike);
    }
  } else if (a.hairStyle === 'windswept') {
    const tuftGeo = trackGeo(new THREE.ConeGeometry(0.072, 0.21, 8));
    for (let i = -1; i <= 1; i++) {
      const t = new THREE.Mesh(tuftGeo, hairMat);
      t.position.set(i * 0.064, 0.19, 0.05);
      t.rotation.set(0.45, 0, -0.42 + i * 0.12);
      head.add(t);
    }
  } else if (a.hairStyle === 'ponytail') {
    const band = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.055, 0.018, 8, 16)),
      accentMat,
    );
    band.position.set(0, 0.14, -0.168);
    band.rotation.x = 0.6;
    head.add(band);

    const ponyGroup = new THREE.Group();
    ponyGroup.position.set(0, 0.13, -0.178);
    const ponyPts = [
      new THREE.Vector2(0.01, -0.42),
      new THREE.Vector2(0.07, -0.28),
      new THREE.Vector2(0.085, -0.12),
      new THREE.Vector2(0.048, 0.0),
    ];
    const ponyMesh = new THREE.Mesh(
      trackGeo(new THREE.LatheGeometry(ponyPts, 14)),
      hairMat,
    );
    ponyMesh.rotation.x = 0.32;
    ponyMesh.castShadow = true;
    ponyGroup.add(ponyMesh);
    head.add(ponyGroup);
    ponytailOrExtra = ponyGroup;
  } else if (a.hairStyle === 'bob') {
    const bobLeft = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.058, 0.2, 6, 10)),
      hairMat,
    );
    bobLeft.position.set(-0.158, -0.02, -0.02);
    bobLeft.rotation.z = 0.12;
    head.add(bobLeft);
    const bobRight = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.058, 0.2, 6, 10)),
      hairMat,
    );
    bobRight.position.set(0.158, -0.02, -0.02);
    bobRight.rotation.z = -0.12;
    head.add(bobRight);
    const streak = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.032, 0.18, 6, 8)),
      accentMat,
    );
    streak.position.set(0.138, 0.02, 0.088);
    streak.rotation.z = -0.22;
    head.add(streak);
  } else if (a.hairStyle === 'snapback') {
    const capDome = new THREE.Mesh(
      trackGeo(
        new THREE.SphereGeometry(0.202, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
      ),
      primaryMat,
    );
    capDome.position.set(0, 0.055, 0);
    head.add(capDome);
    const brim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.255, 0.024, 0.175)),
      accentMat,
    );
    brim.position.set(0, 0.07, -0.206);
    brim.rotation.x = 0.15;
    head.add(brim);
  } else if (a.hairStyle === 'quiff') {
    const quiffMain = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.138, 16, 12)),
      hairMat,
    );
    quiffMain.position.set(0, 0.188, 0.082);
    quiffMain.scale.set(0.95, 0.72, 1.18);
    quiffMain.rotation.x = -0.25;
    quiffMain.castShadow = true;
    head.add(quiffMain);

    const quiffCrest = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.05, 0.128, 6, 10)),
      hairMat,
    );
    quiffCrest.position.set(-0.04, 0.218, 0.108);
    quiffCrest.rotation.set(0.42, 0.18, 0.32);
    head.add(quiffCrest);

    const accentWave = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.026, 0.11, 6, 8)),
      accentMat,
    );
    accentWave.position.set(0.055, 0.218, 0.122);
    accentWave.rotation.set(0.45, -0.14, -0.28);
    head.add(accentWave);
  } else if (a.hairStyle === 'twinbuns') {
    const bunGeo = trackGeo(new THREE.SphereGeometry(0.095, 14, 12));
    const lBun = new THREE.Mesh(bunGeo, hairMat);
    lBun.position.set(-0.168, 0.17, -0.04);
    head.add(lBun);
    const rBun = new THREE.Mesh(bunGeo, hairMat);
    rBun.position.set(0.168, 0.17, -0.04);
    head.add(rBun);
    const ringGeo = trackGeo(new THREE.TorusGeometry(0.085, 0.015, 8, 16));
    const lRing = new THREE.Mesh(ringGeo, accentMat);
    lRing.position.set(-0.148, 0.15, -0.04);
    lRing.rotation.y = Math.PI / 4;
    head.add(lRing);
    const rRing = new THREE.Mesh(ringGeo, accentMat);
    rRing.position.set(0.148, 0.15, -0.04);
    rRing.rotation.y = -Math.PI / 4;
    head.add(rRing);
  } else if (a.hairStyle === 'bandana') {
    const bandana = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.18, 0.032, 10, 20)),
      accentMat,
    );
    bandana.rotation.x = Math.PI / 2;
    bandana.position.set(0, 0.09, 0);
    head.add(bandana);

    // Subtle Indian bandhani gold border trim along bandana edge
    const bandanaTrim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.184, 0.009, 8, 20)),
      metalMat,
    );
    bandanaTrim.rotation.x = Math.PI / 2;
    bandanaTrim.position.set(0, 0.072, 0);
    head.add(bandanaTrim);
    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, 0.08, -0.188);
    const tail1 = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.045, 0.24, 0.016)),
      accentMat,
    );
    tail1.position.set(-0.03, -0.1, -0.03);
    tail1.rotation.z = 0.22;
    const tail2 = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.045, 0.2, 0.016)),
      accentMat,
    );
    tail2.position.set(0.03, -0.08, -0.04);
    tail2.rotation.z = -0.25;
    tailGroup.add(tail1, tail2);
    head.add(tailGroup);
    ponytailOrExtra = tailGroup;
  } else if (a.hairStyle === 'short_beard') {
    const jawBeard = new THREE.Mesh(
      trackGeo(createFittedBeardGeometry(fp, isFemale)),
      hairMat,
    );
    head.add(jawBeard);
  } else if (a.hairStyle === 'pompadour_crest') {
    // Original sculpted swept hero crest with bold gold highlight streak & flowing scarf tail
    const crestBase = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.072, 0.175, 8, 12)),
      hairMat,
    );
    crestBase.position.set(0, 0.195, 0.055);
    crestBase.rotation.set(0.85, 0, 0);
    crestBase.scale.set(1.12, 1, 0.88);
    crestBase.castShadow = true;
    head.add(crestBase);

    const sideSweepL = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.046, 0.13, 6, 10)),
      hairMat,
    );
    sideSweepL.position.set(-0.09, 0.17, 0.01);
    sideSweepL.rotation.set(0.65, 0.22, 0.34);
    head.add(sideSweepL);

    const sideSweepR = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.046, 0.13, 6, 10)),
      hairMat,
    );
    sideSweepR.position.set(0.09, 0.17, 0.01);
    sideSweepR.rotation.set(0.65, -0.22, -0.34);
    head.add(sideSweepR);

    const goldLock = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.025, 0.135, 6, 8)),
      accentMat,
    );
    goldLock.position.set(0.032, 0.22, 0.095);
    goldLock.rotation.set(0.76, -0.1, -0.12);
    head.add(goldLock);

    // Animated back scarf tail mounted cleanly on the upper back collar
    if (a.accessory === 'arcade_scarf') {
      const scarfTailGroup = new THREE.Group();
      scarfTailGroup.position.set(0.06, 0.51, -0.19);
      const backTail = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.092, 0.38, 0.024)),
        accentMat,
      );
      backTail.position.set(0, -0.18, -0.04);
      backTail.rotation.set(0.28, 0, -0.14);
      backTail.castShadow = true;
      scarfTailGroup.add(backTail);
      torso.add(scarfTailGroup);
      ponytailOrExtra = scarfTailGroup;
    }
  } else if (a.hairStyle === 'wavy_pompadour') {
    // DARSHIL Photo-Referenced Hairstyle: thick, layered swept-back wavy quiff/pompadour
    // matching front lifted volume, side fade taper, and full layered back crown
    const waveCurves: Array<{ pts: [number, number, number][]; radius: number }> = [
      // Center-left high lifted front crest sweeping gracefully up & back
      {
        pts: [
          [-0.038, 0.155, 0.155],
          [-0.025, 0.235, 0.115],
          [0.01, 0.252, 0.02],
          [0.018, 0.22, -0.105],
          [0.01, 0.12, -0.188],
        ],
        radius: 0.058,
      },
      // Main crown top wave arch sweeping front-to-back
      {
        pts: [
          [-0.09, 0.145, 0.12],
          [-0.065, 0.222, 0.075],
          [-0.02, 0.238, -0.02],
          [-0.01, 0.205, -0.125],
          [-0.015, 0.1, -0.19],
        ],
        radius: 0.052,
      },
      // Right-of-part swept volume wave
      {
        pts: [
          [0.048, 0.152, 0.142],
          [0.075, 0.214, 0.085],
          [0.088, 0.212, -0.025],
          [0.068, 0.175, -0.13],
          [0.048, 0.092, -0.185],
        ],
        radius: 0.049,
      },
      // Outer left upper temple wave sweeping back
      {
        pts: [
          [-0.132, 0.118, 0.075],
          [-0.142, 0.172, 0.015],
          [-0.126, 0.165, -0.085],
          [-0.095, 0.108, -0.165],
        ],
        radius: 0.044,
      },
      // Outer right upper temple wave sweeping back
      {
        pts: [
          [0.132, 0.118, 0.075],
          [0.142, 0.168, 0.015],
          [0.126, 0.162, -0.085],
          [0.095, 0.105, -0.165],
        ],
        radius: 0.044,
      },
    ];

    for (const w of waveCurves) {
      const curve = new THREE.CatmullRomCurve3(
        w.pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
      );
      const tube = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(curve, 18, w.radius, 10, false)),
        hairMat,
      );
      tube.castShadow = true;
      head.add(tube);
    }

    // Layered back-of-head wavy crown & nape taper (clean back turnaround silhouette)
    const backCrown = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.158, 18, 14)),
      hairMat,
    );
    backCrown.position.set(0, 0.075, -0.055);
    backCrown.scale.set(0.98, 1.02, 1.06);
    backCrown.castShadow = true;
    head.add(backCrown);

    const napeWave = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.088, 0.125, 8, 12)),
      hairMat,
    );
    napeWave.position.set(0, -0.018, -0.108);
    napeWave.rotation.set(0.24, 0, Math.PI / 2);
    napeWave.scale.set(0.92, 1.0, 0.68);
    head.add(napeWave);

    // Clean tapered temple hair blending smoothly down in front of ears
    for (const side of [-1, 1] as const) {
      const templeTaper = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.026, 0.12, 0.068)),
        hairMat,
      );
      templeTaper.position.set(side * 0.145 * fp.craniumScale[0], 0.04, 0.032);
      templeTaper.rotation.z = side * 0.08;
      head.add(templeTaper);
    }
  }

  // Headwear / Eyewear accessories
  if (a.accessory === 'glasses') {
    const frameGeo = trackGeo(new THREE.TorusGeometry(0.045, 0.008, 8, 16));
    const gMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x111827,
        roughness: 0.18,
        metalness: 0.85,
      }),
    );
    const lg = new THREE.Mesh(frameGeo, gMat);
    lg.position.set(-0.061, 0.015, 0.176);
    const rg = new THREE.Mesh(frameGeo, gMat);
    rg.position.set(0.061, 0.015, 0.176);
    const bridge = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.04, 0.01, 0.01)),
      gMat,
    );
    bridge.position.set(0, 0.018, 0.18);
    head.add(lg, rg, bridge);
  } else if (a.accessory === 'cyber_visor') {
    const visor = new THREE.Mesh(
      trackGeo(
        new THREE.CylinderGeometry(
          0.186,
          0.186,
          0.07,
          18,
          1,
          true,
          -Math.PI * 0.32,
          Math.PI * 0.64,
        ),
      ),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x22d3ee,
          emissive: 0x06b6d4,
          emissiveIntensity: 0.72,
          roughness: 0.1,
          metalness: 0.75,
          transparent: true,
          opacity: 0.82,
          side: THREE.DoubleSide,
        }),
      ),
    );
    visor.position.set(0, 0.02, 0.01);
    head.add(visor);
  } else if (a.accessory === 'aviators') {
    const lensMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x111111,
        roughness: 0.08,
        metalness: 0.94,
      }),
    );
    const lensGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.054, 0.02));
    const lLens = new THREE.Mesh(lensGeo, lensMat);
    lLens.position.set(-0.057, 0.015, 0.182);
    const rLens = new THREE.Mesh(lensGeo, lensMat);
    rLens.position.set(0.057, 0.015, 0.182);
    const bar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.176, 0.012, 0.016)),
      metalMat,
    );
    bar.position.set(0, 0.04, 0.187);
    head.add(lLens, rLens, bar);
  }

  // Sculpted reusable limb geometries (organic athletic muscle contours!)
  const upperArmPts = [
    new THREE.Vector2(0.01, -0.36),
    new THREE.Vector2(0.068 * a.limbThickness, -0.35),
    new THREE.Vector2(0.082 * a.limbThickness, -0.2),
    new THREE.Vector2(0.094 * a.limbThickness, -0.07),
    new THREE.Vector2(0.084 * a.limbThickness, 0.0),
    new THREE.Vector2(0.01, 0.01),
  ];
  const upperArmGeo = trackGeo(new THREE.LatheGeometry(upperArmPts, 14));

  const forearmPts = [
    new THREE.Vector2(0.01, -0.35),
    new THREE.Vector2(0.056 * a.limbThickness, -0.34),
    new THREE.Vector2(0.068 * a.limbThickness, -0.18),
    new THREE.Vector2(0.078 * a.limbThickness, -0.06),
    new THREE.Vector2(0.066 * a.limbThickness, 0.0),
    new THREE.Vector2(0.01, 0.01),
  ];
  const forearmGeo = trackGeo(new THREE.LatheGeometry(forearmPts, 14));

  const thighPts = [
    new THREE.Vector2(0.01, -0.48),
    new THREE.Vector2(0.088 * a.limbThickness, -0.46),
    new THREE.Vector2(0.114 * a.limbThickness, -0.25),
    new THREE.Vector2(0.126 * a.limbThickness, -0.08),
    new THREE.Vector2(0.11 * a.limbThickness, 0.0),
    new THREE.Vector2(0.01, 0.01),
  ];
  const thighGeo = trackGeo(new THREE.LatheGeometry(thighPts, 16));

  const shinPts = [
    new THREE.Vector2(0.01, -0.48),
    new THREE.Vector2(0.066 * a.limbThickness, -0.46),
    new THREE.Vector2(0.082 * a.limbThickness, -0.3),
    new THREE.Vector2(0.098 * a.limbThickness, -0.15),
    new THREE.Vector2(0.086 * a.limbThickness, 0.0),
    new THREE.Vector2(0.01, 0.01),
  ];
  const shinGeo = trackGeo(new THREE.LatheGeometry(shinPts, 16));

  // Strike energy glow orbs on fists and feet
  const strikeGlowGeo = trackGeo(new THREE.SphereGeometry(0.155, 12, 10));
  const makeStrikeGlow = () =>
    new THREE.Mesh(
      strikeGlowGeo,
      trackMat(
        new THREE.MeshBasicMaterial({
          color: a.vfxColor,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
        false,
      ),
    );

  // Build sculpted articulated arms with rounded deltoid cap & finger-silhouette fist
  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.365 * a.shoulderScale, 0.495, 0);
    torso.add(shoulder);

    // Seamless anatomical deltoid cap so wide swings never reveal gaps at the clavicle
    const deltoidCap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.094 * a.limbThickness, 12, 10)),
      config.id === 'MNOJ' ? skinMat : primaryMat,
    );
    deltoidCap.scale.set(1.06, 1.0, 0.96);
    deltoidCap.castShadow = true;
    shoulder.add(deltoidCap);

    const upperArm = new THREE.Mesh(
      upperArmGeo,
      config.id === 'MNOJ' ? skinMat : primaryMat,
    );
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    // Rolled sleeve cuff band for fighters with rolled sleeves (DARSHIL wears full-length blazer sleeves)
    if (config.id !== 'MNOJ' && !isTailoredBlazer) {
      const sleeveHem = new THREE.Mesh(
        trackGeo(
          new THREE.TorusGeometry(0.074 * a.limbThickness, 0.016, 8, 14),
        ),
        secondaryMat,
      );
      sleeveHem.rotation.x = Math.PI / 2;
      sleeveHem.position.y = -0.33;
      shoulder.add(sleeveHem);
    }

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.36, 0);
    shoulder.add(elbow);

    const elbowJoint = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.068 * a.limbThickness, 10, 10)),
      isTailoredBlazer ? primaryMat : skinMat,
    );
    elbow.add(elbowJoint);

    const forearm = new THREE.Mesh(
      forearmGeo,
      isTailoredBlazer ? primaryMat : skinMat,
    );
    forearm.castShadow = true;
    elbow.add(forearm);

    if (isTailoredBlazer) {
      // Tailored blazer sleeve hem + subtle black dress-shirt cuff & wristwatch on left wrist
      const sleeveEnd = new THREE.Mesh(
        trackGeo(
          new THREE.CylinderGeometry(
            0.064 * a.limbThickness,
            0.062 * a.limbThickness,
            0.036,
            14,
          ),
        ),
        primaryMat,
      );
      sleeveEnd.position.y = -0.255;
      elbow.add(sleeveEnd);

      const shirtCuff = new THREE.Mesh(
        trackGeo(
          new THREE.CylinderGeometry(
            0.056 * a.limbThickness,
            0.054 * a.limbThickness,
            0.048,
            14,
          ),
        ),
        secondaryMat,
      );
      shirtCuff.position.y = -0.292;
      elbow.add(shirtCuff);

      if (a.accessory === 'wristwatch' && side === -1) {
        const watchStrap = new THREE.Mesh(
          trackGeo(
            new THREE.TorusGeometry(0.058 * a.limbThickness, 0.012, 8, 16),
          ),
          secondaryMat,
        );
        watchStrap.rotation.x = Math.PI / 2;
        watchStrap.position.y = -0.322;
        elbow.add(watchStrap);

        const watchBezel = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.016, 14)),
          silverMat,
        );
        watchBezel.rotation.z = Math.PI / 2;
        watchBezel.position.set(-0.06 * a.limbThickness, -0.322, 0.01);
        elbow.add(watchBezel);

        const watchFace = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.019, 0.019, 0.018, 12)),
          secondaryMat,
        );
        watchFace.rotation.z = Math.PI / 2;
        watchFace.position.set(-0.061 * a.limbThickness, -0.322, 0.01);
        elbow.add(watchFace);
      }

      // Natural bare sculpted human hand/fist + thumb silhouette
      const wristBridge = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.056 * a.limbThickness, 10, 8)),
        skinMat,
      );
      wristBridge.position.set(0, -0.34, 0.01);
      elbow.add(wristBridge);

      const handFist = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.096 * a.limbThickness, 0.104 * a.limbThickness, 0.118 * a.limbThickness)),
        skinMat,
      );
      handFist.position.set(0, -0.388, 0.024);
      handFist.castShadow = true;
      elbow.add(handFist);

      const thumbBridge = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.022 * a.limbThickness, 0.042 * a.limbThickness, 4, 6)),
        skinMat,
      );
      thumbBridge.position.set(-side * 0.046 * a.limbThickness, -0.375, 0.068);
      thumbBridge.rotation.set(0.55, 0, side * 0.38);
      elbow.add(thumbBridge);
    } else {
      // Layered martial-arts wrist wrap + metallic band
      const wristBridge = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.058 * a.limbThickness, 10, 8)),
        skinMat,
      );
      wristBridge.position.set(0, -0.335, 0.01);
      elbow.add(wristBridge);
      const cuff = new THREE.Mesh(
        trackGeo(
          new THREE.CylinderGeometry(
            0.072 * a.limbThickness,
            0.068 * a.limbThickness,
            0.11,
            14,
          ),
        ),
        accentMat,
      );
      cuff.position.y = -0.285;
      elbow.add(cuff);

      const cuffTrim = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.072 * a.limbThickness, 0.012, 8, 14)),
        secondaryMat,
      );
      cuffTrim.rotation.x = Math.PI / 2;
      cuffTrim.position.y = -0.235;
      elbow.add(cuffTrim);

      // Subtle Indian wrist touches: sacred red kalawa + kada bangle on male right wrist, choodi bangles on female wrists
      if (isFemale) {
        const bangleMat = config.id === 'DRSHTI' ? metalMat : silverMat;
        for (const by of [-0.21, -0.19]) {
          const choodi = new THREE.Mesh(
            trackGeo(new THREE.TorusGeometry(0.068 * a.limbThickness, 0.0085, 8, 14)),
            bangleMat,
          );
          choodi.rotation.x = Math.PI / 2;
          choodi.position.y = by;
          elbow.add(choodi);
        }
      } else if (side === 1) {
        const kalawa = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(0.068 * a.limbThickness, 0.009, 8, 14)),
          kalawaMat,
        );
        kalawa.rotation.x = Math.PI / 2;
        kalawa.position.y = -0.214;
        elbow.add(kalawa);

        const kadaMat = config.id === 'MNOJ' ? metalMat : silverMat;
        const kada = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(0.072 * a.limbThickness, 0.0125, 8, 16)),
          kadaMat,
        );
        kada.rotation.x = Math.PI / 2;
        kada.position.y = -0.19;
        elbow.add(kada);
      }

      // Sculpted fighting glove / fist + knuckle guard pad
      const gloveMat =
        a.accessory === 'wrist_wraps' || config.id === 'C-YAN'
          ? accentMat
          : secondaryMat;
      const fist = new THREE.Mesh(
        trackGeo(new THREE.DodecahedronGeometry(0.098 * a.limbThickness, 1)),
        gloveMat,
      );
      fist.position.set(0, -0.38, 0.022);
      fist.scale.set(0.98, 1.06, 1.2);
      fist.castShadow = true;
      elbow.add(fist);

      const knucklePad = new THREE.Mesh(
        trackGeo(
          new THREE.BoxGeometry(
            0.135 * a.limbThickness,
            0.068 * a.limbThickness,
            0.065 * a.limbThickness,
          ),
        ),
        accentMat,
      );
      knucklePad.position.set(0, -0.405, 0.075);
      elbow.add(knucklePad);

      const gloveThumb = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.024 * a.limbThickness, 0.04 * a.limbThickness, 4, 6)),
        gloveMat,
      );
      gloveThumb.position.set(-side * 0.052 * a.limbThickness, -0.372, 0.068);
      gloveThumb.rotation.set(0.55, 0, side * 0.4);
      elbow.add(gloveThumb);
    }

    const fistTip = new THREE.Object3D();
    fistTip.position.set(0, -0.425, 0.06);
    elbow.add(fistTip);

    const strikeGlow = makeStrikeGlow();
    strikeGlow.position.copy(fistTip.position);
    elbow.add(strikeGlow);

    return { shoulder, elbow, fistTip, strikeGlow };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Build sculpted articulated legs with seamless hip & ankle joint bridges
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.155 * a.hipWidth, -0.05, 0);
    pelvis.add(hip);

    const hipSocket = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.114 * a.limbThickness, 12, 10)),
      pantsMat,
    );
    hipSocket.castShadow = true;
    hip.add(hipSocket);

    const thigh = new THREE.Mesh(thighGeo, pantsMat);
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.48, 0);
    hip.add(knee);

    const kneeJoint = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.09 * a.limbThickness, 12, 10)),
      pantsMat,
    );
    knee.add(kneeJoint);

    // Subtle athletic knee pad accent (omitted on DARSHIL's clean tailored trousers)
    if (!isTailoredBlazer) {
      const kneePad = new THREE.Mesh(
        trackGeo(
          new THREE.BoxGeometry(
            0.115 * a.limbThickness,
            0.1 * a.limbThickness,
            0.052,
          ),
        ),
        secondaryMat,
      );
      kneePad.position.set(0, 0.0, 0.078 * a.limbThickness);
      knee.add(kneePad);
    }

    const shin = new THREE.Mesh(shinGeo, pantsMat);
    shin.castShadow = true;
    knee.add(shin);

    // Pant ankle hem / cuff + ankle bridge sphere
    const ankleJoint = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.068 * a.limbThickness, 10, 8)),
      isTailoredBlazer ? skinMat : pantsMat,
    );
    ankleJoint.position.y = -0.455;
    knee.add(ankleJoint);

    const ankleCuff = new THREE.Mesh(
      trackGeo(
        new THREE.TorusGeometry(
          0.074 * a.limbThickness,
          isTailoredBlazer ? 0.012 : 0.018,
          8,
          14,
        ),
      ),
      isTailoredBlazer ? pantsMat : secondaryMat,
    );
    ankleCuff.rotation.x = Math.PI / 2;
    ankleCuff.position.y = -0.42;
    knee.add(ankleCuff);

    // Multi-part sculpted sneakers
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.5, 0.055);
    knee.add(shoeGroup);

    const shoeCollar = new THREE.Mesh(
      trackGeo(
        new THREE.CylinderGeometry(
          0.084,
          0.088,
          isTailoredBlazer ? 0.062 : 0.095,
          12,
        ),
      ),
      isTailoredBlazer ? shoeMat : secondaryMat,
    );
    shoeCollar.position.set(0, isTailoredBlazer ? 0.05 : 0.068, -0.045);
    shoeGroup.add(shoeCollar);

    const shoeUpper = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.168, 0.118, 0.285)),
      shoeMat,
    );
    shoeUpper.position.set(0, 0.022, -0.01);
    shoeUpper.castShadow = true;
    shoeGroup.add(shoeUpper);

    const toeCap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.084, 12, 10)),
      soleMat,
    );
    toeCap.position.set(0, 0.008, 0.13);
    toeCap.scale.set(1.0, 0.72, 0.92);
    shoeGroup.add(toeCap);

    const shoeSole = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.178, 0.048, 0.34)),
      soleMat,
    );
    shoeSole.position.y = -0.046;
    shoeGroup.add(shoeSole);

    if (isTailoredBlazer) {
      // DARSHIL clean white sneakers with twin crisp diagonal black outer stripes
      for (const sIdx of [0, 1]) {
        const stripeBar = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.012, 0.072, 0.024)),
          secondaryMat,
        );
        stripeBar.position.set(side * 0.084, 0.016, 0.025 - sIdx * 0.042);
        stripeBar.rotation.x = 0.42;
        shoeGroup.add(stripeBar);
      }
      // Subtle top lace tongue panel
      const tongue = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.082, 0.024, 0.12)),
        soleMat,
      );
      tongue.position.set(0, 0.074, 0.04);
      tongue.rotation.x = 0.24;
      shoeGroup.add(tongue);
    } else {
      const stripe = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.176, 0.036, 0.15)),
        accentMat,
      );
      stripe.position.set(0, 0.02, 0.03);
      shoeGroup.add(stripe);
    }

    const footTip = new THREE.Object3D();
    footTip.position.set(0, -0.51, 0.23);
    knee.add(footTip);

    const strikeGlow = makeStrikeGlow();
    strikeGlow.position.copy(footTip.position);
    knee.add(strikeGlow);

    return { hip, knee, footTip, strikeGlow };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // Translucent energy block shield
  const blockShield = new THREE.Mesh(
    trackGeo(
      new THREE.CylinderGeometry(
        0.6,
        0.6,
        1.48,
        18,
        1,
        true,
        -Math.PI * 0.38,
        Math.PI * 0.76,
      ),
    ),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.95,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      false,
    ),
  );
  blockShield.position.set(0, 1.24, 0.28);
  blockShield.visible = false;
  bodyPivot.add(blockShield);

  return {
    root,
    bodyPivot,
    pelvis,
    torso,
    neck,
    head,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    leftFistTip: leftArm.fistTip,
    rightFistTip: rightArm.fistTip,
    leftFootTip: leftLeg.footTip,
    rightFootTip: rightLeg.footTip,
    torsoCenter,
    strikeGlows: {
      leftFist: leftArm.strikeGlow,
      rightFist: rightArm.strikeGlow,
      rightFoot: rightLeg.strikeGlow,
    },
    ponytailOrExtra,
    blockShield,
    specialAura,
    contactShadow,
    flashMaterials,
    baseEmissives,
    disposables: { geometries, materials, textures },
  };
}

export function disposeFighterRig(rig: FighterRig): void {
  for (const g of rig.disposables.geometries) g.dispose();
  for (const m of rig.disposables.materials) m.dispose();
  for (const t of rig.disposables.textures) t.dispose();
}
