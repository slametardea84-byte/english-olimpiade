import * as THREE from 'three';
import { ARENA_VERSUS_CONFIG, CHAPTER_BUILDINGS, type ChapterBuilding } from '../data/curriculum';

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface PortalTarget {
  id: string;
  label: string;
  actionLabel: string;
  worldX: number;
  worldZ: number;
  radius: number;
  kind: 'chapter' | 'arena' | 'station-video' | 'station-quiz' | 'station-sheet' | 'station-exit';
  chapterId?: string;
}

export interface TrafficCar {
  group: THREE.Group;
  laneX: number;
  direction: 1 | -1;
  speed: number;
  z: number;
}

export interface TrafficLightNode {
  z: number;
  redMat: THREE.MeshStandardMaterial;
  yellowMat: THREE.MeshStandardMaterial;
  greenMat: THREE.MeshStandardMaterial;
}

export interface ChapterVisualHandles {
  chapterId: string;
  portalRing: THREE.Mesh;
  beaconGroup: THREE.Group;
  starMesh: THREE.Mesh;
  beaconLight: THREE.Mesh;
}

export interface InteriorTrophyHandle {
  chapterId: string;
  index: number;
  mesh: THREE.Group;
}

export interface CityWorldHandles {
  cityGroup: THREE.Group;
  interiorGroup: THREE.Group;
  cityColliders: ColliderBox[];
  interiorColliders: ColliderBox[];
  cityPortals: PortalTarget[];
  interiorPortals: PortalTarget[];
  roadMaterial: THREE.MeshStandardMaterial;
  streetLampBulbs: THREE.MeshStandardMaterial[];
  streetLampLights: THREE.PointLight[];
  trafficCars: TrafficCar[];
  trafficLights: TrafficLightNode[];
  chapterVisuals: Map<string, ChapterVisualHandles>;
  interiorTrophies: InteriorTrophyHandle[];
  interiorSignSprite: THREE.Sprite;
  updateInteriorBanner: (chapter: ChapterBuilding, correctCount: number) => void;
  updateCompletionVisuals: (correctCounts: Record<string, number>, currentInteriorChapterId: string | null) => void;
  updateTrafficAndAtmosphere: (
    dt: number,
    elapsed: number,
    isNightOrRain: boolean,
    isWetRoad: boolean
  ) => void;
}

function createRoadTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#262930';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle asphalt grain
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect((i * 73) % 512, (i * 137) % 512, 3, 3);
  }

  // Yellow double center line
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(246, 0, 7, 512);
  ctx.fillRect(259, 0, 7, 512);

  // White edge lines
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(14, 0, 10, 512);
  ctx.fillRect(488, 0, 10, 512);

  // Dashed lane dividers
  ctx.fillStyle = 'rgba(241, 245, 249, 0.75)';
  for (let y = 16; y < 512; y += 64) {
    ctx.fillRect(130, y, 6, 36);
    ctx.fillRect(376, y, 6, 36);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

function createSignboardTexture(
  title: string,
  subtitle: string,
  accentColor: string,
  renderer: THREE.WebGLRenderer
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 192;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, 768, 192);
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 748, 172);

  ctx.fillStyle = accentColor;
  ctx.fillRect(24, 24, 14, 144);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 40px "Outfit", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(title.slice(0, 34), 56, 84);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '500 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(subtitle.slice(0, 48), 56, 138);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

function buildCompositeCar(colorHex: number): THREE.Group {
  const car = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.25, metalness: 0.65 });
  const cabinMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.2 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.4 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85, metalness: 0.1 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.9 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.8 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.72, 4.4), bodyMat);
  chassis.position.set(0, 0.66, 0);
  chassis.castShadow = true;

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.64, 2.2), cabinMat);
  cabin.position.set(0, 1.32, -0.15);
  cabin.castShadow = true;

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.48, 2.26), glassMat);
  windshield.position.set(0, 1.3, -0.15);

  const wheelPositions: [number, number, number][] = [
    [-1.12, 0.38, 1.35],
    [1.12, 0.38, 1.35],
    [-1.12, 0.38, -1.35],
    [1.12, 0.38, -1.35],
  ];
  for (const [wx, wy, wz] of wheelPositions) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.26, 14), wheelMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx, wy, wz);
    car.add(wheel);
  }

  const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.08), headMat);
  hlL.position.set(-0.68, 0.68, 2.22);
  const hlR = hlL.clone();
  hlR.position.set(0.68, 0.68, 2.22);

  const tlL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.08), tailMat);
  tlL.position.set(-0.68, 0.68, -2.22);
  const tlR = tlL.clone();
  tlR.position.set(0.68, 0.68, -2.22);

  car.add(chassis, cabin, windshield, hlL, hlR, tlL, tlR);
  return car;
}

function buildCompositeTree(x: number, z: number, scale = 1): THREE.Group {
  const tree = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
  const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78 });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.72 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 2.8, 8), trunkMat);
  trunk.position.set(0, 1.4, 0);
  trunk.castShadow = true;

  const crown1 = new THREE.Mesh(new THREE.ConeGeometry(1.9, 2.6, 8), leafMat1);
  crown1.position.set(0, 3.6, 0);
  crown1.castShadow = true;

  const crown2 = new THREE.Mesh(new THREE.ConeGeometry(1.45, 2.2, 8), leafMat2);
  crown2.position.set(0, 5.0, 0);
  crown2.castShadow = true;

  const crown3 = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 10), leafMat2);
  crown3.position.set(0, 6.1, 0);

  tree.add(trunk, crown1, crown2, crown3);
  tree.position.set(x, 0, z);
  tree.scale.setScalar(scale);
  return tree;
}

function buildTrophyObject(index: number): THREE.Group {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.22, metalness: 0.88 });
  const accentColors = [0x38bdf8, 0x10b981, 0xf59e0b, 0xa855f7, 0xec4899];
  const gemMat = new THREE.MeshStandardMaterial({
    color: accentColors[index % accentColors.length],
    roughness: 0.2,
    metalness: 0.3,
    emissive: accentColors[index % accentColors.length],
    emissiveIntensity: 0.35,
  });

  if (index === 0) {
    // Golden Book
    const cover = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 0.82), goldMat);
    const pages = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.24, 0.72), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 }));
    pages.position.y = 0.04;
    const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.18), gemMat);
    emblem.position.y = 0.26;
    g.add(cover, pages, emblem);
  } else if (index === 1) {
    // Trophy Cup
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.2, 12), goldMat);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.45, 10), goldMat);
    stem.position.y = 0.32;
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.22, 0.56, 14), goldMat);
    cup.position.y = 0.8;
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), gemMat);
    orb.position.y = 1.15;
    g.add(base, stem, cup, orb);
  } else if (index === 2) {
    // Crystal Globe
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.42, 0.16, 12), goldMat);
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.05, 8, 24, Math.PI), goldMat);
    arc.position.y = 0.72;
    arc.rotation.z = -Math.PI / 2;
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.44, 16, 16), gemMat);
    globe.position.y = 0.72;
    g.add(stand, arc, globe);
  } else if (index === 3) {
    // Study Lamp
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.14, 12), goldMat);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 10), goldMat);
    pole.position.y = 0.5;
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.42, 12, 1, true), gemMat);
    shade.position.y = 1.02;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 1.2 }));
    bulb.position.y = 0.92;
    g.add(base, pole, shade, bulb);
  } else {
    // Crown Jewel
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 0.24, 8), goldMat);
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.42), gemMat);
    crystal.position.y = 0.68;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.05, 8, 24), goldMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.68;
    g.add(base, crystal, ring);
  }

  return g;
}

export function buildCityAndInteriorWorld(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean
): CityWorldHandles {
  const cityGroup = new THREE.Group();
  const interiorGroup = new THREE.Group();
  interiorGroup.visible = false;
  scene.add(cityGroup, interiorGroup);

  const cityColliders: ColliderBox[] = [];
  const interiorColliders: ColliderBox[] = [];
  const cityPortals: PortalTarget[] = [];
  const interiorPortals: PortalTarget[] = [];
  const streetLampBulbs: THREE.MeshStandardMaterial[] = [];
  const streetLampLights: THREE.PointLight[] = [];
  const trafficCars: TrafficCar[] = [];
  const trafficLights: TrafficLightNode[] = [];
  const chapterVisuals = new Map<string, ChapterVisualHandles>();
  const interiorTrophies: InteriorTrophyHandle[] = [];

  // 1. Ground & Natural Horizon Perimeter
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x3f8f4b, roughness: 0.92, metalness: 0.0 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(520, 520), grassMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  cityGroup.add(ground);

  // Rolling Hills around outer perimeter
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x2e6f40, roughness: 0.95 });
  for (let i = 0; i < 20; i++) {
    const angle = (i / 20) * Math.PI * 2;
    const dist = 165 + (i % 3) * 18;
    const hill = new THREE.Mesh(new THREE.ConeGeometry(28 + (i % 4) * 6, 22 + (i % 3) * 10, 7), hillMat);
    hill.position.set(Math.cos(angle) * dist, 9, Math.sin(angle) * dist - 40);
    cityGroup.add(hill);
  }

  // Distant City Skyline Silhouettes
  const silhouetteMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85, metalness: 0.1 });
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    const dist = 148 + (i % 2) * 12;
    const h = 18 + ((i * 13) % 26);
    const tower = new THREE.Mesh(new THREE.BoxGeometry(11, h, 11), silhouetteMat);
    tower.position.set(Math.cos(angle) * dist, h / 2, Math.sin(angle) * dist - 45);
    cityGroup.add(tower);
  }

  // 2. Main Asphalt Road & Sidewalks
  const roadTexture = createRoadTexture(renderer);
  const roadMaterial = new THREE.MeshStandardMaterial({
    map: roadTexture,
    roughness: 0.82,
    metalness: 0.08,
  });
  const mainRoad = new THREE.Mesh(new THREE.PlaneGeometry(18, 220), roadMaterial);
  mainRoad.rotation.x = -Math.PI / 2;
  mainRoad.position.set(0, 0.03, -48);
  mainRoad.receiveShadow = true;
  cityGroup.add(mainRoad);

  // Cross-streets at z = -35 and z = -70
  const crossMat = new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.82, metalness: 0.08 });
  for (const cz of [-35, -70]) {
    const crossRoad = new THREE.Mesh(new THREE.PlaneGeometry(95, 11), crossMat);
    crossRoad.rotation.x = -Math.PI / 2;
    crossRoad.position.set(0, 0.025, cz);
    crossRoad.receiveShadow = true;
    cityGroup.add(crossRoad);
  }

  // Raised Sidewalks (left and right of main avenue)
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.88, metalness: 0.02 });
  for (const sx of [-12.5, 12.5]) {
    const walk = new THREE.Mesh(new THREE.BoxGeometry(7, 0.18, 200), sidewalkMat);
    walk.position.set(sx, 0.09, -46);
    walk.receiveShadow = true;
    cityGroup.add(walk);
  }

  // Central Spawn Plaza & Welcome Arch
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(10, 10.4, 0.16, 24), sidewalkMat);
  plaza.position.set(0, 0.08, 24);
  plaza.receiveShadow = true;
  cityGroup.add(plaza);

  // 3. Streetlamps along both sidewalks
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.8 });
  for (const zPos of [6, -12, -30, -48, -64, -84, -102]) {
    for (const side of [-1, 1]) {
      const lx = side * 10.2;
      const lampGroup = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 6.2, 8), poleMat);
      pole.position.y = 3.1;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 0.14), poleMat);
      arm.position.set(-side * 0.65, 6.1, 0);
      const bulbMat = new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xfbbf24,
        emissiveIntensity: 0.1,
      });
      streetLampBulbs.push(bulbMat);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), bulbMat);
      bulb.position.set(-side * 1.2, 5.9, 0);

      lampGroup.add(pole, arm, bulb);
      lampGroup.position.set(lx, 0, zPos);
      cityGroup.add(lampGroup);

      // Add a few point lights (skip excess lights on software GL for speed)
      if (!isSoftwareGl && (zPos === -12 || zPos === -48 || zPos === -84) && side === -1) {
        const pt = new THREE.PointLight(0xfbbf24, 0, 26, 1.5);
        pt.position.set(lx - side * 1.2, 5.6, zPos);
        cityGroup.add(pt);
        streetLampLights.push(pt);
      }
    }
  }

  // 4. Automatic Traffic Lights at z = -35 and z = -70
  for (const tz of [-35, -70]) {
    const housingMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.6 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, emissive: 0xef4444, emissiveIntensity: 0 });
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0x78350f, emissive: 0xf59e0b, emissiveIntensity: 0 });
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x14532d, emissive: 0x22c55e, emissiveIntensity: 1.5 });

    const tlGroup = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 5.5, 8), poleMat);
    post.position.y = 2.75;
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.9, 0.6), housingMat);
    box.position.y = 5.2;

    const rBulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), redMat);
    rBulb.position.set(0, 5.75, 0.32);
    const yBulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), yellowMat);
    yBulb.position.set(0, 5.2, 0.32);
    const gBulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), greenMat);
    gBulb.position.set(0, 4.65, 0.32);

    const rBulbBack = rBulb.clone();
    rBulbBack.position.z = -0.32;
    const yBulbBack = yBulb.clone();
    yBulbBack.position.z = -0.32;
    const gBulbBack = gBulb.clone();
    gBulbBack.position.z = -0.32;

    tlGroup.add(post, box, rBulb, yBulb, gBulb, rBulbBack, yBulbBack, gBulbBack);
    tlGroup.position.set(10.2, 0, tz + 5.5);
    cityGroup.add(tlGroup);
    trafficLights.push({ z: tz, redMat, yellowMat, greenMat });
  }

  // 5. Autonomous Cars
  const carConfigs: { color: number; laneX: number; direction: 1 | -1; z: number; speed: number }[] = [
    { color: 0xef4444, laneX: 4.5, direction: -1, z: 10, speed: 13 },
    { color: 0x3b82f6, laneX: 4.5, direction: -1, z: -60, speed: 11.5 },
    { color: 0xf59e0b, laneX: -4.5, direction: 1, z: -95, speed: 12.5 },
    { color: 0x10b981, laneX: -4.5, direction: 1, z: -20, speed: 14 },
  ];
  for (const cfg of carConfigs) {
    const car = buildCompositeCar(cfg.color);
    car.position.set(cfg.laneX, 0, cfg.z);
    car.rotation.y = cfg.direction === 1 ? 0 : Math.PI;
    cityGroup.add(car);
    trafficCars.push({ group: car, laneX: cfg.laneX, direction: cfg.direction, speed: cfg.speed, z: cfg.z });
  }

  // 6. Parks & Trees
  const treePositions: [number, number, number][] = [
    [-19, 8, 1.1],
    [-22, 15, 0.95],
    [19, 8, 1.15],
    [22, 15, 1.0],
    [-19, -35, 1.05],
    [19, -35, 1.1],
    [-19, -70, 1.0],
    [19, -70, 1.15],
    [-18, -106, 1.2],
    [18, -106, 1.15],
    [-38, -22, 1.3],
    [38, -22, 1.25],
    [-38, -60, 1.2],
    [38, -60, 1.3],
  ];
  for (const [tx, tz, ts] of treePositions) {
    cityGroup.add(buildCompositeTree(tx, tz, ts));
  }

  // Park benches
  const benchMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.75 });
  for (const [bx, bz] of [
    [-14.5, 4],
    [14.5, 4],
    [-14.5, -42],
    [14.5, -42],
  ]) {
    const bench = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 0.8), benchMat);
    seat.position.y = 0.55;
    const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.55, 0.7), poleMat);
    leg1.position.set(-1.0, 0.27, 0);
    const leg2 = leg1.clone();
    leg2.position.set(1.0, 0.27, 0);
    bench.add(seat, leg1, leg2);
    bench.position.set(bx, 0, bz);
    bench.rotation.y = Math.PI / 2;
    cityGroup.add(bench);
  }

  // 7. 5 Chapter Buildings (Composite 8-part architecture + 3D Signboard + Portal Ring + Gold Beacon & Spinning Star)
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.7, metalness: 0.05 });
  const glassWinMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    roughness: 0.15,
    metalness: 0.5,
    emissive: 0x0284c7,
    emissiveIntensity: 0.2,
  });

  for (const ch of CHAPTER_BUILDINGS) {
    const bGroup = new THREE.Group();
    const accentMat = new THREE.MeshStandardMaterial({ color: ch.accentHex, roughness: 0.35, metalness: 0.25 });

    // Base foundation
    const base = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.8, 16.5), accentMat);
    base.position.y = 0.4;
    base.receiveShadow = true;
    bGroup.add(base);

    // Main hall body
    const body = new THREE.Mesh(new THREE.BoxGeometry(13.2, 9.2, 15.0), wallMat);
    body.position.y = 5.4;
    body.castShadow = true;
    body.receiveShadow = true;
    bGroup.add(body);

    // Roof crown
    const roof = new THREE.Mesh(new THREE.BoxGeometry(14.6, 1.1, 16.4), accentMat);
    roof.position.y = 10.55;
    roof.castShadow = true;
    bGroup.add(roof);

    // Front columns
    for (const cz of [-4.5, 4.5]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 9.2, 10), accentMat);
      col.position.set(6.9, 5.4, cz);
      col.castShadow = true;
      bGroup.add(col);
    }

    // Glowing front door frame
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.6, 4.2, 3.6), accentMat);
    doorFrame.position.set(6.65, 2.9, 0);
    bGroup.add(doorFrame);

    // Windows
    for (const wz of [-4.5, 4.5]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.4, 2.6), glassWinMat);
      win.position.set(6.65, 6.8, wz);
      bGroup.add(win);
    }

    // 3D Signboard
    const signTex = createSignboardTexture(ch.buildingName, ch.subtitle, ch.accentColor, renderer);
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.35, 2.3, 9.8),
      [
        new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.3 }),
        new THREE.MeshStandardMaterial({ color: 0x0f172a }),
        new THREE.MeshStandardMaterial({ color: 0x0f172a }),
        new THREE.MeshStandardMaterial({ color: 0x0f172a }),
        new THREE.MeshStandardMaterial({ color: 0x0f172a }),
        new THREE.MeshStandardMaterial({ color: 0x0f172a }),
      ]
    );
    signBoard.position.set(7.05, 8.6, 0);
    bGroup.add(signBoard);

    // Beacon + Spinning Star (hidden until chapter completed!)
    const beaconGroup = new THREE.Group();
    beaconGroup.position.set(0, 11.4, 0);
    beaconGroup.visible = false;

    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.4,
      transparent: true,
      opacity: 0.65,
    });
    const beaconBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.9, 14, 12), beaconMat);
    beaconBeam.position.y = 7;

    const starMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.18,
      metalness: 0.9,
      emissive: 0xd97706,
      emissiveIntensity: 0.5,
    });
    const starMesh = new THREE.Mesh(new THREE.OctahedronGeometry(1.5), starMat);
    starMesh.position.y = 2.2;
    beaconGroup.add(beaconBeam, starMesh);
    bGroup.add(beaconGroup);

    bGroup.position.set(ch.position[0], ch.position[1], ch.position[2]);
    // Local front of building is +X; rotate by (ch.facingAngle - Math.PI / 2)
    bGroup.rotation.y = ch.facingAngle - Math.PI / 2;
    cityGroup.add(bGroup);

    // Collider around building footprint
    cityColliders.push({
      minX: ch.position[0] - 7.6,
      maxX: ch.position[0] + 7.6,
      minZ: ch.position[2] - 8.4,
      maxZ: ch.position[2] + 8.4,
    });

    // Portal ring on sidewalk in front of building
    const portalWorldX = ch.position[0] + ch.doorOffset[0];
    const portalWorldZ = ch.position[2] + ch.doorOffset[2];
    const portalMat = new THREE.MeshStandardMaterial({
      color: ch.accentHex,
      emissive: ch.accentHex,
      emissiveIntensity: 1.2,
      roughness: 0.2,
    });
    const portalRing = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.2, 12, 32), portalMat);
    portalRing.rotation.x = Math.PI / 2;
    portalRing.position.set(portalWorldX, 0.24, portalWorldZ);
    cityGroup.add(portalRing);

    chapterVisuals.set(ch.id, {
      chapterId: ch.id,
      portalRing,
      beaconGroup,
      starMesh,
      beaconLight: beaconBeam,
    });

    cityPortals.push({
      id: `portal-${ch.id}`,
      label: `Bab ${ch.chapterNumber}: ${ch.title}`,
      actionLabel: `Masuk Gedung Bab ${ch.chapterNumber}`,
      worldX: portalWorldX,
      worldZ: portalWorldZ,
      radius: 3.1,
      kind: 'chapter',
      chapterId: ch.id,
    });
  }

  // 8. Red & Gold Arena Versus 1v1 at end of main road (0, 0, -124)
  {
    const arena = new THREE.Group();
    const redMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.4, metalness: 0.2 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.2,
      metalness: 0.88,
      emissive: 0xb45309,
      emissiveIntensity: 0.25,
    });

    const base = new THREE.Mesh(new THREE.BoxGeometry(26, 1.0, 18), goldMat);
    base.position.y = 0.5;
    const hall = new THREE.Mesh(new THREE.BoxGeometry(24, 11, 16), redMat);
    hall.position.y = 6.5;
    hall.castShadow = true;
    const dome = new THREE.Mesh(new THREE.CylinderGeometry(7, 9, 3.2, 16), goldMat);
    dome.position.y = 13.6;

    for (const px of [-9, -3.5, 3.5, 9]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 11, 12), goldMat);
      col.position.set(px, 6.5, 8.2);
      col.castShadow = true;
      arena.add(col);
    }

    const arenaSignTex = createSignboardTexture(
      'ARENA VERSUS 1v1',
      'Duel PvP Real-Time & Bot · 120 Soal Acak',
      '#FBBF24',
      renderer
    );
    const arenaSign = new THREE.Mesh(
      new THREE.BoxGeometry(15, 2.8, 0.5),
      [
        new THREE.MeshStandardMaterial({ color: 0x0f172a }),
        new THREE.MeshStandardMaterial({ color: 0x0f172a }),
        new THREE.MeshStandardMaterial({ color: 0x0f172a }),
        new THREE.MeshStandardMaterial({ color: 0x0f172a }),
        new THREE.MeshStandardMaterial({ map: arenaSignTex, roughness: 0.3 }),
        new THREE.MeshStandardMaterial({ color: 0x0f172a }),
      ]
    );
    arenaSign.position.set(0, 10.2, 8.3);

    arena.add(base, hall, dome, arenaSign);
    arena.position.set(...ARENA_VERSUS_CONFIG.position);
    cityGroup.add(arena);

    cityColliders.push({
      minX: ARENA_VERSUS_CONFIG.position[0] - 13,
      maxX: ARENA_VERSUS_CONFIG.position[0] + 13,
      minZ: ARENA_VERSUS_CONFIG.position[2] - 9.5,
      maxZ: ARENA_VERSUS_CONFIG.position[2] + 9.5,
    });

    const arenaPortalX = ARENA_VERSUS_CONFIG.position[0] + ARENA_VERSUS_CONFIG.doorOffset[0];
    const arenaPortalZ = ARENA_VERSUS_CONFIG.position[2] + ARENA_VERSUS_CONFIG.doorOffset[2];
    const arenaRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.6, 0.24, 12, 32),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xef4444,
        emissiveIntensity: 1.3,
      })
    );
    arenaRing.rotation.x = Math.PI / 2;
    arenaRing.position.set(arenaPortalX, 0.25, arenaPortalZ);
    cityGroup.add(arenaRing);

    cityPortals.push({
      id: 'portal-arena',
      label: 'Arena Versus 1v1',
      actionLabel: 'Masuk Arena Duel 1v1',
      worldX: arenaPortalX,
      worldZ: arenaPortalZ,
      radius: 3.4,
      kind: 'arena',
    });
  }

  // 9. Building Interior Scene (shared 3D Hall with 4 Interactive Stations + 5 Trophy Pedestals)
  {
    const floorMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.08 });
    const intWallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.3 });

    const floor = new THREE.Mesh(new THREE.BoxGeometry(28, 0.4, 32), floorMat);
    floor.position.set(0, -0.2, 0);
    floor.receiveShadow = true;
    interiorGroup.add(floor);

    // Walls (Back, Left, Right, Front low rail)
    const wallNorth = new THREE.Mesh(new THREE.BoxGeometry(28, 9, 0.8), intWallMat);
    wallNorth.position.set(0, 4.5, -16);
    const wallSouth = new THREE.Mesh(new THREE.BoxGeometry(28, 9, 0.8), intWallMat);
    wallSouth.position.set(0, 4.5, 16);
    const wallWest = new THREE.Mesh(new THREE.BoxGeometry(0.8, 9, 32), intWallMat);
    wallWest.position.set(-14, 4.5, 0);
    const wallEast = new THREE.Mesh(new THREE.BoxGeometry(0.8, 9, 32), intWallMat);
    wallEast.position.set(14, 4.5, 0);
    interiorGroup.add(wallNorth, wallSouth, wallWest, wallEast);

    interiorColliders.push(
      { minX: -15, maxX: 15, minZ: -17, maxZ: -15 },
      { minX: -15, maxX: 15, minZ: 15, maxZ: 17 },
      { minX: -15, maxX: -13, minZ: -16, maxZ: 16 },
      { minX: 13, maxX: 15, minZ: -16, maxZ: 16 }
    );

    // Interior header sign sprite
    const bannerTex = createSignboardTexture('RUANG BELAJAR GEDUNG', 'Pilih stasiun belajar di bawah', '#0EA5E9', renderer);
    const bannerMat = new THREE.SpriteMaterial({ map: bannerTex });
    const interiorSignSprite = new THREE.Sprite(bannerMat);
    interiorSignSprite.position.set(0, 7.6, -15.1);
    interiorSignSprite.scale.set(12, 3, 1);
    interiorGroup.add(interiorSignSprite);

    // Station 1: Layar Video Pembahasan (North wall)
    const tvScreen = new THREE.Mesh(
      new THREE.BoxGeometry(9.6, 4.8, 0.35),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x0284c7, emissiveIntensity: 0.45 })
    );
    tvScreen.position.set(0, 3.8, -15.2);
    interiorGroup.add(tvScreen);

    const videoPad = new THREE.Mesh(
      new THREE.TorusGeometry(2.1, 0.18, 10, 28),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 1.1 })
    );
    videoPad.rotation.x = Math.PI / 2;
    videoPad.position.set(0, 0.12, -12);
    interiorGroup.add(videoPad);
    interiorPortals.push({
      id: 'station-video',
      label: 'Layar Video Pembahasan',
      actionLabel: 'Buka Video Pembahasan',
      worldX: 0,
      worldZ: -12,
      radius: 2.8,
      kind: 'station-video',
    });

    // Station 2: Meja Soal & Refleksi (Right)
    const desk = new THREE.Group();
    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.25, 1.8), trimMat);
    deskTop.position.y = 1.1;
    const deskBase = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.0, 1.4), new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.4 }));
    deskBase.position.y = 0.5;
    desk.add(deskBase, deskTop);
    desk.position.set(7.5, 0, -2);
    interiorGroup.add(desk);

    const quizPad = new THREE.Mesh(
      new THREE.TorusGeometry(2.1, 0.18, 10, 28),
      new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 1.1 })
    );
    quizPad.rotation.x = Math.PI / 2;
    quizPad.position.set(7.5, 0.12, 0.8);
    interiorGroup.add(quizPad);
    interiorPortals.push({
      id: 'station-quiz',
      label: 'Meja Soal & Refleksi',
      actionLabel: 'Buka Materi & Soal',
      worldX: 7.5,
      worldZ: 0.8,
      radius: 2.8,
      kind: 'station-quiz',
    });

    // Station 3: Terminal Kirim Google Sheet (Left)
    const kiosk = new THREE.Group();
    const kioskBody = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.6, 1.2), trimMat);
    kioskBody.position.y = 1.3;
    const kioskScreen = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 1.1, 0.15),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.9 })
    );
    kioskScreen.position.set(0, 1.8, 0.6);
    kiosk.add(kioskBody, kioskScreen);
    kiosk.position.set(-7.5, 0, -2);
    interiorGroup.add(kiosk);

    const sheetPad = new THREE.Mesh(
      new THREE.TorusGeometry(2.1, 0.18, 10, 28),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 1.1 })
    );
    sheetPad.rotation.x = Math.PI / 2;
    sheetPad.position.set(-7.5, 0.12, 0.8);
    interiorGroup.add(sheetPad);
    interiorPortals.push({
      id: 'station-sheet',
      label: 'Terminal Kirim Google Sheet',
      actionLabel: 'Kirim Progres ke Sheet Guru',
      worldX: -7.5,
      worldZ: 0.8,
      radius: 2.8,
      kind: 'station-sheet',
    });

    // Station 4: Pintu Keluar Kota (South)
    const exitArch = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 4.4, 0.6),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.5 })
    );
    exitArch.position.set(0, 2.2, 15.2);
    interiorGroup.add(exitArch);

    const exitPad = new THREE.Mesh(
      new THREE.TorusGeometry(2.2, 0.2, 10, 28),
      new THREE.MeshStandardMaterial({ color: 0xf87171, emissive: 0xef4444, emissiveIntensity: 1.2 })
    );
    exitPad.rotation.x = Math.PI / 2;
    exitPad.position.set(0, 0.12, 12.2);
    interiorGroup.add(exitPad);
    interiorPortals.push({
      id: 'station-exit',
      label: 'Pintu Keluar Kota',
      actionLabel: 'Keluar ke Kota 3D',
      worldX: 0,
      worldZ: 12.2,
      radius: 2.8,
      kind: 'station-exit',
    });

    // 5 Permanent Trophy Pedestals (1 unlocked per 2 correct answers!)
    const trophySlots: [number, number][] = [
      [-10.5, -9],
      [10.5, -9],
      [-10.5, 6.5],
      [10.5, 6.5],
      [0, -7.2],
    ];
    for (let i = 0; i < 5; i++) {
      const [px, pz] = trophySlots[i];
      const pedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 1.15, 1.1, 12),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.5 })
      );
      pedestal.position.set(px, 0.55, pz);
      interiorGroup.add(pedestal);

      const trophyObj = buildTrophyObject(i);
      trophyObj.position.set(px, 1.35, pz);
      trophyObj.visible = false;
      interiorGroup.add(trophyObj);
      interiorTrophies.push({ chapterId: 'active', index: i, mesh: trophyObj });
    }

    const updateInteriorBanner = (chapter: ChapterBuilding, correctCount: number) => {
      const trophiesUnlocked = Math.min(5, Math.floor(correctCount / 2));
      const newTex = createSignboardTexture(
        `BAB ${chapter.chapterNumber}: ${chapter.title.toUpperCase()}`,
        `Benar: ${correctCount}/10 · Trofi 3D Aktif: ${trophiesUnlocked}/5`,
        chapter.accentColor,
        renderer
      );
      bannerMat.map?.dispose();
      bannerMat.map = newTex;
      bannerMat.needsUpdate = true;
    };

    const updateCompletionVisuals = (
      correctCounts: Record<string, number>,
      currentInteriorChapterId: string | null
    ) => {
      for (const ch of CHAPTER_BUILDINGS) {
        const count = correctCounts[ch.id] || 0;
        const handles = chapterVisuals.get(ch.id);
        if (handles) {
          // Chapter completed when >= 5 core/total questions answered right
          handles.beaconGroup.visible = count >= 5;
        }
      }
      if (currentInteriorChapterId) {
        const count = correctCounts[currentInteriorChapterId] || 0;
        const unlocked = Math.min(5, Math.floor(count / 2));
        for (const t of interiorTrophies) {
          t.mesh.visible = t.index < unlocked;
        }
      }
    };

    const updateTrafficAndAtmosphere = (
      dt: number,
      elapsed: number,
      isNightOrRain: boolean,
      isWetRoad: boolean
    ) => {
      // Traffic light cycle: 14s total (0-7s Green, 7-9s Yellow, 9-14s Red)
      const cycle = elapsed % 14;
      const isRed = cycle >= 9;
      const isYellow = cycle >= 7 && cycle < 9;
      const isGreen = cycle < 7;

      for (const tl of trafficLights) {
        tl.redMat.emissiveIntensity = isRed ? 1.8 : 0.05;
        tl.yellowMat.emissiveIntensity = isYellow ? 1.6 : 0.05;
        tl.greenMat.emissiveIntensity = isGreen ? 1.6 : 0.05;
      }

      // Autonomous car movement + stopping smoothly before red lights
      for (const car of trafficCars) {
        let shouldStop = false;
        if (isRed || isYellow) {
          for (const tl of trafficLights) {
            const distToLine =
              car.direction === 1 ? tl.z - 6.5 - car.z : car.z - (tl.z + 6.5);
            if (distToLine > 0 && distToLine < 7.5) {
              shouldStop = true;
              break;
            }
          }
        }
        if (!shouldStop) {
          car.z += car.direction * car.speed * dt;
          if (car.direction === 1 && car.z > 32) car.z = -108;
          if (car.direction === -1 && car.z < -108) car.z = 32;
          car.group.position.z = car.z;
        }
      }

      // Spin chapter completion stars & trophies
      for (const [, vis] of chapterVisuals) {
        if (vis.beaconGroup.visible) {
          vis.starMesh.rotation.y += dt * 1.8;
          vis.starMesh.position.y = 2.2 + Math.sin(elapsed * 2.5) * 0.35;
        }
        vis.portalRing.rotation.z += dt * 0.6;
      }
      for (const trophy of interiorTrophies) {
        if (trophy.mesh.visible) {
          trophy.mesh.rotation.y += dt * 1.1;
          trophy.mesh.position.y = 1.35 + Math.sin(elapsed * 2 + trophy.index) * 0.1;
        }
      }

      // Streetlamps on at Sore / Malam / Rain
      for (const bulb of streetLampBulbs) {
        bulb.emissiveIntensity = isNightOrRain ? 1.8 : 0.08;
      }
      for (const pt of streetLampLights) {
        pt.intensity = isNightOrRain ? 16 : 0;
      }

      // Wet glossy asphalt during rain/storm
      roadMaterial.roughness = isWetRoad ? 0.18 : 0.82;
      roadMaterial.metalness = isWetRoad ? 0.28 : 0.08;
    };

    return {
      cityGroup,
      interiorGroup,
      cityColliders,
      interiorColliders,
      cityPortals,
      interiorPortals,
      roadMaterial,
      streetLampBulbs,
      streetLampLights,
      trafficCars,
      trafficLights,
      chapterVisuals,
      interiorTrophies,
      interiorSignSprite,
      updateInteriorBanner,
      updateCompletionVisuals,
      updateTrafficAndAtmosphere,
    };
  }
}
