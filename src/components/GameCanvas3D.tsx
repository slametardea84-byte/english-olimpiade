import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CHAPTER_BUILDINGS } from '../data/curriculum';
import { createRobloxAvatar, type AvatarRig } from '../game/avatarBuilder';
import { buildCityAndInteriorWorld, type PortalTarget } from '../game/worldBuilder';
import type {
  AvatarPose,
  PlayerProfile,
  RemotePlayerState,
  TimeOfDayMode,
  WeatherMode,
} from '../types/game';
import { gameAudio } from '../utils/audio';

export interface JoystickInput {
  x: number; // -1..1
  y: number; // -1..1 (forward positive)
  sprint: boolean;
  jumpHeld: boolean;
  jumpPulse: number; // incremented on each press
}

export interface SpectatorConfig {
  enabled: boolean;
  mode: 'free' | 'follow';
  targetSessionId: string | null;
}

export interface GameCanvasHandle {
  teleportTo: (x: number, z: number, zone?: string) => void;
  triggerNearbyAction: () => void;
  exitInterior: () => void;
}

interface GameCanvas3DProps {
  profile: PlayerProfile;
  level: number;
  progressPct: number;
  totalScore: number;
  completedChapters: number;
  pvpWins: number;
  correctCountsByChapter: Record<string, number>;
  remotePlayers: RemotePlayerState[];
  timeMode: TimeOfDayMode;
  weatherMode: WeatherMode;
  isFrozen: boolean;
  isModalOpen: boolean;
  spectator: SpectatorConfig;
  joystickRef: React.MutableRefObject<JoystickInput>;
  controlsRef: React.MutableRefObject<GameCanvasHandle | null>;
  onPositionTick: (state: {
    x: number;
    y: number;
    z: number;
    rotY: number;
    pose: AvatarPose;
    zone: string;
  }) => void;
  onNearPortalChange: (portal: PortalTarget | null) => void;
  onActivatePortal: (portal: PortalTarget) => void;
  onZoneChange: (zone: string) => void;
}

function resolveTimeOfDay(mode: TimeOfDayMode): 'pagi' | 'siang' | 'sore' | 'malam' {
  if (mode !== 'auto') return mode;
  const h = new Date().getHours();
  if (h >= 5 && h < 10) return 'pagi';
  if (h >= 10 && h < 15) return 'siang';
  if (h >= 15 && h < 18) return 'sore';
  return 'malam';
}

export function GameCanvas3D({
  profile,
  level,
  progressPct,
  totalScore,
  completedChapters,
  pvpWins,
  correctCountsByChapter,
  remotePlayers,
  timeMode,
  weatherMode,
  isFrozen,
  isModalOpen,
  spectator,
  joystickRef,
  controlsRef,
  onPositionTick,
  onNearPortalChange,
  onActivatePortal,
  onZoneChange,
}: GameCanvas3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  // Store reactive props in refs so WebGL scene never tears down on state updates
  const propsRef = useRef({
    profile,
    level,
    progressPct,
    totalScore,
    completedChapters,
    pvpWins,
    correctCountsByChapter,
    remotePlayers,
    timeMode,
    weatherMode,
    isFrozen,
    isModalOpen,
    spectator,
    onPositionTick,
    onNearPortalChange,
    onActivatePortal,
    onZoneChange,
  });

  propsRef.current = {
    profile,
    level,
    progressPct,
    totalScore,
    completedChapters,
    pvpWins,
    correctCountsByChapter,
    remotePlayers,
    timeMode,
    weatherMode,
    isFrozen,
    isModalOpen,
    spectator,
    onPositionTick,
    onNearPortalChange,
    onActivatePortal,
    onZoneChange,
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87ceeb);
    scene.fog = new THREE.FogExp2(0x87ceeb, 0.0062);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      62,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.2,
      420
    );

    // Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xbfe9ff, 0x3f6212, 0.72);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.45);
    sunLight.position.set(45, 70, 35);
    if (!isSoftwareGl) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.width = 1024;
      sunLight.shadow.mapSize.height = 1024;
      sunLight.shadow.camera.near = 5;
      sunLight.shadow.camera.far = 220;
      const d = 80;
      sunLight.shadow.camera.left = -d;
      sunLight.shadow.camera.right = d;
      sunLight.shadow.camera.top = d;
      sunLight.shadow.camera.bottom = -d;
      sunLight.shadow.bias = -0.0005;
      sunLight.shadow.normalBias = 0.02;
    }
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.35);
    rimLight.position.set(-40, 30, -60);
    scene.add(rimLight);

    // Sun & Moon Visual Disc
    const celestialMesh = new THREE.Mesh(
      new THREE.SphereGeometry(5.5, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    scene.add(celestialMesh);

    // Rain Particle System
    const rainCount = 1100;
    const rainPositions = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPositions[i * 3] = (Math.random() - 0.5) * 140;
      rainPositions[i * 3 + 1] = Math.random() * 48;
      rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 140;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    const rainMat = new THREE.PointsMaterial({
      color: 0xbae6fd,
      size: 0.35,
      transparent: true,
      opacity: 0.72,
    });
    const rainPoints = new THREE.Points(rainGeo, rainMat);
    rainPoints.visible = false;
    rainPoints.frustumCulled = false;
    scene.add(rainPoints);

    // Build City & Interior
    const world = buildCityAndInteriorWorld(scene, renderer, isSoftwareGl);

    // Local Player Avatar
    const localRig = createRobloxAvatar(
      propsRef.current.profile.avatar,
      {
        name: propsRef.current.profile.name,
        className: propsRef.current.profile.className,
        level: propsRef.current.level,
        progressPct: propsRef.current.progressPct,
        isTeacher: propsRef.current.profile.role === 'teacher',
      },
      renderer
    );
    scene.add(localRig.root);

    // Remote Players Map
    const remoteRigs = new Map<
      string,
      {
        rig: AvatarRig;
        targetX: number;
        targetY: number;
        targetZ: number;
        targetRotY: number;
        pose: AvatarPose;
        zone: string;
      }
    >();

    // Physics & Camera State
    const playerPos = new THREE.Vector3(0, 0, 24);
    const playerVel = new THREE.Vector3(0, 0, 0);
    let playerRotY = Math.PI; // facing north (-Z) toward main road
    let currentZone = 'city';
    let lastCityReturnPos = new THREE.Vector3(0, 0, 24);
    let grounded = true;
    let coyoteTimer = 0;
    let jumpBufferTimer = 0;
    let lastJumpPulse = 0;
    let lastPortalId: string | null = null;
    let lightningFlash = 0;
    let nextLightningTime = 5;

    // Camera orbit angles
    let camYaw = 0; // looking toward -Z
    let camPitch = 0.36;
    let camDist = 11.5;
    const camLookTarget = new THREE.Vector3(0, 2.5, 24);
    const camCurrentPos = new THREE.Vector3(0, 7, 35);

    // Free spectator drone position
    const dronePos = new THREE.Vector3(0, 18, 24);

    // Input State
    const keys = new Set<string>();
    let isDragging = false;
    let dragPointerId: number | null = null;
    let prevX = 0;
    let prevY = 0;

    const triggerAction = () => {
      const portals = currentZone === 'city' ? world.cityPortals : world.interiorPortals;
      let nearest: PortalTarget | null = null;
      let bestDist = Infinity;
      for (const p of portals) {
        const d = Math.hypot(playerPos.x - p.worldX, playerPos.z - p.worldZ);
        if (d <= p.radius && d < bestDist) {
          bestDist = d;
          nearest = p;
        }
      }
      if (!nearest) return;

      if (nearest.kind === 'chapter' && nearest.chapterId) {
        const ch = CHAPTER_BUILDINGS.find((b) => b.id === nearest!.chapterId);
        if (ch) {
          gameAudio.playSfx('portal');
          lastCityReturnPos.set(nearest.worldX, 0, nearest.worldZ + 3.8);
          currentZone = ch.id;
          world.cityGroup.visible = false;
          world.interiorGroup.visible = true;
          world.updateInteriorBanner(
            ch,
            propsRef.current.correctCountsByChapter[ch.id] || 0
          );
          playerPos.set(0, 0, 9.5);
          playerVel.set(0, 0, 0);
          playerRotY = Math.PI;
          propsRef.current.onZoneChange(currentZone);
          return;
        }
      }

      if (nearest.kind === 'station-exit') {
        gameAudio.playSfx('portal');
        currentZone = 'city';
        world.interiorGroup.visible = false;
        world.cityGroup.visible = true;
        playerPos.copy(lastCityReturnPos);
        playerVel.set(0, 0, 0);
        propsRef.current.onZoneChange('city');
        return;
      }

      // Open modal for arena or interior station
      if (currentZone !== 'city') {
        propsRef.current.onActivatePortal({ ...nearest, chapterId: currentZone });
      } else {
        propsRef.current.onActivatePortal(nearest);
      }
    };

    controlsRef.current = {
      teleportTo: (x: number, z: number, zone = 'city') => {
        if (zone === 'city') {
          currentZone = 'city';
          world.interiorGroup.visible = false;
          world.cityGroup.visible = true;
          playerPos.set(x, 0.5, z);
          playerVel.set(0, 0, 0);
          propsRef.current.onZoneChange('city');
        } else {
          const ch = CHAPTER_BUILDINGS.find((b) => b.id === zone);
          if (ch) {
            currentZone = ch.id;
            lastCityReturnPos.set(ch.position[0] + ch.doorOffset[0], 0, ch.position[2] + ch.doorOffset[2] + 3.8);
            world.cityGroup.visible = false;
            world.interiorGroup.visible = true;
            world.updateInteriorBanner(ch, propsRef.current.correctCountsByChapter[ch.id] || 0);
            playerPos.set(0, 0, 9.5);
            playerVel.set(0, 0, 0);
            propsRef.current.onZoneChange(currentZone);
          }
        }
      },
      triggerNearbyAction: triggerAction,
      exitInterior: () => {
        if (currentZone !== 'city') {
          currentZone = 'city';
          world.interiorGroup.visible = false;
          world.cityGroup.visible = true;
          playerPos.copy(lastCityReturnPos);
          playerVel.set(0, 0, 0);
          propsRef.current.onZoneChange('city');
        }
      },
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (propsRef.current.isModalOpen) return;
      const code = e.code;
      keys.add(code);
      if (code === 'Space') {
        jumpBufferTimer = 0.14;
      }
      if (code === 'KeyE' || code === 'Enter') {
        triggerAction();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
    };

    const canvasEl = renderer.domElement;
    const onPointerDown = (e: PointerEvent) => {
      gameAudio.unlockOnGesture();
      isDragging = true;
      dragPointerId = e.pointerId;
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging || e.pointerId !== dragPointerId) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;
      camYaw -= dx * 0.0055;
      camPitch = THREE.MathUtils.clamp(camPitch + dy * 0.0045, 0.08, 1.18);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerId === dragPointerId) {
        isDragging = false;
        dragPointerId = null;
      }
    };
    const onWheel = (e: WheelEvent) => {
      camDist = THREE.MathUtils.clamp(camDist + e.deltaY * 0.01, 5.5, 25);
    };

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', onResize);
    canvasEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    canvasEl.addEventListener('wheel', onWheel, { passive: true });

    // Pre-allocated math helpers (Zero GC in render loop)
    const _skyColor = new THREE.Color();
    const _desiredCamPos = new THREE.Vector3();
    const _forward = new THREE.Vector3();
    const _right = new THREE.Vector3();
    const _moveDir = new THREE.Vector3();

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let lastTickNotify = 0;

    function resolveCollisions(pos: THREE.Vector3, colliders: { minX: number; maxX: number; minZ: number; maxZ: number }[]) {
      const r = 0.65;
      for (const box of colliders) {
        const closestX = THREE.MathUtils.clamp(pos.x, box.minX, box.maxX);
        const closestZ = THREE.MathUtils.clamp(pos.z, box.minZ, box.maxZ);
        const dx = pos.x - closestX;
        const dz = pos.z - closestZ;
        const distSq = dx * dx + dz * dz;
        if (distSq < r * r) {
          const dist = Math.sqrt(distSq) || 0.001;
          const overlap = r - dist;
          pos.x += (dx / dist) * overlap;
          pos.z += (dz / dist) * overlap;
        }
      }
    }

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const p = propsRef.current;

      // 1. Update local avatar appearance & completion beacons
      localRig.updateAppearance(p.profile.avatar, {
        name: p.profile.name,
        className: p.profile.className,
        level: p.level,
        progressPct: p.progressPct,
        isTeacher: p.profile.role === 'teacher',
      });
      world.updateCompletionVisuals(
        p.correctCountsByChapter,
        currentZone === 'city' ? null : currentZone
      );

      // 2. Time of Day & Weather Atmosphere
      const tod = resolveTimeOfDay(p.timeMode);
      const effectiveWeather = p.weatherMode === 'auto' ? 'cerah' : p.weatherMode;
      const isNightOrRain =
        tod === 'sore' || tod === 'malam' || effectiveWeather === 'hujan' || effectiveWeather === 'badai';
      const isWetRoad = effectiveWeather === 'hujan' || effectiveWeather === 'badai';

      let targetSky = 0x7dd3fc;
      let sunY = 75;
      let sunX = 35;
      let sunIntensity = 1.45;
      let sunColor = 0xfffbeb;
      let hemiSky = 0xbfe9ff;
      let hemiIntensity = 0.72;

      if (tod === 'pagi') {
        targetSky = 0xfde68a;
        sunX = 65;
        sunY = 38;
        sunIntensity = 1.25;
        sunColor = 0xfef3c7;
        hemiSky = 0xfef9c3;
      } else if (tod === 'siang') {
        targetSky = effectiveWeather === 'terik' ? 0x38bdf8 : 0x7dd3fc;
        sunX = 18;
        sunY = 90;
        sunIntensity = effectiveWeather === 'terik' ? 1.75 : 1.5;
        sunColor = 0xffffff;
      } else if (tod === 'sore') {
        targetSky = 0xfb923c;
        sunX = -65;
        sunY = 26;
        sunIntensity = 1.05;
        sunColor = 0xfdba74;
        hemiSky = 0xfed7aa;
        hemiIntensity = 0.55;
      } else {
        // malam
        targetSky = 0x0f172a;
        sunX = -40;
        sunY = 65;
        sunIntensity = 0.42;
        sunColor = 0x93c5fd;
        hemiSky = 0x1e293b;
        hemiIntensity = 0.4;
      }

      if (effectiveWeather === 'berawan') {
        targetSky = tod === 'malam' ? 0x1e293b : 0x94a3b8;
        sunIntensity *= 0.72;
      } else if (effectiveWeather === 'hujan' || effectiveWeather === 'badai') {
        targetSky = tod === 'malam' ? 0x090d16 : 0x475569;
        sunIntensity *= 0.52;
      }

      // Storm lightning flash
      if (effectiveWeather === 'badai') {
        if (elapsed > nextLightningTime) {
          lightningFlash = 1.0;
          nextLightningTime = elapsed + 4 + Math.random() * 6;
        }
        lightningFlash = Math.max(0, lightningFlash - dt * 4.5);
      } else {
        lightningFlash = 0;
      }

      _skyColor.setHex(targetSky);
      if (lightningFlash > 0.05) {
        _skyColor.lerp(new THREE.Color(0xe0f2fe), lightningFlash * 0.75);
      }
      if (currentZone !== 'city') {
        _skyColor.setHex(0x1e293b);
      }

      scene.background = _skyColor;
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(_skyColor);
        scene.fog.density = currentZone !== 'city' ? 0.002 : isWetRoad ? 0.011 : 0.0058;
      }

      sunLight.position.set(sunX, sunY, 35);
      sunLight.color.setHex(sunColor);
      sunLight.intensity = sunIntensity + lightningFlash * 2.5;
      hemiLight.color.setHex(hemiSky);
      hemiLight.intensity = hemiIntensity;

      celestialMesh.visible = currentZone === 'city' && !isWetRoad;
      celestialMesh.position.set(sunX * 1.8, sunY * 1.5, -140);
      (celestialMesh.material as THREE.MeshBasicMaterial).color.setHex(
        tod === 'malam' ? 0xe2e8f0 : 0xfef08a
      );

      // Update rain particles around player
      rainPoints.visible = currentZone === 'city' && (effectiveWeather === 'hujan' || effectiveWeather === 'badai');
      if (rainPoints.visible) {
        rainPoints.position.set(playerPos.x, 0, playerPos.z);
        const posAttr = rainGeo.getAttribute('position') as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        const fallSpeed = effectiveWeather === 'badai' ? 46 : 32;
        for (let i = 0; i < rainCount; i++) {
          arr[i * 3 + 1] -= fallSpeed * dt;
          if (arr[i * 3 + 1] < 0) {
            arr[i * 3 + 1] = 44 + Math.random() * 6;
          }
        }
        posAttr.needsUpdate = true;
      }

      world.updateTrafficAndAtmosphere(dt, elapsed, isNightOrRain, isWetRoad);

      // 3. Player Physics & Spectator Camera
      const isSpectatorFree = p.spectator.enabled && p.spectator.mode === 'free' && p.profile.role === 'teacher';
      const isSpectatorFollow = p.spectator.enabled && p.spectator.mode === 'follow' && p.profile.role === 'teacher';

      let moveX = 0;
      let moveZ = 0;
      const joy = joystickRef.current;

      if (!p.isFrozen && !p.isModalOpen && !isSpectatorFree && !isSpectatorFollow) {
        if (keys.has('KeyW') || keys.has('ArrowUp')) moveZ += 1;
        if (keys.has('KeyS') || keys.has('ArrowDown')) moveZ -= 1;
        if (keys.has('KeyA') || keys.has('ArrowLeft')) moveX -= 1;
        if (keys.has('KeyD') || keys.has('ArrowRight')) moveX += 1;

        moveX += joy.x;
        moveZ += joy.y;
      }

      if (joy.jumpPulse !== lastJumpPulse) {
        lastJumpPulse = joy.jumpPulse;
        jumpBufferTimer = 0.14;
      }

      const inputMag = Math.min(1, Math.hypot(moveX, moveZ));
      const isSprinting = (keys.has('ShiftLeft') || keys.has('ShiftRight') || joy.sprint) && inputMag > 0.1;
      const targetSpeed = isSprinting ? 17.5 : 10.2;

      _forward.set(-Math.sin(camYaw), 0, -Math.cos(camYaw)).normalize();
      _right.set(Math.cos(camYaw), 0, -Math.sin(camYaw)).normalize();
      _moveDir.set(0, 0, 0).addScaledVector(_forward, moveZ).addScaledVector(_right, moveX);
      if (_moveDir.lengthSq() > 0.001) {
        _moveDir.normalize();
      }

      const accel = grounded ? 18 : 11; // full air responsiveness like Roblox!
      const targetVx = _moveDir.x * targetSpeed * inputMag;
      const targetVz = _moveDir.z * targetSpeed * inputMag;
      playerVel.x = THREE.MathUtils.lerp(playerVel.x, targetVx, 1 - Math.exp(-accel * dt));
      playerVel.z = THREE.MathUtils.lerp(playerVel.z, targetVz, 1 - Math.exp(-accel * dt));

      // Jump buffer + coyote time + hold-to-jump!
      if (grounded) coyoteTimer = 0.12;
      else coyoteTimer = Math.max(0, coyoteTimer - dt);

      if (jumpBufferTimer > 0) jumpBufferTimer = Math.max(0, jumpBufferTimer - dt);

      const jumpHeld = !p.isFrozen && !p.isModalOpen && (keys.has('Space') || joy.jumpHeld);
      if ((jumpBufferTimer > 0 || (jumpHeld && grounded)) && coyoteTimer > 0) {
        playerVel.y = 14.5;
        grounded = false;
        coyoteTimer = 0;
        jumpBufferTimer = 0;
        gameAudio.playSfx('jump');
      }

      // Gravity
      playerVel.y -= 34 * dt;

      // Integrate position
      playerPos.x += playerVel.x * dt;
      playerPos.y += playerVel.y * dt;
      playerPos.z += playerVel.z * dt;

      if (playerPos.y <= 0) {
        playerPos.y = 0;
        playerVel.y = 0;
        grounded = true;
      }

      // World boundaries & Colliders
      if (currentZone === 'city') {
        playerPos.x = THREE.MathUtils.clamp(playerPos.x, -56, 56);
        playerPos.z = THREE.MathUtils.clamp(playerPos.z, -140, 38);
        resolveCollisions(playerPos, world.cityColliders);
      } else {
        playerPos.x = THREE.MathUtils.clamp(playerPos.x, -12.8, 12.8);
        playerPos.z = THREE.MathUtils.clamp(playerPos.z, -14.5, 14.5);
        resolveCollisions(playerPos, world.interiorColliders);
      }

      // Smooth avatar facing rotation
      const horizSpeed = Math.hypot(playerVel.x, playerVel.z);
      if (horizSpeed > 0.6 && inputMag > 0.05) {
        const desiredRot = Math.atan2(_moveDir.x, _moveDir.z);
        let diff = desiredRot - playerRotY;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        playerRotY += diff * (1 - Math.exp(-15 * dt));
      }

      let pose: AvatarPose = 'idle';
      if (!grounded) pose = 'jump';
      else if (horizSpeed > 12.2) pose = 'run';
      else if (horizSpeed > 0.8) pose = 'walk';

      localRig.root.position.copy(playerPos);
      localRig.root.rotation.y = playerRotY;
      localRig.animatePose(pose, elapsed, dt);

      // 4. Remote Players Reconciliation
      const activeRemoteIds = new Set<string>();
      for (const rp of p.remotePlayers) {
        if (rp.sessionId === p.profile.sessionId) continue;
        activeRemoteIds.add(rp.sessionId);

        let entry = remoteRigs.get(rp.sessionId);
        if (!entry) {
          const rig = createRobloxAvatar(
            {
              shirtColor: rp.shirtColor,
              pantsColor: rp.pantsColor,
              hairColor: rp.hairColor,
              hatStyle: rp.hatStyle,
              companion: rp.companion,
            },
            {
              name: rp.name,
              className: rp.className,
              level: rp.level,
              progressPct: rp.progressPct,
              isTeacher: rp.role === 'teacher',
            },
            renderer
          );
          rig.root.position.set(rp.x, rp.y, rp.z);
          scene.add(rig.root);
          entry = {
            rig,
            targetX: rp.x,
            targetY: rp.y,
            targetZ: rp.z,
            targetRotY: rp.rotY,
            pose: rp.pose,
            zone: rp.zone,
          };
          remoteRigs.set(rp.sessionId, entry);
        } else {
          entry.rig.updateAppearance(
            {
              shirtColor: rp.shirtColor,
              pantsColor: rp.pantsColor,
              hairColor: rp.hairColor,
              hatStyle: rp.hatStyle,
              companion: rp.companion,
            },
            {
              name: rp.name,
              className: rp.className,
              level: rp.level,
              progressPct: rp.progressPct,
              isTeacher: rp.role === 'teacher',
            }
          );
          entry.targetX = rp.x;
          entry.targetY = rp.y;
          entry.targetZ = rp.z;
          entry.targetRotY = rp.rotY;
          entry.pose = rp.pose;
          entry.zone = rp.zone;
        }
      }

      for (const [sid, entry] of remoteRigs.entries()) {
        if (!activeRemoteIds.has(sid)) {
          scene.remove(entry.rig.root);
          entry.rig.dispose();
          remoteRigs.delete(sid);
        } else {
          // Only show remote players in the same zone (city or same building interior)
          entry.rig.root.visible = entry.zone === currentZone;
          const damp = 1 - Math.exp(-10 * dt);
          entry.rig.root.position.x = THREE.MathUtils.lerp(entry.rig.root.position.x, entry.targetX, damp);
          entry.rig.root.position.y = THREE.MathUtils.lerp(entry.rig.root.position.y, entry.targetY, damp);
          entry.rig.root.position.z = THREE.MathUtils.lerp(entry.rig.root.position.z, entry.targetZ, damp);
          entry.rig.root.rotation.y = THREE.MathUtils.lerp(entry.rig.root.rotation.y, entry.targetRotY, damp);
          entry.rig.animatePose(entry.pose, elapsed, dt);
        }
      }

      // 5. Camera Follow (Normal / Spectator Free / Spectator Follow)
      if (isSpectatorFree) {
        let fx = 0;
        let fz = 0;
        let fy = 0;
        if (keys.has('KeyW') || keys.has('ArrowUp')) fz += 1;
        if (keys.has('KeyS') || keys.has('ArrowDown')) fz -= 1;
        if (keys.has('KeyA') || keys.has('ArrowLeft')) fx -= 1;
        if (keys.has('KeyD') || keys.has('ArrowRight')) fx += 1;
        if (keys.has('Space')) fy += 1;
        if (keys.has('ShiftLeft') || keys.has('ShiftRight')) fy -= 1;

        const droneSpeed = 28 * dt;
        dronePos.addScaledVector(_forward, fz * droneSpeed);
        dronePos.addScaledVector(_right, fx * droneSpeed);
        dronePos.y = THREE.MathUtils.clamp(dronePos.y + fy * droneSpeed, 3, 65);
        camera.position.lerp(dronePos, 1 - Math.exp(-10 * dt));
        camLookTarget.set(
          dronePos.x + _forward.x * 14,
          dronePos.y - Math.sin(camPitch) * 10,
          dronePos.z + _forward.z * 14
        );
        camera.lookAt(camLookTarget);
      } else {
        let targetFocus = playerPos;
        if (isSpectatorFollow && p.spectator.targetSessionId) {
          const targetRemote = remoteRigs.get(p.spectator.targetSessionId);
          if (targetRemote) {
            targetFocus = targetRemote.rig.root.position;
          }
        } else {
          dronePos.set(playerPos.x, playerPos.y + 14, playerPos.z + 12);
        }

        const horizCamDist = Math.cos(camPitch) * camDist;
        const vertCamDist = Math.sin(camPitch) * camDist;
        _desiredCamPos.set(
          targetFocus.x + Math.sin(camYaw) * horizCamDist,
          targetFocus.y + 2.3 + vertCamDist,
          targetFocus.z + Math.cos(camYaw) * horizCamDist
        );

        camCurrentPos.lerp(_desiredCamPos, 1 - Math.exp(-11 * dt));
        camera.position.copy(camCurrentPos);
        camLookTarget.set(targetFocus.x, targetFocus.y + 2.2, targetFocus.z);
        camera.lookAt(camLookTarget);
      }

      // 6. Nearby Portal Detection
      const portals = currentZone === 'city' ? world.cityPortals : world.interiorPortals;
      let nearestPortal: PortalTarget | null = null;
      let minPortalDist = Infinity;
      for (const pt of portals) {
        const d = Math.hypot(playerPos.x - pt.worldX, playerPos.z - pt.worldZ);
        if (d <= pt.radius && d < minPortalDist) {
          minPortalDist = d;
          nearestPortal = pt;
        }
      }
      const nextPortalId = nearestPortal ? nearestPortal.id : null;
      if (nextPortalId !== lastPortalId) {
        lastPortalId = nextPortalId;
        p.onNearPortalChange(nearestPortal);
      }

      // 7. Position sync callback (~10 Hz)
      if (elapsed - lastTickNotify > 0.1) {
        lastTickNotify = elapsed;
        p.onPositionTick({
          x: playerPos.x,
          y: playerPos.y,
          z: playerPos.z,
          rotY: playerRotY,
          pose,
          zone: currentZone,
        });
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      canvasEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      canvasEl.removeEventListener('wheel', onWheel);

      localRig.dispose();
      for (const [, entry] of remoteRigs) {
        entry.rig.dispose();
      }
      envTex.dispose();
      rainGeo.dispose();
      rainMat.dispose();
      renderer.dispose();
      if (canvasEl.parentNode === container) {
        container.removeChild(canvasEl);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="h-full w-full touch-none select-none cursor-grab active:cursor-grabbing"
    />
  );
}
