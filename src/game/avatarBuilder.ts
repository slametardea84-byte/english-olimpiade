import * as THREE from 'three';
import type { AvatarCustomization, AvatarPose, CompanionType, HatStyle } from '../types/game';

export interface AvatarRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  headGroup: THREE.Group;
  companionGroup: THREE.Group;
  nameplateSprite: THREE.Sprite;
  updateAppearance: (
    opts: AvatarCustomization,
    label: { name: string; className: string; level: number; progressPct: number; isTeacher?: boolean }
  ) => void;
  animatePose: (pose: AvatarPose, time: number, dt: number) => void;
  dispose: () => void;
}

function drawNameplateCanvas(
  name: string,
  className: string,
  level: number,
  progressPct: number,
  isTeacher?: boolean
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Dark rounded card backing
  ctx.fillStyle = isTeacher ? 'rgba(124, 45, 18, 0.9)' : 'rgba(15, 23, 42, 0.88)';
  ctx.beginPath();
  ctx.roundRect(16, 12, 480, 120, 22);
  ctx.fill();

  ctx.strokeStyle = isTeacher ? '#F59E0B' : '#38BDF8';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Name
  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 34px "Outfit", sans-serif';
  ctx.textAlign = 'center';
  const displayTitle = isTeacher ? `GURU · ${name}` : name;
  ctx.fillText(displayTitle.slice(0, 22), 256, 56);

  // Class · Level · Progress
  ctx.fillStyle = isTeacher ? '#FDE68A' : '#BAE6FD';
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`${className} · Lv.${level} · ${progressPct}%`, 256, 94);

  // Progress bar track
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.roundRect(66, 108, 380, 10, 5);
  ctx.fill();

  ctx.fillStyle = isTeacher ? '#FBBF24' : '#34D399';
  const fillW = Math.max(8, (380 * Math.min(100, Math.max(0, progressPct))) / 100);
  ctx.beginPath();
  ctx.roundRect(66, 108, fillW, 10, 5);
  ctx.fill();

  return canvas;
}

function buildHatMesh(hatStyle: HatStyle, hairColor: string): THREE.Group {
  const group = new THREE.Group();
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.72, metalness: 0.05 });

  // Base hair cap
  const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.24, 0.9), hairMat);
  hairTop.position.set(0, 0.44, 0);
  hairTop.castShadow = true;
  group.add(hairTop);

  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.48, 0.22), hairMat);
  hairBack.position.set(0, 0.16, -0.36);
  group.add(hairBack);

  if (hatStyle === 'cap') {
    const capMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45, metalness: 0.1 });
    const crown = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.28, 0.94), capMat);
    crown.position.set(0, 0.56, 0);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.08, 0.45), capMat);
    visor.position.set(0, 0.46, 0.54);
    group.add(crown, visor);
  } else if (hatStyle === 'graduation') {
    const togaMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.1 });
    const tasselMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.3, metalness: 0.8 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.24, 16), togaMat);
    base.position.set(0, 0.56, 0);
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.07, 1.25), togaMat);
    board.position.set(0, 0.7, 0);
    const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.36, 8), tasselMat);
    tassel.position.set(0.55, 0.52, 0.45);
    group.add(base, board, tassel);
  } else if (hatStyle === 'crown') {
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.2, metalness: 0.9 });
    const gemMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.15, metalness: 0.2, emissive: 0x0284c7, emissiveIntensity: 0.4 });
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.42, 0.22, 8), goldMat);
    ring.position.set(0, 0.62, 0);
    group.add(ring);
    for (let i = 0; i < 4; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 4), goldMat);
      const angle = (i * Math.PI) / 2;
      spike.position.set(Math.cos(angle) * 0.34, 0.82, Math.sin(angle) * 0.34);
      group.add(spike);
    }
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.1), gemMat);
    gem.position.set(0, 0.64, 0.44);
    group.add(gem);
  }

  return group;
}

function buildCompanionMesh(companion: CompanionType): THREE.Group {
  const g = new THREE.Group();

  if (companion === 'owl') {
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 });
    const beakMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 });

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), bodyMat);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), bellyMat);
    belly.position.set(0, -0.04, 0.14);
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.3, 0.26), bodyMat);
    wingL.position.set(-0.32, 0, 0);
    const wingR = wingL.clone();
    wingR.position.set(0.32, 0, 0);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.14, 4), beakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.04, 0.34);
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), eyeMat);
    eyeL.position.set(-0.11, 0.12, 0.26);
    const eyeR = eyeL.clone();
    eyeR.position.set(0.11, 0.12, 0.26);

    g.add(body, belly, wingL, wingR, beak, eyeL, eyeR);
  } else if (companion === 'bot') {
    const chassisMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.25, metalness: 0.75 });
    const visorMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.3 });
    const glowMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 1.1 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.44), chassisMat);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.06), visorMat);
    visor.position.set(0, 0.06, 0.22);
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.04), glowMat);
    eyeL.position.set(-0.09, 0.06, 0.25);
    const eyeR = eyeL.clone();
    eyeR.position.set(0.09, 0.06, 0.25);
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.24, 8), chassisMat);
    antenna.position.set(0, 0.36, 0);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), glowMat);
    orb.position.set(0, 0.48, 0);

    g.add(body, visor, eyeL, eyeR, antenna, orb);
  } else if (companion === 'cat') {
    const furMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.65 });
    const earMat = new THREE.MeshStandardMaterial({ color: 0xfdba74, roughness: 0.6 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.5 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.48), furMat);
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.2, 4), earMat);
    earL.position.set(-0.15, 0.3, 0.06);
    const earR = earL.clone();
    earR.position.set(0.15, 0.3, 0.06);
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.35, 8), furMat);
    tail.rotation.x = -0.6;
    tail.position.set(0, 0.08, -0.34);
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), eyeMat);
    eyeL.position.set(-0.11, 0.06, 0.24);
    const eyeR = eyeL.clone();
    eyeR.position.set(0.11, 0.06, 0.24);

    g.add(body, earL, earR, tail, eyeL, eyeR);
  } else {
    // dragon
    const scaleMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.35, metalness: 0.2 });
    const wingMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4, metalness: 0.3 });
    const fireMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.9 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.54), scaleMat);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.24), scaleMat);
    snout.position.set(0, -0.02, 0.34);
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.3), wingMat);
    wingL.position.set(-0.4, 0.1, -0.05);
    wingL.rotation.z = 0.3;
    const wingR = wingL.clone();
    wingR.position.set(0.4, 0.1, -0.05);
    wingR.rotation.z = -0.3;
    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 6), fireMat);
    hornL.position.set(-0.14, 0.32, -0.04);
    const hornR = hornL.clone();
    hornR.position.set(0.14, 0.32, -0.04);

    g.add(body, snout, wingL, wingR, hornL, hornR);
  }

  return g;
}

export function createRobloxAvatar(
  initialAppearance: AvatarCustomization,
  initialLabel: { name: string; className: string; level: number; progressPct: number; isTeacher?: boolean },
  renderer: THREE.WebGLRenderer
): AvatarRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfcd39d, roughness: 0.65, metalness: 0.02 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: initialAppearance.shirtColor, roughness: 0.6, metalness: 0.05 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: initialAppearance.pantsColor, roughness: 0.72, metalness: 0.05 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.15 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 });

  // Torso (centered at y = 1.6)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.1, 0.54), shirtMat);
  torso.position.set(0, 1.55, 0);
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyGroup.add(torso);

  // Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.55, 0);
  const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.82, 0.82), skinMat);
  headMesh.castShadow = true;
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.04), eyeMat);
  eyeL.position.set(-0.18, 0.06, 0.42);
  const eyeR = eyeL.clone();
  eyeR.position.set(0.18, 0.06, 0.42);
  const smile = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.04), eyeMat);
  smile.position.set(0, -0.16, 0.42);
  headGroup.add(headMesh, eyeL, eyeR, smile);

  let hatContainer = buildHatMesh(initialAppearance.hatStyle, initialAppearance.hairColor);
  headGroup.add(hatContainer);
  bodyGroup.add(headGroup);

  // Arms pivoted at shoulder
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.72, 2.02, 0);
  const leftSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.46, 0.42), shirtMat);
  leftSleeve.position.set(0, -0.22, 0);
  leftSleeve.castShadow = true;
  const leftHand = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.52, 0.36), skinMat);
  leftHand.position.set(0, -0.68, 0);
  leftHand.castShadow = true;
  leftArm.add(leftSleeve, leftHand);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.72, 2.02, 0);
  const rightSleeve = leftSleeve.clone();
  const rightHand = leftHand.clone();
  rightArm.add(rightSleeve, rightHand);
  bodyGroup.add(leftArm, rightArm);

  // Legs pivoted at hip
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.26, 1.0, 0);
  const leftLegMesh = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.82, 0.46), pantsMat);
  leftLegMesh.position.set(0, -0.41, 0);
  leftLegMesh.castShadow = true;
  const leftShoe = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.54), shoeMat);
  leftShoe.position.set(0, -0.91, 0.04);
  leftShoe.castShadow = true;
  leftLeg.add(leftLegMesh, leftShoe);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.26, 1.0, 0);
  const rightLegMesh = leftLegMesh.clone();
  const rightShoe = leftShoe.clone();
  rightLeg.add(rightLegMesh, rightShoe);
  bodyGroup.add(leftLeg, rightLeg);

  // Companion hovering beside right shoulder
  const companionGroup = new THREE.Group();
  companionGroup.position.set(1.35, 2.65, -0.25);
  let companionMesh = buildCompanionMesh(initialAppearance.companion);
  companionGroup.add(companionMesh);
  root.add(companionGroup);

  // Floating Nameplate
  const plateCanvas = drawNameplateCanvas(
    initialLabel.name,
    initialLabel.className,
    initialLabel.level,
    initialLabel.progressPct,
    initialLabel.isTeacher
  );
  const plateTexture = new THREE.CanvasTexture(plateCanvas);
  plateTexture.colorSpace = THREE.SRGBColorSpace;
  plateTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const spriteMat = new THREE.SpriteMaterial({ map: plateTexture, transparent: true, depthWrite: false });
  const nameplateSprite = new THREE.Sprite(spriteMat);
  nameplateSprite.position.set(0, 3.85, 0);
  nameplateSprite.scale.set(3.4, 0.96, 1);
  root.add(nameplateSprite);

  let currentHat = initialAppearance.hatStyle;
  let currentHair = initialAppearance.hairColor;
  let currentCompanion = initialAppearance.companion;
  let lastLabelKey = `${initialLabel.name}|${initialLabel.className}|${initialLabel.level}|${initialLabel.progressPct}|${initialLabel.isTeacher}`;

  const updateAppearance = (
    opts: AvatarCustomization,
    label: { name: string; className: string; level: number; progressPct: number; isTeacher?: boolean }
  ) => {
    shirtMat.color.set(opts.shirtColor);
    pantsMat.color.set(opts.pantsColor);

    if (opts.hatStyle !== currentHat || opts.hairColor !== currentHair) {
      headGroup.remove(hatContainer);
      hatContainer = buildHatMesh(opts.hatStyle, opts.hairColor);
      headGroup.add(hatContainer);
      currentHat = opts.hatStyle;
      currentHair = opts.hairColor;
    }

    if (opts.companion !== currentCompanion) {
      companionGroup.remove(companionMesh);
      companionMesh = buildCompanionMesh(opts.companion);
      companionGroup.add(companionMesh);
      currentCompanion = opts.companion;
    }

    const labelKey = `${label.name}|${label.className}|${label.level}|${label.progressPct}|${label.isTeacher}`;
    if (labelKey !== lastLabelKey) {
      lastLabelKey = labelKey;
      const newCanvas = drawNameplateCanvas(
        label.name,
        label.className,
        label.level,
        label.progressPct,
        label.isTeacher
      );
      const newTex = new THREE.CanvasTexture(newCanvas);
      newTex.colorSpace = THREE.SRGBColorSpace;
      newTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      spriteMat.map?.dispose();
      spriteMat.map = newTex;
      spriteMat.needsUpdate = true;
    }
  };

  const animatePose = (pose: AvatarPose, time: number, dt: number) => {
    const dampAlpha = 1 - Math.exp(-14 * dt);

    // Hover companion gently
    companionGroup.position.y = 2.65 + Math.sin(time * 3.1) * 0.16;
    companionGroup.rotation.y = Math.sin(time * 1.4) * 0.25;

    if (pose === 'jump') {
      leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, -2.55, dampAlpha);
      rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, -2.55, dampAlpha);
      leftArm.rotation.z = THREE.MathUtils.lerp(leftArm.rotation.z, -0.25, dampAlpha);
      rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, 0.25, dampAlpha);
      leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, 0.52, dampAlpha);
      rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, -0.35, dampAlpha);
      bodyGroup.position.y = THREE.MathUtils.lerp(bodyGroup.position.y, 0.08, dampAlpha);
    } else if (pose === 'run') {
      const swing = Math.sin(time * 15) * 0.95;
      leftArm.rotation.x = swing;
      rightArm.rotation.x = -swing;
      leftArm.rotation.z = -0.08;
      rightArm.rotation.z = 0.08;
      leftLeg.rotation.x = -swing * 0.9;
      rightLeg.rotation.x = swing * 0.9;
      bodyGroup.position.y = Math.abs(Math.sin(time * 15)) * 0.11;
    } else if (pose === 'walk') {
      const swing = Math.sin(time * 8.5) * 0.55;
      leftArm.rotation.x = swing;
      rightArm.rotation.x = -swing;
      leftArm.rotation.z = -0.05;
      rightArm.rotation.z = 0.05;
      leftLeg.rotation.x = -swing * 0.85;
      rightLeg.rotation.x = swing * 0.85;
      bodyGroup.position.y = Math.abs(Math.sin(time * 8.5)) * 0.05;
    } else {
      leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, 0, dampAlpha);
      rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, 0, dampAlpha);
      leftArm.rotation.z = THREE.MathUtils.lerp(leftArm.rotation.z, -0.04 + Math.sin(time * 2) * 0.02, dampAlpha);
      rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, 0.04 - Math.sin(time * 2) * 0.02, dampAlpha);
      leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, 0, dampAlpha);
      rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, 0, dampAlpha);
      bodyGroup.position.y = THREE.MathUtils.lerp(bodyGroup.position.y, 0, dampAlpha);
    }
  };

  const dispose = () => {
    spriteMat.map?.dispose();
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) {
          m.material.forEach((mat) => mat.dispose());
        } else {
          m.material?.dispose();
        }
      }
    });
  };

  return {
    root,
    bodyGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    headGroup,
    companionGroup,
    nameplateSprite,
    updateAppearance,
    animatePose,
    dispose,
  };
}
