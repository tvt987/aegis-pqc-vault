import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { classifyShorQubitScale } from '../engines/pqcEngine';
import { Lang, UI_COPY } from '../i18n/translations';

export type CameraPreset = 'ISOMETRIC' | 'LATTICE_CORE' | 'TOP';

interface LatticeFortress3DProps {
  suiteId: string;
  isQuantumSafe: boolean;
  isHybrid: boolean;
  nistCategory: number;
  shorAttackActive: boolean;
  shorQubitCount: number;
  setShorQubitCount: (qubits: number) => void;
  fragmentationRisk: 'NONE' | 'MODERATE' | 'HIGH';
  clientHelloBytes: number;
  totalHandshakeBytes: number;
  lang: Lang;
  paused?: boolean;
  cameraResetTick?: number;
  onTogglePause?: () => void;
}

const CAMERA_TARGETS: Record<CameraPreset, THREE.Vector3> = {
  ISOMETRIC: new THREE.Vector3(6.6, 4.4, 7.6),
  LATTICE_CORE: new THREE.Vector3(0.4, 1.1, 4.2),
  TOP: new THREE.Vector3(0.01, 9.8, 1.4)
};

function disposeMaterialAndTextures(mat: THREE.Material): void {
  for (const value of Object.values(mat)) {
    if (
      value &&
      typeof value === 'object' &&
      'isTexture' in value &&
      typeof (value as THREE.Texture).dispose === 'function'
    ) {
      (value as THREE.Texture).dispose();
    }
  }
  mat.dispose();
}

const LOG_MIN_QUBITS = Math.log10(2_000);
const LOG_MAX_QUBITS = Math.log10(20_000_000);

function qubitsToSlider(qubits: number): number {
  const clamped = Math.max(2_000, Math.min(20_000_000, qubits));
  return Math.round(((Math.log10(clamped) - LOG_MIN_QUBITS) / (LOG_MAX_QUBITS - LOG_MIN_QUBITS)) * 1000);
}

function sliderToQubits(sliderVal: number): number {
  const frac = Math.max(0, Math.min(1, sliderVal / 1000));
  const raw = 10 ** (LOG_MIN_QUBITS + frac * (LOG_MAX_QUBITS - LOG_MIN_QUBITS));
  if (raw < 10_000) return Math.round(raw / 500) * 500;
  if (raw < 100_000) return Math.round(raw / 5_000) * 5_000;
  if (raw < 1_000_000) return Math.round(raw / 25_000) * 25_000;
  return Math.round(raw / 250_000) * 250_000;
}

export const LatticeFortress3D: React.FC<LatticeFortress3DProps> = ({
  suiteId,
  isQuantumSafe,
  isHybrid,
  nistCategory,
  shorAttackActive,
  shorQubitCount,
  setShorQubitCount,
  fragmentationRisk,
  clientHelloBytes,
  totalHandshakeBytes,
  lang,
  paused = false,
  cameraResetTick = 0,
  onTogglePause
}) => {
  const copy = UI_COPY[lang];
  const containerRef = useRef<HTMLDivElement | null>(null);
  const fpsTextRef = useRef<HTMLSpanElement | null>(null);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('ISOMETRIC');
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const qubitThreat = useMemo(() => classifyShorQubitScale(shorQubitCount), [shorQubitCount]);

  const liveStateRef = useRef({
    isQuantumSafe,
    isHybrid,
    nistCategory,
    shorAttackActive,
    qubitIntensity: qubitThreat.intensityNorm,
    cameraPreset,
    paused,
    cameraResetTick
  });

  useEffect(() => {
    liveStateRef.current = {
      isQuantumSafe,
      isHybrid,
      nistCategory,
      shorAttackActive,
      qubitIntensity: qubitThreat.intensityNorm,
      cameraPreset,
      paused,
      cameraResetTick
    };
  }, [
    isQuantumSafe,
    isHybrid,
    nistCategory,
    shorAttackActive,
    qubitThreat.intensityNorm,
    cameraPreset,
    paused,
    cameraResetTick
  ]);

  useEffect(() => {
    if (cameraResetTick > 0) {
      setCameraPreset('ISOMETRIC');
    }
  }, [cameraResetTick]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 460;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.replaceChildren();
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.copy(CAMERA_TARGETS.ISOMETRIC);
    camera.lookAt(0, 0, 0);

    // Crisp Swiss architectural studio lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.15);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.1);
    keyLight.position.set(8, 12, 10);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x1d4ed8, 0.55);
    rimLight.position.set(-9, 4, -6);
    scene.add(rimLight);

    // Subtle precision reference grid floor
    const gridHelper = new THREE.GridHelper(16, 24, 0x94a3b8, 0xdbe2ea);
    gridHelper.position.y = -2.45;
    scene.add(gridHelper);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // 1. Central Vault Data Core (Protected Secret Envelope)
    const coreGeo = new THREE.OctahedronGeometry(0.88, 1);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x047857,
      emissive: 0x047857,
      emissiveIntensity: 0.28,
      metalness: 0.25,
      roughness: 0.22
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    rootGroup.add(coreMesh);

    const coreWireSrcGeo = new THREE.OctahedronGeometry(0.95, 1);
    const coreWireGeo = new THREE.EdgesGeometry(coreWireSrcGeo);
    coreWireSrcGeo.dispose();
    const coreWireMat = new THREE.LineBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.3 });
    const coreWire = new THREE.LineSegments(coreWireGeo, coreWireMat);
    rootGroup.add(coreWire);

    // 2. Module-Lattice Crystal Fortress (NIST FIPS 203 ML-KEM-768/1024 Geometry)
    const latticeGroup = new THREE.Group();
    rootGroup.add(latticeGroup);

    const latticeShellGeo = new THREE.IcosahedronGeometry(2.15, 1);
    const latticeWireGeo = new THREE.EdgesGeometry(latticeShellGeo);
    const latticeWireMat = new THREE.LineBasicMaterial({
      color: 0x1d4ed8,
      transparent: true,
      opacity: 0.72
    });
    const latticeWire = new THREE.LineSegments(latticeWireGeo, latticeWireMat);
    latticeGroup.add(latticeWire);

    const latticeFacetMat = new THREE.MeshPhysicalMaterial({
      color: 0x1d4ed8,
      transparent: true,
      opacity: 0.12,
      roughness: 0.15,
      metalness: 0.1,
      side: THREE.DoubleSide
    });
    const latticeFacetMesh = new THREE.Mesh(latticeShellGeo, latticeFacetMat);
    latticeGroup.add(latticeFacetMesh);

    // 2b. Lattice Resilience Aura Halo (intensifies dynamically under high-qubit Shor attack)
    const auraGeo = new THREE.IcosahedronGeometry(2.42, 1);
    const auraMat = new THREE.MeshBasicMaterial({
      color: 0x059669,
      transparent: true,
      opacity: 0.0,
      wireframe: true
    });
    const auraMesh = new THREE.Mesh(auraGeo, auraMat);
    latticeGroup.add(auraMesh);

    // Lattice Vector Point Cloud (q = 3329 modular nodes)
    const posAttr = latticeShellGeo.attributes.position;
    const uniqueVerts: THREE.Vector3[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < posAttr.count; i += 1) {
      const vx = posAttr.getX(i);
      const vy = posAttr.getY(i);
      const vz = posAttr.getZ(i);
      const key = `${vx.toFixed(2)},${vy.toFixed(2)},${vz.toFixed(2)}`;
      if (!seen.has(key)) {
        seen.add(key);
        uniqueVerts.push(new THREE.Vector3(vx, vy, vz));
      }
    }

    const nodeGeo = new THREE.SphereGeometry(0.085, 12, 12);
    const nodeMat = new THREE.MeshStandardMaterial({
      color: 0x047857,
      emissive: 0x047857,
      emissiveIntensity: 0.35,
      roughness: 0.2
    });
    uniqueVerts.forEach((v) => {
      const m = new THREE.Mesh(nodeGeo, nodeMat);
      m.position.copy(v);
      latticeGroup.add(m);
    });

    // 3. Classical RSA / X25519 Outer Torus Ring (Segmented so it visibly fractures under Shor's CRQC)
    const rsaRingGroup = new THREE.Group();
    rootGroup.add(rsaRingGroup);

    const shardCount = 18;
    const rsaShards: { mesh: THREE.Mesh; baseAngle: number }[] = [];
    const segGeo = new THREE.BoxGeometry(0.92, 0.16, 0.24);
    const shardMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      emissive: 0x1e293b,
      emissiveIntensity: 0.1,
      metalness: 0.45,
      roughness: 0.32
    });

    const ringRadius = 3.25;
    for (let i = 0; i < shardCount; i += 1) {
      const angle = (i / shardCount) * Math.PI * 2;
      const segMesh = new THREE.Mesh(segGeo, shardMat);
      const bx = Math.cos(angle) * ringRadius;
      const bz = Math.sin(angle) * ringRadius;
      segMesh.position.set(bx, 0, bz);
      segMesh.rotation.y = -angle + Math.PI / 2;
      rsaRingGroup.add(segMesh);
      rsaShards.push({ mesh: segMesh, baseAngle: angle });
    }

    // 4. Shor's Algorithm Quantum Fourier Attack Beam (scaled by physical qubit count)
    const beamGroup = new THREE.Group();
    scene.add(beamGroup);

    const beamGeo = new THREE.CylinderGeometry(0.06, 0.42, 6.2, 20, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xdc2626,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide
    });
    const beamMesh = new THREE.Mesh(beamGeo, beamMat);
    beamMesh.position.set(0, 3.1, 0);
    beamGroup.add(beamMesh);

    const shorRingGeo = new THREE.TorusGeometry(1.5, 0.045, 12, 48);
    const shorRingMat = new THREE.MeshBasicMaterial({
      color: 0xdc2626,
      transparent: true,
      opacity: 0.0
    });
    const shorRing = new THREE.Mesh(shorRingGeo, shorRingMat);
    shorRing.rotation.x = Math.PI / 2;
    shorRing.position.y = 3.5;
    beamGroup.add(shorRing);

    // 5. Orbiting TLS Handshake Data Packets
    const packetCount = 48;
    const packetPositions = new Float32Array(packetCount * 3);
    const packetPhases = new Float32Array(packetCount);
    const packetRadii = new Float32Array(packetCount);
    for (let i = 0; i < packetCount; i += 1) {
      packetPhases[i] = (i / packetCount) * Math.PI * 2;
      packetRadii[i] = 2.55 + (i % 5) * 0.24;
    }
    const packetGeo = new THREE.BufferGeometry();
    packetGeo.setAttribute('position', new THREE.BufferAttribute(packetPositions, 3));
    const packetMat = new THREE.PointsMaterial({
      color: 0x1d4ed8,
      size: 0.14,
      transparent: true,
      opacity: 0.9
    });
    const packetPoints = new THREE.Points(packetGeo, packetMat);
    rootGroup.add(packetPoints);

    // Interactive pointer drag orbit
    let isDragging = false;
    let prevX = 0;
    let prevY = 0;
    let userYaw = 0;
    let userPitch = 0;

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;
      userYaw += dx * 0.008;
      userPitch = Math.max(-0.55, Math.min(0.65, userPitch + dy * 0.006));
    };
    const onPointerUp = () => {
      isDragging = false;
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 720;
      const h = container.clientHeight || 460;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(onResize);
      resizeObserver.observe(container);
    }

    let frameId = 0;
    let disposed = false;
    let isTabVisible = !document.hidden;
    let isInViewport = true;
    let lastTime = performance.now();
    let elapsed = 0;
    let lastResetTick = liveStateRef.current.cameraResetTick;
    let fpsWindowStart = lastTime;
    let fpsFrameCount = 0;
    let fractureFactor = 0;

    const reducedMotionQuery =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let reducedMotion = reducedMotionQuery?.matches ?? false;
    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
    };
    reducedMotionQuery?.addEventListener?.('change', onMotionChange);

    // Pre-allocated scratch objects for zero-GC 60/120Hz frames
    const scratchScale = new THREE.Vector3(1, 1, 1);
    const colRed = new THREE.Color(0xdc2626);
    const colDarkRed = new THREE.Color(0x991b1b);
    const colCobalt = new THREE.Color(0x1d4ed8);
    const colSlate = new THREE.Color(0x475569);
    const colNavy = new THREE.Color(0x0f172a);
    const colEmerald = new THREE.Color(0x047857);
    const colEmeraldNode = new THREE.Color(0x059669);

    const animate = () => {
      if (disposed || !isTabVisible || !isInViewport) {
        frameId = 0;
        return;
      }
      frameId = window.requestAnimationFrame(animate);

      const now = performance.now();
      const dt = Math.min(Math.max((now - lastTime) / 1000, 0), 0.05);
      lastTime = now;

      const state = liveStateRef.current;
      if (state.cameraResetTick !== lastResetTick) {
        lastResetTick = state.cameraResetTick;
        userYaw = 0;
        userPitch = 0;
        elapsed = 0;
      }

      const simDt = state.paused || reducedMotion ? 0 : dt;
      elapsed += simDt;
      const t = elapsed;
      const qIntensity = state.qubitIntensity;

      // Frame-rate independent smooth exponential camera lerp
      const camAlpha = 1 - Math.exp(-5.5 * dt);
      const dampAlpha = 1 - Math.exp(-6.5 * dt);
      const targetPos = CAMERA_TARGETS[state.cameraPreset];
      camera.position.lerp(targetPos, camAlpha);
      camera.lookAt(0, 0, 0);

      rootGroup.rotation.y = userYaw + t * 0.16;
      rootGroup.rotation.x = userPitch;

      // Lattice fortress visibility & category scaling
      const showLattice = state.isQuantumSafe;
      latticeGroup.visible = showLattice;
      const targetLatticeScale = state.nistCategory >= 5 ? 1.12 : 1.0;
      scratchScale.set(targetLatticeScale, targetLatticeScale, targetLatticeScale);
      latticeGroup.scale.lerp(scratchScale, dampAlpha);
      latticeGroup.rotation.y = -t * 0.24;
      latticeGroup.rotation.z = reducedMotion ? 0 : Math.sin(t * 0.6) * 0.08;

      // Fracture progression under Shor CRQC Attack scaled by Qubit intensity
      const targetFracture = state.shorAttackActive ? 0.45 + qIntensity * 0.75 : 0.0;
      fractureFactor += (targetFracture - fractureFactor) * dampAlpha;

      const coreBreached = state.shorAttackActive && !state.isQuantumSafe;

      // Update classical RSA/X25519 ring shards
      rsaRingGroup.rotation.y = t * (0.22 + (state.shorAttackActive ? qIntensity * 0.35 : 0));
      rsaRingGroup.rotation.z = reducedMotion ? 0 : Math.sin(t * 0.4) * 0.1;

      if (state.shorAttackActive) {
        shardMat.color.lerp(colRed, dampAlpha);
        shardMat.emissive.lerp(colDarkRed, dampAlpha);
      } else {
        shardMat.color.lerp(state.isHybrid ? colCobalt : colSlate, dampAlpha);
        shardMat.emissive.lerp(colNavy, dampAlpha);
      }

      rsaShards.forEach((shard, idx) => {
        const radialBurst = fractureFactor * (0.7 + (idx % 3) * 0.34);
        const verticalJitter = reducedMotion
          ? 0
          : fractureFactor * Math.sin(t * (5.5 + qIntensity * 4.5) + idx * 1.4) * (0.36 + qIntensity * 0.28);
        const r = ringRadius + radialBurst;
        shard.mesh.position.set(
          Math.cos(shard.baseAngle) * r,
          verticalJitter,
          Math.sin(shard.baseAngle) * r
        );
        shard.mesh.rotation.x = fractureFactor * Math.sin(t * 3.2 + idx) * 0.85;
        shard.mesh.rotation.z = fractureFactor * Math.cos(t * 2.8 + idx) * 0.7;
      });

      // Update Vault Core, Lattice Shield & Resilience Aura
      if (coreBreached) {
        coreMat.color.lerp(colRed, dampAlpha);
        coreMat.emissive.lerp(colRed, dampAlpha);
        coreMat.emissiveIntensity =
          0.4 + qIntensity * 0.3 + (reducedMotion ? 0.1 : Math.sin(t * (8 + qIntensity * 6)) * 0.2);
        const pulse = 1 + (reducedMotion ? 0 : Math.sin(t * 9) * (0.05 + qIntensity * 0.06));
        coreMesh.scale.set(pulse, pulse, pulse);
        auraMat.opacity += (0.0 - auraMat.opacity) * dampAlpha;
      } else if (state.isQuantumSafe) {
        coreMat.color.lerp(colEmerald, dampAlpha);
        coreMat.emissive.lerp(colEmerald, dampAlpha);
        coreMat.emissiveIntensity = state.shorAttackActive ? 0.38 + qIntensity * 0.38 : 0.26;
        coreMesh.scale.set(1, 1, 1);

        const shieldTarget = state.shorAttackActive ? colEmerald : colCobalt;
        latticeWireMat.color.lerp(shieldTarget, dampAlpha);
        latticeFacetMat.color.lerp(shieldTarget, dampAlpha);
        latticeFacetMat.opacity = state.shorAttackActive ? 0.16 + qIntensity * 0.14 : 0.11;
        nodeMat.color.lerp(state.shorAttackActive ? colEmeraldNode : colCobalt, dampAlpha);

        // Resilience aura glows stronger as physical qubit scale rises
        const targetAuraOpacity = state.shorAttackActive
          ? 0.14 + qIntensity * 0.28 + (reducedMotion ? 0 : Math.sin(t * (5 + qIntensity * 6)) * 0.05)
          : 0.04;
        auraMat.opacity += (targetAuraOpacity - auraMat.opacity) * dampAlpha;
        const auraScale =
          1 + (state.shorAttackActive && !reducedMotion ? (0.03 + qIntensity * 0.07) * Math.sin(t * 4) : 0);
        auraMesh.scale.setScalar(auraScale);
        auraMesh.rotation.y = t * 0.32;
      } else {
        coreMat.color.lerp(colCobalt, dampAlpha);
        coreMat.emissive.lerp(colCobalt, dampAlpha);
        coreMat.emissiveIntensity = 0.2;
        coreMesh.scale.set(1, 1, 1);
        auraMat.opacity += (0.0 - auraMat.opacity) * dampAlpha;
      }

      coreMesh.rotation.y = t * 0.7;
      coreWire.rotation.y = -t * 0.45;

      // Update Shor CRQC Quantum Beam (dynamically scaled by Qubit Scale slider)
      const beamScale = 0.65 + qIntensity * 1.35;
      beamMesh.scale.set(beamScale, 1, beamScale);
      const beamAlpha = state.shorAttackActive
        ? 0.18 + qIntensity * 0.34 + (reducedMotion ? 0 : Math.sin(t * (6 + qIntensity * 8)) * 0.07)
        : 0.0;
      beamMat.opacity += (beamAlpha - beamMat.opacity) * dampAlpha;
      shorRingMat.opacity +=
        ((state.shorAttackActive ? 0.45 + qIntensity * 0.45 : 0.0) - shorRingMat.opacity) * dampAlpha;
      shorRing.position.y = state.isQuantumSafe
        ? 2.28 + Math.abs(Math.sin(t * (3.5 + qIntensity * 3))) * 0.65
        : 0.3 + Math.abs(Math.sin(t * (4 + qIntensity * 3.5))) * 2.4;
      shorRing.scale.setScalar(
        (state.isQuantumSafe ? 1.15 : 0.72) * (0.85 + qIntensity * 0.35)
      );

      // Update TLS Packet Particles
      const posArr = packetGeo.attributes.position.array as Float32Array;
      packetMat.color.setHex(
        coreBreached ? 0xdc2626 : state.isQuantumSafe ? 0x047857 : 0x1d4ed8
      );
      for (let i = 0; i < packetCount; i += 1) {
        const angle = packetPhases[i] + t * (coreBreached ? 1.5 + qIntensity * 1.2 : 0.9);
        const rad = packetRadii[i];
        if (coreBreached) {
          const climb = ((t * (1.2 + qIntensity * 0.9) + i * 0.13) % 4.4) - 1.2;
          const spiralR = Math.max(0.25, 1.3 - climb * 0.2);
          posArr[i * 3] = Math.cos(angle * 2) * spiralR;
          posArr[i * 3 + 1] = climb;
          posArr[i * 3 + 2] = Math.sin(angle * 2) * spiralR;
        } else {
          posArr[i * 3] = Math.cos(angle) * rad;
          posArr[i * 3 + 1] = Math.sin(angle * 2.2 + i) * 0.95;
          posArr[i * 3 + 2] = Math.sin(angle) * rad;
        }
      }
      packetGeo.attributes.position.needsUpdate = true;

      renderer.render(scene, camera);

      // Throttled 500ms FPS / Frame-Time telemetry pill update (zero 60Hz React re-renders)
      fpsFrameCount += 1;
      const windowMs = now - fpsWindowStart;
      if (windowMs >= 500) {
        const fps = Math.round((fpsFrameCount * 1000) / windowMs);
        const frameMs = windowMs / Math.max(1, fpsFrameCount);
        if (fpsTextRef.current) {
          fpsTextRef.current.textContent = state.paused
            ? `PAUSED | ${frameMs.toFixed(1)} ms`
            : `${fps} FPS | ${frameMs.toFixed(1)} ms`;
        }
        fpsWindowStart = now;
        fpsFrameCount = 0;
      }
    };

    const syncLoopState = () => {
      const shouldRun = isTabVisible && isInViewport && !disposed;
      if (shouldRun && !frameId) {
        lastTime = performance.now();
        fpsWindowStart = lastTime;
        fpsFrameCount = 0;
        frameId = window.requestAnimationFrame(animate);
      } else if (!shouldRun && frameId) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
      }
    };

    const onVisibilityChange = () => {
      isTabVisible = !document.hidden;
      syncLoopState();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          isInViewport = entry.isIntersecting;
          syncLoopState();
        },
        { threshold: 0.05 }
      );
      observer.observe(container);
    }

    syncLoopState();

    return () => {
      disposed = true;
      if (frameId) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
      }
      document.removeEventListener('visibilitychange', onVisibilityChange);
      observer?.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      reducedMotionQuery?.removeEventListener?.('change', onMotionChange);
      resizeObserver?.disconnect();
      scene.traverse((obj) => {
        const renderable = obj as THREE.Mesh | THREE.Line | THREE.Points;
        if (renderable.geometry && typeof renderable.geometry.dispose === 'function') {
          renderable.geometry.dispose();
        }
        const mat = renderable.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) {
          mat.forEach(disposeMaterialAndTextures);
        } else if (mat) {
          disposeMaterialAndTextures(mat);
        }
      });
      scene.clear();
      renderer.dispose();
    };
  }, []);

  const isBreached = shorAttackActive && !isQuantumSafe;
  const tierLabel =
    qubitThreat.tier === 'CRQC_RSA2048_BROKEN'
      ? copy.shorTierCrqc
      : qubitThreat.tier === 'EARLY_FTQC_ECC_RISK'
        ? copy.shorTierFtqc
        : copy.shorTierNisq;

  return (
    <div className="panel">
      <div className="panel-header">
        <h2 className="panel-title">{copy.stageTitle}</h2>
        <div className="btn-row" style={{ alignItems: 'center' }}>
          {(['ISOMETRIC', 'LATTICE_CORE', 'TOP'] as CameraPreset[]).map((preset) => (
            <button
              key={preset}
              type="button"
              className={`btn sm ${cameraPreset === preset ? 'active-toggle' : ''}`}
              onClick={() => setCameraPreset(preset)}
            >
              {preset.replace('_', ' ')}
            </button>
          ))}
          <button
            type="button"
            onClick={onTogglePause}
            data-testid="fps-telemetry-pill"
            title="Toggle 3D Stage (Space)"
            className={`spec-pill ${paused ? 'amber' : 'emerald'}`}
            style={{
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 9px'
            }}
          >
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                background: paused ? '#b45309' : '#047857',
                display: 'inline-block'
              }}
            />
            <span ref={fpsTextRef}>{paused ? 'PAUSED | 0.0 ms' : '60 FPS | 16.7 ms'}</span>
          </button>
        </div>
      </div>

      {/* Shor Physical Qubit Scale Slider (2,000 -> 20,000,000 Physical Qubits) */}
      <div className="qubit-control-bar">
        <div className="qubit-slider-wrap">
          <div className="control-label" style={{ marginBottom: 2 }}>
            <span>{copy.shorQubitScaleLabel}</span>
            <span className="control-val">
              {qubitThreat.physicalQubits.toLocaleString()} QUBITS ({copy.shorQubitLogical}:{' '}
              ~{qubitThreat.estimatedLogicalQubits.toLocaleString()})
            </span>
          </div>
          <input
            type="range"
            aria-label="Shor physical qubit scale"
            className="range-input"
            min={0}
            max={1000}
            step={5}
            value={qubitsToSlider(shorQubitCount)}
            onChange={(e) => setShorQubitCount(sliderToQubits(Number(e.target.value)))}
          />
        </div>
        <span
          className={`spec-pill ${
            qubitThreat.tier === 'CRQC_RSA2048_BROKEN'
              ? 'crimson'
              : qubitThreat.tier === 'EARLY_FTQC_ECC_RISK'
                ? 'amber'
                : 'cobalt'
          }`}
        >
          {tierLabel}
        </span>
      </div>

      <div className="scene-stage">
        {webglUnavailable ? (
          <div
            style={{
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 24,
              textAlign: 'center'
            }}
          >
            <svg width="240" height="200" viewBox="0 0 240 200" aria-label="Lattice fallback diagram">
              <circle
                cx="120"
                cy="100"
                r="76"
                fill="none"
                stroke={shorAttackActive ? '#dc2626' : '#64748b'}
                strokeWidth="2.5"
                strokeDasharray={shorAttackActive ? '6 6' : 'none'}
              />
              {isQuantumSafe && (
                <polygon
                  points="120,38 172,72 156,142 84,142 68,72"
                  fill="rgba(4,120,87,0.12)"
                  stroke="#047857"
                  strokeWidth="2"
                />
              )}
              <polygon
                points="120,76 144,100 120,124 96,100"
                fill={isBreached ? '#dc2626' : '#047857'}
              />
            </svg>
            <div className="mono" style={{ fontSize: 12, color: '#475569' }}>
              WEBGL RENDERER UNAVAILABLE — ARCHITECTURAL 2D PROJECTION ACTIVE
            </div>
          </div>
        ) : (
          <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
        )}

        <div className="scene-overlay-top">
          <div className="scene-hud-box">
            <div style={{ fontWeight: 700, color: '#0f172a' }}>SUITE: {suiteId}</div>
            <div style={{ color: '#475569', marginTop: 2 }}>
              MODULUS: {isQuantumSafe ? 'q = 3329 (MLWE LATTICE)' : 'CLASSICAL ECDLP / RSA-2048'}
            </div>
            <div style={{ color: '#475569' }}>
              CLIENT HELLO: {clientHelloBytes.toLocaleString()} B | TOTAL:{' '}
              {totalHandshakeBytes.toLocaleString()} B
            </div>
          </div>

          <div
            className="scene-hud-box"
            style={{
              borderColor: isBreached ? '#fecaca' : isQuantumSafe ? '#a7f3d0' : '#cbd5e1',
              background: isBreached
                ? 'rgba(254, 242, 242, 0.94)'
                : isQuantumSafe
                  ? 'rgba(236, 253, 245, 0.94)'
                  : 'rgba(255, 255, 255, 0.92)',
              color: isBreached ? '#dc2626' : isQuantumSafe ? '#047857' : '#334155',
              fontWeight: 700
            }}
          >
            {isBreached
              ? 'ALERT: SHOR CRQC BREACH — CLASSICAL RING SHATTERED'
              : shorAttackActive && isQuantumSafe
                ? `LATTICE SHIELD INTACT (NIST CAT ${nistCategory}) — BEAM DEFLECTED`
                : isQuantumSafe
                  ? `POST-QUANTUM LATTICE ARMED (NIST CAT ${nistCategory})`
                  : 'CLASSICAL RING ONLY — EXPOSED TO HNDL'}
          </div>
        </div>

        <div className="scene-overlay-bottom">
          <div className="scene-hud-box scene-hud-drag-hint" style={{ color: '#475569' }}>
            {copy.dragHint}
          </div>
          <div className="scene-hud-box">
            {copy.fragLabel}{' '}
            <strong
              style={{
                color:
                  fragmentationRisk === 'NONE'
                    ? '#047857'
                    : fragmentationRisk === 'MODERATE'
                      ? '#b45309'
                      : '#dc2626'
              }}
            >
              {fragmentationRisk}
            </strong>
          </div>
        </div>
      </div>

      <div
        className={`status-banner ${
          isBreached ? 'breach' : isQuantumSafe ? 'safe' : 'warn'
        }`}
      >
        <span>
          {isBreached
            ? `QUANTUM DECRYPTION ACTIVE (${qubitThreat.physicalQubits.toLocaleString()} QUBITS): Shor period-finding collapses RSA/X25519 keys; recorded traffic siphoned.`
            : shorAttackActive && isQuantumSafe
              ? isHybrid
                ? `HYBRID DEFENSE VERIFIED (${qubitThreat.physicalQubits.toLocaleString()} QUBITS): Classical outer ring fractured while ML-KEM-768 lattice shield preserved confidentiality.`
                : `CNSA 2.0 PURE LATTICE VERIFIED (${qubitThreat.physicalQubits.toLocaleString()} QUBITS): ML-KEM-1024 Cat 5 fortress absorbs CRQC beam with zero leakage.`
              : isQuantumSafe
                ? 'CRYPTO-AGILE POSTURE READY: Scale physical qubits & toggle INJECT SHOR CRQC ATTACK to verify lattice resilience.'
                : 'PRE-QUANTUM BASELINE: Traffic intercepted today can be stored and retroactively decrypted once CRQC horizon Z is crossed.'}
        </span>
        <span className="mono nowrap" style={{ fontWeight: 700 }}>
          {isQuantumSafe ? 'FIPS 203 PROTECTED' : 'HNDL VULNERABLE'}
        </span>
      </div>
    </div>
  );
};

export default LatticeFortress3D;
