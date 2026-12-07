import * as THREE from 'three';
import {
  VaultCeremonyPhaseId,
  getVaultCeremonyPhaseSpec
} from '../engines/vaultActivityDirector';
import { DisposableRegistry } from './proceduralPbrFoundry';
import { dampFactor, dampValue } from './studioStageRuntime';

export interface LivingVaultActorsOptions {
  readonly scene: THREE.Scene;
  readonly orreryCenterY: number;
  readonly registry: DisposableRegistry;
  readonly materials: {
    readonly titaniumMat: THREE.MeshStandardMaterial;
    readonly goldMat: THREE.MeshStandardMaterial;
    readonly prussianMat: THREE.MeshStandardMaterial;
  };
  readonly contactShadowTex: THREE.Texture;
}

export interface LivingVaultActorsUpdateParams {
  readonly dt: number;
  readonly time: number;
  readonly phaseId: VaultCeremonyPhaseId;
  readonly isQuantumSafe: boolean;
  readonly shorAttackActive: boolean;
  readonly duskBlend: number;
  readonly reducedMotion: boolean;
}

export interface LivingVaultActorsHandle {
  readonly root: THREE.Group;
  readonly pickables: THREE.Object3D[];
  update(params: LivingVaultActorsUpdateParams): void;
}

interface DeflectorPrismTurretRig {
  readonly root: THREE.Group;
  readonly basePos: THREE.Vector3;
  readonly yawPivot: THREE.Group;
  readonly pitchPivot: THREE.Group;
  readonly prismCore: THREE.Mesh;
  readonly prismShell: THREE.Mesh;
  readonly sealRingGroup: THREE.Group;
  readonly sealHexMesh: THREE.Mesh;
  readonly sealGoldMesh: THREE.Mesh;
  readonly tipLocalOffset: THREE.Vector3;
  readonly beamOuter: THREE.Mesh;
  readonly beamInner: THREE.Mesh;
  yawAngle: number;
  pitchAngle: number;
}

interface OrbitingCapsuleRig {
  readonly root: THREE.Group;
  readonly baseAngle: number;
  readonly orbitRadius: number;
  readonly tiltAmp: number;
  readonly tiltPhase: number;
  readonly spinDir: number;
  currentRadius: number;
  currentY: number;
  currentAngle: number;
}

function createHsmScreenTexture(registry: DisposableRegistry): THREE.Texture {
  const width = 512;
  const height = 320;

  if (typeof document === 'undefined') {
    const fallback = new THREE.DataTexture(
      new Uint8Array([14, 34, 48, 255]),
      1,
      1,
      THREE.RGBAFormat
    );
    fallback.needsUpdate = true;
    return registry.track(fallback);
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, '#091828');
    bgGrad.addColorStop(0.55, '#0d2236');
    bgGrad.addColorStop(1, '#071b24');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle telemetry grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 24; x < width; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 42);
      ctx.lineTo(x, height - 22);
      ctx.stroke();
    }
    for (let y = 56; y < height - 20; y += 32) {
      ctx.beginPath();
      ctx.moveTo(18, y);
      ctx.lineTo(width - 18, y);
      ctx.stroke();
    }

    // Header bar
    ctx.fillStyle = '#12314e';
    ctx.fillRect(0, 0, width, 40);
    ctx.fillStyle = '#d4af5f';
    ctx.fillRect(0, 38, width, 3);

    ctx.fillStyle = '#f8f4ea';
    ctx.font = 'bold 17px Consolas, monospace';
    ctx.fillText('AEGIS HSM-L4 // GENEVA AUTO-LOADER', 16, 26);

    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 14px Consolas, monospace';
    ctx.fillText('FIPS 203/204', 392, 26);

    // Left badge: ML-KEM-1024
    ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2;
    ctx.fillRect(18, 56, 228, 72);
    ctx.strokeRect(18, 56, 228, 72);

    ctx.fillStyle = '#6ee7b7';
    ctx.font = 'bold 20px Consolas, monospace';
    ctx.fillText('ML-KEM-1024', 30, 84);
    ctx.fillStyle = '#d1fae5';
    ctx.font = '13px Consolas, monospace';
    ctx.fillText('q = 3329 // 232b Q-SVP', 30, 110);

    // Right badge: ML-DSA-87
    ctx.fillStyle = 'rgba(34, 211, 238, 0.14)';
    ctx.strokeStyle = '#22d3ee';
    ctx.fillRect(264, 56, 230, 72);
    ctx.strokeRect(264, 56, 230, 72);

    ctx.fillStyle = '#67e8f9';
    ctx.font = 'bold 20px Consolas, monospace';
    ctx.fillText('ML-DSA-87', 278, 84);
    ctx.fillStyle = '#cffafe';
    ctx.font = '13px Consolas, monospace';
    ctx.fillText('CAT 5 // SIG VERIFIED', 278, 110);

    // Waveform telemetry box
    ctx.fillStyle = 'rgba(9, 20, 34, 0.72)';
    ctx.strokeStyle = 'rgba(212, 175, 95, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.fillRect(18, 144, 476, 110);
    ctx.strokeRect(18, 144, 476, 110);

    // Emerald lattice wave
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i <= 44; i += 1) {
      const px = 30 + (i / 44) * 452;
      const py = 198 + Math.sin(i * 0.55) * 26 * Math.cos(i * 0.16);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Gold key-encapsulation carrier wave
    ctx.strokeStyle = '#f5c451';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    for (let i = 0; i <= 44; i += 1) {
      const px = 30 + (i / 44) * 452;
      const py = 198 + Math.cos(i * 0.42) * 18;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Bottom status bar
    ctx.fillStyle = '#0e293f';
    ctx.fillRect(18, 268, 476, 34);
    ctx.fillStyle = '#34d399';
    ctx.fillRect(26, 279, 12, 12);
    ctx.fillStyle = '#f8f4ea';
    ctx.font = 'bold 14px Consolas, monospace';
    ctx.fillText('HSM BAY: TITANIUM SEED CARTRIDGE LOCKED', 48, 290);
    ctx.fillStyle = '#f5c451';
    ctx.fillText('ZERO-BREACH', 392, 290);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return registry.track(tex);
}

function shortestAngleDiff(from: number, to: number): number {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

export function createLivingVaultActors(
  options: LivingVaultActorsOptions
): LivingVaultActorsHandle {
  const { scene, orreryCenterY, registry, materials, contactShadowTex } = options;
  const { titaniumMat, goldMat, prussianMat } = materials;

  const root = new THREE.Group();
  root.name = 'living-vault-actors-root';
  scene.add(root);

  const pickables: THREE.Object3D[] = [];

  // Shared pre-allocated scratch transforms (ZERO allocations inside update!)
  const tmpVecA = new THREE.Vector3();
  const tmpVecB = new THREE.Vector3();
  const tmpVecC = new THREE.Vector3();
  const tmpVecD = new THREE.Vector3();
  const tmpVecE = new THREE.Vector3();
  const tmpDir = new THREE.Vector3();
  const tmpProbeDir = new THREE.Vector3();
  const tmpUp = new THREE.Vector3(0, 1, 0);
  const tmpForward = new THREE.Vector3(0, 0, 1);
  const tmpQuatA = new THREE.Quaternion();
  const tmpQuatB = new THREE.Quaternion();
  const tmpEuler = new THREE.Euler();
  const tmpScale = new THREE.Vector3(1, 1, 1);
  const tmpMat4 = new THREE.Matrix4();
  const tmpColor = new THREE.Color();

  const colEmeraldBright = new THREE.Color('#059669');
  const colEmeraldGlow = new THREE.Color('#34d399');
  const colCyan = new THREE.Color('#0891b2');
  const colCyanBright = new THREE.Color('#22d3ee');
  const colGold = new THREE.Color('#d99b26');
  const colGoldBright = new THREE.Color('#f5c451');
  const colCrimson = new THREE.Color('#dc2626');
  const colCrimsonDeep = new THREE.Color('#991b1b');

  // ---------------------------------------------------------------------------
  // 1. ILLUMINATED ML-KEM-1024 / ML-DSA-87 FIPS-203 HSM TERMINAL
  //    + PRIMARY NON-HUMAN ACTOR: ARTICULATED TITANIUM HSM KEY-INSERTION ROBOTIC ARM
  //    Co-aligned in consoleRoot space so the arm seats cartridges with 0mm error!
  // ---------------------------------------------------------------------------
  const consoleRoot = new THREE.Group();
  consoleRoot.name = 'hsm-robotic-terminal-assembly';
  consoleRoot.position.set(-2.36, 0, 3.32); // r = 4.07 > 3.92 outside limestone plinth
  consoleRoot.rotation.y = 0.80; // Crisp 3/4 view of illuminated terminal & robotic loader
  root.add(consoleRoot);

  const consoleShadowGeo = new THREE.CircleGeometry(0.96, 32);
  consoleShadowGeo.rotateX(-Math.PI / 2);
  const consoleShadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    opacity: 0.78,
    depthWrite: false
  });
  const consoleShadow = new THREE.Mesh(consoleShadowGeo, consoleShadowMat);
  consoleShadow.position.y = 0.008;
  consoleRoot.add(consoleShadow);

  // Heavy chamfered plinth foot & champagne-gold collar
  const consoleBaseFoot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.50, 0.58, 0.14, 8),
    prussianMat
  );
  consoleBaseFoot.position.y = 0.07;
  consoleBaseFoot.castShadow = true;
  consoleBaseFoot.receiveShadow = true;
  consoleRoot.add(consoleBaseFoot);

  const consoleGoldCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.48, 0.05, 8),
    goldMat
  );
  consoleGoldCollar.position.y = 0.16;
  consoleRoot.add(consoleGoldCollar);

  // Pedestal column with vertical glowing telemetry strip
  const consoleColumn = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.92, 0.44), titaniumMat);
  consoleColumn.position.y = 0.64;
  consoleColumn.castShadow = true;
  consoleColumn.receiveShadow = true;
  consoleColumn.userData.pickId = 'hsm-housing';
  consoleRoot.add(consoleColumn);
  pickables.push(consoleColumn);

  const consoleAccentMat = new THREE.MeshStandardMaterial({
    color: '#10b981',
    emissive: '#10b981',
    emissiveIntensity: 1.25,
    roughness: 0.2,
    metalness: 0.25
  });

  for (const sx of [-0.26, 0.26] as const) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.88, 0.47), goldMat);
    rail.position.set(sx, 0.64, 0);
    consoleRoot.add(rail);
  }

  const frontStatusStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.042, 0.03),
    consoleAccentMat
  );
  frontStatusStrip.position.set(0, 0.90, 0.222);
  consoleRoot.add(frontStatusStrip);

  // Angled upper cryptographic operator desk
  const deskBody = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 0.62), prussianMat);
  deskBody.position.set(0, 1.15, 0.06);
  deskBody.rotation.x = 0.16;
  deskBody.castShadow = true;
  consoleRoot.add(deskBody);

  const deskTrim = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.025, 0.65), goldMat);
  deskTrim.position.set(0, 1.08, 0.06);
  deskTrim.rotation.x = 0.16;
  consoleRoot.add(deskTrim);

  // Tactile illuminated key matrix on desk
  const keypadMat = new THREE.MeshStandardMaterial({
    color: '#0f2940',
    emissive: '#0ea5e9',
    emissiveIntensity: 0.48,
    roughness: 0.3,
    metalness: 0.4
  });
  const keypad = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.022, 0.26), keypadMat);
  keypad.position.set(0.14, 1.23, 0.14);
  keypad.rotation.x = 0.16;
  consoleRoot.add(keypad);

  // Illuminated Titanium HSM Cartridge Receiver Bay on console -X flank (aligned with Robotic Arm!)
  const keySlotGroup = new THREE.Group();
  keySlotGroup.position.set(-0.46, 1.22, 0.14);
  consoleRoot.add(keySlotGroup);

  const keySlotHood = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.165, 0.23), titaniumMat);
  keySlotHood.position.set(0.06, 0, 0);
  keySlotHood.castShadow = true;
  keySlotGroup.add(keySlotHood);

  const keySlotBezel = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.175, 0.245), goldMat);
  keySlotBezel.position.set(-0.04, 0, 0);
  keySlotGroup.add(keySlotBezel);

  const keySlotRecessMat = new THREE.MeshStandardMaterial({
    color: '#071521',
    emissive: '#047857',
    emissiveIntensity: 0.85,
    roughness: 0.3,
    metalness: 0.5
  });
  const keySlotRecess = new THREE.Mesh(
    new THREE.BoxGeometry(0.024, 0.105, 0.14),
    keySlotRecessMat
  );
  keySlotRecess.position.set(-0.052, 0, 0);
  keySlotGroup.add(keySlotRecess);

  const keySlotCollarMat = new THREE.MeshStandardMaterial({
    color: '#34d399',
    emissive: '#10b981',
    emissiveIntensity: 1.55,
    roughness: 0.18,
    metalness: 0.3
  });
  const keySlotCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.068, 0.011, 10, 24),
    keySlotCollarMat
  );
  keySlotCollar.position.set(-0.064, 0, 0);
  keySlotCollar.rotation.y = Math.PI / 2;
  keySlotGroup.add(keySlotCollar);

  // Precision docking guide rails on receiver mouth
  for (const sy of [-0.062, 0.062] as const) {
    const guideRail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.016, 0.17), goldMat);
    guideRail.position.set(-0.072, sy, 0);
    keySlotGroup.add(guideRail);
  }

  // High-Contrast Illuminated ML-KEM-1024 / ML-DSA-87 Display Hood + Screen
  const screenGroup = new THREE.Group();
  screenGroup.position.set(0, 1.56, -0.08);
  screenGroup.rotation.x = -0.22;
  consoleRoot.add(screenGroup);

  const screenHousing = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.64, 0.09), titaniumMat);
  screenHousing.castShadow = true;
  screenGroup.add(screenHousing);

  const screenBezel = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.60, 0.098), goldMat);
  screenGroup.add(screenBezel);

  const hsmScreenTex = createHsmScreenTexture(registry);
  const screenMat = new THREE.MeshStandardMaterial({
    map: hsmScreenTex,
    emissiveMap: hsmScreenTex,
    emissive: new THREE.Color('#d1fae5'),
    emissiveIntensity: 0.95,
    roughness: 0.22,
    metalness: 0.1
  });
  const screenPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.54), screenMat);
  screenPlane.position.z = 0.052;
  screenGroup.add(screenPlane);

  // Overhead Mini Holographic Telemetry Projector above HSM Terminal
  const consoleEmitterGroup = new THREE.Group();
  consoleEmitterGroup.position.set(0, 1.98, -0.05);
  consoleRoot.add(consoleEmitterGroup);

  const emitterRingGeo = new THREE.TorusGeometry(0.18, 0.016, 10, 28);
  emitterRingGeo.rotateX(Math.PI / 2);
  const consoleEmitterRing = new THREE.Mesh(emitterRingGeo, goldMat);
  consoleEmitterGroup.add(consoleEmitterRing);

  const consoleEmitterCoreMat = new THREE.MeshStandardMaterial({
    color: '#22d3ee',
    emissive: '#10b981',
    emissiveIntensity: 1.4,
    roughness: 0.15,
    metalness: 0.3
  });
  const consoleEmitterCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.085, 0),
    consoleEmitterCoreMat
  );
  consoleEmitterCore.position.y = 0.09;
  consoleEmitterGroup.add(consoleEmitterCore);

  // Console Miniature Zero-Breach Confirmation Halo (Phase 4 VAULT_SEALED)
  const consoleHaloGroup = new THREE.Group();
  consoleHaloGroup.position.set(0, 2.24, -0.05);
  consoleRoot.add(consoleHaloGroup);

  const consoleHaloGoldMat = new THREE.MeshBasicMaterial({
    color: '#f5c451',
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  });
  const consoleHaloEmeraldMat = new THREE.MeshBasicMaterial({
    color: '#34d399',
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  });
  const consoleHaloOuterGeo = new THREE.TorusGeometry(0.52, 0.022, 10, 36);
  consoleHaloOuterGeo.rotateX(Math.PI / 2);
  consoleHaloGroup.add(new THREE.Mesh(consoleHaloOuterGeo, consoleHaloGoldMat));

  const consoleHaloInnerGeo = new THREE.TorusGeometry(0.38, 0.015, 8, 32);
  consoleHaloInnerGeo.rotateX(Math.PI / 2);
  consoleHaloGroup.add(new THREE.Mesh(consoleHaloInnerGeo, consoleHaloEmeraldMat));

  // ---------------------------------------------------------------------------
  // 2. PRIMARY NON-HUMAN ACTOR: ARTICULATED TITANIUM HSM KEY-INSERTION ROBOTIC ARM
  //    Swiss horological precision manipulator bolted at consoleRoot local (-1.08, 0, 0.14)
  //    with exact 2-link analytical IK + 3-cartridge rotating seed magazine!
  // ---------------------------------------------------------------------------
  const armStationRoot = new THREE.Group();
  armStationRoot.name = 'titanium-hsm-robotic-arm';
  armStationRoot.position.set(-1.08, 0, 0.14);
  consoleRoot.add(armStationRoot);

  // Grounding contact shadow beneath robotic pedestal
  const armShadowGeo = new THREE.CircleGeometry(0.92, 32);
  armShadowGeo.rotateX(-Math.PI / 2);
  const armShadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    opacity: 0.78,
    depthWrite: false
  });
  const armShadow = new THREE.Mesh(armShadowGeo, armShadowMat);
  armShadow.position.y = 0.008;
  armStationRoot.add(armShadow);

  // Illuminated servo conduit / seed core materials (ZERO PointLights!)
  const armLedMat = new THREE.MeshStandardMaterial({
    color: '#34d399',
    emissive: '#10b981',
    emissiveIntensity: 1.45,
    roughness: 0.18,
    metalness: 0.25
  });

  const cartridgeCrystalMat = new THREE.MeshStandardMaterial({
    color: '#22d3ee',
    emissive: '#10b981',
    emissiveIntensity: 1.55,
    roughness: 0.14,
    metalness: 0.2
  });

  const opticalScanFanMat = new THREE.MeshBasicMaterial({
    color: '#22d3ee',
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false
  });

  // Heavy chamfered octagonal vault base flange + gold trim + 8 anchor bolts
  const armBaseFoot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.52, 0.13, 8),
    prussianMat
  );
  armBaseFoot.position.y = 0.065;
  armBaseFoot.castShadow = true;
  armBaseFoot.receiveShadow = true;
  armStationRoot.add(armBaseFoot);

  const armBaseGoldBevel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.40, 0.44, 0.05, 8),
    goldMat
  );
  armBaseGoldBevel.position.y = 0.155;
  armStationRoot.add(armBaseGoldBevel);

  const anchorBoltInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.022, 0.022, 0.045, 6),
    goldMat,
    8
  );
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    tmpVecA.set(Math.cos(a) * 0.455, 0.135, Math.sin(a) * 0.455);
    tmpQuatA.identity();
    tmpScale.set(1, 1, 1);
    tmpMat4.compose(tmpVecA, tmpQuatA, tmpScale);
    anchorBoltInst.setMatrixAt(i, tmpMat4);
  }
  anchorBoltInst.instanceMatrix.needsUpdate = true;
  armStationRoot.add(anchorBoltInst);

  // Armored brushed-titanium pedestal column + Prussian buttress ribs
  const armPedestalCol = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.34, 0.46, 16),
    titaniumMat
  );
  armPedestalCol.position.y = 0.41;
  armPedestalCol.castShadow = true;
  armPedestalCol.receiveShadow = true;
  armPedestalCol.userData.pickId = 'hsm-housing';
  armStationRoot.add(armPedestalCol);
  pickables.push(armPedestalCol);

  const armPedestalLedGeo = new THREE.TorusGeometry(0.315, 0.015, 10, 32);
  armPedestalLedGeo.rotateX(Math.PI / 2);
  const armPedestalLed = new THREE.Mesh(armPedestalLedGeo, armLedMat);
  armPedestalLed.position.y = 0.48;
  armStationRoot.add(armPedestalLed);

  for (const sz of [-0.27, 0.27] as const) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.42, 0.065), prussianMat);
    rib.position.set(0, 0.39, sz);
    armStationRoot.add(rib);
  }

  // Heavy armoured cable conduit linking robotic pedestal directly to HSM console foot
  const conduitCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.32, 0.14, 0),
    new THREE.Vector3(0.54, 0.09, 0.02),
    new THREE.Vector3(0.74, 0.11, 0)
  ]);
  const baseConduit = new THREE.Mesh(
    new THREE.TubeGeometry(conduitCurve, 14, 0.036, 8, false),
    prussianMat
  );
  armStationRoot.add(baseConduit);

  const baseConduitGoldRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.044, 0.01, 8, 16),
    goldMat
  );
  baseConduitGoldRing.rotation.y = Math.PI / 2;
  baseConduitGoldRing.position.set(0.54, 0.09, 0.02);
  armStationRoot.add(baseConduitGoldRing);

  // 3-Cartridge Rotating Horological Titanium Seed Carousel on pedestal flank
  const carouselMount = new THREE.Group();
  carouselMount.position.set(-0.34, 0.56, 0.24);
  armStationRoot.add(carouselMount);

  const carouselBracket = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, 0.14), goldMat);
  carouselBracket.position.set(0.14, -0.02, -0.08);
  carouselBracket.rotation.y = -0.45;
  carouselMount.add(carouselBracket);

  const seedCarouselPivot = new THREE.Group();
  carouselMount.add(seedCarouselPivot);

  const carouselDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.21, 0.04, 18),
    prussianMat
  );
  seedCarouselPivot.add(carouselDeck);

  const carouselGoldRimGeo = new THREE.TorusGeometry(0.20, 0.012, 8, 24);
  carouselGoldRimGeo.rotateX(Math.PI / 2);
  const carouselGoldRim = new THREE.Mesh(carouselGoldRimGeo, goldMat);
  carouselGoldRim.position.y = 0.02;
  seedCarouselPivot.add(carouselGoldRim);

  const carouselPin = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.046, 0.22, 12), goldMat);
  carouselPin.position.y = 0.11;
  seedCarouselPivot.add(carouselPin);

  // Shared spare cartridge geometries
  const spareBodyGeo = new THREE.BoxGeometry(0.048, 0.155, 0.048);
  const spareCapGeo = new THREE.BoxGeometry(0.056, 0.026, 0.056);
  const spareCoreGeo = new THREE.OctahedronGeometry(0.026, 0);
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2;
    const cx = Math.cos(a) * 0.12;
    const cz = Math.sin(a) * 0.12;
    const spareGroup = new THREE.Group();
    spareGroup.position.set(cx, 0.10, cz);
    spareGroup.rotation.y = -a;
    seedCarouselPivot.add(spareGroup);

    const body = new THREE.Mesh(spareBodyGeo, titaniumMat);
    spareGroup.add(body);

    const topCap = new THREE.Mesh(spareCapGeo, goldMat);
    topCap.position.y = 0.082;
    spareGroup.add(topCap);

    const core = new THREE.Mesh(spareCoreGeo, cartridgeCrystalMat);
    core.position.set(0.022, 0.01, 0);
    spareGroup.add(core);
  }

  // Rotating Azimuth Turret Drum (y = 0.65)
  const armTurretPivot = new THREE.Group();
  armTurretPivot.position.set(0, 0.65, 0);
  armStationRoot.add(armTurretPivot);

  const turretDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.23, 0.26, 0.17, 20),
    prussianMat
  );
  turretDrum.position.y = 0.085;
  armTurretPivot.add(turretDrum);

  const turretBearingGeo = new THREE.TorusGeometry(0.25, 0.018, 10, 32);
  turretBearingGeo.rotateX(Math.PI / 2);
  const turretBearing = new THREE.Mesh(turretBearingGeo, goldMat);
  turretBearing.position.y = 0.015;
  armTurretPivot.add(turretBearing);

  // Twin brushed-titanium clevis stanchions supporting the shoulder axle (y = 0.24)
  for (const sz of [-0.125, 0.125] as const) {
    const clevis = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.055), titaniumMat);
    clevis.position.set(0, 0.20, sz);
    armTurretPivot.add(clevis);
  }

  // Exact 2-link analytical IK segment lengths (matching slot mouth at local (-0.46, 1.22, 0.14))
  const ARM_L1 = 0.72;
  const ARM_L2 = 0.76;
  const ARM_SHOULDER_Y = 0.89; // 0.65 + 0.24

  // Shoulder Joint Pivot (local +Y = boom axis)
  const shoulderPivot = new THREE.Group();
  shoulderPivot.position.set(0, 0.24, 0);
  armTurretPivot.add(shoulderPivot);

  const shoulderDrumGeo = new THREE.CylinderGeometry(0.135, 0.135, 0.29, 24);
  shoulderDrumGeo.rotateX(Math.PI / 2);
  const shoulderDrum = new THREE.Mesh(shoulderDrumGeo, titaniumMat);
  shoulderDrum.castShadow = true;
  shoulderDrum.userData.pickId = 'hsm-housing';
  shoulderPivot.add(shoulderDrum);
  pickables.push(shoulderDrum);

  for (const sz of [-0.15, 0.15] as const) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.022, 18), goldMat);
    cap.rotation.x = Math.PI / 2;
    cap.position.z = sz;
    shoulderPivot.add(cap);

    const ledRing = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.011, 8, 20), armLedMat);
    ledRing.position.z = sz + (sz > 0 ? 0.013 : -0.013);
    shoulderPivot.add(ledRing);
  }

  // Lower Twin-Spar Horological Titanium Boom (length ARM_L1 = 0.72)
  for (const sz of [-0.088, 0.088] as const) {
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.092, ARM_L1, 0.042), titaniumMat);
    spar.position.set(0, ARM_L1 * 0.5, sz);
    spar.castShadow = true;
    spar.userData.pickId = 'hsm-housing';
    shoulderPivot.add(spar);
    pickables.push(spar);
  }

  // 3 Champagne-gold horological cross-brace ribs + twin hydraulic damper rods
  for (const ribY of [0.18, 0.37, 0.56]) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.044, 0.185), goldMat);
    rib.position.set(0, ribY, 0);
    shoulderPivot.add(rib);
  }
  for (const sz of [-0.052, 0.052] as const) {
    const damper = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.54, 10), goldMat);
    damper.position.set(-0.072, 0.34, sz);
    shoulderPivot.add(damper);
  }

  // Central illuminated fiber-optic conduit running up lower boom
  const lowerConduit = new THREE.Mesh(
    new THREE.CylinderGeometry(0.019, 0.019, ARM_L1 - 0.10, 10),
    armLedMat
  );
  lowerConduit.position.set(0.032, ARM_L1 * 0.5, 0);
  shoulderPivot.add(lowerConduit);

  // Elbow Joint Pivot at (0, ARM_L1, 0)
  const elbowPivot = new THREE.Group();
  elbowPivot.position.set(0, ARM_L1, 0);
  shoulderPivot.add(elbowPivot);

  const elbowDrumGeo = new THREE.CylinderGeometry(0.115, 0.115, 0.25, 24);
  elbowDrumGeo.rotateX(Math.PI / 2);
  const elbowDrum = new THREE.Mesh(elbowDrumGeo, prussianMat);
  elbowPivot.add(elbowDrum);

  for (const sz of [-0.13, 0.13] as const) {
    const eCap = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.02, 18), goldMat);
    eCap.rotation.x = Math.PI / 2;
    eCap.position.z = sz;
    elbowPivot.add(eCap);

    const eLed = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.010, 8, 20), armLedMat);
    eLed.position.z = sz + (sz > 0 ? 0.012 : -0.012);
    elbowPivot.add(eLed);
  }

  // Machined brushed-titanium rear counterweight fin on elbow
  const elbowCounterweight = new THREE.Mesh(
    new THREE.BoxGeometry(0.145, 0.18, 0.115),
    titaniumMat
  );
  elbowCounterweight.position.set(-0.055, -0.095, 0);
  elbowPivot.add(elbowCounterweight);

  // Upper Forearm Gantry (length ARM_L2 = 0.76)
  const forearmSpine = new THREE.Mesh(
    new THREE.BoxGeometry(0.072, ARM_L2 - 0.04, 0.088),
    prussianMat
  );
  forearmSpine.position.set(0, ARM_L2 * 0.5, 0);
  forearmSpine.castShadow = true;
  forearmSpine.userData.pickId = 'hsm-housing';
  elbowPivot.add(forearmSpine);
  pickables.push(forearmSpine);

  for (const sx of [-0.044, 0.044] as const) {
    for (const sz of [-0.052, 0.052] as const) {
      const guideRod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.012, ARM_L2 - 0.04, 8),
        sx > 0 ? goldMat : titaniumMat
      );
      guideRod.position.set(sx, ARM_L2 * 0.5, sz);
      elbowPivot.add(guideRod);
    }
  }

  const forearmCollar = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.055, 0.128), goldMat);
  forearmCollar.position.set(0, ARM_L2 * 0.48, 0);
  elbowPivot.add(forearmCollar);

  const upperConduit = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, ARM_L2 - 0.12, 0.024),
    armLedMat
  );
  upperConduit.position.set(0.046, ARM_L2 * 0.5, 0);
  elbowPivot.add(upperConduit);

  // Wrist Gimbal + Dual-Jaw Precision Titanium Gripper + Gleaming Titanium Seed Cartridge
  // Counter-rotated so wrist local +X points straight horizontally into HSM receiver bay!
  const wristPivot = new THREE.Group();
  wristPivot.position.set(0, ARM_L2, 0);
  elbowPivot.add(wristPivot);

  const wristHousing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.078, 0.13, 16),
    titaniumMat
  );
  wristHousing.rotation.z = Math.PI / 2;
  wristHousing.position.set(0.01, 0, 0);
  wristPivot.add(wristHousing);

  const wristGoldCollar = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.013, 8, 20), goldMat);
  wristGoldCollar.rotation.y = Math.PI / 2;
  wristGoldCollar.position.set(0.055, 0, 0);
  wristPivot.add(wristGoldCollar);

  const wristLedRing = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.009, 8, 20), armLedMat);
  wristLedRing.rotation.y = Math.PI / 2;
  wristLedRing.position.set(0.072, 0, 0);
  wristPivot.add(wristLedRing);

  // Dual-Jaw Precision Titanium Gripper Clamps (upper & lower fingers clamping the seed cartridge)
  const upperJawPivot = new THREE.Group();
  upperJawPivot.position.set(0.075, 0.044, 0);
  wristPivot.add(upperJawPivot);

  const lowerJawPivot = new THREE.Group();
  lowerJawPivot.position.set(0.075, -0.044, 0);
  wristPivot.add(lowerJawPivot);

  const jawFingerGeo = new THREE.BoxGeometry(0.115, 0.020, 0.076);
  const jawPadGeo = new THREE.BoxGeometry(0.048, 0.012, 0.082);

  const upperFinger = new THREE.Mesh(jawFingerGeo, titaniumMat);
  upperFinger.position.set(0.056, 0, 0);
  upperJawPivot.add(upperFinger);
  const upperPad = new THREE.Mesh(jawPadGeo, goldMat);
  upperPad.position.set(0.086, -0.012, 0);
  upperJawPivot.add(upperPad);

  const lowerFinger = new THREE.Mesh(jawFingerGeo, titaniumMat);
  lowerFinger.position.set(0.056, 0, 0);
  lowerJawPivot.add(lowerFinger);
  const lowerPad = new THREE.Mesh(jawPadGeo, goldMat);
  lowerPad.position.set(0.086, 0.012, 0);
  lowerJawPivot.add(lowerPad);

  // Gleaming Titanium Cryptographic Seed Cartridge gripped cleanly between jaws
  const seedCartridgeGroup = new THREE.Group();
  seedCartridgeGroup.position.set(0.165, 0, 0);
  wristPivot.add(seedCartridgeGroup);

  const cartShell = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.064, 0.086), titaniumMat);
  seedCartridgeGroup.add(cartShell);

  const cartGoldCollar = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.074, 0.098), goldMat);
  cartGoldCollar.position.set(-0.068, 0, 0);
  seedCartridgeGroup.add(cartGoldCollar);

  const cartContactBlade = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.042, 0.056), goldMat);
  cartContactBlade.position.set(0.125, 0, 0);
  seedCartridgeGroup.add(cartContactBlade);

  const cartSeedCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.034, 0),
    cartridgeCrystalMat
  );
  cartSeedCrystal.scale.set(1.65, 0.85, 1.05);
  cartSeedCrystal.position.set(0.012, 0, 0.044);
  seedCartridgeGroup.add(cartSeedCrystal);

  const cartSeedCrystalBack = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.034, 0),
    cartridgeCrystalMat
  );
  cartSeedCrystalBack.scale.set(1.65, 0.85, 1.05);
  cartSeedCrystalBack.position.set(0.012, 0, -0.044);
  seedCartridgeGroup.add(cartSeedCrystalBack);

  const cartTipPrism = new THREE.Mesh(new THREE.OctahedronGeometry(0.026, 0), cartridgeCrystalMat);
  cartTipPrism.position.set(0.172, 0, 0);
  seedCartridgeGroup.add(cartTipPrism);

  // Integrated Optical Laser Hash-Audit Scanner Head atop wrist (active during Phase 3 ML_DSA_SIGN)
  const opticalScannerGroup = new THREE.Group();
  opticalScannerGroup.position.set(0.06, 0.085, 0);
  wristPivot.add(opticalScannerGroup);

  const scannerPod = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.038, 0.062), prussianMat);
  opticalScannerGroup.add(scannerPod);

  const scannerLens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.016, 0.022, 12),
    cartridgeCrystalMat
  );
  scannerLens.rotation.z = Math.PI / 2;
  scannerLens.position.set(0.042, 0, 0);
  opticalScannerGroup.add(scannerLens);

  const scanFanGeo = new THREE.ConeGeometry(0.24, 0.56, 4, 1, true);
  scanFanGeo.rotateZ(Math.PI / 2);
  const opticalScanFan = new THREE.Mesh(scanFanGeo, opticalScanFanMat);
  opticalScanFan.scale.set(1, 0.65, 0.18);
  opticalScanFan.position.set(0.32, 0, 0);
  opticalScannerGroup.add(opticalScanFan);

  // Compute exact world position of HSM console holographic emitter for Key-Encapsulation Arcs
  consoleRoot.updateMatrixWorld(true);
  const emitterWorldPos = new THREE.Vector3();
  consoleEmitterCore.getWorldPosition(emitterWorldPos);

  // ---------------------------------------------------------------------------
  // 3. ENCRYPTED CIPHERTEXT KEY-EXCHANGE ARCS + PULSING CYAN-GOLD ENCAPSULATION RINGS
  //    Streams directly from HSM Console Emitter into the ML-KEM Lattice Orrery!
  // ---------------------------------------------------------------------------
  const keyArcsGroup = new THREE.Group();
  root.add(keyArcsGroup);

  const vaultCorePos = new THREE.Vector3(0, orreryCenterY, 0);
  const keyArcCurves: THREE.CatmullRomCurve3[] = [
    new THREE.CatmullRomCurve3([
      emitterWorldPos.clone(),
      new THREE.Vector3(emitterWorldPos.x * 0.72, orreryCenterY + 0.55, emitterWorldPos.z * 0.74),
      new THREE.Vector3(emitterWorldPos.x * 0.34, orreryCenterY + 0.92, emitterWorldPos.z * 0.36),
      new THREE.Vector3(-0.32, orreryCenterY + 0.14, 0.38)
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.18, orreryCenterY - 0.18, 0.52),
      new THREE.Vector3(emitterWorldPos.x * 0.34, orreryCenterY - 0.42, emitterWorldPos.z * 0.52),
      new THREE.Vector3(emitterWorldPos.x * 0.72, orreryCenterY - 0.85, emitterWorldPos.z * 0.78),
      emitterWorldPos.clone()
    ])
  ];

  const keyArcTubeMatA = new THREE.MeshBasicMaterial({
    color: '#0891b2',
    transparent: true,
    opacity: 0.44,
    depthWrite: false
  });
  const keyArcTubeMatB = new THREE.MeshBasicMaterial({
    color: '#d99b26',
    transparent: true,
    opacity: 0.42,
    depthWrite: false
  });

  keyArcsGroup.add(
    new THREE.Mesh(new THREE.TubeGeometry(keyArcCurves[0], 40, 0.028, 8, false), keyArcTubeMatA)
  );
  keyArcsGroup.add(
    new THREE.Mesh(new THREE.TubeGeometry(keyArcCurves[1], 40, 0.024, 8, false), keyArcTubeMatB)
  );

  // 6 Travelling Expanding Cyan-Gold Key-Encapsulation Pulse Rings along primary HSM->Orrery curve!
  const pulseRingGeo = new THREE.TorusGeometry(0.19, 0.018, 8, 28);
  const pulseRingCount = 6;
  const pulseRingMeshes: THREE.Mesh[] = [];
  const pulseRingMats: THREE.MeshBasicMaterial[] = [];
  for (let i = 0; i < pulseRingCount; i += 1) {
    const mat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? '#22d3ee' : '#f5c451',
      transparent: true,
      opacity: 0.0,
      depthWrite: false
    });
    const ringMesh = new THREE.Mesh(pulseRingGeo, mat);
    keyArcsGroup.add(ringMesh);
    pulseRingMeshes.push(ringMesh);
    pulseRingMats.push(mat);
  }

  const keyPacketCount = 24;
  const keyPacketMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#0891b2',
    emissiveIntensity: 0.88,
    metalness: 0.42,
    roughness: 0.22
  });
  const keyPacketInst = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.082, 0),
    keyPacketMat,
    keyPacketCount
  );
  for (let i = 0; i < keyPacketCount; i += 1) {
    keyPacketInst.setColorAt(i, i % 2 === 0 ? colCyan : colGold);
  }
  if (keyPacketInst.instanceColor) {
    keyPacketInst.instanceColor.needsUpdate = true;
  }
  keyArcsGroup.add(keyPacketInst);

  // ---------------------------------------------------------------------------
  // 4. SECONDARY NON-HUMAN ACTOR A: DUAL SHOR-ATTACK OPTICAL DEFLECTOR PRISM TURRETS
  //    Mounted cleanly on the Geneva limestone plinth middle terrace (r = 3.28, y = 0.52)
  //    Swivels to counter Shor-QFT attacks in Phase 02 & snaps emerald FIPS-204 seals in Phase 04!
  // ---------------------------------------------------------------------------
  const prismCoreMat = new THREE.MeshStandardMaterial({
    color: '#10b981',
    emissive: '#34d399',
    emissiveIntensity: 1.35,
    roughness: 0.14,
    metalness: 0.25
  });
  const prismShellMat = new THREE.MeshBasicMaterial({
    color: '#67e8f9',
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const prismAccentMat = new THREE.MeshStandardMaterial({
    color: '#34d399',
    emissive: '#10b981',
    emissiveIntensity: 1.25,
    roughness: 0.2,
    metalness: 0.3
  });
  const prismBeamOuterMat = new THREE.MeshBasicMaterial({
    color: '#10b981',
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  });
  const prismBeamInnerMat = new THREE.MeshBasicMaterial({
    color: '#a7f3d0',
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  });
  const prismSealMat = new THREE.MeshBasicMaterial({
    color: '#10b981',
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const prismSealGoldMat = new THREE.MeshBasicMaterial({
    color: '#f5c451',
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false
  });

  // Shared geometries across both turrets
  const turretBaseGeo = new THREE.CylinderGeometry(0.24, 0.27, 0.08, 8);
  const turretDrumGeo = new THREE.CylinderGeometry(0.19, 0.215, 0.22, 16);
  const turretRingGeo = new THREE.TorusGeometry(0.21, 0.013, 8, 24);
  turretRingGeo.rotateX(Math.PI / 2);
  const turretCrownGeo = new THREE.CylinderGeometry(0.175, 0.19, 0.11, 12);
  const turretForkGeo = new THREE.BoxGeometry(0.052, 0.36, 0.105);
  const turretCapGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.036, 12);
  turretCapGeo.rotateZ(Math.PI / 2);
  const prismEquatorialGeo = new THREE.TorusGeometry(0.165, 0.018, 10, 24);
  const prismCoreGeo = new THREE.OctahedronGeometry(0.138, 0);
  const prismShellGeo = new THREE.OctahedronGeometry(0.168, 0);
  const prismProngGeo = new THREE.BoxGeometry(0.022, 0.022, 0.24);
  const prismSealHexGeo = new THREE.RingGeometry(0.19, 0.255, 6);
  const prismSealGoldGeo = new THREE.RingGeometry(0.265, 0.305, 6);
  const prismBeamOuterGeo = new THREE.CylinderGeometry(0.034, 0.075, 1.0, 12, 1, true);
  const prismBeamInnerGeo = new THREE.CylinderGeometry(0.014, 0.028, 1.0, 8, 1, true);

  const turretSpecs: ReadonlyArray<{ readonly angleRad: number; readonly name: string }> = [
    { angleRad: 0.52, name: 'deflector-prism-turret-alpha' }, // Front-Right Rim (+2.85, 0.52, +1.63)
    { angleRad: -0.72, name: 'deflector-prism-turret-beta' } // North-East Rim (+2.47, 0.52, -2.16)
  ];

  const turretRigs: DeflectorPrismTurretRig[] = turretSpecs.map((spec) => {
    const tx = Math.cos(spec.angleRad) * 3.28;
    const tz = Math.sin(spec.angleRad) * 3.28;
    const basePos = new THREE.Vector3(tx, 0.52, tz);

    const turretRoot = new THREE.Group();
    turretRoot.name = spec.name;
    turretRoot.position.copy(basePos);
    root.add(turretRoot);

    const basePlate = new THREE.Mesh(turretBaseGeo, goldMat);
    basePlate.position.y = 0.04;
    basePlate.receiveShadow = true;
    turretRoot.add(basePlate);

    const statorDrum = new THREE.Mesh(turretDrumGeo, titaniumMat);
    statorDrum.position.y = 0.19;
    statorDrum.castShadow = true;
    statorDrum.userData.pickId = 'hsm-housing';
    turretRoot.add(statorDrum);
    pickables.push(statorDrum);

    const accentRing = new THREE.Mesh(turretRingGeo, prismAccentMat);
    accentRing.position.y = 0.27;
    turretRoot.add(accentRing);

    const yawPivot = new THREE.Group();
    yawPivot.position.y = 0.30;
    turretRoot.add(yawPivot);

    const crown = new THREE.Mesh(turretCrownGeo, prussianMat);
    crown.position.y = 0.055;
    yawPivot.add(crown);

    for (const side of [-1, 1] as const) {
      const fork = new THREE.Mesh(turretForkGeo, titaniumMat);
      fork.position.set(side * 0.165, 0.24, 0);
      yawPivot.add(fork);

      const cap = new THREE.Mesh(turretCapGeo, goldMat);
      cap.position.set(side * 0.195, 0.38, 0);
      yawPivot.add(cap);
    }

    const pitchPivot = new THREE.Group();
    pitchPivot.position.y = 0.38;
    yawPivot.add(pitchPivot);

    const eqRing = new THREE.Mesh(prismEquatorialGeo, goldMat);
    pitchPivot.add(eqRing);

    const prismCore = new THREE.Mesh(prismCoreGeo, prismCoreMat);
    prismCore.scale.set(0.84, 0.84, 1.92);
    prismCore.userData.pickId = 'ml-kem-core';
    pitchPivot.add(prismCore);
    pickables.push(prismCore);

    const prismShell = new THREE.Mesh(prismShellGeo, prismShellMat);
    prismShell.scale.set(0.92, 0.92, 2.12);
    pitchPivot.add(prismShell);

    for (let k = 0; k < 3; k += 1) {
      const a = (k / 3) * Math.PI * 2 + Math.PI / 6;
      const prong = new THREE.Mesh(prismProngGeo, k === 0 ? goldMat : titaniumMat);
      prong.position.set(Math.cos(a) * 0.145, Math.sin(a) * 0.145, 0.14);
      pitchPivot.add(prong);
    }

    // Snapping Emerald FIPS-204 Seal Halo mounted at prism aperture
    const sealRingGroup = new THREE.Group();
    sealRingGroup.position.set(0, 0, 0.29);
    pitchPivot.add(sealRingGroup);

    const sealHexMesh = new THREE.Mesh(prismSealHexGeo, prismSealMat);
    sealRingGroup.add(sealHexMesh);

    const sealGoldMesh = new THREE.Mesh(prismSealGoldGeo, prismSealGoldMat);
    sealRingGroup.add(sealGoldMesh);

    // Active optical counter-deflection / FIPS-204 lock beam in root space
    const beamOuter = new THREE.Mesh(prismBeamOuterGeo, prismBeamOuterMat);
    beamOuter.visible = false;
    root.add(beamOuter);

    const beamInner = new THREE.Mesh(prismBeamInnerGeo, prismBeamInnerMat);
    beamInner.visible = false;
    root.add(beamInner);

    return {
      root: turretRoot,
      basePos,
      yawPivot,
      pitchPivot,
      prismCore,
      prismShell,
      sealRingGroup,
      sealHexMesh,
      sealGoldMesh,
      tipLocalOffset: new THREE.Vector3(0, 0, 0.30),
      beamOuter,
      beamInner,
      yawAngle: Math.atan2(-tx, -tz),
      pitchAngle: -0.45
    };
  });

  // ---------------------------------------------------------------------------
  // 5. SECONDARY NON-HUMAN ACTOR B: 4 ORBITING ML-KEM-1024 KEY CAPSULES
  //    Autonomous horological cryo-key shuttles orbiting cleanly outside the RSA ring (r >= 3.40)
  // ---------------------------------------------------------------------------
  const capsuleGlowMat = new THREE.MeshStandardMaterial({
    color: '#22d3ee',
    emissive: '#10b981',
    emissiveIntensity: 1.45,
    roughness: 0.16,
    metalness: 0.28
  });

  const capBodyGeo = new THREE.CylinderGeometry(0.082, 0.082, 0.28, 12);
  capBodyGeo.rotateX(Math.PI / 2);
  const capNoseGeo = new THREE.ConeGeometry(0.082, 0.14, 12);
  capNoseGeo.rotateX(Math.PI / 2);
  const capTailGeo = new THREE.ConeGeometry(0.082, 0.11, 12);
  capTailGeo.rotateX(-Math.PI / 2);
  const capCoreBandGeo = new THREE.CylinderGeometry(0.094, 0.094, 0.095, 6);
  capCoreBandGeo.rotateX(Math.PI / 2);
  const capFinGeo = new THREE.BoxGeometry(0.016, 0.095, 0.14);

  const orbitingCapsules: OrbitingCapsuleRig[] = [0, 1, 2, 3].map((idx) => {
    const capRoot = new THREE.Group();
    capRoot.name = `ml-kem-key-capsule-${idx}`;
    root.add(capRoot);

    const body = new THREE.Mesh(capBodyGeo, titaniumMat);
    body.userData.pickId = 'ml-kem-core';
    capRoot.add(body);
    pickables.push(body);

    const nose = new THREE.Mesh(capNoseGeo, goldMat);
    nose.position.z = 0.21;
    capRoot.add(nose);

    const tail = new THREE.Mesh(capTailGeo, prussianMat);
    tail.position.z = -0.195;
    capRoot.add(tail);

    const band = new THREE.Mesh(capCoreBandGeo, capsuleGlowMat);
    capRoot.add(band);

    for (let f = 0; f < 3; f += 1) {
      const fa = (f / 3) * Math.PI * 2;
      const fin = new THREE.Mesh(capFinGeo, goldMat);
      fin.position.set(Math.cos(fa) * 0.09, Math.sin(fa) * 0.09, -0.09);
      fin.rotation.z = fa - Math.PI / 2;
      capRoot.add(fin);
    }

    const baseAngle = (idx / 4) * Math.PI * 2 + 0.35;
    const orbitRadius = 3.44 + (idx % 2) * 0.22;
    return {
      root: capRoot,
      baseAngle,
      orbitRadius,
      tiltAmp: idx % 2 === 0 ? 0.68 : -0.58,
      tiltPhase: idx * 1.15,
      spinDir: 1,
      currentRadius: orbitRadius,
      currentY: orreryCenterY,
      currentAngle: baseAngle
    };
  });

  // ---------------------------------------------------------------------------
  // 6. UNFOLDING HEXAGONAL EMERALD LATTICE SHIELD DOME + FIPS 203/204 LOCK RINGS
  // ---------------------------------------------------------------------------
  const shieldRadius = 2.66;
  const latticeShieldGroup = new THREE.Group();
  latticeShieldGroup.position.copy(vaultCorePos);
  root.add(latticeShieldGroup);

  const shieldShellMat = new THREE.MeshBasicMaterial({
    color: '#059669',
    transparent: true,
    opacity: 0.05,
    side: THREE.FrontSide,
    depthWrite: false
  });
  const shieldShellGeo = new THREE.IcosahedronGeometry(shieldRadius, 2);
  const shieldShellMesh = new THREE.Mesh(shieldShellGeo, shieldShellMat);
  latticeShieldGroup.add(shieldShellMesh);

  const shieldWireSrc = new THREE.IcosahedronGeometry(shieldRadius + 0.03, 2);
  const shieldWireGeo = new THREE.EdgesGeometry(shieldWireSrc);
  shieldWireSrc.dispose();
  const shieldWireMat = new THREE.LineBasicMaterial({
    color: '#059669',
    transparent: true,
    opacity: 0.22,
    depthWrite: false
  });
  const shieldWireMesh = new THREE.LineSegments(shieldWireGeo, shieldWireMat);
  latticeShieldGroup.add(shieldWireMesh);

  // Unfolding 7-Cell Honeycomb Hexagonal Impact Deflection Shield (points directly at Shor Probe!)
  const deflectHexGroup = new THREE.Group();
  latticeShieldGroup.add(deflectHexGroup);

  const deflectHexMat = new THREE.MeshBasicMaterial({
    color: '#059669',
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const deflectHexCoreMat = new THREE.MeshBasicMaterial({
    color: '#34d399',
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const deflectHexOuterMat = new THREE.MeshBasicMaterial({
    color: '#d99b26',
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false
  });

  const hexCore = new THREE.Mesh(new THREE.CircleGeometry(0.42, 6), deflectHexCoreMat);
  const hexRing1 = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.56, 6), deflectHexMat);
  const hexRing2 = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.06, 6), deflectHexOuterMat);
  deflectHexGroup.add(hexCore, hexRing1, hexRing2);

  // 6 Surrounding Honeycomb Hexagonal Lattice Shield Cells
  const honeycombPetalRingGeo = new THREE.RingGeometry(0.24, 0.36, 6);
  const honeycombPetalFillGeo = new THREE.CircleGeometry(0.23, 6);
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const px = Math.cos(a) * 0.72;
    const py = Math.sin(a) * 0.72;
    const cellBorder = new THREE.Mesh(honeycombPetalRingGeo, deflectHexMat);
    cellBorder.position.set(px, py, -0.04);
    deflectHexGroup.add(cellBorder);

    const cellFill = new THREE.Mesh(honeycombPetalFillGeo, deflectHexCoreMat);
    cellFill.position.set(px, py, -0.045);
    deflectHexGroup.add(cellFill);
  }

  // Rotating Golden Concentric FIPS 203/204 Vault Lock Rings
  const fipsLockGroup = new THREE.Group();
  fipsLockGroup.position.copy(vaultCorePos);
  root.add(fipsLockGroup);

  const fipsRingA = new THREE.Group();
  const fipsTorusA = new THREE.Mesh(new THREE.TorusGeometry(2.50, 0.036, 12, 64), goldMat);
  fipsTorusA.rotation.x = Math.PI / 2;
  fipsRingA.add(fipsTorusA);

  const lockBoltCount = 12;
  const lockBoltInstA = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.11, 0.075, 0.065),
    goldMat,
    lockBoltCount
  );
  for (let i = 0; i < lockBoltCount; i += 1) {
    const a = (i / lockBoltCount) * Math.PI * 2;
    tmpVecA.set(Math.cos(a) * 2.50, 0, Math.sin(a) * 2.50);
    tmpEuler.set(0, -a, 0);
    tmpQuatA.setFromEuler(tmpEuler);
    tmpScale.set(1, 1, 1);
    tmpMat4.compose(tmpVecA, tmpQuatA, tmpScale);
    lockBoltInstA.setMatrixAt(i, tmpMat4);
  }
  lockBoltInstA.instanceMatrix.needsUpdate = true;
  fipsRingA.add(lockBoltInstA);
  fipsLockGroup.add(fipsRingA);

  const fipsRingB = new THREE.Group();
  const fipsTorusB = new THREE.Mesh(new THREE.TorusGeometry(2.82, 0.030, 12, 68), goldMat);
  fipsTorusB.rotation.x = Math.PI / 2;
  fipsRingB.add(fipsTorusB);
  fipsLockGroup.add(fipsRingB);

  // ---------------------------------------------------------------------------
  // 7. ANIMATED QUANTUM-THREAT SHOR PROBE + CRIMSON BEAM + RICOCHET SPARKS
  // ---------------------------------------------------------------------------
  const shorProbeGroup = new THREE.Group();
  const probeStandbyPos = new THREE.Vector3(4.15, 4.48, -0.78);
  const probeAttackPos = new THREE.Vector3(3.38, 3.88, -0.14);
  shorProbeGroup.position.copy(probeStandbyPos);
  root.add(shorProbeGroup);

  const probeHullMat = new THREE.MeshStandardMaterial({
    color: '#1f1b2b',
    roughness: 0.28,
    metalness: 0.86
  });
  const probeCrimsonMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#ff1e42',
    emissiveIntensity: 1.55,
    roughness: 0.18,
    metalness: 0.2
  });

  // Angular QFT probe fuselage (nose points along +Z so lookAt aims straight at vault!)
  const probeConeGeo = new THREE.ConeGeometry(0.24, 0.72, 6);
  probeConeGeo.rotateX(Math.PI / 2);
  const probeHull = new THREE.Mesh(probeConeGeo, probeHullMat);
  probeHull.castShadow = true;
  probeHull.userData.pickId = 'rsa-ring';
  shorProbeGroup.add(probeHull);
  pickables.push(probeHull);

  const probeLens = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 14), probeCrimsonMat);
  probeLens.position.set(0, 0, 0.30);
  shorProbeGroup.add(probeLens);

  const probeRingA = new THREE.Mesh(
    new THREE.TorusGeometry(0.38, 0.022, 10, 32),
    probeCrimsonMat
  );
  probeRingA.position.z = -0.02;
  shorProbeGroup.add(probeRingA);

  const probeRingB = new THREE.Mesh(new THREE.TorusGeometry(0.50, 0.016, 8, 32), probeHullMat);
  probeRingB.position.z = -0.14;
  shorProbeGroup.add(probeRingB);

  // 3 swept quantum stabilizer fins
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.44, 0.26), probeHullMat);
    fin.position.set(Math.cos(a) * 0.34, Math.sin(a) * 0.34, -0.18);
    fin.rotation.z = a - Math.PI / 2;
    shorProbeGroup.add(fin);

    const finTip = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.08, 0.09), probeCrimsonMat);
    finTip.position.set(Math.cos(a) * 0.56, Math.sin(a) * 0.56, -0.18);
    finTip.rotation.z = a - Math.PI / 2;
    shorProbeGroup.add(finTip);
  }

  // Crimson Quantum-Decryption Lance Beam (between Probe nose and Lattice Shield)
  const probeBeamMat = new THREE.MeshBasicMaterial({
    color: '#dc2626',
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  });
  const probeBeamGeo = new THREE.CylinderGeometry(0.055, 0.175, 1.0, 14, 1, true);
  const probeBeamMesh = new THREE.Mesh(probeBeamGeo, probeBeamMat);
  root.add(probeBeamMesh);

  const probeBeamCoreMat = new THREE.MeshBasicMaterial({
    color: '#fca5a5',
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  });
  const probeBeamCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.052, 1.0, 10, 1, true),
    probeBeamCoreMat
  );
  root.add(probeBeamCore);

  // 14 Instanced Quantum Bolts + Deflected Ricochet Sparks
  const boltCount = 6;
  const sparkCount = 8;
  const probeBoltMat = new THREE.MeshBasicMaterial({
    color: '#b91c1c',
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  });
  const probeBoltInst = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.095, 0),
    probeBoltMat,
    boltCount
  );
  root.add(probeBoltInst);

  const ricochetSparkMat = new THREE.MeshBasicMaterial({
    color: '#059669',
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  });
  const ricochetSparkInst = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.085, 0),
    ricochetSparkMat,
    sparkCount
  );
  root.add(ricochetSparkInst);

  // ---------------------------------------------------------------------------
  // 8. CYAN ML-DSA-87 VERIFICATION RINGS (Phase 3 ML_DSA_SIGN)
  // ---------------------------------------------------------------------------
  const mldsaRingsGroup = new THREE.Group();
  mldsaRingsGroup.position.copy(vaultCorePos);
  root.add(mldsaRingsGroup);

  const mldsaRingMat = new THREE.MeshBasicMaterial({
    color: '#0891b2',
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  });

  const mldsaRadii = [1.96, 2.28, 2.60] as const;
  const mldsaRingMeshes: THREE.Mesh[] = mldsaRadii.map((radius) => {
    const geo = new THREE.TorusGeometry(radius, 0.034, 10, 64);
    geo.rotateX(Math.PI / 2);
    const mesh = new THREE.Mesh(geo, mldsaRingMat);
    mldsaRingsGroup.add(mesh);
    return mesh;
  });

  const chevronCount = 12;
  const mldsaChevronMat = new THREE.MeshBasicMaterial({
    color: '#06b6d4',
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  });
  const mldsaChevronInst = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.092, 0),
    mldsaChevronMat,
    chevronCount
  );
  mldsaRingsGroup.add(mldsaChevronInst);

  // ---------------------------------------------------------------------------
  // 9. GOLDEN-EMERALD ZERO-BREACH CONFIRMATION HALO (Phase 4 VAULT_SEALED)
  // ---------------------------------------------------------------------------
  const sealedHaloGroup = new THREE.Group();
  sealedHaloGroup.position.set(0, orreryCenterY + 2.38, 0);
  root.add(sealedHaloGroup);

  const haloGoldMat = new THREE.MeshBasicMaterial({
    color: '#d99b26',
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  });
  const haloEmeraldMat = new THREE.MeshBasicMaterial({
    color: '#059669',
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  });

  const crownOuterGeo = new THREE.TorusGeometry(1.66, 0.042, 12, 64);
  crownOuterGeo.rotateX(Math.PI / 2);
  const crownOuter = new THREE.Mesh(crownOuterGeo, haloGoldMat);
  sealedHaloGroup.add(crownOuter);

  const crownInnerGeo = new THREE.TorusGeometry(1.30, 0.030, 10, 56);
  crownInnerGeo.rotateX(Math.PI / 2);
  const crownInner = new THREE.Mesh(crownInnerGeo, haloEmeraldMat);
  sealedHaloGroup.add(crownInner);

  const moteCount = 16;
  const sealedMoteInst = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.058, 0),
    haloGoldMat,
    moteCount
  );
  sealedHaloGroup.add(sealedMoteInst);

  // Smooth damped animation weights
  let probeAttackBlend = 0;
  let shieldFlareBlend = 0.14;
  let prismDeflectBlend = 0;
  let prismSealBlend = 0;
  let mldsaBlend = 0;
  let sealedBlend = 0;
  let keyInsertBlend = 1;
  let lockAlignBlend = 0.15;
  let arcRateBlend = 1.25;
  let fipsSpeedBlend = 0.55;
  let fipsAngleA = 0;
  let fipsAngleB = 0;

  // Damped robotic arm wrist target (relative to shoulder origin in consoleRoot XY plane)
  let wristTargetDx = 0.39;
  let wristTargetDy = 1.22 - ARM_SHOULDER_Y; // +0.33
  let wristTiltOffset = 0;
  let turretYawAngle = 0;
  let jawSpread = 0;

  const update = (params: LivingVaultActorsUpdateParams): void => {
    const { dt, time, phaseId, isQuantumSafe, shorAttackActive, duskBlend, reducedMotion } = params;
    const spec = getVaultCeremonyPhaseSpec(phaseId);
    const ch = spec.choreography;
    const alpha = dampFactor(6.2, dt);

    // Combine ceremony phase choreography with explicit Shor attack button seamlessly
    const targetProbeAttack =
      shorAttackActive ? Math.max(ch.probeAttack, 1.0) : ch.probeAttack;
    const targetShieldFlare =
      targetProbeAttack > 0.5
        ? isQuantumSafe
          ? 1.0
          : 0.18
        : ch.shieldFlare;
    const targetPrismDeflect =
      targetProbeAttack > 0.5
        ? isQuantumSafe
          ? 1.0
          : 0.15
        : ch.prismDeflectIntensity;

    probeAttackBlend = dampValue(probeAttackBlend, targetProbeAttack, 4.8, dt);
    shieldFlareBlend = dampValue(shieldFlareBlend, targetShieldFlare, 5.2, dt);
    prismDeflectBlend = dampValue(prismDeflectBlend, targetPrismDeflect, 5.2, dt);
    prismSealBlend = dampValue(prismSealBlend, ch.prismSealLock, 4.8, dt);
    mldsaBlend = dampValue(mldsaBlend, ch.mldsaVerifyRings, 5.0, dt);
    sealedBlend = dampValue(sealedBlend, ch.sealedHalo, 4.6, dt);
    keyInsertBlend = dampValue(keyInsertBlend, ch.keyInsertion, 5.5, dt);
    lockAlignBlend = dampValue(lockAlignBlend, ch.fipsRingLockAlign, 4.5, dt);
    arcRateBlend = dampValue(arcRateBlend, ch.arcFlowRate, 4.5, dt);
    fipsSpeedBlend = dampValue(fipsSpeedBlend, ch.fipsRingSpeed, 4.5, dt);

    const phaseAccentColor =
      ch.arcMode === 'sign'
        ? colCyanBright
        : ch.arcMode === 'sealed'
          ? colGoldBright
          : ch.arcMode === 'defense' && !isQuantumSafe
            ? colCrimson
            : colEmeraldGlow;

    // -----------------------------------------------------------------------
    // A. PRIMARY NON-HUMAN ACTOR: Articulated Titanium HSM Key-Insertion Robotic Arm
    //    Exact 2-link analytical IK seating the gleaming Titanium Seed Cartridge!
    // -----------------------------------------------------------------------
    let desiredDx = 0.39;
    let desiredDy = 1.22 - ARM_SHOULDER_Y; // +0.33 (perfectly level with HSM slot mouth!)
    let desiredWristTilt = 0;
    let desiredTurretYaw = 0;
    let desiredJawSpread = 0;

    if (ch.armPosture === 'insert') {
      // Smooth rhythmic cartridge insertion & optical handshake seating stroke
      const stroke = reducedMotion ? 1.0 : 0.5 + 0.5 * Math.sin(time * 1.85);
      desiredDx = 0.28 + (0.45 + 0.55 * stroke) * 0.135; // 0.34..0.415 straight into HSM slot!
      desiredDy = 0.33;
      desiredWristTilt = 0;
      desiredTurretYaw = reducedMotion ? 0 : Math.sin(time * 0.6) * 0.025;
      desiredJawSpread = (1 - stroke) * 0.04;
      if (!reducedMotion) {
        seedCarouselPivot.rotation.y = time * 0.45;
      }
    } else if (ch.armPosture === 'lockdown') {
      // High-torque locked clamp seating the cartridge deep during Shor defense
      desiredDx = 0.415;
      desiredDy = 0.33;
      desiredWristTilt = 0;
      desiredTurretYaw = 0;
      desiredJawSpread = -0.02;
    } else if (ch.armPosture === 'scan') {
      // Lifts wrist & sweeps optical hash-audit laser fan across ML-DSA telemetry display!
      const sweepY = reducedMotion ? 0 : Math.sin(time * 2.1) * 0.09;
      desiredDx = 0.24;
      desiredDy = 0.62 + sweepY;
      desiredWristTilt = -0.18 + sweepY * 0.6;
      desiredTurretYaw = reducedMotion ? -0.14 : -0.16 + Math.sin(time * 1.4) * 0.08;
      desiredJawSpread = 0.03;
    } else {
      // 'sealed' — seated horological confirmation lock alignment
      desiredDx = 0.405;
      desiredDy = 0.33;
      desiredWristTilt = 0;
      desiredTurretYaw = 0;
      desiredJawSpread = 0;
    }

    wristTargetDx = dampValue(wristTargetDx, desiredDx, 6.0, dt);
    wristTargetDy = dampValue(wristTargetDy, desiredDy, 6.0, dt);
    wristTiltOffset = dampValue(wristTiltOffset, desiredWristTilt, 6.0, dt);
    turretYawAngle = dampValue(turretYawAngle, desiredTurretYaw, 5.5, dt);
    jawSpread = dampValue(jawSpread, desiredJawSpread, 6.5, dt);

    // Exact 2-link planar IK solver (elbow-up & swept back for Swiss horological robotics silhouette)
    const maxReach = ARM_L1 + ARM_L2 - 0.04;
    const minReach = Math.abs(ARM_L2 - ARM_L1) + 0.06;
    const distRaw = Math.hypot(wristTargetDx, wristTargetDy);
    const dClamped = Math.max(minReach, Math.min(maxReach, distRaw));
    const ikAlpha = Math.atan2(-wristTargetDx, wristTargetDy);
    const cosBeta = Math.max(
      -1,
      Math.min(1, (ARM_L1 * ARM_L1 + dClamped * dClamped - ARM_L2 * ARM_L2) / (2 * ARM_L1 * dClamped))
    );
    const cosGamma = Math.max(
      -1,
      Math.min(1, (ARM_L1 * ARM_L1 + ARM_L2 * ARM_L2 - dClamped * dClamped) / (2 * ARM_L1 * ARM_L2))
    );
    const q1 = ikAlpha + Math.acos(cosBeta);
    const q2 = -(Math.PI - Math.acos(cosGamma));

    armTurretPivot.rotation.y = turretYawAngle;
    shoulderPivot.rotation.z = q1;
    elbowPivot.rotation.z = q2;
    wristPivot.rotation.z = -(q1 + q2) + wristTiltOffset;

    upperJawPivot.rotation.z = jawSpread;
    lowerJawPivot.rotation.z = -jawSpread;

    // Arm LEDs, crystal seed cartridge glow & optical hash-audit fan
    armLedMat.color.lerp(phaseAccentColor, alpha);
    armLedMat.emissive.lerp(phaseAccentColor, alpha);
    armLedMat.emissiveIntensity =
      1.15 +
      keyInsertBlend * 0.25 +
      (reducedMotion ? 0 : Math.sin(time * (ch.armPosture === 'lockdown' ? 9.0 : 4.2)) * 0.32);

    cartridgeCrystalMat.color.lerp(phaseAccentColor, alpha);
    cartridgeCrystalMat.emissive.lerp(phaseAccentColor, alpha);
    cartridgeCrystalMat.emissiveIntensity =
      1.35 + (reducedMotion ? 0 : Math.sin(time * 5.2) * 0.35);

    const scanAlpha = mldsaBlend * 0.42;
    opticalScanFan.visible = scanAlpha > 0.03;
    if (opticalScanFan.visible) {
      opticalScanFanMat.opacity = scanAlpha * (0.85 + (reducedMotion ? 0 : Math.sin(time * 12) * 0.15));
      opticalScanFan.rotation.x = reducedMotion ? 0 : Math.sin(time * 4.0) * 0.14;
    }

    // -----------------------------------------------------------------------
    // B. Illuminated HSM Quantum Vault Terminal Dynamics
    // -----------------------------------------------------------------------
    consoleAccentMat.color.lerp(phaseAccentColor, alpha);
    consoleAccentMat.emissive.lerp(phaseAccentColor, alpha);
    keySlotCollarMat.color.lerp(phaseAccentColor, alpha);
    keySlotCollarMat.emissive.lerp(phaseAccentColor, alpha);
    keySlotCollarMat.emissiveIntensity =
      1.3 + keyInsertBlend * 0.45 + (reducedMotion ? 0 : Math.sin(time * 5.0) * 0.25);
    keySlotRecessMat.emissive.lerp(phaseAccentColor, alpha);
    consoleEmitterCoreMat.color.lerp(phaseAccentColor, alpha);
    consoleEmitterCoreMat.emissive.lerp(phaseAccentColor, alpha);
    consoleEmitterCore.rotation.y = time * 1.4;
    consoleEmitterCore.position.y = 0.09 + (reducedMotion ? 0 : Math.sin(time * 2.8) * 0.025);
    consoleEmitterRing.rotation.z = -time * 0.9;

    screenMat.emissiveIntensity =
      0.85 + duskBlend * 0.38 + (reducedMotion ? 0 : Math.sin(time * 3.0) * 0.06);
    consoleHaloGroup.visible = sealedBlend > 0.04;
    consoleHaloGoldMat.opacity = sealedBlend * 0.82;
    consoleHaloEmeraldMat.opacity = sealedBlend * 0.72;
    consoleHaloGroup.rotation.y = time * 0.85;
    consoleHaloGroup.position.y = 2.22 + (reducedMotion ? 0 : Math.sin(time * 2.4) * 0.04);

    // -----------------------------------------------------------------------
    // C. Encrypted Ciphertext Key-Exchange Arcs + Expanding Cyan-Gold Pulse Rings
    // -----------------------------------------------------------------------
    keyArcTubeMatA.color.lerp(
      ch.arcMode === 'defense' && !isQuantumSafe ? colCrimson : colCyan,
      alpha
    );
    keyArcTubeMatB.color.lerp(ch.arcMode === 'sign' ? colCyan : colGold, alpha);
    keyArcTubeMatA.opacity = 0.22 + Math.min(0.32, arcRateBlend * 0.14);
    keyArcTubeMatB.opacity = 0.20 + Math.min(0.30, arcRateBlend * 0.13);

    // Travelling expanding cyan-gold key-encapsulation rings pulsing from HSM into lattice orrery
    const primaryArc = keyArcCurves[0];
    for (let i = 0; i < pulseRingCount; i += 1) {
      const u = (i / pulseRingCount + time * 0.26 * arcRateBlend) % 1.0;
      primaryArc.getPointAt(u, tmpVecA);
      primaryArc.getTangentAt(u, tmpDir);
      tmpDir.normalize();
      tmpQuatA.setFromUnitVectors(tmpForward, tmpDir);

      const ringMesh = pulseRingMeshes[i];
      ringMesh.position.copy(tmpVecA);
      ringMesh.quaternion.copy(tmpQuatA);
      const ringScale = 0.52 + u * 1.48;
      ringMesh.scale.setScalar(ringScale);

      const ringMat = pulseRingMats[i];
      const targetRingCol =
        ch.arcMode === 'defense' && !isQuantumSafe
          ? colCrimson
          : ch.arcMode === 'sign'
            ? colCyanBright
            : i % 2 === 0
              ? colCyanBright
              : colGoldBright;
      ringMat.color.lerp(targetRingCol, alpha);
      const fadeEnvelope = Math.sin(u * Math.PI);
      ringMat.opacity = fadeEnvelope * (0.48 + keyInsertBlend * 0.34);
    }

    keyPacketMat.emissive.lerp(phaseAccentColor, alpha);
    for (let i = 0; i < keyPacketCount; i += 1) {
      const curve = keyArcCurves[i % keyArcCurves.length];
      const u = ((i / keyPacketCount) * 2.0 + time * 0.24 * arcRateBlend) % 1.0;
      curve.getPointAt(u, tmpVecA);
      const spiralAngle = u * Math.PI * 6.0 + i * 1.1;
      tmpVecA.x += Math.cos(spiralAngle) * 0.045;
      tmpVecA.y += Math.sin(spiralAngle) * 0.045;
      tmpEuler.set(time * 2.4 + i, time * 1.8 + i, 0);
      tmpQuatA.setFromEuler(tmpEuler);
      const s = 0.78 + 0.36 * Math.sin(u * Math.PI);
      tmpScale.setScalar(s);
      tmpMat4.compose(tmpVecA, tmpQuatA, tmpScale);
      keyPacketInst.setMatrixAt(i, tmpMat4);
    }
    keyPacketInst.instanceMatrix.needsUpdate = true;

    // -----------------------------------------------------------------------
    // D. Quantum-Threat Shor Probe vs. Hexagonal Emerald Lattice Shield Dome
    // -----------------------------------------------------------------------
    tmpVecA.copy(probeStandbyPos).lerp(probeAttackPos, probeAttackBlend);
    if (!reducedMotion) {
      tmpVecA.x += Math.sin(time * (1.2 + probeAttackBlend * 1.8)) * (0.24 - probeAttackBlend * 0.10);
      tmpVecA.y += Math.cos(time * (1.6 + probeAttackBlend * 1.6)) * (0.16 - probeAttackBlend * 0.06);
      tmpVecA.z += Math.sin(time * 1.1) * 0.14;
    }
    shorProbeGroup.position.copy(tmpVecA);
    shorProbeGroup.lookAt(vaultCorePos);

    probeRingA.rotation.z = time * (1.2 + probeAttackBlend * 3.8);
    probeRingB.rotation.z = -time * (0.9 + probeAttackBlend * 2.9);
    probeCrimsonMat.emissiveIntensity =
      0.75 + probeAttackBlend * (1.45 + (reducedMotion ? 0 : Math.sin(time * 10.0) * 0.35));

    // Compute exact vector from Vault Core to Shor Probe for Beam & Shield Deflection Disc
    tmpProbeDir.copy(shorProbeGroup.position).sub(vaultCorePos);
    const probeDist = Math.max(0.1, tmpProbeDir.length());
    tmpProbeDir.divideScalar(probeDist);

    // Impact point sits cleanly on the Hexagonal Emerald Shield surface (or core if breached)
    const impactDist = isQuantumSafe ? shieldRadius + 0.04 : 0.75;
    tmpVecB.copy(vaultCorePos).addScaledVector(tmpProbeDir, impactDist); // Shield impact point
    tmpVecC.copy(shorProbeGroup.position).addScaledVector(tmpProbeDir, -0.34); // Probe muzzle

    const beamVisible = probeAttackBlend > 0.06;
    probeBeamMesh.visible = beamVisible;
    probeBeamCore.visible = beamVisible;
    probeBoltInst.visible = beamVisible;
    ricochetSparkInst.visible = beamVisible && isQuantumSafe;

    if (beamVisible) {
      const beamLen = Math.max(0.2, tmpVecC.distanceTo(tmpVecB));
      tmpVecA.copy(tmpVecB).add(tmpVecC).multiplyScalar(0.5);
      tmpQuatA.setFromUnitVectors(tmpUp, tmpProbeDir);

      const pulseW = 1.0 + (reducedMotion ? 0 : Math.sin(time * 14.0) * 0.18);
      probeBeamMesh.position.copy(tmpVecA);
      probeBeamMesh.quaternion.copy(tmpQuatA);
      probeBeamMesh.scale.set(pulseW, beamLen, pulseW);
      probeBeamMat.opacity =
        probeAttackBlend * (0.72 + (reducedMotion ? 0 : Math.sin(time * 12.0) * 0.12));

      probeBeamCore.position.copy(tmpVecA);
      probeBeamCore.quaternion.copy(tmpQuatA);
      probeBeamCore.scale.set(pulseW * 0.9, beamLen, pulseW * 0.9);
      probeBeamCoreMat.opacity = probeAttackBlend * 0.92;

      // Darting crimson threat bolts along the attack beam
      probeBoltMat.opacity = probeAttackBlend * 0.92;
      for (let i = 0; i < boltCount; i += 1) {
        const frac = (i / boltCount + time * 1.85) % 1.0;
        tmpVecA.copy(tmpVecC).lerp(tmpVecB, frac);
        tmpEuler.set(time * 4 + i, time * 3 + i, 0);
        tmpQuatB.setFromEuler(tmpEuler);
        tmpScale.set(0.75, 1.85, 0.75);
        tmpMat4.compose(tmpVecA, tmpQuatB, tmpScale);
        probeBoltInst.setMatrixAt(i, tmpMat4);
      }
      probeBoltInst.instanceMatrix.needsUpdate = true;

      // Deflected emerald-gold ricochet sparks scattering cleanly off the Hexagonal Shield!
      if (isQuantumSafe) {
        ricochetSparkMat.opacity = probeAttackBlend * 0.88;
        for (let i = 0; i < sparkCount; i += 1) {
          const cycle = (i / sparkCount + time * 1.65) % 1.0;
          const theta = (i / sparkCount) * Math.PI * 2 + time * 1.4;
          const spread = cycle * 1.35;
          tmpVecA.copy(tmpVecB);
          tmpVecA.x += tmpProbeDir.x * (cycle * 0.55) + Math.cos(theta) * spread * 0.45;
          tmpVecA.y += tmpProbeDir.y * (cycle * 0.55) + Math.sin(theta) * spread * 0.78 + cycle * 0.45;
          tmpVecA.z += tmpProbeDir.z * (cycle * 0.55) + Math.sin(theta + 1.2) * spread * 0.55;
          tmpEuler.set(time * 5 + i, time * 4, i);
          tmpQuatB.setFromEuler(tmpEuler);
          tmpScale.setScalar(Math.max(0.01, (1 - cycle) * 1.25));
          tmpMat4.compose(tmpVecA, tmpQuatB, tmpScale);
          ricochetSparkInst.setMatrixAt(i, tmpMat4);
        }
        ricochetSparkInst.instanceMatrix.needsUpdate = true;
      }
    }

    // -----------------------------------------------------------------------
    // E. SECONDARY NON-HUMAN ACTOR A: Dual Shor-Attack Optical Deflector Prism Turrets
    //    Swivel to counter incoming Shor beams in Phase 02 & snap emerald FIPS-204 seals in Phase 04!
    // -----------------------------------------------------------------------
    const prismActiveColor =
      probeAttackBlend > 0.5 && !isQuantumSafe
        ? colCrimson
        : ch.arcMode === 'sign'
          ? colCyanBright
          : colEmeraldGlow;
    prismCoreMat.color.lerp(prismActiveColor, alpha);
    prismCoreMat.emissive.lerp(prismActiveColor, alpha);
    prismCoreMat.emissiveIntensity =
      1.15 +
      prismDeflectBlend * 0.85 +
      prismSealBlend * 0.55 +
      (reducedMotion ? 0 : Math.sin(time * 4.8) * 0.2);

    prismAccentMat.color.lerp(phaseAccentColor, alpha);
    prismAccentMat.emissive.lerp(phaseAccentColor, alpha);
    prismShellMat.color.lerp(ch.arcMode === 'sealed' ? colGoldBright : colCyanBright, alpha);

    prismBeamOuterMat.color.lerp(
      prismSealBlend > 0.5 ? colGoldBright : isQuantumSafe ? colEmeraldBright : colCrimson,
      alpha
    );
    prismBeamInnerMat.color.lerp(
      prismSealBlend > 0.5 ? colEmeraldGlow : isQuantumSafe ? colCyanBright : colCrimson,
      alpha
    );

    const turretBeamStrength = Math.max(
      prismDeflectBlend * (isQuantumSafe ? 1.0 : 0.25),
      prismSealBlend * 0.65
    );
    prismBeamOuterMat.opacity = turretBeamStrength * 0.58;
    prismBeamInnerMat.opacity = turretBeamStrength * 0.88;

    prismSealMat.opacity = prismSealBlend * 0.88;
    prismSealGoldMat.opacity = prismSealBlend * 0.92;

    const turretGimbalAlpha = dampFactor(6.5, dt);
    for (let ti = 0; ti < turretRigs.length; ti += 1) {
      const rig = turretRigs[ti];
      // Select optical target per active phase
      if (probeAttackBlend > 0.35) {
        // Track exact honeycomb impact vertex countering the Shor lance!
        tmpVecD.copy(tmpVecB);
      } else if (prismSealBlend > 0.5) {
        // Snap cleanly upward toward the golden-emerald FIPS-204 confirmation halo!
        tmpVecD.set(rig.basePos.x * 0.48, orreryCenterY + 2.25, rig.basePos.z * 0.48);
      } else {
        // Sweep calmly across the ML-KEM lattice orrery core
        tmpVecD.set(
          Math.sin(time * 0.6 + ti * 1.8) * 0.45,
          orreryCenterY + Math.cos(time * 0.5 + ti) * 0.35,
          Math.cos(time * 0.6 + ti * 1.8) * 0.45
        );
      }

      // Compute exact world pivot origin (basePos + (0, 0.68, 0))
      const pivotX = rig.basePos.x;
      const pivotY = rig.basePos.y + 0.68;
      const pivotZ = rig.basePos.z;
      const dx = tmpVecD.x - pivotX;
      const dy = tmpVecD.y - pivotY;
      const dz = tmpVecD.z - pivotZ;
      const horizDist = Math.max(0.05, Math.hypot(dx, dz));

      const targetYaw = Math.atan2(dx, dz);
      // Local +Z pitched UP requires negative X rotation in Three.js
      const targetPitch = -Math.atan2(dy, horizDist);

      rig.yawAngle += shortestAngleDiff(rig.yawAngle, targetYaw) * turretGimbalAlpha;
      rig.pitchAngle += (targetPitch - rig.pitchAngle) * turretGimbalAlpha;

      rig.yawPivot.rotation.y = rig.yawAngle;
      rig.pitchPivot.rotation.x = rig.pitchAngle;

      // Spin crystalline prism smoothly inside its equatorial gimbal
      const prismSpin = reducedMotion ? 0 : time * (1.2 + prismDeflectBlend * 3.2 + prismSealBlend * 0.6);
      rig.prismCore.rotation.z = prismSpin * (ti === 0 ? 1 : -1);
      rig.prismShell.rotation.z = -prismSpin * 0.65;

      // Snapping emerald FIPS-204 hexagonal seal collar on prism aperture
      rig.sealRingGroup.visible = prismSealBlend > 0.04;
      if (rig.sealRingGroup.visible) {
        const snapScale = 1.48 - prismSealBlend * 0.48; // Contracts tightly to 1.0 as seal snaps!
        rig.sealRingGroup.scale.setScalar(snapScale);
        rig.sealHexMesh.rotation.z = time * 0.9 * (ti === 0 ? 1 : -1);
        rig.sealGoldMesh.rotation.z = -time * 0.65 * (ti === 0 ? 1 : -1);
      }

      // Active optical counter-deflection beam (Phase 02) or FIPS-204 vertical lock beam (Phase 04)
      const showTurretBeam = turretBeamStrength > 0.06;
      rig.beamOuter.visible = showTurretBeam;
      rig.beamInner.visible = showTurretBeam;
      if (showTurretBeam) {
        // Compute world prism tip without allocating (using exact gimbal yaw & pitch)
        const cosP = Math.cos(-rig.pitchAngle);
        const sinP = Math.sin(-rig.pitchAngle);
        const sinY = Math.sin(rig.yawAngle);
        const cosY = Math.cos(rig.yawAngle);
        const tipDist = 0.30;
        tmpVecE.set(
          pivotX + sinY * cosP * tipDist,
          pivotY + sinP * tipDist,
          pivotZ + cosY * cosP * tipDist
        );

        tmpDir.copy(tmpVecD).sub(tmpVecE);
        const bLen = Math.max(0.15, tmpDir.length());
        tmpDir.divideScalar(bLen);
        tmpQuatA.setFromUnitVectors(tmpUp, tmpDir);
        tmpVecA.copy(tmpVecE).add(tmpVecD).multiplyScalar(0.5);

        const beamW =
          (prismSealBlend > 0.5 ? 0.68 : 1.0) +
          (reducedMotion ? 0 : Math.sin(time * 13.0 + ti * 1.5) * 0.14);
        rig.beamOuter.position.copy(tmpVecA);
        rig.beamOuter.quaternion.copy(tmpQuatA);
        rig.beamOuter.scale.set(beamW, bLen, beamW);

        rig.beamInner.position.copy(tmpVecA);
        rig.beamInner.quaternion.copy(tmpQuatA);
        rig.beamInner.scale.set(beamW * 0.9, bLen, beamW * 0.9);
      }
    }

    // -----------------------------------------------------------------------
    // F. SECONDARY NON-HUMAN ACTOR B: 4 Orbiting ML-KEM-1024 Key Capsules
    // -----------------------------------------------------------------------
    capsuleGlowMat.color.lerp(phaseAccentColor, alpha);
    capsuleGlowMat.emissive.lerp(phaseAccentColor, alpha);
    capsuleGlowMat.emissiveIntensity =
      1.25 + (reducedMotion ? 0 : Math.sin(time * 4.5) * 0.3);

    const capsuleSpeed =
      ch.capsuleFormation === 'intercept'
        ? 0.92
        : ch.capsuleFormation === 'diamond'
          ? 0.42
          : ch.capsuleFormation === 'crown'
            ? 0.28
            : 0.48;

    for (let ci = 0; ci < orbitingCapsules.length; ci += 1) {
      const cap = orbitingCapsules[ci];
      if (!reducedMotion) {
        cap.currentAngle += dt * capsuleSpeed * cap.spinDir;
      }
      const targetRad =
        ch.capsuleFormation === 'intercept'
          ? 3.38
          : ch.capsuleFormation === 'diamond'
            ? 3.48
            : ch.capsuleFormation === 'crown'
              ? 3.55
              : cap.orbitRadius;
      const targetY =
        ch.capsuleFormation === 'diamond'
          ? orreryCenterY
          : ch.capsuleFormation === 'crown'
            ? orreryCenterY + 1.18 + Math.sin(cap.currentAngle * 2 + ci) * 0.12
            : orreryCenterY + Math.sin(cap.currentAngle + cap.tiltPhase) * cap.tiltAmp;

      cap.currentRadius = dampValue(cap.currentRadius, targetRad, 4.5, dt);
      cap.currentY = dampValue(cap.currentY, targetY, 4.5, dt);

      const cx = Math.cos(cap.currentAngle) * cap.currentRadius;
      const cz = Math.sin(cap.currentAngle) * cap.currentRadius;
      cap.root.position.set(cx, cap.currentY, cz);

      // Look smoothly along orbital tangent (next point ahead by +0.08 rad)
      const nextA = cap.currentAngle + 0.08;
      const nextY =
        ch.capsuleFormation === 'diamond'
          ? orreryCenterY
          : ch.capsuleFormation === 'crown'
            ? orreryCenterY + 1.18 + Math.sin(nextA * 2 + ci) * 0.12
            : orreryCenterY + Math.sin(nextA + cap.tiltPhase) * cap.tiltAmp;
      tmpVecA.set(Math.cos(nextA) * cap.currentRadius, nextY, Math.sin(nextA) * cap.currentRadius);
      cap.root.lookAt(tmpVecA);
    }

    // Hexagonal Emerald Lattice Shield Dome unfold & 7-Cell Honeycomb impact deflection flare
    const shieldScale = 0.94 + shieldFlareBlend * 0.08;
    latticeShieldGroup.scale.setScalar(shieldScale);
    shieldWireMesh.rotation.y = time * (0.08 + shieldFlareBlend * 0.25);
    shieldShellMesh.rotation.y = -time * 0.05;

    tmpColor.copy(isQuantumSafe ? colEmeraldBright : colCrimsonDeep);
    shieldShellMat.color.lerp(tmpColor, alpha);
    shieldWireMat.color.lerp(isQuantumSafe ? colEmeraldBright : colCrimson, alpha);
    shieldShellMat.opacity = 0.03 + shieldFlareBlend * (isQuantumSafe ? 0.16 : 0.08);
    shieldWireMat.opacity = 0.16 + shieldFlareBlend * (isQuantumSafe ? 0.62 : 0.26);

    // Orient Unfolding 7-Cell Honeycomb Impact Deflection Shield on dome surface facing Shor Probe
    const deflectAlpha = probeAttackBlend * (isQuantumSafe ? 0.95 : 0.0);
    deflectHexGroup.visible = deflectAlpha > 0.03;
    if (deflectHexGroup.visible) {
      deflectHexGroup.position.copy(tmpProbeDir).multiplyScalar(shieldRadius + 0.06);
      deflectHexGroup.lookAt(shorProbeGroup.position);
      const flarePulse = 1.0 + (reducedMotion ? 0 : Math.sin(time * 9.5) * 0.10);
      deflectHexGroup.scale.setScalar(0.45 + probeAttackBlend * 0.62);
      hexRing1.scale.setScalar(flarePulse);
      hexRing2.scale.setScalar(0.95 + (reducedMotion ? 0 : Math.cos(time * 7.5) * 0.12));
      hexRing1.rotation.z = time * 1.4;
      hexRing2.rotation.z = -time * 1.0;
      deflectHexMat.opacity = deflectAlpha * 0.88;
      deflectHexCoreMat.opacity = deflectAlpha * 0.42;
      deflectHexOuterMat.opacity = deflectAlpha * 0.84;
    }

    // -----------------------------------------------------------------------
    // G. Rotating Golden Concentric FIPS 203/204 Vault Lock Rings
    // -----------------------------------------------------------------------
    fipsAngleA += dt * 0.55 * fipsSpeedBlend;
    fipsAngleB -= dt * 0.42 * fipsSpeedBlend;
    const tiltFactor = 1.0 - lockAlignBlend * 0.82;
    fipsRingA.rotation.set(
      (0.32 + Math.sin(time * 0.45) * 0.14) * tiltFactor,
      fipsAngleA,
      0.18 * tiltFactor
    );
    fipsRingB.rotation.set(
      (-0.28 + Math.cos(time * 0.38) * 0.12) * tiltFactor,
      fipsAngleB,
      -0.22 * tiltFactor
    );

    // -----------------------------------------------------------------------
    // H. Cyan ML-DSA-87 Verification Rings (Phase 3 ML_DSA_SIGN)
    // -----------------------------------------------------------------------
    mldsaRingsGroup.visible = mldsaBlend > 0.03;
    if (mldsaRingsGroup.visible) {
      mldsaRingMat.opacity = mldsaBlend * 0.78;
      mldsaChevronMat.opacity = mldsaBlend * 0.90;
      const spreadY = (1 - mldsaBlend) * 0.85 + 0.32;
      mldsaRingMeshes[0].position.y = spreadY;
      mldsaRingMeshes[1].position.y = 0;
      mldsaRingMeshes[2].position.y = -spreadY;

      mldsaRingMeshes[0].rotation.y = time * 0.95;
      mldsaRingMeshes[1].rotation.y = -time * 0.75;
      mldsaRingMeshes[2].rotation.y = time * 1.15;

      for (let i = 0; i < chevronCount; i += 1) {
        const ringIdx = i % 3;
        const rad = mldsaRadii[ringIdx];
        const a = (i / chevronCount) * Math.PI * 2 + time * (ringIdx === 1 ? -0.9 : 1.1);
        const yOff = ringIdx === 0 ? spreadY : ringIdx === 2 ? -spreadY : 0;
        tmpVecA.set(Math.cos(a) * rad, yOff, Math.sin(a) * rad);
        tmpEuler.set(0, -a, time * 2.0);
        tmpQuatA.setFromEuler(tmpEuler);
        tmpScale.setScalar(0.65 + mldsaBlend * 0.55);
        tmpMat4.compose(tmpVecA, tmpQuatA, tmpScale);
        mldsaChevronInst.setMatrixAt(i, tmpMat4);
      }
      mldsaChevronInst.instanceMatrix.needsUpdate = true;
    }

    // -----------------------------------------------------------------------
    // I. Golden-Emerald Zero-Breach Confirmation Halo (Phase 4 VAULT_SEALED)
    // -----------------------------------------------------------------------
    sealedHaloGroup.visible = sealedBlend > 0.03;
    if (sealedHaloGroup.visible) {
      haloGoldMat.opacity = sealedBlend * 0.88;
      haloEmeraldMat.opacity = sealedBlend * 0.78;
      sealedHaloGroup.position.y =
        orreryCenterY + 2.32 + (reducedMotion ? 0 : Math.sin(time * 2.0) * 0.07);
      crownOuter.rotation.y = time * 0.52;
      crownInner.rotation.y = -time * 0.74;
      const haloScale = 0.72 + sealedBlend * 0.30;
      sealedHaloGroup.scale.setScalar(haloScale);

      for (let i = 0; i < moteCount; i += 1) {
        const cycle = (i / moteCount + time * 0.34) % 1.0;
        const a = (i / moteCount) * Math.PI * 2 + time * 0.65;
        const r = 1.48 + Math.sin(a * 3) * 0.16;
        tmpVecA.set(Math.cos(a) * r, -0.55 + cycle * 1.15, Math.sin(a) * r);
        tmpEuler.set(time * 2 + i, a, 0);
        tmpQuatA.setFromEuler(tmpEuler);
        tmpScale.setScalar(Math.sin(cycle * Math.PI) * 1.15 * sealedBlend);
        tmpMat4.compose(tmpVecA, tmpQuatA, tmpScale);
        sealedMoteInst.setMatrixAt(i, tmpMat4);
      }
      sealedMoteInst.instanceMatrix.needsUpdate = true;
    }
  };

  // Run one initial frame pose so T=0 renders cleanly
  update({
    dt: 0.016,
    time: 0,
    phaseId: 'HSM_KEYGEN',
    isQuantumSafe: true,
    shorAttackActive: false,
    duskBlend: 0,
    reducedMotion: false
  });

  return {
    root,
    pickables,
    update
  };
}
