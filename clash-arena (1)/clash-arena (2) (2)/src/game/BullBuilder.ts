import * as THREE from 'three';
import type { FighterRig } from './CharacterBuilder.ts';

function createBullHideTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = 256;
  b.height = 256;
  const bCtx = b.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#18100c');
  grad.addColorStop(0.45, '#2b1912');
  grad.addColorStop(1, '#3b2116');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 256, 256);

  // Coarse short hide fur streaks & scar sheen
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const shade = 20 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgba(${shade + 12}, ${shade + 2}, ${shade - 4}, 0.35)`;
    ctx.fillRect(x, y, 2, 7);

    const bv = 105 + Math.floor(Math.random() * 50);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, y, 2, 6);
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

function createBullShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 12, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0,0,0,0.72)');
  grad.addColorStop(0.6, 'rgba(0,0,0,0.32)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds a muscular, articulated 3D Fighting Bull ("RAGING BULL") compatible
 * with FighterRig transforms and swept combat hitboxes for Beast Trial mode.
 */
export function buildBullRig(): FighterRig {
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

  const hide = createBullHideTextures();
  const shadowTex = createBullShadowTexture();
  textures.push(hide.map, hide.bumpMap, shadowTex);

  const hideMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: hide.map,
      bumpMap: hide.bumpMap,
      bumpScale: 0.018,
      roughness: 0.56,
      metalness: 0.08,
      envMapIntensity: 1.15,
    }),
  );
  const muscleShadowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1a0e0a,
      bumpMap: hide.bumpMap,
      bumpScale: 0.014,
      roughness: 0.62,
      metalness: 0.06,
    }),
  );
  const hornMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf1e7d2,
      roughness: 0.24,
      metalness: 0.18,
    }),
  );
  const hornTipMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e1b18,
      roughness: 0.22,
      metalness: 0.32,
    }),
  );
  const hoofMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x111111,
      roughness: 0.32,
      metalness: 0.22,
    }),
  );
  const noseMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b2322,
      roughness: 0.34,
      metalness: 0.1,
    }),
  );
  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.18,
      metalness: 0.92,
      emissive: 0x78350f,
      emissiveIntensity: 0.25,
    }),
  );
  const eyeGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff3b1f,
      emissive: 0xef4444,
      emissiveIntensity: 1.85,
      roughness: 0.2,
    }),
    false,
  );

  const root = new THREE.Group();
  root.name = 'Beast_RagingBull';

  const contactShadow = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(3.1, 1.8)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      }),
      false,
    ),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.025;
  root.add(contactShadow);

  const specialAura = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.95, 1.32, 32)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xef4444,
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

  // Quadruped body orientation: local +Z faces opponent (rotated +/-PI/2 in syncTransform)
  const bodyPivot = new THREE.Group();
  bodyPivot.scale.setScalar(1.24);
  root.add(bodyPivot);

  const pelvis = new THREE.Group();
  pelvis.position.set(0, 1.02, -0.22);
  bodyPivot.add(pelvis);

  // Heavy hindquarters & hip barrel
  const rumpMesh = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.42, 18, 14)),
    hideMat,
  );
  rumpMesh.scale.set(0.98, 0.92, 1.24);
  rumpMesh.position.set(0, 0.04, -0.24);
  rumpMesh.castShadow = true;
  rumpMesh.receiveShadow = true;
  pelvis.add(rumpMesh);

  // Broad muscular ribcage + shoulder hump (TORSO pivots forward from pelvis)
  const torso = new THREE.Group();
  torso.position.set(0, 0.08, 0.34);
  pelvis.add(torso);

  const torsoCenter = new THREE.Object3D();
  torsoCenter.position.set(0, 0.08, 0.34);
  torso.add(torsoCenter);

  const ribcage = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.52, 20, 16)),
    hideMat,
  );
  ribcage.scale.set(1.06, 1.04, 1.28);
  ribcage.position.set(0, 0.08, 0.24);
  ribcage.castShadow = true;
  ribcage.receiveShadow = true;
  torso.add(ribcage);

  // Massive fighting-bull trapezius neck hump!
  const hump = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.36, 16, 12)),
    muscleShadowMat,
  );
  hump.scale.set(0.92, 1.08, 1.16);
  hump.position.set(0, 0.44, 0.36);
  hump.castShadow = true;
  torso.add(hump);

  // Dewlap & chest muscle plate
  const chestPlate = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.24, 0.36, 6, 12)),
    muscleShadowMat,
  );
  chestPlate.position.set(0, -0.06, 0.62);
  chestPlate.rotation.x = 0.22;
  torso.add(chestPlate);

  // Thick Neck & Horned Bull Skull
  const neck = new THREE.Group();
  neck.position.set(0, 0.16, 0.72);
  torso.add(neck);

  const neckBridge = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.28, 0.38, 0.46, 14)),
    hideMat,
  );
  neckBridge.rotation.x = Math.PI * 0.42;
  neckBridge.position.set(0, 0.02, 0.12);
  neckBridge.castShadow = true;
  neck.add(neckBridge);

  const head = new THREE.Group();
  head.position.set(0, 0.04, 0.34);
  neck.add(head);

  // Cranium + broad bull brow
  const cranium = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.46, 0.38, 0.42)),
    hideMat,
  );
  cranium.position.set(0, 0.04, 0.08);
  cranium.castShadow = true;
  head.add(cranium);

  const browRidge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.5, 0.14, 0.28)),
    muscleShadowMat,
  );
  browRidge.position.set(0, 0.16, 0.16);
  head.add(browRidge);

  // Tapered muzzle & wet black-crimson nostrils
  const snout = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.15, 0.22, 0.32, 12)),
    noseMat,
  );
  snout.rotation.x = Math.PI * 0.56;
  snout.position.set(0, -0.1, 0.3);
  snout.castShadow = true;
  head.add(snout);

  // Brass bull nose ring
  const noseRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.082, 0.016, 8, 18)),
    brassMat,
  );
  noseRing.position.set(0, -0.19, 0.43);
  noseRing.rotation.x = 0.38;
  head.add(noseRing);

  // Glowing crimson bull eyes & ears
  const earGeo = trackGeo(new THREE.ConeGeometry(0.075, 0.22, 8));
  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.04, 10, 8));
  for (const side of [-1, 1] as const) {
    const eye = new THREE.Mesh(eyeGeo, eyeGlowMat);
    eye.position.set(side * 0.17, 0.07, 0.26);
    head.add(eye);

    const ear = new THREE.Mesh(earGeo, hideMat);
    ear.position.set(side * 0.28, 0.12, -0.02);
    ear.rotation.set(0.2, 0, -side * 1.15);
    head.add(ear);
  }

  // Swept curved ivory-and-ebony fighting horns
  const makeHorn = (side: -1 | 1) => {
    const pts = [
      new THREE.Vector3(side * 0.2, 0.18, 0.06),
      new THREE.Vector3(side * 0.42, 0.24, 0.14),
      new THREE.Vector3(side * 0.52, 0.34, 0.34),
      new THREE.Vector3(side * 0.44, 0.42, 0.58),
    ];
    const curve = new THREE.CatmullRomCurve3(pts);
    const hornMesh = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(curve, 16, 0.052, 10, false)),
      hornMat,
    );
    hornMesh.castShadow = true;
    head.add(hornMesh);

    const sharpTip = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.046, 0.18, 10)),
      hornTipMat,
    );
    sharpTip.position.set(side * 0.42, 0.43, 0.63);
    sharpTip.rotation.set(1.22, 0, side * 0.28);
    head.add(sharpTip);

    const tipNode = new THREE.Object3D();
    tipNode.position.set(side * 0.42, 0.44, 0.72);
    head.add(tipNode);
    return tipNode;
  };

  const leftHornTip = makeHorn(-1);
  const rightHornTip = makeHorn(1);

  const strikeGlowGeo = trackGeo(new THREE.SphereGeometry(0.19, 12, 10));
  const makeGlow = (parent: THREE.Object3D, localPos: THREE.Vector3) => {
    const mesh = new THREE.Mesh(
      strikeGlowGeo,
      trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xff4500,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
        false,
      ),
    );
    mesh.position.copy(localPos);
    parent.add(mesh);
    return mesh;
  };

  const leftHornGlow = makeGlow(head, leftHornTip.position);
  const rightHornGlow = makeGlow(head, rightHornTip.position);

  // Quadruped Muscular Legs (Front legs bound to leftShoulder/leftElbow & rightShoulder/rightElbow;
  // Rear legs bound to leftHip/leftKnee & rightHip/rightKnee for AnimationManager compatibility)
  const buildBullLeg = (
    parent: THREE.Object3D,
    px: number,
    py: number,
    pz: number,
    isRear: boolean,
  ) => {
    const upper = new THREE.Group();
    upper.position.set(px, py, pz);
    parent.add(upper);

    const shoulderBall = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(isRear ? 0.165 : 0.155, 12, 10)),
      hideMat,
    );
    shoulderBall.castShadow = true;
    upper.add(shoulderBall);

    const upperLimb = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(isRear ? 0.14 : 0.13, 0.088, 0.5, 12)),
      hideMat,
    );
    upperLimb.position.y = -0.25;
    upperLimb.castShadow = true;
    upper.add(upperLimb);

    const lower = new THREE.Group();
    lower.position.set(0, -0.5, 0);
    upper.add(lower);

    const jointBall = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.084, 10, 8)),
      muscleShadowMat,
    );
    lower.add(jointBall);

    const cannonBone = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.076, 0.068, 0.44, 10)),
      muscleShadowMat,
    );
    cannonBone.position.y = -0.22;
    cannonBone.castShadow = true;
    lower.add(cannonBone);

    const hoof = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.082, 0.1, 0.14, 10)),
      hoofMat,
    );
    hoof.position.set(0, -0.45, 0.02);
    hoof.castShadow = true;
    lower.add(hoof);

    const tip = new THREE.Object3D();
    tip.position.set(0, -0.48, 0.08);
    lower.add(tip);

    return { upper, lower, tip };
  };

  const frontLeft = buildBullLeg(torso, -0.34, -0.1, 0.46, false);
  const frontRight = buildBullLeg(torso, 0.34, -0.1, 0.46, false);
  const rearLeft = buildBullLeg(pelvis, -0.31, -0.06, -0.34, true);
  const rearRight = buildBullLeg(pelvis, 0.31, -0.06, -0.34, true);

  const hoofGlow = makeGlow(frontRight.lower, frontRight.tip.position);

  // Articulated whip tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.28, -0.68);
  pelvis.add(tailPivot);

  const tailStem = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.032, 0.02, 0.62, 8)),
    muscleShadowMat,
  );
  tailStem.position.set(0, -0.28, -0.08);
  tailStem.rotation.x = 0.28;
  tailPivot.add(tailStem);

  const tailTuft = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.056, 0.16, 8)),
    hoofMat,
  );
  tailTuft.position.set(0, -0.6, -0.17);
  tailTuft.rotation.x = 3.35;
  tailPivot.add(tailTuft);

  // Block energy shield (crimson intimidation guard aura when bracing)
  const blockShield = new THREE.Mesh(
    trackGeo(
      new THREE.CylinderGeometry(0.86, 0.86, 1.4, 18, 1, true, -Math.PI * 0.36, Math.PI * 0.72),
    ),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xea580c,
        emissiveIntensity: 0.9,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      false,
    ),
  );
  blockShield.position.set(0, 1.15, 0.92);
  blockShield.visible = false;
  bodyPivot.add(blockShield);

  return {
    root,
    bodyPivot,
    pelvis,
    torso,
    neck,
    head,
    leftShoulder: frontLeft.upper,
    leftElbow: frontLeft.lower,
    rightShoulder: frontRight.upper,
    rightElbow: frontRight.lower,
    leftHip: rearLeft.upper,
    leftKnee: rearLeft.lower,
    rightHip: rearRight.upper,
    rightKnee: rearRight.lower,
    leftFistTip: leftHornTip,
    rightFistTip: rightHornTip,
    leftFootTip: frontLeft.tip,
    rightFootTip: frontRight.tip,
    torsoCenter,
    strikeGlows: {
      leftFist: leftHornGlow,
      rightFist: rightHornGlow,
      rightFoot: hoofGlow,
    },
    ponytailOrExtra: tailPivot,
    tailPivot,
    isBeast: true,
    blockShield,
    specialAura,
    contactShadow,
    flashMaterials,
    baseEmissives,
    disposables: { geometries, materials, textures },
  };
}
