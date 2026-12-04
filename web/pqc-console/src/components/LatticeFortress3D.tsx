import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export type CameraPreset = 'ISOMETRIC' | 'LATTICE_CORE' | 'TOP';

interface LatticeFortress3DProps {
  suiteId: string;
  isQuantumSafe: boolean;
  isHybrid: boolean;
  nistCategory: number;
  shorAttackActive: boolean;
  fragmentationRisk: 'NONE' | 'MODERATE' | 'HIGH';
  clientHelloBytes: number;
  totalHandshakeBytes: number;
}

const CAMERA_TARGETS: Record<CameraPreset, THREE.Vector3> = {
  ISOMETRIC: new THREE.Vector3(6.6, 4.4, 7.6),
  LATTICE_CORE: new THREE.Vector3(0.4, 1.1, 4.2),
  TOP: new THREE.Vector3(0.01, 9.8, 1.4)
};

export const LatticeFortress3D: React.FC<LatticeFortress3DProps> = ({
  suiteId,
  isQuantumSafe,
  isHybrid,
  nistCategory,
  shorAttackActive,
  fragmentationRisk,
  clientHelloBytes,
  totalHandshakeBytes
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('ISOMETRIC');
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const liveStateRef = useRef({
    isQuantumSafe,
    isHybrid,
    nistCategory,
    shorAttackActive,
    cameraPreset
  });

  useEffect(() => {
    liveStateRef.current = {
      isQuantumSafe,
      isHybrid,
      nistCategory,
      shorAttackActive,
      cameraPreset
    };
  }, [isQuantumSafe, isHybrid, nistCategory, shorAttackActive, cameraPreset]);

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
    container.innerHTML = '';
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

    const coreWire = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.OctahedronGeometry(0.95, 1)),
      new THREE.LineBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.3 })
    );
    rootGroup.add(coreWire);

    // 2. Module-Lattice Crystal Fortress (NIST FIPS 203 ML-KEM-768/1024 Geometry)
    const latticeGroup = new THREE.Group();
    rootGroup.add(latticeGroup);

    const latticeShellGeo = new THREE.IcosahedronGeometry(2.15, 1);
    const latticeWireMat = new THREE.LineBasicMaterial({
      color: 0x1d4ed8,
      transparent: true,
      opacity: 0.72
    });
    const latticeWire = new THREE.LineSegments(
      new THREE.EdgesGeometry(latticeShellGeo),
      latticeWireMat
    );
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
    const rsaShards: { mesh: THREE.Mesh; baseAngle: number; basePos: THREE.Vector3 }[] = [];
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
      const segGeo = new THREE.BoxGeometry(0.92, 0.16, 0.24);
      const segMesh = new THREE.Mesh(segGeo, shardMat);
      const bx = Math.cos(angle) * ringRadius;
      const bz = Math.sin(angle) * ringRadius;
      segMesh.position.set(bx, 0, bz);
      segMesh.rotation.y = -angle + Math.PI / 2;
      rsaRingGroup.add(segMesh);
      rsaShards.push({ mesh: segMesh, baseAngle: angle, basePos: new THREE.Vector3(bx, 0, bz) });
    }

    // 4. Shor's Algorithm Quantum Fourier Attack Beam (visible when attack injected)
    const beamGroup = new THREE.Group();
    scene.add(beamGroup);

    const beamGeo = new THREE.CylinderGeometry(0.06, 0.38, 6.2, 20, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xdc2626,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide
    });
    const beamMesh = new THREE.Mesh(beamGeo, beamMat);
    beamMesh.position.set(0, 3.1, 0);
    beamGroup.add(beamMesh);

    const shorRingGeo = new THREE.TorusGeometry(1.5, 0.04, 12, 48);
    const shorRingMat = new THREE.MeshBasicMaterial({
      color: 0xdc2626,
      transparent: true,
      opacity: 0.0
    });
    const shorRing = new THREE.Mesh(shorRingGeo, shorRingMat);
    shorRing.rotation.x = Math.PI / 2;
    shorRing.position.y = 3.5;
    beamGroup.add(shorRing);

    // 5. Orbiting TLS Handshake Data Packets (deflected emerald/cobalt or harvested crimson)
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
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let frameId = 0;
    let fractureFactor = 0;

    const animate = () => {
      frameId = window.requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const state = liveStateRef.current;

      // Smooth camera transition to active preset
      const targetPos = CAMERA_TARGETS[state.cameraPreset];
      camera.position.lerp(targetPos, 0.065);
      camera.lookAt(0, 0, 0);

      rootGroup.rotation.y = userYaw + t * 0.16;
      rootGroup.rotation.x = userPitch;

      // Lattice fortress visibility & category scaling
      const showLattice = state.isQuantumSafe;
      latticeGroup.visible = showLattice;
      const targetLatticeScale = state.nistCategory >= 5 ? 1.12 : 1.0;
      latticeGroup.scale.lerp(
        new THREE.Vector3(targetLatticeScale, targetLatticeScale, targetLatticeScale),
        0.08
      );
      latticeGroup.rotation.y = -t * 0.24;
      latticeGroup.rotation.z = Math.sin(t * 0.6) * 0.08;

      // Fracture progression under Shor CRQC Attack
      const targetFracture = state.shorAttackActive ? 1.0 : 0.0;
      fractureFactor += (targetFracture - fractureFactor) * 0.08;

      const coreBreached = state.shorAttackActive && !state.isQuantumSafe;

      // Update classical RSA/X25519 ring shards
      rsaRingGroup.rotation.y = t * 0.22;
      rsaRingGroup.rotation.z = Math.sin(t * 0.4) * 0.1;

      if (state.shorAttackActive) {
        shardMat.color.lerp(new THREE.Color(0xdc2626), 0.12);
        shardMat.emissive.lerp(new THREE.Color(0x991b1b), 0.12);
      } else {
        shardMat.color.lerp(new THREE.Color(state.isHybrid ? 0x1d4ed8 : 0x475569), 0.1);
        shardMat.emissive.lerp(new THREE.Color(0x0f172a), 0.1);
      }

      rsaShards.forEach((shard, idx) => {
        const radialBurst = fractureFactor * (0.75 + (idx % 3) * 0.35);
        const verticalJitter =
          fractureFactor * Math.sin(t * 6.5 + idx * 1.4) * 0.48;
        const r = ringRadius + radialBurst;
        shard.mesh.position.set(
          Math.cos(shard.baseAngle) * r,
          verticalJitter,
          Math.sin(shard.baseAngle) * r
        );
        shard.mesh.rotation.x = fractureFactor * Math.sin(t * 3.2 + idx) * 0.85;
        shard.mesh.rotation.z = fractureFactor * Math.cos(t * 2.8 + idx) * 0.7;
      });

      // Update Vault Core & Lattice Shield colors
      if (coreBreached) {
        coreMat.color.lerp(new THREE.Color(0xdc2626), 0.12);
        coreMat.emissive.lerp(new THREE.Color(0xdc2626), 0.12);
        coreMat.emissiveIntensity = 0.45 + Math.sin(t * 10) * 0.2;
        const pulse = 1 + Math.sin(t * 9) * 0.08;
        coreMesh.scale.set(pulse, pulse, pulse);
      } else if (state.isQuantumSafe) {
        coreMat.color.lerp(new THREE.Color(0x047857), 0.12);
        coreMat.emissive.lerp(new THREE.Color(0x047857), 0.12);
        coreMat.emissiveIntensity = state.shorAttackActive ? 0.52 : 0.26;
        coreMesh.scale.set(1, 1, 1);

        latticeWireMat.color.lerp(
          new THREE.Color(state.shorAttackActive ? 0x047857 : 0x1d4ed8),
          0.1
        );
        latticeFacetMat.color.lerp(
          new THREE.Color(state.shorAttackActive ? 0x047857 : 0x1d4ed8),
          0.1
        );
        latticeFacetMat.opacity = state.shorAttackActive ? 0.22 : 0.11;
        nodeMat.color.lerp(new THREE.Color(state.shorAttackActive ? 0x059669 : 0x1d4ed8), 0.1);
      } else {
        coreMat.color.lerp(new THREE.Color(0x1d4ed8), 0.1);
        coreMat.emissive.lerp(new THREE.Color(0x1d4ed8), 0.1);
        coreMat.emissiveIntensity = 0.2;
        coreMesh.scale.set(1, 1, 1);
      }

      coreMesh.rotation.y = t * 0.7;
      coreWire.rotation.y = -t * 0.45;

      // Update Shor CRQC Quantum Beam
      const beamAlpha = state.shorAttackActive ? 0.28 + Math.sin(t * 8) * 0.08 : 0.0;
      beamMat.opacity += (beamAlpha - beamMat.opacity) * 0.12;
      shorRingMat.opacity += ((state.shorAttackActive ? 0.72 : 0.0) - shorRingMat.opacity) * 0.12;
      shorRing.position.y = state.isQuantumSafe
        ? 2.25 + Math.abs(Math.sin(t * 4)) * 0.65 // deflected off lattice crystal
        : 0.3 + Math.abs(Math.sin(t * 5)) * 2.4; // penetrates classical core
      shorRing.scale.setScalar(state.isQuantumSafe ? 1.15 : 0.72);

      // Update TLS Packet Particles
      const posArr = packetGeo.attributes.position.array as Float32Array;
      packetMat.color.setHex(
        coreBreached ? 0xdc2626 : state.isQuantumSafe ? 0x047857 : 0x1d4ed8
      );
      for (let i = 0; i < packetCount; i += 1) {
        const angle = packetPhases[i] + t * (coreBreached ? 1.8 : 0.9);
        const rad = packetRadii[i];
        if (coreBreached) {
          // Harvest-Now-Decrypt-Later upward siphon stream
          const climb = ((t * 1.4 + i * 0.13) % 4.4) - 1.2;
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
    };

    animate();

    return () => {
      window.cancelAnimationFrame(frameId);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, []);

  const isBreached = shorAttackActive && !isQuantumSafe;

  return (
    <div className="panel">
      <div className="panel-header">
        <h2 className="panel-title">
          3D LATTICE KEY-EXCHANGE FORTRESS // LIVE SHOR CRQC QUANTUM THREAT STAGE
        </h2>
        <div className="btn-row">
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
        </div>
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
                ? `LATTICE SHIELD INTACT (NIST CAT ${nistCategory}) — SHOR BEAM DEFLECTED`
                : isQuantumSafe
                  ? `POST-QUANTUM LATTICE ARMED (NIST CAT ${nistCategory})`
                  : 'CLASSICAL RING ONLY — EXPOSED TO HNDL INTERCEPTION'}
          </div>
        </div>

        <div className="scene-overlay-bottom">
          <div className="scene-hud-box" style={{ color: '#475569' }}>
            DRAG VIEWPORT TO ORBIT // OUTER RING: CLASSICAL X25519-RSA // INNER CRYSTAL: FIPS 203 ML-KEM
          </div>
          <div className="scene-hud-box">
            FRAGMENTATION:{' '}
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
            ? 'QUANTUM DECRYPTION ACTIVE: Shor period-finding collapses RSA/X25519 private keys; recorded traffic siphoned.'
            : shorAttackActive && isQuantumSafe
              ? isHybrid
                ? 'HYBRID DEFENSE VERIFIED: Classical X25519 outer ring fractured by CRQC, while ML-KEM-768 lattice inner shield preserved session confidentiality.'
                : 'CNSA 2.0 PURE LATTICE VERIFIED: ML-KEM-1024 Category 5 fortress absorbs CRQC attack with zero key leakage.'
              : isQuantumSafe
                ? 'CRYPTO-AGILE POSTURE READY: Toggle INJECT SHOR CRQC ATTACK to verify lattice resilience under fault-tolerant quantum cryptanalysis.'
                : 'PRE-QUANTUM BASELINE: Traffic intercepted today can be stored and retroactively decrypted once CRQC horizon Z is crossed.'}
        </span>
        <span className="mono" style={{ fontWeight: 700 }}>
          {isQuantumSafe ? 'FIPS 203 PROTECTED' : 'HNDL VULNERABLE'}
        </span>
      </div>
    </div>
  );
};
