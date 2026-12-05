import * as THREE from 'three';

export type VaultLightingMode = 'DAYLIGHT' | 'VAULT_DUSK';

interface EnvPanelSpec {
  readonly position: readonly [number, number, number];
  readonly lookAt: readonly [number, number, number];
  readonly size: readonly [number, number];
  readonly colorHex: string;
  readonly intensity: number;
}

function buildPmremFromStudioScene(
  pmrem: THREE.PMREMGenerator,
  zenithHex: string,
  horizonHex: string,
  groundHex: string,
  panels: readonly EnvPanelSpec[],
  sigma = 0.03
): THREE.WebGLRenderTarget {
  const envScene = new THREE.Scene();
  const disposables: Array<{ dispose(): void }> = [];

  const domeGeo = new THREE.SphereGeometry(42, 24, 16);
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE.Color(zenithHex) },
      uHorizon: { value: new THREE.Color(horizonHex) },
      uGround: { value: new THREE.Color(groundHex) }
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uZenith;
      uniform vec3 uHorizon;
      uniform vec3 uGround;
      varying vec3 vWorldDir;
      void main() {
        float h = vWorldDir.y;
        vec3 col = h >= 0.0
          ? mix(uHorizon, uZenith, pow(clamp(h, 0.0, 1.0), 0.55))
          : mix(uHorizon * 0.78, uGround, pow(clamp(-h, 0.0, 1.0), 0.45));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  envScene.add(new THREE.Mesh(domeGeo, domeMat));
  disposables.push(domeGeo, domeMat);

  const planeGeo = new THREE.PlaneGeometry(1, 1);
  disposables.push(planeGeo);

  for (const spec of panels) {
    const col = new THREE.Color(spec.colorHex).multiplyScalar(spec.intensity);
    const panelMat = new THREE.MeshBasicMaterial({
      color: col,
      side: THREE.DoubleSide,
      toneMapped: false
    });
    const mesh = new THREE.Mesh(planeGeo, panelMat);
    mesh.position.set(spec.position[0], spec.position[1], spec.position[2]);
    mesh.scale.set(spec.size[0], spec.size[1], 1);
    mesh.lookAt(spec.lookAt[0], spec.lookAt[1], spec.lookAt[2]);
    envScene.add(mesh);
    disposables.push(panelMat);
  }

  const target = pmrem.fromScene(envScene, sigma);
  for (const item of disposables) {
    item.dispose();
  }
  return target;
}

/**
 * Dual pre-baked PMREM IBL controller for Aegis PQC Vault:
 * - DAYLIGHT: Geneva Warm Limestone-Ivory & Prussian-Blue / Horological Gold (AtelierSoftboxPMREM)
 * - VAULT_DUSK: Swiss Alpine Subterranean Faraday Vault Dusk (Prussian-Indigo + Gold/Emerald Rim)
 *
 * Rule 10: Dirty-checks active mode so scene.environment is NEVER re-assigned redundantly in rAF.
 */
export class GenevaVaultPMREM {
  private readonly daylightTarget: THREE.WebGLRenderTarget;
  private readonly duskTarget: THREE.WebGLRenderTarget;
  private appliedMode: VaultLightingMode | null = null;
  private isDisposed = false;

  public constructor(renderer: THREE.WebGLRenderer) {
    const pmrem = new THREE.PMREMGenerator(renderer);

    // DAYLIGHT #2: Sunlit Geneva Limestone Drafting Gallery & Horological Softboxes
    this.daylightTarget = buildPmremFromStudioScene(
      pmrem,
      '#dce7f4',
      '#f4ede0',
      '#c8beab',
      [
        // Overhead warm-white Geneva skylight silk diffuser
        { position: [0, 22, 2], lookAt: [0, 0, 0], size: [26, 12], colorHex: '#fff9ed', intensity: 3.4 },
        // Champagne-gold horological studio key strip
        { position: [18, 11, 14], lookAt: [0, 2, 0], size: [12, 16], colorHex: '#ffe3b8', intensity: 2.9 },
        // Crisp Prussian-Alpine cool rim window
        { position: [-19, 10, -10], lookAt: [0, 2, 0], size: [14, 14], colorHex: '#b4d4f7', intensity: 2.4 },
        // Warm travertine floor bounce
        { position: [0, -14, 8], lookAt: [0, 0, 0], size: [26, 16], colorHex: '#dfd3be', intensity: 1.15 }
      ],
      0.032
    );

    // VAULT_DUSK: Swiss Alpine Subterranean Quantum Faraday Chamber Twilight
    this.duskTarget = buildPmremFromStudioScene(
      pmrem,
      '#081326',
      '#142540',
      '#060c18',
      [
        // Overhead recessed precision linear inspection bars
        { position: [-6, 22, 0], lookAt: [-6, 0, 0], size: [3.2, 24], colorHex: '#d8ecff', intensity: 4.2 },
        { position: [6, 22, 0], lookAt: [6, 0, 0], size: [3.2, 24], colorHex: '#ffe1a8', intensity: 3.6 },
        // Emerald lattice chamber rim
        { position: [-20, 7, -12], lookAt: [0, 2, 0], size: [16, 5.0], colorHex: '#2dd4bf', intensity: 2.6 },
        // Warm horological brass spotlight accent
        { position: [20, 7, 12], lookAt: [0, 2, 0], size: [14, 4.5], colorHex: '#f5be6b', intensity: 2.3 }
      ],
      0.022
    );

    pmrem.dispose();
  }

  public applyMode(scene: THREE.Scene, mode: VaultLightingMode): boolean {
    if (this.isDisposed) return false;
    if (this.appliedMode === mode && scene.environment !== null) {
      return false;
    }
    this.appliedMode = mode;
    scene.environment =
      mode === 'DAYLIGHT' ? this.daylightTarget.texture : this.duskTarget.texture;
    scene.environmentIntensity = mode === 'DAYLIGHT' ? 1.04 : 0.96;
    return true;
  }

  public dispose(): void {
    if (this.isDisposed) return;
    this.isDisposed = true;
    this.daylightTarget.dispose();
    this.duskTarget.dispose();
  }
}
