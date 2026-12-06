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
    ctx.fillText('AEGIS HSM-L4 // QUANTUM VAULT', 16, 26);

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
    ctx.fillText('HSM KEY SLOT: TITANIUM TOKEN LOCKED', 48, 290);
    ctx.fillStyle = '#f5c451';
    ctx.fillText('ZERO-BREACH', 386, 290);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return registry.track(tex);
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
  const tmpDir = new THREE.Vector3();
  const tmpUp = new THREE.Vector3(0, 1, 0);
  const tmpQuatA = new THREE.Quaternion();
  const tmpQuatB = new THREE.Quaternion();
  const tmpEuler = new THREE.Euler();
  const tmpScale = new THREE.Vector3(1, 1, 1);
  const tmpMat4 = new THREE.Matrix4();
  const tmpColor = new THREE.Color();

  const colEmeraldBright = new THREE.Color('#059669');
  const colCyan = new THREE.Color('#0891b2');
  const colGold = new THREE.Color('#d99b26');
  const colCrimson = new THREE.Color('#dc2626');
  const colCrimsonDeep = new THREE.Color('#991b1b');

  // ---------------------------------------------------------------------------
  // 1. CHIEF CRYPTOGRAPHER OFFICER (Expressive Sculpted 3D Architect + HSM Key)
  // Placed cleanly on foreground-left flank outside plinth (r = 5.02 > 3.92)
  // ---------------------------------------------------------------------------
  const officerRoot = new THREE.Group();
  officerRoot.position.set(-3.30, 0, 3.82);
  officerRoot.rotation.y = 1.12; // Warm 3/4 front view toward HERO camera & HSM console
  root.add(officerRoot);

  // Grounding contact shadow + brushed-titanium security dais pad
  const officerShadowGeo = new THREE.CircleGeometry(0.95, 32);
  officerShadowGeo.rotateX(-Math.PI / 2);
  const officerShadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    opacity: 0.72,
    depthWrite: false
  });
  const officerShadow = new THREE.Mesh(officerShadowGeo, officerShadowMat);
  officerShadow.position.y = 0.008;
  officerRoot.add(officerShadow);

  const daisBase = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.62, 0.055, 32), titaniumMat);
  daisBase.position.y = 0.028;
  daisBase.receiveShadow = true;
  officerRoot.add(daisBase);

  const daisRingGeo = new THREE.TorusGeometry(0.57, 0.014, 10, 36);
  daisRingGeo.rotateX(Math.PI / 2);
  const daisRing = new THREE.Mesh(daisRingGeo, goldMat);
  daisRing.position.y = 0.056;
  officerRoot.add(daisRing);

  // Character materials (ZERO PointLights — crisp PBR + warm sculpted skin tone)
  const skinMat = new THREE.MeshStandardMaterial({
    color: '#e5b58f',
    emissive: '#3a1f10',
    emissiveIntensity: 0.08,
    roughness: 0.58,
    metalness: 0.02
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: '#251b17',
    roughness: 0.44,
    metalness: 0.08
  });
  const blazerMat = new THREE.MeshStandardMaterial({
    color: '#232c3a',
    roughness: 0.62,
    metalness: 0.08
  });
  const trouserMat = new THREE.MeshStandardMaterial({
    color: '#1b222e',
    roughness: 0.68,
    metalness: 0.06
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: '#11161f',
    roughness: 0.34,
    metalness: 0.18
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: '#059669',
    emissive: '#047857',
    emissiveIntensity: 0.18,
    roughness: 0.48,
    metalness: 0.04
  });
  const tieMat = new THREE.MeshStandardMaterial({
    color: '#142f57',
    roughness: 0.45,
    metalness: 0.12
  });
  const scleraMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#e2e8f0',
    emissiveIntensity: 0.22,
    roughness: 0.2,
    metalness: 0.0
  });
  const irisMat = new THREE.MeshStandardMaterial({
    color: '#1b3556',
    roughness: 0.22,
    metalness: 0.1
  });
  const pupilMat = new THREE.MeshBasicMaterial({ color: '#090d16' });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const browMat = new THREE.MeshStandardMaterial({ color: '#271c17', roughness: 0.5 });
  const lipMat = new THREE.MeshStandardMaterial({
    color: '#c26961',
    roughness: 0.45,
    metalness: 0.02
  });
  const eyewearLensMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.17,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const badgeGlowMat = new THREE.MeshStandardMaterial({
    color: '#10b981',
    emissive: '#10b981',
    emissiveIntensity: 0.95,
    roughness: 0.2,
    metalness: 0.2
  });
  const keyLedMat = new THREE.MeshStandardMaterial({
    color: '#34d399',
    emissive: '#10b981',
    emissiveIntensity: 1.45,
    roughness: 0.18,
    metalness: 0.3
  });
  const holoSlateMat = new THREE.MeshBasicMaterial({
    color: '#0e3454',
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false
  });

  const bodyRoot = new THREE.Group();
  bodyRoot.position.y = 0.055; // Planted cleanly on top of dais pad
  officerRoot.add(bodyRoot);

  // Shoes & Legs (confident grounded stance)
  for (const side of [-1, 1] as const) {
    const legX = side * 0.115;
    const footZ = side > 0 ? 0.035 : -0.02;

    const shoeSole = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.055, 0.24), shoeMat);
    shoeSole.position.set(legX, 0.03, footZ + 0.04);
    shoeSole.castShadow = true;
    bodyRoot.add(shoeSole);

    const shoeToe = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), shoeMat);
    shoeToe.scale.set(1.0, 0.62, 1.25);
    shoeToe.position.set(legX, 0.04, footZ + 0.135);
    bodyRoot.add(shoeToe);

    const ankle = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.048, 0.07, 12), trouserMat);
    ankle.position.set(legX, 0.095, footZ);
    bodyRoot.add(ankle);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.054, 0.42, 14), trouserMat);
    shin.position.set(legX, 0.33, footZ * 0.65);
    shin.castShadow = true;
    bodyRoot.add(shin);

    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), trouserMat);
    knee.position.set(legX, 0.55, footZ * 0.4);
    bodyRoot.add(knee);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.070, 0.44, 14), trouserMat);
    thigh.position.set(legX, 0.77, footZ * 0.15);
    thigh.castShadow = true;
    bodyRoot.add(thigh);
  }

  // Pelvis & Belt with Gold Buckle
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.195, 0.16, 18), trouserMat);
  pelvis.scale.set(1.06, 1.0, 0.72);
  pelvis.position.set(0, 1.02, 0);
  bodyRoot.add(pelvis);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.192, 0.192, 0.045, 18), shoeMat);
  belt.scale.set(1.06, 1.0, 0.74);
  belt.position.set(0, 1.08, 0);
  bodyRoot.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.048, 0.022), goldMat);
  buckle.position.set(0, 1.08, 0.145);
  bodyRoot.add(buckle);

  // Upper Torso Group (for subtle breathing & posture lean)
  const upperTorsoGroup = new THREE.Group();
  upperTorsoGroup.position.set(0, 1.09, 0);
  bodyRoot.add(upperTorsoGroup);

  // Tailored Charcoal Security Blazer Body
  const blazerCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.228, 0.182, 0.56, 20),
    blazerMat
  );
  blazerCore.scale.set(1.08, 1.0, 0.66);
  blazerCore.position.set(0, 0.28, 0);
  blazerCore.castShadow = true;
  blazerCore.userData.pickId = 'hsm-housing';
  upperTorsoGroup.add(blazerCore);
  pickables.push(blazerCore);

  // Blazer lower hem/flare
  const blazerHem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.190, 0.215, 0.16, 18),
    blazerMat
  );
  blazerHem.scale.set(1.08, 1.0, 0.70);
  blazerHem.position.set(0, -0.02, -0.008);
  upperTorsoGroup.add(blazerHem);

  // Structured shoulders
  for (const side of [-1, 1] as const) {
    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), blazerMat);
    shoulderCap.scale.set(1.15, 0.85, 0.92);
    shoulderCap.position.set(side * 0.24, 0.51, 0);
    shoulderCap.castShadow = true;
    upperTorsoGroup.add(shoulderCap);
  }

  // Emerald Collared Shirt V-insert on front (+Z)
  const shirtFront = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.055, 0.34, 14), shirtMat);
  shirtFront.scale.set(1.05, 1.0, 0.45);
  shirtFront.position.set(0, 0.39, 0.122);
  upperTorsoGroup.add(shirtFront);

  // Emerald shirt collar wings
  for (const side of [-1, 1] as const) {
    const collarWing = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.068, 0.022), shirtMat);
    collarWing.position.set(side * 0.058, 0.565, 0.088);
    collarWing.rotation.set(0.22, -side * 0.42, -side * 0.26);
    upperTorsoGroup.add(collarWing);
  }

  // Silk Tie + Gold Tie Clasp
  const tieShaft = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.26, 0.018), tieMat);
  tieShaft.position.set(0, 0.38, 0.150);
  upperTorsoGroup.add(tieShaft);

  const tieBar = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.012, 0.024), goldMat);
  tieBar.position.set(0, 0.40, 0.155);
  upperTorsoGroup.add(tieBar);

  // Tailored Blazer Lapels framing the emerald shirt
  for (const side of [-1, 1] as const) {
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.32, 0.026), blazerMat);
    lapel.position.set(side * 0.088, 0.39, 0.140);
    lapel.rotation.set(0.04, -side * 0.24, side * 0.21);
    upperTorsoGroup.add(lapel);
  }

  // Blazer front buttons
  for (const by of [0.18, 0.08]) {
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.014, 10), goldMat);
    btn.rotation.x = Math.PI / 2;
    btn.position.set(0, by, 0.145);
    upperTorsoGroup.add(btn);
  }

  // Gold Key Emblem on Left Blazer Chest (+X side)
  const emblemGroup = new THREE.Group();
  emblemGroup.position.set(0.132, 0.42, 0.148);
  emblemGroup.rotation.y = 0.22;
  const keyBow = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.006, 8, 16), goldMat);
  keyBow.position.y = 0.022;
  emblemGroup.add(keyBow);
  const keyStem = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.046, 0.008), goldMat);
  keyStem.position.y = -0.012;
  emblemGroup.add(keyStem);
  const keyToothA = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.007, 0.008), goldMat);
  keyToothA.position.set(0.010, -0.020, 0);
  emblemGroup.add(keyToothA);
  const keyToothB = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.007, 0.008), goldMat);
  keyToothB.position.set(0.008, -0.032, 0);
  emblemGroup.add(keyToothB);
  upperTorsoGroup.add(emblemGroup);

  // Right Lapel Clearance Badge (-X side)
  const badgePlate = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.038, 0.012), titaniumMat);
  badgePlate.position.set(-0.135, 0.37, 0.145);
  badgePlate.rotation.y = -0.22;
  upperTorsoGroup.add(badgePlate);

  const badgeLight = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.012, 0.015), badgeGlowMat);
  badgeLight.position.set(-0.135, 0.378, 0.148);
  badgeLight.rotation.y = -0.22;
  upperTorsoGroup.add(badgeLight);

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.072, 0.14, 14), skinMat);
  neck.position.set(0, 0.61, 0.006);
  upperTorsoGroup.add(neck);

  // ---------------------------------------------------------------------------
  // EXPRESSIVE 3D HEAD (Back-Tilted Hair NEVER Covering Face + 3D Eyes & Eyewear)
  // ---------------------------------------------------------------------------
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.66, 0.01);
  upperTorsoGroup.add(headPivot);

  // Sculpted warm cranium & face (+Z is front face)
  const faceMesh = new THREE.Mesh(new THREE.SphereGeometry(0.168, 24, 20), skinMat);
  faceMesh.scale.set(0.94, 1.09, 0.96);
  faceMesh.position.set(0, 0.19, 0);
  faceMesh.castShadow = true;
  headPivot.add(faceMesh);

  // Subtle sculpted ears
  for (const side of [-1, 1] as const) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), skinMat);
    ear.scale.set(0.55, 1.15, 0.85);
    ear.position.set(side * 0.156, 0.182, -0.014);
    headPivot.add(ear);
  }

  // BACK-TILTED HAIR CAP (thetaLength = 0.46 * PI <= 0.5 * PI, rotation.x = -0.60, z = -0.044)
  // Guarantees 100% open, bright, unobstructed forehead, brows, eyes, nose & smiling mouth!
  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.180, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.46),
    hairMat
  );
  hairCrown.scale.set(0.99, 1.08, 1.04);
  hairCrown.position.set(0, 0.228, -0.044);
  hairCrown.rotation.x = -0.60;
  hairCrown.castShadow = true;
  headPivot.add(hairCrown);

  // Sculpted upper-crown executive hairline contour strictly above forehead (y >= 0.30)
  const hairTopBand = new THREE.Mesh(
    new THREE.SphereGeometry(0.168, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.36),
    hairMat
  );
  hairTopBand.scale.set(0.98, 0.72, 0.96);
  hairTopBand.position.set(0, 0.252, -0.012);
  hairTopBand.rotation.x = -0.45;
  headPivot.add(hairTopBand);

  // Swept-back rear hair volume & executive chignon (strictly behind z <= -0.08)
  const hairBackVolume = new THREE.Mesh(new THREE.SphereGeometry(0.150, 18, 14), hairMat);
  hairBackVolume.scale.set(1.06, 1.06, 0.76);
  hairBackVolume.position.set(0, 0.172, -0.115);
  headPivot.add(hairBackVolume);

  const hairChignon = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 12), hairMat);
  hairChignon.scale.set(1.05, 0.92, 0.85);
  hairChignon.position.set(0, 0.140, -0.184);
  headPivot.add(hairChignon);

  // Subtle side-temple hair contour behind ears (z = -0.032, never touching forehead/face)
  for (const side of [-1, 1] as const) {
    const templeHair = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 10), hairMat);
    templeHair.scale.set(0.55, 1.42, 0.96);
    templeHair.position.set(side * 0.146, 0.222, -0.032);
    headPivot.add(templeHair);
  }

  // 3D Expressive Eyes (White Sclera + Iris + Pupil + Bright White Catchlight)
  const eyeGroups: THREE.Group[] = [];
  for (const side of [-1, 1] as const) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.057, 0.196, 0.140);
    headPivot.add(eyeGroup);
    eyeGroups.push(eyeGroup);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.024, 14, 12), scleraMat);
    sclera.scale.set(1.12, 0.92, 0.52);
    eyeGroup.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0145, 12, 10), irisMat);
    iris.scale.set(1.0, 1.0, 0.45);
    iris.position.set(0, 0, 0.011);
    eyeGroup.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0082, 10, 8), pupilMat);
    pupil.scale.set(1.0, 1.0, 0.42);
    pupil.position.set(0, 0, 0.0155);
    eyeGroup.add(pupil);

    // Bright specular catchlight dot
    const catchlight = new THREE.Mesh(new THREE.SphereGeometry(0.0046, 8, 8), catchlightMat);
    catchlight.position.set(0.0052, 0.0052, 0.0185);
    eyeGroup.add(catchlight);

    // Sculpted arched eyebrow cleanly above each eye
    const brow = new THREE.Mesh(
      new THREE.TorusGeometry(0.030, 0.0052, 8, 12, Math.PI * 0.62),
      browMat
    );
    brow.position.set(side * 0.057, 0.222, 0.145);
    brow.rotation.z = Math.PI * 0.19 - side * 0.06;
    headPivot.add(brow);
  }

  // Tactical Optical Eyewear (Slender gold-titanium half-rim frames + translucent HUD lenses)
  const glassesGroup = new THREE.Group();
  glassesGroup.position.set(0, 0.196, 0.167);
  headPivot.add(glassesGroup);

  const bridgeBar = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.005, 0.005), goldMat);
  bridgeBar.position.set(0, 0.006, 0.002);
  glassesGroup.add(bridgeBar);

  for (const side of [-1, 1] as const) {
    const cx = side * 0.059;
    const lensW = 0.064;
    const lensH = 0.042;
    const rimT = 0.0048;

    const topRim = new THREE.Mesh(new THREE.BoxGeometry(lensW, rimT, 0.006), goldMat);
    topRim.position.set(cx, lensH * 0.5, 0);
    glassesGroup.add(topRim);

    const botRim = new THREE.Mesh(new THREE.BoxGeometry(lensW, rimT * 0.78, 0.005), titaniumMat);
    botRim.position.set(cx, -lensH * 0.5, 0);
    glassesGroup.add(botRim);

    const outerRim = new THREE.Mesh(new THREE.BoxGeometry(rimT, lensH, 0.006), goldMat);
    outerRim.position.set(cx + side * (lensW * 0.5), 0, 0);
    glassesGroup.add(outerRim);

    const innerRim = new THREE.Mesh(new THREE.BoxGeometry(rimT, lensH, 0.006), goldMat);
    innerRim.position.set(cx - side * (lensW * 0.5), 0, 0);
    glassesGroup.add(innerRim);

    const lens = new THREE.Mesh(new THREE.PlaneGeometry(lensW - 0.004, lensH - 0.004), eyewearLensMat);
    lens.position.set(cx, 0, -0.001);
    glassesGroup.add(lens);

    // Slender temple arm running cleanly back to the ear
    const templeArm = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.0055, 0.185), goldMat);
    templeArm.position.set(side * 0.125, 0.006, -0.092);
    templeArm.rotation.y = side * 0.20;
    glassesGroup.add(templeArm);
  }

  // Sculpted Nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 10), skinMat);
  nose.scale.set(0.84, 1.35, 1.08);
  nose.position.set(0, 0.165, 0.156);
  headPivot.add(nose);

  // Expressive Warm Smiling Mouth (curving cleanly UPWARD!)
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.031, 0.006, 8, 16, Math.PI * 0.74),
    lipMat
  );
  smile.position.set(0, 0.134, 0.146);
  smile.rotation.z = Math.PI + Math.PI * 0.13;
  headPivot.add(smile);

  // ---------------------------------------------------------------------------
  // ARTICULATED ARMS + TITANIUM HARDWARE SECURITY KEY + HOLO SIGNATURE SLATE
  // ---------------------------------------------------------------------------
  // Left Arm (+X side, closest to HSM Terminal — inserts Titanium Hardware Security Key!)
  const leftShoulderPivot = new THREE.Group();
  leftShoulderPivot.position.set(0.255, 0.50, 0.01);
  upperTorsoGroup.add(leftShoulderPivot);

  const leftUpperArm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.064, 0.056, 0.32, 12),
    blazerMat
  );
  leftUpperArm.position.set(0, -0.155, 0);
  leftUpperArm.castShadow = true;
  leftShoulderPivot.add(leftUpperArm);

  const leftElbowPivot = new THREE.Group();
  leftElbowPivot.position.set(0, -0.31, 0);
  leftShoulderPivot.add(leftElbowPivot);

  const leftElbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), blazerMat);
  leftElbowPivot.add(leftElbowJoint);

  const leftForearm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.054, 0.044, 0.28, 12),
    blazerMat
  );
  leftForearm.position.set(0, -0.14, 0);
  leftForearm.castShadow = true;
  leftElbowPivot.add(leftForearm);

  const leftCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.043, 0.045, 12), shirtMat);
  leftCuff.position.set(0, -0.285, 0);
  leftElbowPivot.add(leftCuff);

  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), skinMat);
  leftHand.scale.set(0.85, 1.05, 1.15);
  leftHand.position.set(0, -0.335, 0.012);
  leftElbowPivot.add(leftHand);

  // Glowing Titanium Hardware Security Key held in Left Hand (extending cleanly into HSM Key Port!)
  const hsmKeyGroup = new THREE.Group();
  hsmKeyGroup.position.set(0.02, -0.365, 0.055);
  hsmKeyGroup.rotation.set(Math.PI * 0.62, 0.0, 0.14);
  leftElbowPivot.add(hsmKeyGroup);

  const keyBody = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.155, 0.028), titaniumMat);
  hsmKeyGroup.add(keyBody);

  const keyBlade = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.135, 0.015), goldMat);
  keyBlade.position.set(0, 0.135, 0);
  hsmKeyGroup.add(keyBlade);

  const keyRingLed = new THREE.Mesh(new THREE.TorusGeometry(0.030, 0.008, 8, 16), keyLedMat);
  keyRingLed.position.set(0, -0.015, 0.016);
  hsmKeyGroup.add(keyRingLed);

  const keyTipGlow = new THREE.Mesh(new THREE.OctahedronGeometry(0.028, 0), keyLedMat);
  keyTipGlow.position.set(0, 0.205, 0);
  hsmKeyGroup.add(keyTipGlow);

  // Right Arm (-X side — monitors telemetry & raises ML-DSA Verification Holo-Slate)
  const rightShoulderPivot = new THREE.Group();
  rightShoulderPivot.position.set(-0.255, 0.50, 0.01);
  upperTorsoGroup.add(rightShoulderPivot);

  const rightUpperArm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.064, 0.056, 0.32, 12),
    blazerMat
  );
  rightUpperArm.position.set(0, -0.155, 0);
  rightUpperArm.castShadow = true;
  rightShoulderPivot.add(rightUpperArm);

  const rightElbowPivot = new THREE.Group();
  rightElbowPivot.position.set(0, -0.31, 0);
  rightShoulderPivot.add(rightElbowPivot);

  const rightElbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), blazerMat);
  rightElbowPivot.add(rightElbowJoint);

  const rightForearm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.054, 0.044, 0.28, 12),
    blazerMat
  );
  rightForearm.position.set(0, -0.14, 0);
  rightForearm.castShadow = true;
  rightElbowPivot.add(rightForearm);

  const rightCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.043, 0.045, 12), shirtMat);
  rightCuff.position.set(0, -0.285, 0);
  rightElbowPivot.add(rightCuff);

  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), skinMat);
  rightHand.scale.set(0.85, 1.05, 1.15);
  rightHand.position.set(0, -0.335, 0.012);
  rightElbowPivot.add(rightHand);

  // Floating Cyan ML-DSA Verification Holo-Slate hovering over right palm during Phase 3
  const holoSlateGroup = new THREE.Group();
  holoSlateGroup.position.set(0.02, -0.35, 0.14);
  holoSlateGroup.rotation.set(-0.45, 0.25, 0);
  rightElbowPivot.add(holoSlateGroup);

  const holoSlatePlane = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.21), holoSlateMat);
  holoSlateGroup.add(holoSlatePlane);

  const holoSlateFrameGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(0.33, 0.22, 0.008));
  const holoSlateFrameMat = new THREE.LineBasicMaterial({
    color: '#67e8f9',
    transparent: true,
    opacity: 0.0
  });
  holoSlateGroup.add(new THREE.LineSegments(holoSlateFrameGeo, holoSlateFrameMat));

  // ---------------------------------------------------------------------------
  // 2. ILLUMINATED ML-KEM-1024 / ML-DSA-87 HSM QUANTUM VAULT TERMINAL
  // Placed right beside Chief Cryptographer at (-2.46, 0, 3.38), r = 4.18 > 3.92
  // ---------------------------------------------------------------------------
  const consoleRoot = new THREE.Group();
  consoleRoot.position.set(-2.46, 0, 3.38);
  consoleRoot.rotation.y = 0.80; // Crisp 3/4 view of illuminated screen for viewer & officer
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

  // Heavy chamfered plinth foot & brass collar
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

  const frontStatusStrip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.042, 0.03), consoleAccentMat);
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

  // Glowing Hardware Security Key Insertion Slot on Officer's Side (local -X wing)
  const keySlotGroup = new THREE.Group();
  keySlotGroup.position.set(-0.34, 1.21, 0.22);
  keySlotGroup.rotation.set(0.16, -0.35, 0);
  consoleRoot.add(keySlotGroup);

  const keySlotBezel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.085, 0.18), goldMat);
  keySlotGroup.add(keySlotBezel);

  const keySlotCollarMat = new THREE.MeshStandardMaterial({
    color: '#34d399',
    emissive: '#10b981',
    emissiveIntensity: 1.5,
    roughness: 0.2,
    metalness: 0.3
  });
  const keySlotCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.044, 0.010, 8, 20),
    keySlotCollarMat
  );
  keySlotCollar.position.set(-0.082, 0.005, 0.01);
  keySlotCollar.rotation.y = Math.PI / 2;
  keySlotGroup.add(keySlotCollar);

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

  // Compute exact world position of HSM console holographic emitter for Ciphertext Key-Exchange Arcs
  consoleRoot.updateMatrixWorld(true);
  const emitterWorldPos = new THREE.Vector3();
  consoleEmitterCore.getWorldPosition(emitterWorldPos);

  // ---------------------------------------------------------------------------
  // 3. ENCRYPTED CIPHERTEXT KEY-EXCHANGE ARCS (HSM Console <-> Quantum Vault Core)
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
  // 4. UNFOLDING HEXAGONAL EMERALD LATTICE SHIELD DOME + FIPS 203/204 LOCK RINGS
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
  // 5. ANIMATED QUANTUM-THREAT SHOR PROBE + CRIMSON BEAM + RICOCHET SPARKS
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
  // 6. CYAN ML-DSA-87 VERIFICATION RINGS (Phase 3 ML_DSA_SIGN)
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
  // 7. GOLDEN-EMERALD ZERO-BREACH CONFIRMATION HALO (Phase 4 VAULT_SEALED)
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
  let mldsaBlend = 0;
  let sealedBlend = 0;
  let keyInsertBlend = 1;
  let lockAlignBlend = 0.15;
  let arcRateBlend = 1.25;
  let fipsSpeedBlend = 0.55;
  let fipsAngleA = 0;
  let fipsAngleB = 0;

  // Officer limb blend targets (left arm naturally extends across into HSM Console key port!)
  let leftArmPitch = -0.82;
  let leftArmRoll = 0.44;
  let leftElbowBend = -0.14;
  let rightArmPitch = -0.30;
  let rightArmRoll = -0.10;
  let rightElbowBend = -0.55;
  let headYaw = 0.14;
  let headPitch = -0.04;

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

    probeAttackBlend = dampValue(probeAttackBlend, targetProbeAttack, 4.8, dt);
    shieldFlareBlend = dampValue(shieldFlareBlend, targetShieldFlare, 5.2, dt);
    mldsaBlend = dampValue(mldsaBlend, ch.mldsaVerifyRings, 5.0, dt);
    sealedBlend = dampValue(sealedBlend, ch.sealedHalo, 4.6, dt);
    keyInsertBlend = dampValue(keyInsertBlend, ch.keyInsertion, 5.5, dt);
    lockAlignBlend = dampValue(lockAlignBlend, ch.fipsRingLockAlign, 4.5, dt);
    arcRateBlend = dampValue(arcRateBlend, ch.arcFlowRate, 4.5, dt);
    fipsSpeedBlend = dampValue(fipsSpeedBlend, ch.fipsRingSpeed, 4.5, dt);

    // -----------------------------------------------------------------------
    // A. Chief Cryptographer Officer Living Animation (Breathing, Blink, Posture)
    // -----------------------------------------------------------------------
    const breath = reducedMotion ? 0 : Math.sin(time * 1.85) * 0.012;
    upperTorsoGroup.position.y = 1.09 + breath;

    // Blink every ~3.8 seconds for natural liveliness
    const blinkCycle = time % 3.8;
    const blinkScaleY =
      !reducedMotion && blinkCycle > 3.66 && blinkCycle < 3.78
        ? Math.max(0.14, 1 - Math.sin(((blinkCycle - 3.66) / 0.12) * Math.PI) * 0.88)
        : 1.0;
    for (const eg of eyeGroups) {
      eg.scale.y = blinkScaleY;
    }

    // Target arm & head postures per choreography phase
    let tLeftPitch = -0.82;
    let tLeftRoll = 0.44;
    let tLeftElbow = -0.14;
    let tRightPitch = -0.24;
    let tRightRoll = -0.10;
    let tRightElbow = -0.52;
    let tHeadYaw = 0.16;
    let tHeadPitch = -0.04;

    if (ch.officerPosture === 'keygen') {
      const insertPulse = reducedMotion ? 0 : Math.sin(time * 2.2) * 0.04;
      tLeftPitch = -0.86 + insertPulse;
      tLeftRoll = 0.46;
      tLeftElbow = -0.12 + insertPulse * 0.5;
      tRightPitch = -0.28;
      tRightRoll = -0.08;
      tRightElbow = -0.56;
      tHeadYaw = 0.18 + (reducedMotion ? 0 : Math.sin(time * 0.75) * 0.07);
      tHeadPitch = -0.05;
    } else if (ch.officerPosture === 'alert') {
      tLeftPitch = -0.82;
      tLeftRoll = 0.44;
      tLeftElbow = -0.15;
      tRightPitch = -0.78;
      tRightRoll = -0.22;
      tRightElbow = -0.84;
      // Glances up toward incoming Shor Probe & defending shield!
      tHeadYaw = 0.36 + (reducedMotion ? 0 : Math.sin(time * 1.4) * 0.05);
      tHeadPitch = -0.18;
    } else if (ch.officerPosture === 'inspect') {
      tLeftPitch = -0.76;
      tLeftRoll = 0.40;
      tLeftElbow = -0.20;
      // Raises cyan ML-DSA Verification Holo-Slate to inspect signature hash!
      tRightPitch = -0.86;
      tRightRoll = 0.12;
      tRightElbow = -0.98;
      tHeadYaw = -0.14 + (reducedMotion ? 0 : Math.sin(time * 0.9) * 0.06);
      tHeadPitch = 0.05;
    } else {
      // 'sealed' — composed, proud zero-breach confirmation stance
      tLeftPitch = -0.82;
      tLeftRoll = 0.44;
      tLeftElbow = -0.14;
      tRightPitch = -0.38;
      tRightRoll = -0.16;
      tRightElbow = -0.48;
      tHeadYaw = 0.06 + (reducedMotion ? 0 : Math.sin(time * 0.6) * 0.04);
      tHeadPitch = -0.04 + (reducedMotion ? 0 : Math.sin(time * 1.6) * 0.03);
    }

    leftArmPitch = dampValue(leftArmPitch, tLeftPitch, 6.0, dt);
    leftArmRoll = dampValue(leftArmRoll, tLeftRoll, 6.0, dt);
    leftElbowBend = dampValue(leftElbowBend, tLeftElbow, 6.0, dt);
    rightArmPitch = dampValue(rightArmPitch, tRightPitch, 6.0, dt);
    rightArmRoll = dampValue(rightArmRoll, tRightRoll, 6.0, dt);
    rightElbowBend = dampValue(rightElbowBend, tRightElbow, 6.0, dt);
    headYaw = dampValue(headYaw, tHeadYaw, 5.5, dt);
    headPitch = dampValue(headPitch, tHeadPitch, 5.5, dt);

    leftShoulderPivot.rotation.set(leftArmPitch, 0, leftArmRoll);
    leftElbowPivot.rotation.set(leftElbowBend, 0, 0.14);
    rightShoulderPivot.rotation.set(rightArmPitch, 0.08, rightArmRoll);
    rightElbowPivot.rotation.set(rightElbowBend, 0, 0);
    headPivot.rotation.set(headPitch, headYaw, 0);

    // Hardware Security Key subtle insertion travel & LED glow
    hsmKeyGroup.position.z = 0.072 + keyInsertBlend * 0.028;
    const phaseAccentColor =
      ch.arcMode === 'sign'
        ? colCyan
        : ch.arcMode === 'sealed'
          ? colGold
          : ch.arcMode === 'defense' && !isQuantumSafe
            ? colCrimson
            : colEmeraldBright;
    keyLedMat.color.lerp(phaseAccentColor, alpha);
    keyLedMat.emissive.lerp(phaseAccentColor, alpha);
    keyLedMat.emissiveIntensity = 1.2 + (reducedMotion ? 0 : Math.sin(time * 5.0) * 0.35);

    // Eyewear HUD lens subtle tint & Holo-Slate visibility
    eyewearLensMat.color.lerp(phaseAccentColor, alpha);
    eyewearLensMat.opacity = 0.14 + mldsaBlend * 0.12 + probeAttackBlend * 0.08;
    badgeGlowMat.color.lerp(phaseAccentColor, alpha);
    badgeGlowMat.emissive.lerp(phaseAccentColor, alpha);

    const slateAlpha = Math.max(mldsaBlend * 0.52, probeAttackBlend * 0.22);
    holoSlateMat.opacity = slateAlpha;
    holoSlateFrameMat.opacity = Math.min(0.95, slateAlpha * 1.65);
    holoSlateGroup.visible = slateAlpha > 0.03;

    // -----------------------------------------------------------------------
    // B. Illuminated HSM Quantum Vault Terminal Dynamics
    // -----------------------------------------------------------------------
    consoleAccentMat.color.lerp(phaseAccentColor, alpha);
    consoleAccentMat.emissive.lerp(phaseAccentColor, alpha);
    keySlotCollarMat.color.lerp(phaseAccentColor, alpha);
    keySlotCollarMat.emissive.lerp(phaseAccentColor, alpha);
    consoleEmitterCoreMat.color.lerp(phaseAccentColor, alpha);
    consoleEmitterCoreMat.emissive.lerp(phaseAccentColor, alpha);
    consoleEmitterCore.rotation.y = time * 1.4;
    consoleEmitterCore.position.y = 0.09 + (reducedMotion ? 0 : Math.sin(time * 2.8) * 0.025);
    consoleEmitterRing.rotation.z = -time * 0.9;

    screenMat.emissiveIntensity = 0.85 + duskBlend * 0.38 + (reducedMotion ? 0 : Math.sin(time * 3.0) * 0.06);
    consoleHaloGroup.visible = sealedBlend > 0.04;
    consoleHaloGoldMat.opacity = sealedBlend * 0.82;
    consoleHaloEmeraldMat.opacity = sealedBlend * 0.72;
    consoleHaloGroup.rotation.y = time * 0.85;
    consoleHaloGroup.position.y = 2.22 + (reducedMotion ? 0 : Math.sin(time * 2.4) * 0.04);

    // -----------------------------------------------------------------------
    // C. Encrypted Ciphertext Key-Exchange Arcs (HSM Console <-> Vault Core)
    // -----------------------------------------------------------------------
    keyArcTubeMatA.color.lerp(ch.arcMode === 'defense' && !isQuantumSafe ? colCrimson : colCyan, alpha);
    keyArcTubeMatB.color.lerp(ch.arcMode === 'sign' ? colCyan : colGold, alpha);
    keyArcTubeMatA.opacity = 0.22 + Math.min(0.32, arcRateBlend * 0.14);
    keyArcTubeMatB.opacity = 0.20 + Math.min(0.30, arcRateBlend * 0.13);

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
    tmpDir.copy(shorProbeGroup.position).sub(vaultCorePos);
    const probeDist = Math.max(0.1, tmpDir.length());
    tmpDir.divideScalar(probeDist);

    // Impact point sits cleanly on the Hexagonal Emerald Shield surface (or core if breached)
    const impactDist = isQuantumSafe ? shieldRadius + 0.04 : 0.75;
    tmpVecB.copy(vaultCorePos).addScaledVector(tmpDir, impactDist); // Shield impact point
    tmpVecC.copy(shorProbeGroup.position).addScaledVector(tmpDir, -0.34); // Probe muzzle

    const beamVisible = probeAttackBlend > 0.06;
    probeBeamMesh.visible = beamVisible;
    probeBeamCore.visible = beamVisible;
    probeBoltInst.visible = beamVisible;
    ricochetSparkInst.visible = beamVisible && isQuantumSafe;

    if (beamVisible) {
      const beamLen = Math.max(0.2, tmpVecC.distanceTo(tmpVecB));
      tmpVecA.copy(tmpVecB).add(tmpVecC).multiplyScalar(0.5);
      tmpQuatA.setFromUnitVectors(tmpUp, tmpDir);

      const pulseW = 1.0 + (reducedMotion ? 0 : Math.sin(time * 14.0) * 0.18);
      probeBeamMesh.position.copy(tmpVecA);
      probeBeamMesh.quaternion.copy(tmpQuatA);
      probeBeamMesh.scale.set(pulseW, beamLen, pulseW);
      probeBeamMat.opacity = probeAttackBlend * (0.72 + (reducedMotion ? 0 : Math.sin(time * 12.0) * 0.12));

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
          // Tangent spray perpendicular to beam + slight outward bounce along tmpDir
          const spread = cycle * 1.35;
          tmpVecA.copy(tmpVecB);
          tmpVecA.x += tmpDir.x * (cycle * 0.55) + Math.cos(theta) * spread * 0.45;
          tmpVecA.y += tmpDir.y * (cycle * 0.55) + Math.sin(theta) * spread * 0.78 + cycle * 0.45;
          tmpVecA.z += tmpDir.z * (cycle * 0.55) + Math.sin(theta + 1.2) * spread * 0.55;
          tmpEuler.set(time * 5 + i, time * 4, i);
          tmpQuatB.setFromEuler(tmpEuler);
          tmpScale.setScalar(Math.max(0.01, (1 - cycle) * 1.25));
          tmpMat4.compose(tmpVecA, tmpQuatB, tmpScale);
          ricochetSparkInst.setMatrixAt(i, tmpMat4);
        }
        ricochetSparkInst.instanceMatrix.needsUpdate = true;
      }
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
      deflectHexGroup.position.copy(tmpDir).multiplyScalar(shieldRadius + 0.06);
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
    // E. Rotating Golden Concentric FIPS 203/204 Vault Lock Rings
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
    // F. Cyan ML-DSA-87 Verification Rings (Phase 3 ML_DSA_SIGN)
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
    // G. Golden-Emerald Zero-Breach Confirmation Halo (Phase 4 VAULT_SEALED)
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
