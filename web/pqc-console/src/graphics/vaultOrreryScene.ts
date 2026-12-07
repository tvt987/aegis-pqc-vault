import * as THREE from 'three';
import {
  createAlpineVaultStonePbr,
  createBrushedMetalPbr,
  createContactShadowTexture,
  createGenevaLimestonePbr,
  createHsmCopperPcbPbr,
  normalizeWorldSpaceBoxUVs
} from './proceduralPbrFoundry';
import { GenevaVaultPMREM, VaultLightingMode } from './proceduralPmrem';
import {
  createGenevaVaultDomeMaterial,
  createKeyEncapsFlowMaterial,
  createLatticeCrystalRefractMaterial,
  createSectionCutawayMaterial,
  createShorQuantumBeamMaterial
} from './pqcShaders';
import { StudioStageRuntime, dampFactor, dampValue } from './studioStageRuntime';
import { createLivingVaultActors } from './livingVaultActors';
import type { VaultCeremonyPhaseId } from '../engines/vaultActivityDirector';
import {
  GuidedTourStopId,
  PqcGuidedTourState,
  advanceGuidedTourState,
  cancelGuidedTour,
  createIdleGuidedTourState,
  evaluateGuidedTourPoseInto,
  getGuidedTourStop,
  jumpToGuidedTourStop,
  startGuidedTour
} from '../engines/pqcGuidedTour';

export type VaultCameraPreset = 'HERO' | 'LATTICE_MACRO' | 'HSM_CUTAWAY' | 'TOP_GIMBAL';
export type VaultPickTargetId = 'ml-kem-core' | 'rsa-ring' | 'hsm-housing' | 'celestial-gimbal';

export interface VaultSceneState {
  suiteId: string;
  isQuantumSafe: boolean;
  isHybrid: boolean;
  nistCategory: number;
  shorAttackActive: boolean;
  shorQubitCount: number;
  shorIntensityNorm: number;
  cutawayActive: boolean;
  encapsFlowActive: boolean;
  lightingMode: VaultLightingMode;
  cameraPreset: VaultCameraPreset;
  ceremonyPhase: VaultCeremonyPhaseId;
  paused: boolean;
  clientHelloBytes: number;
  mssBytes: number;
  quantumCoreSvpBits: number;
}

export interface HoverCalloutDisplay {
  visible: boolean;
  x: number;
  y: number;
  targetId: VaultPickTargetId;
  title: string;
  subtitle: string;
  badge: string;
  accent: 'emerald' | 'crimson' | 'gold' | 'prussian';
}

interface CameraGoal {
  pos: THREE.Vector3;
  lookAt: THREE.Vector3;
}

const ORRERY_CENTER_Y = 3.22;

const CAMERA_PRESETS: Record<VaultCameraPreset, CameraGoal> = {
  HERO: {
    pos: new THREE.Vector3(6.95, 5.0, 8.65),
    lookAt: new THREE.Vector3(-0.35, 2.38, 0.25)
  },
  LATTICE_MACRO: {
    pos: new THREE.Vector3(2.8, 3.85, 3.75),
    lookAt: new THREE.Vector3(0, ORRERY_CENTER_Y, 0)
  },
  HSM_CUTAWAY: {
    pos: new THREE.Vector3(3.15, 2.55, 3.55),
    lookAt: new THREE.Vector3(0, 1.48, 0)
  },
  TOP_GIMBAL: {
    pos: new THREE.Vector3(0.05, 10.6, 2.4),
    lookAt: new THREE.Vector3(0, 2.25, 0)
  }
};

export interface VaultColonnadeCutaway {
  readonly showWestWing: boolean;
  readonly showNorthWing: boolean;
  readonly showEastWing: boolean;
  readonly showOverheadEmitter: boolean;
}

/**
 * Sector-aware architectural one-way cutaway for the Geneva Alpine Vault colonnade:
 * Hides whichever rear stone colonnade wing (West / North / East) sits behind the
 * camera during 360° orbiting, and hides the overhead emitter ring on high top-down
 * views when no Shor beam is firing — guaranteeing zero wall obstruction from any angle.
 */
export function computeVaultColonnadeCutaway(
  camX: number,
  camY: number,
  camZ: number,
  shorBeamActive = false
): VaultColonnadeCutaway {
  const westDot = camX * -0.82 + camZ * -0.57;
  const eastDot = camX * 0.82 + camZ * -0.57;
  return {
    showWestWing: westDot < 3.6,
    showNorthWing: camZ > -3.6,
    showEastWing: eastDot < 3.6,
    showOverheadEmitter: camY < 7.6 || shorBeamActive
  };
}

export interface VaultOrreryController {
  syncStateToScene(next: VaultSceneState): void;
  nudgeZoom(deltaSteps: number): void;
  resetOrbit(): void;
  startTour(startStopIndex?: number): void;
  jumpToTourStop(stopIndex: number): void;
  cancelTour(): void;
  dispose(): void;
}

export function mountVaultOrreryScene(options: {
  container: HTMLElement;
  initialState: VaultSceneState;
  onHudTick?: (fpsClamped: number, cpuMs: number, tier: 'high-gpu' | 'balanced-swiftshader') => void;
  onHoverChange?: (callout: HoverCalloutDisplay | null) => void;
  onPickTarget?: (targetId: VaultPickTargetId) => void;
  onTourStateChange?: (active: boolean, stopIndex: number, stopId: GuidedTourStopId) => void;
}): VaultOrreryController {
  const { container, onHudTick, onHoverChange, onPickTarget, onTourStateChange } = options;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 16 / 10, 0.1, 120);
  camera.position.copy(CAMERA_PRESETS.HERO.pos);
  camera.lookAt(CAMERA_PRESETS.HERO.lookAt);

  let heroOccluders: THREE.Object3D[] = [];
  const losRaycaster = new THREE.Raycaster();
  const losTarget = new THREE.Vector3();
  const losDir = new THREE.Vector3();
  const losOffsets: ReadonlyArray<readonly [number, number]> = [
    [0, 0],
    [0.42, 0.35],
    [-0.42, 0.35],
    [0.42, -0.35],
    [-0.42, -0.35]
  ];

  const checkHeroLineOfSight = (): boolean => {
    if (heroOccluders.length === 0) return true;
    let clearCount = 0;
    for (const [ox, oy] of losOffsets) {
      losTarget.set(ox, ORRERY_CENTER_Y + oy, 0);
      losDir.copy(losTarget).sub(camera.position);
      const dist = losDir.length();
      if (dist <= 0.01) {
        clearCount += 1;
        continue;
      }
      losDir.divideScalar(dist);
      losRaycaster.set(camera.position, losDir);
      losRaycaster.near = 0.05;
      losRaycaster.far = Math.max(0.1, dist - 1.15);
      const hits = losRaycaster.intersectObjects(heroOccluders, true);
      const opaqueHit = hits.some((h) => {
        if (!h.object.visible) return false;
        let p: THREE.Object3D | null = h.object.parent;
        while (p) {
          if (!p.visible) return false;
          p = p.parent;
        }
        const obj = h.object as THREE.Mesh;
        const m = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        return !m || !m.transparent || m.opacity >= 0.5;
      });
      if (!opaqueHit) clearCount += 1;
    }
    return clearCount >= 4;
  };

  const runtime = new StudioStageRuntime({
    container,
    scene,
    camera,
    hasRaycast: true,
    checkHeroLineOfSight,
    onHudTick
  });

  const isSw = runtime.renderTier === 'balanced-swiftshader';
  const texSize: 256 | 512 = isSw ? 256 : 512;
  const reg = runtime.registry;

  const pmrem = new GenevaVaultPMREM(runtime.renderer);
  reg.track(pmrem);

  const hemiLight = new THREE.HemisphereLight('#f5f1e6', '#8d8271', 0.92);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight('#fff5e2', 2.25);
  keyLight.position.set(8.5, 13.5, 9.0);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(
    runtime.tierProfile.shadowMapSize,
    runtime.tierProfile.shadowMapSize
  );
  keyLight.shadow.camera.near = 2.0;
  keyLight.shadow.camera.far = 34.0;
  const shadowExtent = 7.5;
  keyLight.shadow.camera.left = -shadowExtent;
  keyLight.shadow.camera.right = shadowExtent;
  keyLight.shadow.camera.top = shadowExtent;
  keyLight.shadow.camera.bottom = -shadowExtent;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.025;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#7db4f0', 0.85);
  rimLight.position.set(-9.0, 6.5, -7.5);
  rimLight.castShadow = false;
  scene.add(rimLight);

  const limestonePbr = createGenevaLimestonePbr({
    size: texSize,
    repeatX: 2.5,
    repeatY: 2.5,
    normalStrength: 0.48,
    registry: reg
  });
  const vaultStonePbr = createAlpineVaultStonePbr({
    size: 256,
    repeatX: 1.5,
    repeatY: 2.0,
    normalStrength: 0.52,
    registry: reg
  });
  const titaniumPbr = createBrushedMetalPbr({
    preset: 'brushed-titanium',
    size: texSize,
    repeatX: 2,
    repeatY: 2,
    normalStrength: 0.45,
    registry: reg
  });
  const goldPbr = createBrushedMetalPbr({
    preset: 'champagne-gold',
    size: 256,
    repeatX: 2,
    repeatY: 1,
    normalStrength: 0.44,
    registry: reg
  });
  const prussianMetalPbr = createBrushedMetalPbr({
    preset: 'prussian-steel',
    size: 256,
    repeatX: 2,
    repeatY: 1,
    normalStrength: 0.46,
    registry: reg
  });
  const bronzePbr = createBrushedMetalPbr({
    preset: 'fluted-bronze',
    flutedRibs: 16,
    size: 256,
    repeatX: 1,
    repeatY: 1,
    normalStrength: 0.58,
    registry: reg
  });
  const pcbPbr = createHsmCopperPcbPbr({
    size: 256,
    repeatX: 1.5,
    repeatY: 1.5,
    normalStrength: 0.55,
    registry: reg
  });
  const contactShadowTex = createContactShadowTexture(reg);

  const limestoneMat = new THREE.MeshStandardMaterial({
    map: limestonePbr.map,
    normalMap: limestonePbr.normalMap,
    normalScale: new THREE.Vector2(0.24, 0.24),
    roughnessMap: limestonePbr.roughnessMap,
    roughness: 0.62,
    metalness: 0.04
  });

  const vaultStoneMat = new THREE.MeshStandardMaterial({
    map: vaultStonePbr.map,
    normalMap: vaultStonePbr.normalMap,
    normalScale: new THREE.Vector2(0.26, 0.26),
    roughnessMap: vaultStonePbr.roughnessMap,
    roughness: 0.72,
    metalness: 0.05
  });

  const titaniumMat = new THREE.MeshStandardMaterial({
    map: titaniumPbr.map,
    normalMap: titaniumPbr.normalMap,
    normalScale: new THREE.Vector2(0.22, 0.22),
    roughnessMap: titaniumPbr.roughnessMap,
    metalnessMap: titaniumPbr.metalnessMap,
    roughness: 0.30,
    metalness: 0.90
  });

  const goldMat = new THREE.MeshStandardMaterial({
    map: goldPbr.map,
    normalMap: goldPbr.normalMap,
    normalScale: new THREE.Vector2(0.20, 0.20),
    roughnessMap: goldPbr.roughnessMap,
    metalnessMap: goldPbr.metalnessMap,
    roughness: 0.24,
    metalness: 0.94
  });

  const prussianMat = new THREE.MeshStandardMaterial({
    map: prussianMetalPbr.map,
    normalMap: prussianMetalPbr.normalMap,
    normalScale: new THREE.Vector2(0.22, 0.22),
    roughnessMap: prussianMetalPbr.roughnessMap,
    metalnessMap: prussianMetalPbr.metalnessMap,
    roughness: 0.28,
    metalness: 0.86
  });

  const bulkheadStoneMat = new THREE.MeshStandardMaterial({
    color: '#e1d9ca',
    map: vaultStonePbr.map,
    normalMap: vaultStonePbr.normalMap,
    normalScale: new THREE.Vector2(0.24, 0.24),
    roughnessMap: vaultStonePbr.roughnessMap,
    emissiveMap: vaultStonePbr.map,
    emissive: new THREE.Color('#000000'),
    emissiveIntensity: 0.0,
    roughness: 0.66,
    metalness: 0.08
  });

  const rsaBronzeMat = new THREE.MeshStandardMaterial({
    color: '#c88c52',
    map: bronzePbr.map,
    normalMap: bronzePbr.normalMap,
    normalScale: new THREE.Vector2(0.24, 0.24),
    roughnessMap: bronzePbr.roughnessMap,
    metalnessMap: bronzePbr.metalnessMap,
    emissive: new THREE.Color('#281406'),
    emissiveIntensity: 0.24,
    roughness: 0.28,
    metalness: 0.78
  });

  const pcbMat = new THREE.MeshStandardMaterial({
    map: pcbPbr.map,
    normalMap: pcbPbr.normalMap,
    normalScale: new THREE.Vector2(0.24, 0.24),
    roughnessMap: pcbPbr.roughnessMap,
    metalnessMap: pcbPbr.metalnessMap,
    emissiveMap: pcbPbr.emissiveMap,
    emissive: new THREE.Color('#22d3aa'),
    emissiveIntensity: 1.15,
    roughness: 0.36,
    metalness: 0.65
  });

  // Custom GLSL Shader #5: Geneva Architectural Vault Cyclorama Dome
  const domeMat = createGenevaVaultDomeMaterial();
  const domeMesh = new THREE.Mesh(new THREE.SphereGeometry(38, 36, 20), domeMat);
  domeMesh.frustumCulled = false;
  scene.add(domeMesh);

  // Geneva Limestone Floor + Contact Shadow + Stepped Horological Plinth
  const floorGeo = new THREE.CylinderGeometry(14.5, 14.5, 0.2, 64);
  normalizeWorldSpaceBoxUVs(floorGeo, 3.2);
  const floorMesh = new THREE.Mesh(floorGeo, limestoneMat);
  floorMesh.position.y = -0.1;
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);

  const shadowDiscGeo = new THREE.CircleGeometry(4.45, 48);
  shadowDiscGeo.rotateX(-Math.PI / 2);
  const shadowDiscMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    depthWrite: false
  });
  const shadowDisc = new THREE.Mesh(shadowDiscGeo, shadowDiscMat);
  shadowDisc.position.y = 0.006;
  scene.add(shadowDisc);

  const plinthPoints = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(3.92, 0.0),
    new THREE.Vector2(3.92, 0.16),
    new THREE.Vector2(3.74, 0.24),
    new THREE.Vector2(3.52, 0.24),
    new THREE.Vector2(3.52, 0.44),
    new THREE.Vector2(3.32, 0.52),
    new THREE.Vector2(3.04, 0.52),
    new THREE.Vector2(3.04, 0.72),
    new THREE.Vector2(2.90, 0.78),
    new THREE.Vector2(0.01, 0.78)
  ];
  const plinthGeo = new THREE.LatheGeometry(plinthPoints, 64);
  plinthGeo.computeVertexNormals();
  normalizeWorldSpaceBoxUVs(plinthGeo, 1.8);
  const plinthMesh = new THREE.Mesh(plinthGeo, limestoneMat);
  plinthMesh.castShadow = true;
  plinthMesh.receiveShadow = true;
  scene.add(plinthMesh);

  const outerBezelGeo = new THREE.TorusGeometry(3.42, 0.032, 12, 72);
  outerBezelGeo.rotateX(Math.PI / 2);
  const outerBezel = new THREE.Mesh(outerBezelGeo, goldMat);
  outerBezel.position.y = 0.52;
  scene.add(outerBezel);

  const deckBezelGeo = new THREE.TorusGeometry(2.74, 0.038, 12, 64);
  deckBezelGeo.rotateX(Math.PI / 2);
  const deckBezel = new THREE.Mesh(deckBezelGeo, prussianMat);
  deckBezel.position.y = 0.79;
  scene.add(deckBezel);

  const innerBezelGeo = new THREE.TorusGeometry(1.78, 0.032, 12, 56);
  innerBezelGeo.rotateX(Math.PI / 2);
  const innerBezel = new THREE.Mesh(innerBezelGeo, goldMat);
  innerBezel.position.y = 0.795;
  scene.add(innerBezel);

  // Rear Swiss Alpine Vault Colonnade & Titanium Faraday Bulkheads
  // Split cleanly into 3 curved architectural wings (West / North / East) for 360° zero-occlusion cutaway!
  const colGeo = new THREE.CylinderGeometry(0.42, 0.48, 7.6, 20);
  normalizeWorldSpaceBoxUVs(colGeo, 1.8);
  const bulkheadGeo = new THREE.BoxGeometry(2.45, 5.9, 0.22);
  normalizeWorldSpaceBoxUVs(bulkheadGeo, 2.2);

  const westColonnadeGroup = new THREE.Group();
  westColonnadeGroup.name = 'vault-colonnade-west';
  const northColonnadeGroup = new THREE.Group();
  northColonnadeGroup.name = 'vault-colonnade-north';
  const eastColonnadeGroup = new THREE.Group();
  eastColonnadeGroup.name = 'vault-colonnade-east';
  scene.add(westColonnadeGroup, northColonnadeGroup, eastColonnadeGroup);

  const dummy = new THREE.Object3D();
  const arcRadius = 8.9;
  const arcStart = Math.PI * 0.96;
  const arcEnd = Math.PI * 2.04;
  const arcSpan = arcEnd - arcStart;
  const wingSplit1 = arcStart + arcSpan / 3;
  const wingSplit2 = arcStart + (arcSpan * 2) / 3;

  const wingForAngle = (angle: number): THREE.Group =>
    angle < wingSplit1 ? westColonnadeGroup : angle <= wingSplit2 ? northColonnadeGroup : eastColonnadeGroup;

  const colCount = 9;
  for (let i = 0; i < colCount; i += 1) {
    const t = i / (colCount - 1);
    const angle = arcStart + t * arcSpan;
    const colMesh = new THREE.Mesh(colGeo, vaultStoneMat);
    colMesh.position.set(Math.cos(angle) * arcRadius, 3.8, Math.sin(angle) * arcRadius);
    colMesh.rotation.set(0, -angle, 0);
    colMesh.castShadow = true;
    colMesh.receiveShadow = true;
    wingForAngle(angle).add(colMesh);
  }

  const bulkheadCount = 8;
  for (let i = 0; i < bulkheadCount; i += 1) {
    const t = (i + 0.5) / bulkheadCount;
    const angle = arcStart + t * arcSpan;
    const bhMesh = new THREE.Mesh(bulkheadGeo, bulkheadStoneMat);
    bhMesh.position.set(
      Math.cos(angle) * (arcRadius + 0.35),
      3.45,
      Math.sin(angle) * (arcRadius + 0.35)
    );
    bhMesh.rotation.set(0, -angle + Math.PI / 2, 0);
    bhMesh.receiveShadow = true;
    wingForAngle(angle).add(bhMesh);
  }

  const wingArcSpan = arcSpan / 3;
  const wingCorniceSpecs: ReadonlyArray<readonly [THREE.Group, number]> = [
    [westColonnadeGroup, arcStart],
    [northColonnadeGroup, wingSplit1],
    [eastColonnadeGroup, wingSplit2]
  ];
  for (const [wingGroup, startA] of wingCorniceSpecs) {
    const segCorniceGeo = new THREE.TorusGeometry(arcRadius, 0.34, 14, 22, wingArcSpan + 0.02);
    segCorniceGeo.rotateX(Math.PI / 2);
    const segCorniceMesh = new THREE.Mesh(segCorniceGeo, vaultStoneMat);
    segCorniceMesh.rotation.y = -startA;
    segCorniceMesh.position.y = 7.45;
    wingGroup.add(segCorniceMesh);
  }

  heroOccluders = [westColonnadeGroup, northColonnadeGroup, eastColonnadeGroup];

  // Overhead Precision Quantum Emitter Aperture Ring
  const emitterGroup = new THREE.Group();
  emitterGroup.position.y = 6.35;
  const emitterHousingGeo = new THREE.TorusGeometry(1.18, 0.14, 16, 48);
  emitterHousingGeo.rotateX(Math.PI / 2);
  emitterGroup.add(new THREE.Mesh(emitterHousingGeo, titaniumMat));

  const emitterBrassGeo = new THREE.TorusGeometry(0.92, 0.06, 12, 48);
  emitterBrassGeo.rotateX(Math.PI / 2);
  const emitterBrass = new THREE.Mesh(emitterBrassGeo, goldMat);
  emitterBrass.position.y = -0.06;
  emitterGroup.add(emitterBrass);
  scene.add(emitterGroup);

  // Brushed-Titanium Faraday HSM Housing (SectionCutawayGLSL) + Internal NTT PCB
  const hsmGroup = new THREE.Group();
  scene.add(hsmGroup);

  const pcbMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.30, 1.32, 0.12, 48), pcbMat);
  pcbMesh.position.y = 0.90;
  pcbMesh.receiveShadow = true;
  hsmGroup.add(pcbMesh);

  const asicMesh = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.68), goldMat);
  asicMesh.position.y = 1.08;
  asicMesh.castShadow = true;
  hsmGroup.add(asicMesh);

  const asicCapMat = new THREE.MeshStandardMaterial({
    color: '#047857',
    emissive: '#059669',
    emissiveIntensity: 0.65,
    metalness: 0.4,
    roughness: 0.25
  });
  const asicCap = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.18, 24), asicCapMat);
  asicCap.position.y = 1.28;
  hsmGroup.add(asicCap);

  const capTowerInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.085, 0.095, 0.42, 14),
    titaniumMat,
    6
  );
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    dummy.position.set(Math.cos(a) * 0.86, 1.16, Math.sin(a) * 0.86);
    dummy.rotation.set(0, -a, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    capTowerInst.setMatrixAt(i, dummy.matrix);
  }
  capTowerInst.instanceMatrix.needsUpdate = true;
  hsmGroup.add(capTowerInst);

  // Custom GLSL Shader #2: SectionCutawayGLSL
  const shroudPoints = [
    new THREE.Vector2(1.62, 0.78),
    new THREE.Vector2(1.62, 1.46),
    new THREE.Vector2(1.50, 1.66),
    new THREE.Vector2(1.26, 1.78),
    new THREE.Vector2(1.06, 1.78),
    new THREE.Vector2(1.06, 1.64),
    new THREE.Vector2(1.36, 1.56),
    new THREE.Vector2(1.44, 0.78)
  ];
  const shroudGeo = new THREE.LatheGeometry(shroudPoints, 56);
  shroudGeo.computeVertexNormals();
  const cutawayMat = createSectionCutawayMaterial({
    baseColorHex: '#8d99a8',
    pocheColorHex: '#182b47',
    rimColorHex: '#dfb762',
    rimWidth: 0.13
  });
  const hsmShroudMesh = new THREE.Mesh(shroudGeo, cutawayMat);
  hsmShroudMesh.castShadow = true;
  hsmShroudMesh.receiveShadow = true;
  hsmShroudMesh.userData.pickId = 'hsm-housing';
  hsmGroup.add(hsmShroudMesh);

  const finCount = 24;
  const finInstanced = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.14, 0.66, 0.055),
    titaniumMat,
    finCount
  );
  finInstanced.castShadow = true;
  finInstanced.receiveShadow = true;
  for (let i = 0; i < finCount; i += 1) {
    const angle = (i / finCount) * Math.PI * 2;
    dummy.position.set(Math.cos(angle) * 1.67, 1.12, Math.sin(angle) * 1.67);
    dummy.rotation.set(0, -angle, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    finInstanced.setMatrixAt(i, dummy.matrix);
  }
  finInstanced.instanceMatrix.needsUpdate = true;
  hsmGroup.add(finInstanced);

  // Twin Sculpted Horological Pedestal Yoke Arms bolted cleanly onto plinth
  const yokeGroup = new THREE.Group();
  scene.add(yokeGroup);

  for (const sign of [-1, 1] as const) {
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.30, 0.14, 24), goldMat);
    flange.position.set(sign * 2.48, 0.85, 0);
    flange.castShadow = true;
    yokeGroup.add(flange);

    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sign * 2.48, 0.88, 0),
      new THREE.Vector3(sign * 2.74, 1.58, 0),
      new THREE.Vector3(sign * 2.72, 2.52, 0),
      new THREE.Vector3(sign * 2.46, ORRERY_CENTER_Y, 0)
    ]);
    const armMesh = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 28, 0.088, 14, false), titaniumMat);
    armMesh.castShadow = true;
    armMesh.userData.pickId = 'celestial-gimbal';
    yokeGroup.add(armMesh);

    const hubGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.24, 20);
    hubGeo.rotateZ(Math.PI / 2);
    const hub = new THREE.Mesh(hubGeo, goldMat);
    hub.position.set(sign * 2.42, ORRERY_CENTER_Y, 0);
    hub.castShadow = true;
    yokeGroup.add(hub);
  }

  // Vertical Celestial Gimbal MLWE (q = 3329) Crystalline Lattice Orrery
  const orreryRoot = new THREE.Group();
  orreryRoot.position.set(0, ORRERY_CENTER_Y, 0);
  scene.add(orreryRoot);

  const outerGimbalGroup = new THREE.Group();
  const outerRingMesh = new THREE.Mesh(new THREE.TorusGeometry(2.34, 0.064, 16, 72), goldMat);
  outerRingMesh.castShadow = true;
  outerRingMesh.userData.pickId = 'celestial-gimbal';
  outerGimbalGroup.add(outerRingMesh);
  orreryRoot.add(outerGimbalGroup);

  const midGimbalGroup = new THREE.Group();
  const midRingMesh = new THREE.Mesh(new THREE.TorusGeometry(1.98, 0.052, 16, 64), prussianMat);
  midRingMesh.castShadow = true;
  midRingMesh.userData.pickId = 'celestial-gimbal';
  midGimbalGroup.add(midRingMesh);
  outerGimbalGroup.add(midGimbalGroup);

  const innerGimbalGroup = new THREE.Group();
  const innerRingMesh = new THREE.Mesh(new THREE.TorusGeometry(1.64, 0.040, 14, 56), titaniumMat);
  innerRingMesh.userData.pickId = 'celestial-gimbal';
  innerGimbalGroup.add(innerRingMesh);
  midGimbalGroup.add(innerGimbalGroup);

  const pinInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.042, 0.042, 0.34, 12), goldMat, 6);
  const pinSpecs: Array<{ pos: [number, number, number]; rot: [number, number, number] }> = [
    { pos: [0, 2.16, 0], rot: [0, 0, 0] },
    { pos: [0, -2.16, 0], rot: [0, 0, 0] },
    { pos: [1.81, 0, 0], rot: [0, 0, Math.PI / 2] },
    { pos: [-1.81, 0, 0], rot: [0, 0, Math.PI / 2] },
    { pos: [0, 0, 1.81], rot: [Math.PI / 2, 0, 0] },
    { pos: [0, 0, -1.81], rot: [Math.PI / 2, 0, 0] }
  ];
  pinSpecs.forEach((p, idx) => {
    dummy.position.set(p.pos[0], p.pos[1], p.pos[2]);
    dummy.rotation.set(p.rot[0], p.rot[1], p.rot[2]);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    pinInst.setMatrixAt(idx, dummy.matrix);
  });
  pinInst.instanceMatrix.needsUpdate = true;
  outerGimbalGroup.add(pinInst);

  // Custom GLSL Shader #1: LatticeCrystalRefractGLSL
  const latticeGroup = new THREE.Group();
  orreryRoot.add(latticeGroup);

  const crystalMat = createLatticeCrystalRefractMaterial();
  const crystalMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1.12, 2), crystalMat);
  crystalMesh.userData.pickId = 'ml-kem-core';
  latticeGroup.add(crystalMesh);

  const edgeSrcGeo = new THREE.IcosahedronGeometry(1.14, 1);
  const crystalEdgeGeo = new THREE.EdgesGeometry(edgeSrcGeo);
  edgeSrcGeo.dispose();
  const crystalEdgeMat = new THREE.LineBasicMaterial({
    color: '#d4af5f',
    transparent: true,
    opacity: 0.72
  });
  latticeGroup.add(new THREE.LineSegments(crystalEdgeGeo, crystalEdgeMat));

  const nucleusMat = new THREE.MeshStandardMaterial({
    color: '#065f46',
    emissive: '#10b981',
    emissiveIntensity: 0.55,
    metalness: 0.45,
    roughness: 0.18
  });
  const nucleusMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.54, 1), nucleusMat);
  nucleusMesh.userData.pickId = 'ml-kem-core';
  latticeGroup.add(nucleusMesh);

  // 1 InstancedMesh of 72 MLWE (q = 3329) Lattice Vector Nodes
  const latticeNodeCount = 72;
  const latticeNodeBasePositions: THREE.Vector3[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < latticeNodeCount; i += 1) {
    const y = 1 - (i / (latticeNodeCount - 1)) * 2;
    const rShell = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    const rad = i % 3 === 0 ? 1.48 : i % 3 === 1 ? 1.34 : 1.22;
    latticeNodeBasePositions.push(
      new THREE.Vector3(Math.cos(theta) * rShell * rad, y * rad, Math.sin(theta) * rShell * rad)
    );
  }

  const latticeNodeMat = new THREE.MeshStandardMaterial({
    color: '#0d9488',
    emissive: '#10b981',
    emissiveIntensity: 0.45,
    metalness: 0.55,
    roughness: 0.22
  });
  const latticeNodeInst = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.056, 1),
    latticeNodeMat,
    latticeNodeCount
  );
  latticeNodeInst.userData.pickId = 'ml-kem-core';
  for (let i = 0; i < latticeNodeCount; i += 1) {
    const p = latticeNodeBasePositions[i];
    dummy.position.copy(p);
    dummy.rotation.set(i * 0.2, i * 0.35, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    latticeNodeInst.setMatrixAt(i, dummy.matrix);
  }
  latticeNodeInst.instanceMatrix.needsUpdate = true;
  latticeGroup.add(latticeNodeInst);

  // 1 LineSegments Orthogonal Basis Cage
  const basisCoords: number[] = [];
  for (let i = 0; i < latticeNodeCount; i += 1) {
    const a = latticeNodeBasePositions[i];
    for (let j = i + 1; j < latticeNodeCount; j += 1) {
      const b = latticeNodeBasePositions[j];
      if (a.distanceTo(b) < 0.72) {
        basisCoords.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    }
  }
  const basisGeo = new THREE.BufferGeometry();
  basisGeo.setAttribute('position', new THREE.Float32BufferAttribute(basisCoords, 3));
  const basisMat = new THREE.LineBasicMaterial({
    color: '#1e4b82',
    transparent: true,
    opacity: 0.34
  });
  latticeGroup.add(new THREE.LineSegments(basisGeo, basisMat));

  // Outer Classical RSA-2048 / X25519 Band (1 InstancedMesh of 24 Chamfered Beveled Bronze Bars)
  const rsaShardCount = 24;
  const rsaRingRadius = 2.96;
  const rsaShardShape = new THREE.Shape();
  const hw = 0.31;
  const hh = 0.068;
  const ch = 0.028;
  rsaShardShape.moveTo(-hw + ch, -hh);
  rsaShardShape.lineTo(hw - ch, -hh);
  rsaShardShape.lineTo(hw, -hh + ch);
  rsaShardShape.lineTo(hw, hh - ch);
  rsaShardShape.lineTo(hw - ch, hh);
  rsaShardShape.lineTo(-hw + ch, hh);
  rsaShardShape.lineTo(-hw, hh - ch);
  rsaShardShape.lineTo(-hw, -hh + ch);
  rsaShardShape.closePath();
  const rsaShardGeo = new THREE.ExtrudeGeometry(rsaShardShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.026,
    bevelSize: 0.022,
    bevelSegments: 2,
    curveSegments: 1
  });
  rsaShardGeo.center();
  rsaShardGeo.computeVertexNormals();
  normalizeWorldSpaceBoxUVs(rsaShardGeo, 0.75);
  const rsaInstanced = new THREE.InstancedMesh(rsaShardGeo, rsaBronzeMat, rsaShardCount);
  rsaInstanced.castShadow = true;
  rsaInstanced.receiveShadow = true;
  rsaInstanced.userData.pickId = 'rsa-ring';
  const rsaGroup = new THREE.Group();
  rsaGroup.add(rsaInstanced);
  orreryRoot.add(rsaGroup);

  // Custom GLSL Shader #3: Shor CRQC Quantum Interference Beam & Ricochet Halo
  const shorBeamMat = createShorQuantumBeamMaterial();
  const shorBeamMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.92, 3.6, 28, 8, true),
    shorBeamMat
  );
  shorBeamMesh.position.set(0, 4.95, 0);
  scene.add(shorBeamMesh);

  const ricochetHaloGeo = new THREE.TorusGeometry(1.38, 0.055, 12, 48);
  ricochetHaloGeo.rotateX(Math.PI / 2);
  const ricochetHaloMat = new THREE.MeshBasicMaterial({
    color: '#7c3aed',
    transparent: true,
    opacity: 0.0
  });
  const ricochetHalo = new THREE.Mesh(ricochetHaloGeo, ricochetHaloMat);
  ricochetHalo.position.set(0, 4.35, 0);
  scene.add(ricochetHalo);

  // Custom GLSL Shader #4: Key-Encapsulation Flow Ribbons + 36 Instanced Key-Share Gems
  const encapsFlowMat = createKeyEncapsFlowMaterial();
  const encapsGroup = new THREE.Group();
  scene.add(encapsGroup);

  const flowCurves: THREE.CatmullRomCurve3[] = [
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.35, 1.58, 0.95),
      new THREE.Vector3(-2.10, 2.30, 1.25),
      new THREE.Vector3(-1.55, 3.15, 0.88),
      new THREE.Vector3(-0.62, ORRERY_CENTER_Y, 0.35)
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.35, 1.58, -0.95),
      new THREE.Vector3(2.10, 2.30, -1.25),
      new THREE.Vector3(1.55, 3.15, -0.88),
      new THREE.Vector3(0.62, ORRERY_CENTER_Y, -0.35)
    ])
  ];

  for (const curve of flowCurves) {
    encapsGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.042, 8, false), encapsFlowMat));
  }

  const packetCount = 36;
  const packetMat = new THREE.MeshStandardMaterial({
    color: '#e0b354',
    emissive: '#10b981',
    emissiveIntensity: 0.55,
    metalness: 0.6,
    roughness: 0.2
  });
  const packetInst = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.058, 0),
    packetMat,
    packetCount
  );
  encapsGroup.add(packetInst);

  // Wave 21C Context-Authentic Non-Human Vault Actors: Titanium HSM Robotic Arm, Dual Shor Deflector Prism Turrets & Orbiting ML-KEM Key Capsules
  const livingActors = createLivingVaultActors({
    scene,
    orreryCenterY: ORRERY_CENTER_Y,
    registry: reg,
    materials: {
      titaniumMat,
      goldMat,
      prussianMat
    },
    contactShadowTex
  });

  let state: VaultSceneState = { ...options.initialState };
  const initialGoal = CAMERA_PRESETS[state.cameraPreset];
  const targetLookAt = initialGoal.lookAt.clone();
  const targetSpherical = new THREE.Spherical().setFromVector3(
    initialGoal.pos.clone().sub(initialGoal.lookAt)
  );
  const currentSpherical = targetSpherical.clone();
  const currentCamPos = initialGoal.pos.clone();
  const currentLookAt = initialGoal.lookAt.clone();
  const panRightScratch = new THREE.Vector3();
  const panUpScratch = new THREE.Vector3();
  const panDeltaScratch = new THREE.Vector3();

  let isDragging = false;
  let isPanning = false;
  let userManipulating = false;
  let dragDistancePx = 0;
  let prevX = 0;
  let prevY = 0;
  const activePointers = new Map<number, { x: number; y: number }>();
  let lastPinchDist = 0;

  let fractureFactor = 0;
  let duskBlend = state.lightingMode === 'VAULT_DUSK' ? 1 : 0;
  let cutawayBlend = state.cutawayActive ? 1 : 0;
  let shorBlend = state.shorAttackActive ? 1 : 0;
  let activeHoverId: VaultPickTargetId | null = null;
  let lastPointerNdcX = 0;
  let lastPointerNdcY = 0;
  let pointerInsideCanvas = false;

  let tourState: PqcGuidedTourState = createIdleGuidedTourState();
  let lastTourWallMs = 0;

  const setSphericalFromPreset = (preset: VaultCameraPreset): void => {
    const goal = CAMERA_PRESETS[preset];
    targetLookAt.copy(goal.lookAt);
    panDeltaScratch.copy(goal.pos).sub(goal.lookAt);
    targetSpherical.setFromVector3(panDeltaScratch);
    // Keep shortest horizontal arc from currentSpherical.theta
    let dTheta = ((targetSpherical.theta - currentSpherical.theta + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (dTheta < -Math.PI) dTheta += Math.PI * 2;
    targetSpherical.theta = currentSpherical.theta + dTheta;
    userManipulating = false;
  };

  const syncSphericalFromCurrentCamera = (): void => {
    targetLookAt.copy(currentLookAt);
    panDeltaScratch.copy(currentCamPos).sub(currentLookAt);
    targetSpherical.setFromVector3(panDeltaScratch);
    currentSpherical.copy(targetSpherical);
  };

  const applyColonnadeCutaway = (cx: number, cy: number, cz: number, shorActive: boolean): void => {
    const vis = computeVaultColonnadeCutaway(cx, cy, cz, shorActive);
    westColonnadeGroup.visible = vis.showWestWing;
    northColonnadeGroup.visible = vis.showNorthWing;
    eastColonnadeGroup.visible = vis.showEastWing;
    emitterGroup.visible = vis.showOverheadEmitter;
  };
  applyColonnadeCutaway(currentCamPos.x, currentCamPos.y, currentCamPos.z, state.shorAttackActive);

  const cancelTourInternal = (notify = true): void => {
    if (!tourState.active) return;
    tourState = cancelGuidedTour(tourState);
    syncSphericalFromCurrentCamera();
    if (notify) {
      const stop = getGuidedTourStop(tourState.stopIndex);
      onTourStateChange?.(false, tourState.stopIndex, stop.id);
    }
  };

  const pickables: THREE.Object3D[] = [
    crystalMesh,
    nucleusMesh,
    latticeNodeInst,
    rsaInstanced,
    hsmShroudMesh,
    outerRingMesh,
    midRingMesh,
    ...livingActors.pickables
  ];

  const colRed = new THREE.Color('#dc2626');
  const colDarkRed = new THREE.Color('#7f1d1d');
  const colEmerald = new THREE.Color('#047857');
  const colEmeraldBright = new THREE.Color('#10b981');
  const colTeal = new THREE.Color('#0d9488');
  const colPrussian = new THREE.Color('#1e3a5f');
  const colFlowPrussian = new THREE.Color('#1e4b82');
  const colGold = new THREE.Color('#d4af5f');
  const colGoldAccent = new THREE.Color('#e5b858');
  const colRose = new THREE.Color('#fb7185');
  const colBronzeBase = new THREE.Color('#c88c52');
  const colBronzeEmissive = new THREE.Color('#281406');
  const colShardCrimson = new THREE.Color('#991b1b');
  const colShardCrimsonEmissive = new THREE.Color('#6b1418');
  const colBlack = new THREE.Color('#000000');

  const buildCalloutMeta = (
    targetId: VaultPickTargetId
  ): Omit<HoverCalloutDisplay, 'visible' | 'x' | 'y'> => {
    if (targetId === 'ml-kem-core') {
      return {
        targetId,
        title: state.isQuantumSafe
          ? `FIPS 203 ML-KEM Core (Cat ${state.nistCategory})`
          : 'Unshielded Classical Core',
        subtitle: `q = 3329 · ${state.quantumCoreSvpBits}b Q-SVP · ClientHello ${state.clientHelloBytes}B`,
        badge: state.isQuantumSafe ? 'CLICK: CYCLE CAT 3/5' : 'CLICK: ARM ML-KEM',
        accent: state.isQuantumSafe ? 'emerald' : 'crimson'
      };
    }
    if (targetId === 'rsa-ring') {
      return {
        targetId,
        title: 'Classical RSA-2048 / X25519 Band',
        subtitle: state.shorAttackActive
          ? `SHATTERED BY ${(state.shorQubitCount / 1_000_000).toFixed(1)}M-QUBIT SHOR QFT`
          : `MSS ${state.mssBytes}B · Click to test Shor CRQC`,
        badge: state.shorAttackActive ? 'SHOR BREACHED' : 'CLICK: TEST SHOR',
        accent: state.shorAttackActive ? 'crimson' : 'gold'
      };
    }
    if (targetId === 'hsm-housing') {
      return {
        targetId,
        title: 'Titanium Faraday HSM Vault',
        subtitle: state.cutawayActive
          ? 'Cutaway Open · NTT q=3329 PCB & Dual-Wrap KEK'
          : 'FIPS 140-3 L4 Shield · Click to toggle Cutaway',
        badge: state.cutawayActive ? 'CUTAWAY ACTIVE' : 'CLICK: CUTAWAY',
        accent: 'prussian'
      };
    }
    return {
      targetId,
      title: 'Geneva Celestial MLWE Gimbal',
      subtitle: `${state.suiteId} · ${state.lightingMode === 'DAYLIGHT' ? 'Atelier Daylight' : 'Alpine Vault Dusk'}`,
      badge: 'CLICK: NEXT VIEW',
      accent: 'gold'
    };
  };

  const applyDiscreteSceneSync = (prev: VaultSceneState | null, next: VaultSceneState) => {
    const modeChanged = pmrem.applyMode(scene, next.lightingMode);

    if (next.lightingMode === 'DAYLIGHT') {
      hemiLight.color.set('#f8f3e8');
      hemiLight.groundColor.set('#968b79');
      hemiLight.intensity = 1.02;
      keyLight.color.set('#fff5e0');
      keyLight.intensity = 2.35;
      rimLight.color.set('#7eb4ee');
      rimLight.intensity = 0.85;
      runtime.renderer.toneMappingExposure = 1.07;
      bulkheadStoneMat.color.set('#e1d9ca');
      bulkheadStoneMat.emissive.set('#000000');
      bulkheadStoneMat.emissiveIntensity = 0.0;
      cutawayMat.uniforms.uBaseColor.value.set('#8f9baa');
      cutawayMat.uniforms.uSunColor.value.set('#fff3db');
      cutawayMat.uniforms.uAmbientColor.value.set('#d5dfea');
    } else {
      hemiLight.color.set('#4c76b3');
      hemiLight.groundColor.set('#142033');
      hemiLight.intensity = 0.72;
      keyLight.color.set('#ffe4b5');
      keyLight.intensity = 1.95;
      rimLight.color.set('#2dd4bf');
      rimLight.intensity = 1.35;
      runtime.renderer.toneMappingExposure = 1.02;
      bulkheadStoneMat.color.set('#4c6788');
      bulkheadStoneMat.emissive.set('#1c304d');
      bulkheadStoneMat.emissiveIntensity = 0.38;
      cutawayMat.uniforms.uBaseColor.value.set('#5a6a80');
      cutawayMat.uniforms.uSunColor.value.set('#ffe0a6');
      cutawayMat.uniforms.uAmbientColor.value.set('#3f5d85');
    }

    if (
      modeChanged ||
      !prev ||
      prev.cutawayActive !== next.cutawayActive ||
      prev.shorAttackActive !== next.shorAttackActive ||
      prev.ceremonyPhase !== next.ceremonyPhase ||
      prev.suiteId !== next.suiteId
    ) {
      runtime.invalidateShadows();
    }

    if (activeHoverId && pointerInsideCanvas && onHoverChange) {
      const rect = runtime.renderer.domElement.getBoundingClientRect();
      const sx = (lastPointerNdcX * 0.5 + 0.5) * rect.width;
      const sy = (-lastPointerNdcY * 0.5 + 0.5) * rect.height;
      onHoverChange({
        visible: true,
        x: sx,
        y: sy,
        ...buildCalloutMeta(activeHoverId)
      });
    }
  };

  applyDiscreteSceneSync(null, state);

  const canvas = runtime.renderer.domElement;

  const updateHoverRaycast = (clientX: number, clientY: number) => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
    lastPointerNdcX = ndcX;
    lastPointerNdcY = ndcY;

    runtime.scratch.vec2A.set(ndcX, ndcY);
    runtime.scratch.raycaster.setFromCamera(runtime.scratch.vec2A, camera);
    const hits = runtime.scratch.raycaster.intersectObjects(pickables, false);
    if (hits.length > 0) {
      const pickId = hits[0].object.userData.pickId as VaultPickTargetId | undefined;
      if (pickId) {
        activeHoverId = pickId;
        canvas.style.cursor = isDragging ? 'grabbing' : 'pointer';
        onHoverChange?.({
          visible: true,
          x: clientX - rect.left,
          y: clientY - rect.top,
          ...buildCalloutMeta(pickId)
        });
        return;
      }
    }
    if (activeHoverId !== null) {
      activeHoverId = null;
      canvas.style.cursor = isDragging ? 'grabbing' : 'grab';
      onHoverChange?.(null);
    }
  };

  const applyZoomDelta = (deltaRadius: number) => {
    if (tourState.active) {
      cancelTourInternal(true);
    }
    userManipulating = true;
    targetSpherical.radius = Math.max(2.6, Math.min(17.5, targetSpherical.radius + deltaRadius));
  };

  const onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  const onPointerDown = (e: PointerEvent) => {
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointers.size === 2) {
      const pts = Array.from(activePointers.values());
      lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      isDragging = false;
      isPanning = false;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // ignore if unsupported
      }
      return;
    }
    if (e.button !== 0 && e.button !== 1 && e.button !== 2) return;
    isDragging = true;
    isPanning = e.button === 2 || e.button === 1 || e.shiftKey;
    dragDistancePx = 0;
    prevX = e.clientX;
    prevY = e.clientY;
    canvas.style.cursor = 'grabbing';
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // ignore if unsupported
    }
  };

  let lastHoverRaycastMs = 0;
  const onPointerMove = (e: PointerEvent) => {
    if (activePointers.has(e.pointerId)) {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (activePointers.size === 2) {
      const pts = Array.from(activePointers.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      if (lastPinchDist > 0) {
        applyZoomDelta((lastPinchDist - dist) * 0.024);
      }
      lastPinchDist = dist;
      return;
    }
    if (isDragging) {
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      dragDistancePx += Math.hypot(dx, dy);
      prevX = e.clientX;
      prevY = e.clientY;
      if (dragDistancePx >= 4 && tourState.active) {
        cancelTourInternal(true);
      }
      userManipulating = true;
      if (isPanning) {
        const panScale = targetSpherical.radius * 0.0014;
        panRightScratch.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
        panUpScratch.setFromMatrixColumn(camera.matrixWorld, 1).normalize();
        panDeltaScratch
          .copy(panRightScratch)
          .multiplyScalar(-dx * panScale)
          .addScaledVector(panUpScratch, dy * panScale);
        targetLookAt.x = Math.max(-4.2, Math.min(4.2, targetLookAt.x + panDeltaScratch.x));
        targetLookAt.y = Math.max(0.8, Math.min(5.2, targetLookAt.y + panDeltaScratch.y));
        targetLookAt.z = Math.max(-4.2, Math.min(4.2, targetLookAt.z + panDeltaScratch.z));
      } else {
        // Natural OrbitControls spherical feel: drag right -> orrery turns right (-theta), drag down -> overhead (-phi)
        targetSpherical.theta -= dx * 0.0074;
        targetSpherical.phi = Math.max(0.10, Math.min(1.48, targetSpherical.phi - dy * 0.0062));
      }
      return;
    }
    if (pointerInsideCanvas) {
      const _nowH = performance.now();
      if (_nowH - lastHoverRaycastMs < 45) return;
      lastHoverRaycastMs = _nowH;
      updateHoverRaycast(e.clientX, e.clientY);
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    activePointers.delete(e.pointerId);
    if (activePointers.size < 2) {
      lastPinchDist = 0;
    }
    if (!isDragging) return;
    const wasPrimaryClick = !isPanning && dragDistancePx < 6;
    isDragging = false;
    isPanning = false;
    try {
      if (canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore if unsupported
    }
    canvas.style.cursor = activeHoverId ? 'pointer' : 'grab';
    if (wasPrimaryClick) {
      updateHoverRaycast(e.clientX, e.clientY);
      if (activeHoverId) {
        onPickTarget?.(activeHoverId);
      }
    }
  };

  const onPointerEnter = () => {
    pointerInsideCanvas = true;
  };

  const onPointerLeave = () => {
    pointerInsideCanvas = false;
    activeHoverId = null;
    onHoverChange?.(null);
  };

  // Rule 12: bare wheel scrolls page natively; Ctrl/Meta/Alt+Wheel zooms 3D stage
  const onWheel = (e: WheelEvent) => {
    if (!(e.ctrlKey || e.metaKey || e.altKey)) {
      return;
    }
    e.preventDefault();
    applyZoomDelta(e.deltaY * 0.006);
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointerenter', onPointerEnter);
  canvas.addEventListener('pointerleave', onPointerLeave);
  canvas.addEventListener('contextmenu', onContextMenu);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);

  const reducedMotionQuery =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
  let reducedMotion = reducedMotionQuery?.matches ?? false;
  const onMotionChange = (e: MediaQueryListEvent) => {
    reducedMotion = e.matches;
  };
  reducedMotionQuery?.addEventListener?.('change', onMotionChange);

  let simTime = 0;

  runtime.start((dt, _elapsed, scratch) => {
    const simDt = state.paused || reducedMotion ? 0 : dt;
    simTime += simDt;
    const t = simTime;

    const alpha = dampFactor(6.5, dt);
    const camAlpha = dampFactor(userManipulating ? 13.0 : 6.2, dt);

    const effectiveShorActive =
      state.shorAttackActive || state.ceremonyPhase === 'QUANTUM_ATTACK';
    duskBlend = dampValue(duskBlend, state.lightingMode === 'VAULT_DUSK' ? 1 : 0, 7.5, dt);
    cutawayBlend = dampValue(cutawayBlend, state.cutawayActive ? 1 : 0, 7.5, dt);
    shorBlend = dampValue(shorBlend, effectiveShorActive ? 1 : 0, 6.5, dt);

    const qInt = state.shorIntensityNorm;
    const targetFracture = effectiveShorActive ? 0.52 + qInt * 0.72 : 0;
    fractureFactor = dampValue(fractureFactor, targetFracture, 5.5, dt);

    const nowWallMs = performance.now();
    const rawWallDt = lastTourWallMs > 0 ? (nowWallMs - lastTourWallMs) * 0.001 : dt;
    lastTourWallMs = nowWallMs;

    if (tourState.active) {
      const advanced = advanceGuidedTourState(tourState, rawWallDt, state.paused);
      tourState = advanced.state;
      if (advanced.stopChanged) {
        onTourStateChange?.(true, tourState.stopIndex, advanced.activeStop.id);
      }
      evaluateGuidedTourPoseInto(tourState, currentCamPos, currentLookAt, reducedMotion);
      camera.position.copy(currentCamPos);
      camera.lookAt(currentLookAt);
    } else {
      currentSpherical.theta += (targetSpherical.theta - currentSpherical.theta) * camAlpha;
      currentSpherical.phi += (targetSpherical.phi - currentSpherical.phi) * camAlpha;
      currentSpherical.radius += (targetSpherical.radius - currentSpherical.radius) * camAlpha;
      currentLookAt.lerp(targetLookAt, camAlpha);

      scratch.vec3A.setFromSpherical(currentSpherical);
      currentCamPos.copy(currentLookAt).add(scratch.vec3A);
      if (currentCamPos.y < 0.75) {
        currentCamPos.y = 0.75;
      }
      camera.position.copy(currentCamPos);
      camera.lookAt(currentLookAt);
    }

    applyColonnadeCutaway(
      camera.position.x,
      camera.position.y,
      camera.position.z,
      effectiveShorActive || shorBlend > 0.05
    );

    domeMat.uniforms.uDuskFactor.value = duskBlend;
    domeMat.uniforms.uShorIntensity.value = shorBlend * (0.45 + qInt * 0.55);
    domeMat.uniforms.uIsPqcArmed.value = state.isQuantumSafe ? 1.0 : 0.0;

    const cutActive = cutawayBlend > 0.02;
    cutawayMat.uniforms.uCutEnabled.value = cutActive ? 1.0 : 0.0;
    const cutOffset = 2.45 - cutawayBlend * 1.18;
    (cutawayMat.uniforms.uClipPlane.value as THREE.Vector4).set(-0.42, -0.82, -0.38, cutOffset);

    for (let i = 0; i < finCount; i += 1) {
      const angle = (i / finCount) * Math.PI * 2;
      const fx = Math.cos(angle) * 1.67;
      const fz = Math.sin(angle) * 1.67;
      const finClipDist = -0.42 * fx - 0.82 * 1.12 - 0.38 * fz + cutOffset;
      const finScale = cutActive && finClipDist < 0.24 ? 0.0001 : 1.0;
      scratch.vec3A.set(fx, 1.12, fz);
      scratch.eulerA.set(0, -angle, 0);
      scratch.quatA.setFromEuler(scratch.eulerA);
      scratch.vec3B.set(finScale, finScale, finScale);
      scratch.mat4A.compose(scratch.vec3A, scratch.quatA, scratch.vec3B);
      finInstanced.setMatrixAt(i, scratch.mat4A);
    }
    finInstanced.instanceMatrix.needsUpdate = true;

    outerGimbalGroup.rotation.y = t * 0.14;
    midGimbalGroup.rotation.x = Math.sin(t * 0.32) * 0.42 + 0.35;
    midGimbalGroup.rotation.z = t * 0.18;
    innerGimbalGroup.rotation.y = -t * 0.38;
    innerGimbalGroup.rotation.x = Math.cos(t * 0.45) * 0.25;

    const coreBreached = effectiveShorActive && !state.isQuantumSafe;
    crystalMat.uniforms.uTime.value = t;
    crystalMat.uniforms.uShorIntensity.value = shorBlend * (0.45 + qInt * 0.55);
    crystalMat.uniforms.uIsPqcArmed.value = state.isQuantumSafe ? 1.0 : 0.0;
    crystalMat.uniforms.uDuskFactor.value = duskBlend;
    crystalMat.uniforms.uSecurityRank.value = Math.max(1, state.nistCategory);

    const crystalScale = state.nistCategory >= 5 ? 1.08 : state.isQuantumSafe ? 1.0 : 0.74;
    const pulse = coreBreached && !reducedMotion ? 1 + Math.sin(t * 9.0) * 0.06 : 1.0;
    scratch.vec3C.setScalar(crystalScale * pulse);
    latticeGroup.scale.lerp(scratch.vec3C, alpha);
    latticeGroup.rotation.y = -t * 0.22;
    crystalMesh.rotation.x = t * 0.12;
    nucleusMesh.rotation.y = t * 0.65;

    if (coreBreached) {
      nucleusMat.color.lerp(colRed, alpha);
      nucleusMat.emissive.lerp(colRed, alpha);
      nucleusMat.emissiveIntensity = 0.85 + Math.sin(t * 10) * 0.25;
      latticeNodeMat.color.lerp(colRed, alpha);
      latticeNodeMat.emissive.lerp(colDarkRed, alpha);
      crystalEdgeMat.color.lerp(colRed, alpha);
      asicCapMat.color.lerp(colRed, alpha);
      asicCapMat.emissive.lerp(colRed, alpha);
    } else if (state.isQuantumSafe) {
      nucleusMat.color.lerp(colEmerald, alpha);
      nucleusMat.emissive.lerp(colEmeraldBright, alpha);
      nucleusMat.emissiveIntensity = 0.55 + shorBlend * 0.5;
      latticeNodeMat.color.lerp(colEmeraldBright, alpha);
      latticeNodeMat.emissive.lerp(colEmerald, alpha);
      crystalEdgeMat.color.lerp(colGold, alpha);
      asicCapMat.color.lerp(colEmerald, alpha);
      asicCapMat.emissive.lerp(colEmeraldBright, alpha);
    } else {
      nucleusMat.color.lerp(colPrussian, alpha);
      nucleusMat.emissive.lerp(colPrussian, alpha);
      nucleusMat.emissiveIntensity = 0.35;
      latticeNodeMat.color.lerp(colPrussian, alpha);
      latticeNodeMat.emissive.lerp(colBlack, alpha);
      crystalEdgeMat.color.lerp(colPrussian, alpha);
      asicCapMat.color.lerp(colGold, alpha);
      asicCapMat.emissive.lerp(colGold, alpha);
    }

    rsaGroup.rotation.y = t * (0.20 + shorBlend * qInt * 0.28);
    if (effectiveShorActive) {
      rsaBronzeMat.color.lerp(colShardCrimson, alpha);
      rsaBronzeMat.emissive.lerp(colShardCrimsonEmissive, alpha);
      rsaBronzeMat.emissiveIntensity = 0.22;
      rsaBronzeMat.metalness = 0.74;
      rsaBronzeMat.roughness = 0.25;
    } else {
      rsaBronzeMat.color.lerp(colBronzeBase, alpha);
      rsaBronzeMat.emissive.lerp(colBronzeEmissive, alpha);
      rsaBronzeMat.emissiveIntensity = 0.22 + duskBlend * 0.14;
      rsaBronzeMat.metalness = 0.78;
      rsaBronzeMat.roughness = 0.28;
    }

    for (let i = 0; i < rsaShardCount; i += 1) {
      const baseAngle = (i / rsaShardCount) * Math.PI * 2;
      const radialBurst = fractureFactor * (0.48 + (i % 3) * 0.28);
      const vertScatter = reducedMotion
        ? 0
        : fractureFactor * Math.sin(t * (4.2 + qInt * 3.5) + i * 1.37) * (0.42 + qInt * 0.24);
      const r = rsaRingRadius + radialBurst;

      scratch.vec3A.set(Math.cos(baseAngle) * r, vertScatter, Math.sin(baseAngle) * r);
      scratch.eulerA.set(
        fractureFactor * Math.sin(t * 2.8 + i) * 0.85,
        -baseAngle + Math.PI / 2,
        fractureFactor * Math.cos(t * 2.4 + i) * 0.65
      );
      scratch.quatA.setFromEuler(scratch.eulerA);
      scratch.vec3B.set(1, 1, 1);
      scratch.mat4A.compose(scratch.vec3A, scratch.quatA, scratch.vec3B);
      rsaInstanced.setMatrixAt(i, scratch.mat4A);
    }
    rsaInstanced.instanceMatrix.needsUpdate = true;

    shorBeamMat.uniforms.uTime.value = t;
    shorBeamMat.uniforms.uAttackActive.value = shorBlend;
    shorBeamMat.uniforms.uQubitIntensity.value = qInt;
    shorBeamMat.uniforms.uIsPqcArmed.value = state.isQuantumSafe ? 1.0 : 0.0;

    const beamWidth = 0.68 + shorBlend * (0.45 + qInt * 0.55);
    const beamLenScale = state.isQuantumSafe ? 0.64 : 1.02;
    shorBeamMesh.scale.set(beamWidth, beamLenScale, beamWidth);
    shorBeamMesh.position.y = state.isQuantumSafe ? 5.25 : 4.55;

    ricochetHaloMat.opacity = shorBlend * (0.45 + qInt * 0.42);
    ricochetHaloMat.color.setHex(state.isQuantumSafe ? 0x10b981 : 0xdc2626);
    ricochetHalo.position.y = state.isQuantumSafe
      ? 4.34 + Math.sin(t * 4.5) * 0.08
      : 2.4 + Math.sin(t * 5.2) * 0.65;
    ricochetHalo.scale.setScalar(
      (state.isQuantumSafe ? 1.05 : 0.72) * (0.9 + Math.sin(t * 6.0) * 0.08)
    );

    encapsGroup.visible = state.encapsFlowActive;
    encapsFlowMat.uniforms.uTime.value = t;
    encapsFlowMat.uniforms.uFlowSpeed.value = coreBreached ? 1.4 : 0.82;
    (encapsFlowMat.uniforms.uPrimaryColor.value as THREE.Color).copy(
      coreBreached ? colRed : state.isQuantumSafe ? colTeal : colFlowPrussian
    );
    (encapsFlowMat.uniforms.uAccentColor.value as THREE.Color).copy(
      coreBreached ? colRose : colGoldAccent
    );

    if (state.encapsFlowActive) {
      for (let i = 0; i < packetCount; i += 1) {
        const curve = flowCurves[i % flowCurves.length];
        const phase = ((i / packetCount) * 2 + t * (coreBreached ? 0.55 : 0.28)) % 1.0;
        curve.getPointAt(phase, scratch.vec3A);
        const swirl = phase * Math.PI * 6 + i;
        scratch.vec3A.x += Math.cos(swirl) * 0.08;
        scratch.vec3A.z += Math.sin(swirl) * 0.08;
        scratch.eulerA.set(t * 2 + i, t * 1.5 + i, 0);
        scratch.quatA.setFromEuler(scratch.eulerA);
        scratch.vec3B.setScalar(0.85 + 0.3 * Math.sin(phase * Math.PI));
        scratch.mat4A.compose(scratch.vec3A, scratch.quatA, scratch.vec3B);
        packetInst.setMatrixAt(i, scratch.mat4A);
      }
      packetInst.instanceMatrix.needsUpdate = true;
    }

    livingActors.update({
      dt,
      time: t,
      phaseId: state.ceremonyPhase,
      isQuantumSafe: state.isQuantumSafe,
      shorAttackActive: effectiveShorActive,
      duskBlend,
      reducedMotion
    });
  });

  return {
    syncStateToScene(next: VaultSceneState): void {
      const prev = state;
      state = { ...next };
      if (prev.cameraPreset !== next.cameraPreset) {
        if (tourState.active) {
          cancelTourInternal(false);
        }
        setSphericalFromPreset(next.cameraPreset);
      }
      applyDiscreteSceneSync(prev, state);
    },
    nudgeZoom(deltaSteps: number): void {
      applyZoomDelta(deltaSteps * 1.15);
    },
    resetOrbit(): void {
      if (tourState.active) {
        cancelTourInternal(true);
      }
      setSphericalFromPreset(state.cameraPreset);
    },
    startTour(startStopIndex = 0): void {
      userManipulating = false;
      lastTourWallMs = performance.now();
      tourState = startGuidedTour(currentCamPos, currentLookAt, startStopIndex);
      const stop = getGuidedTourStop(tourState.stopIndex);
      onTourStateChange?.(true, tourState.stopIndex, stop.id);
    },
    jumpToTourStop(stopIndex: number): void {
      userManipulating = false;
      lastTourWallMs = performance.now();
      tourState = jumpToGuidedTourStop(tourState, stopIndex, currentCamPos, currentLookAt);
      const stop = getGuidedTourStop(tourState.stopIndex);
      onTourStateChange?.(true, tourState.stopIndex, stop.id);
    },
    cancelTour(): void {
      cancelTourInternal(true);
    },
    dispose(): void {
      cancelTourInternal(false);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerenter', onPointerEnter);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('contextmenu', onContextMenu);
      canvas.removeEventListener('wheel', onWheel);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      reducedMotionQuery?.removeEventListener?.('change', onMotionChange);
      runtime.dispose();
    }
  };
}
