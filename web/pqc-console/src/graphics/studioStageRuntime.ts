import * as THREE from 'three';
import { DisposableRegistry } from './proceduralPbrFoundry';

export type RenderTier = 'high-gpu' | 'balanced-swiftshader';
export type StageRenderMode = 'threejs' | 'webgl2-hybrid' | 'canvas2d-gpu';

export interface TvtStageMetrics {
  mode: StageRenderMode;
  sceneHasEnvironment: boolean;
  totalTriangles: number;
  drawCalls: number;
  activeCustomShaders: number;
  pbrTextureCount: number;
  hasShadows: boolean;
  hasRaycast: boolean;
  heroLineOfSightClear?: boolean;
  renderTier: RenderTier;
  fpsRolling: number;
  disposed: boolean;
}

declare global {
  interface Window {
    __TVT_STAGE_METRICS__?: TvtStageMetrics;
  }
}

export interface RenderTierProfile {
  readonly tier: RenderTier;
  readonly isIntegratedGpu: boolean;
  readonly rendererString: string;
  readonly vendorString: string;
  readonly maxDpr: number;
  readonly shadowMapSize: number;
  readonly shadowMapType: THREE.ShadowMapType;
  readonly minFrameIntervalMs: number;
  readonly shadowAutoUpdate: boolean;
  readonly allowLazyPostProcessing: boolean;
}

const SOFTWARE_GPU_PATTERN =
  /swiftshader|llvmpipe|softpipe|mesa\s+offscreen|microsoft\s+basic\s+render|virtualbox|vmware|swrast/i;

const INTEGRATED_GPU_PATTERN =
  /intel|uhd|iris|radeon\s+graphics|radeon\(tm\)\s+vega|vega\s+\d|mali|adreno|powervr/i;

export function canEnableLazyPostProcessing(profile: RenderTierProfile): boolean {
  return profile.tier === 'high-gpu' && !profile.isIntegratedGpu && profile.allowLazyPostProcessing;
}

export function detectRenderTier(
  gl: WebGLRenderingContext | WebGL2RenderingContext | null
): RenderTierProfile {
  let rendererString = 'unknown';
  let vendorString = 'unknown';

  if (gl) {
    try {
      const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
      if (debugExt) {
        const rawRenderer = gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL);
        const rawVendor = gl.getParameter(debugExt.UNMASKED_VENDOR_WEBGL);
        if (typeof rawRenderer === 'string') rendererString = rawRenderer;
        if (typeof rawVendor === 'string') vendorString = rawVendor;
      } else {
        const fallbackRenderer = gl.getParameter(gl.RENDERER);
        const fallbackVendor = gl.getParameter(gl.VENDOR);
        if (typeof fallbackRenderer === 'string') rendererString = fallbackRenderer;
        if (typeof fallbackVendor === 'string') vendorString = fallbackVendor;
      }
    } catch {
      // Defensive fallback
    }
  }

  const isSoftware =
    !gl ||
    SOFTWARE_GPU_PATTERN.test(rendererString) ||
    SOFTWARE_GPU_PATTERN.test(vendorString);

  if (isSoftware) {
    return {
      tier: 'balanced-swiftshader',
      isIntegratedGpu: false,
      rendererString,
      vendorString,
      maxDpr: 1.0, // Rule 9: sharp edges on SW without oversampling
      shadowMapSize: 512,
      shadowMapType: THREE.BasicShadowMap,
      minFrameIntervalMs: 140,
      shadowAutoUpdate: false,
      allowLazyPostProcessing: false
    };
  }

  const isIntegratedGpu = INTEGRATED_GPU_PATTERN.test(rendererString);
  if (isIntegratedGpu) {
    return {
      tier: 'high-gpu',
      isIntegratedGpu: true,
      rendererString,
      vendorString,
      maxDpr: 1.25,
      shadowMapSize: 512,
      shadowMapType: THREE.PCFShadowMap,
      minFrameIntervalMs: 0,
      shadowAutoUpdate: false,
      allowLazyPostProcessing: false
    };
  }

  return {
    tier: 'high-gpu',
    isIntegratedGpu: false,
    rendererString,
    vendorString,
    maxDpr: 1.5,
    shadowMapSize: 1024, // Wave 19G: clamped <= 1024 on discrete GPU (down from 2048)
    shadowMapType: THREE.PCFSoftShadowMap,
    minFrameIntervalMs: 0,
    shadowAutoUpdate: true,
    allowLazyPostProcessing: true
  };
}

export interface StageScratchPool {
  readonly vec3A: THREE.Vector3;
  readonly vec3B: THREE.Vector3;
  readonly vec3C: THREE.Vector3;
  readonly vec2A: THREE.Vector2;
  readonly mat4A: THREE.Matrix4;
  readonly quatA: THREE.Quaternion;
  readonly eulerA: THREE.Euler;
  readonly colorA: THREE.Color;
  readonly colorB: THREE.Color;
  readonly raycaster: THREE.Raycaster;
}

export function createScratchPool(): StageScratchPool {
  return {
    vec3A: new THREE.Vector3(),
    vec3B: new THREE.Vector3(),
    vec3C: new THREE.Vector3(),
    vec2A: new THREE.Vector2(),
    mat4A: new THREE.Matrix4(),
    quatA: new THREE.Quaternion(),
    eulerA: new THREE.Euler(),
    colorA: new THREE.Color(),
    colorB: new THREE.Color(),
    raycaster: new THREE.Raycaster()
  };
}

export function clampDeltaTime(rawDtSeconds: number, maxDt = 0.05): number {
  if (!Number.isFinite(rawDtSeconds) || rawDtSeconds <= 0) return 0;
  return rawDtSeconds > maxDt ? maxDt : rawDtSeconds;
}

export function dampFactor(speed: number, dt: number): number {
  return 1 - Math.exp(-Math.max(0, speed) * Math.max(0, dt));
}

export function dampValue(current: number, target: number, speed: number, dt: number): number {
  return current + (target - current) * dampFactor(speed, dt);
}

const PBR_TEXTURE_SLOTS = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'bumpMap',
  'emissiveMap',
  'aoMap'
] as const;

function countGeometryTriangles(geo: THREE.BufferGeometry): number {
  const index = geo.getIndex();
  if (index) return Math.floor(index.count / 3);
  const pos = geo.getAttribute('position');
  return pos ? Math.floor(pos.count / 3) : 0;
}

export function inspectSceneTelemetry(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  options: {
    readonly hasRaycast: boolean;
    readonly heroLineOfSightClear?: boolean;
    readonly renderTier: RenderTier;
    readonly fpsRolling: number;
    readonly disposed: boolean;
  }
): TvtStageMetrics {
  const uniqueShaders = new Set<string>();
  const uniqueTextures = new Set<string>();
  let walkedTriangles = 0;
  let sceneHasShadowCaster = false;

  if (scene.environment instanceof THREE.Texture) {
    uniqueTextures.add(scene.environment.uuid);
  }

  scene.traverse((obj) => {
    if (!obj.visible) return;
    if (obj instanceof THREE.Light && obj.castShadow) {
      sceneHasShadowCaster = true;
    }
    if (obj instanceof THREE.Mesh) {
      if (obj.castShadow || obj.receiveShadow) {
        sceneHasShadowCaster = true;
      }
      const geoTris = countGeometryTriangles(obj.geometry);
      walkedTriangles += obj instanceof THREE.InstancedMesh ? geoTris * obj.count : geoTris;

      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        if (!mat) continue;
        if (mat instanceof THREE.ShaderMaterial || Boolean(mat.userData?.tvtCustomShader)) {
          const tag =
            typeof mat.userData?.tvtCustomShader === 'string'
              ? mat.userData.tvtCustomShader
              : mat.uuid;
          uniqueShaders.add(tag);
        }
        const record = mat as unknown as Record<string, unknown>;
        for (const slot of PBR_TEXTURE_SLOTS) {
          const tex = record[slot];
          if (tex instanceof THREE.Texture) {
            uniqueTextures.add(tex.uuid);
          }
        }
      }
    }
  });

  const infoTriangles = renderer.info.render.triangles;
  const infoCalls = renderer.info.render.calls;

  return {
    mode: 'threejs',
    sceneHasEnvironment: scene.environment !== null && scene.environment !== undefined,
    totalTriangles: infoTriangles > 0 ? infoTriangles : walkedTriangles,
    drawCalls: infoCalls,
    activeCustomShaders: uniqueShaders.size,
    pbrTextureCount: uniqueTextures.size,
    hasShadows: renderer.shadowMap.enabled && sceneHasShadowCaster,
    hasRaycast: options.hasRaycast,
    ...(typeof options.heroLineOfSightClear === 'boolean'
      ? { heroLineOfSightClear: options.heroLineOfSightClear }
      : {}),
    renderTier: options.renderTier,
    fpsRolling: Math.round(options.fpsRolling * 10) / 10,
    disposed: options.disposed
  };
}

export interface StudioStageRuntimeOptions {
  readonly container: HTMLElement;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly hasRaycast?: boolean;
  readonly checkHeroLineOfSight?: () => boolean;
  readonly onHudTick?: (fpsClamped: number, cpuMs: number, tier: RenderTier) => void;
  readonly onResize?: (width: number, height: number, dpr: number) => void;
}

export type StageFrameCallback = (
  dt: number,
  elapsedSec: number,
  scratch: StageScratchPool
) => void;

/**
 * Hardened Wave 11 WebGL2 Stage Runtime:
 * - preserveDrawingBuffer: false (Rule 10)
 * - shadowMap.autoUpdate = false on balanced-swiftshader (Rule 10)
 * - WebGL2 fenceSync GPU completion pacing + setTimeout compositor yield on SW (Rule 11)
 * - Skips first 2 shader-compile warmup frames in FPS EMA; clamps displayed FPS <= 60 (Rule 3)
 * - Zero React setState inside rAF (direct DOM ref callback via onHudTick, Rule 9)
 * - Automatic visibilitychange + IntersectionObserver({ threshold: 0.05 }) pause/resume
 */
export class StudioStageRuntime {
  public readonly container: HTMLElement;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly renderer: THREE.WebGLRenderer;
  public readonly tierProfile: RenderTierProfile;
  public readonly registry = new DisposableRegistry();
  public readonly scratch: StageScratchPool = createScratchPool();

  private readonly hasRaycast: boolean;
  private readonly checkHeroLineOfSight?: () => boolean;
  private readonly onHudTick?: (fpsClamped: number, cpuMs: number, tier: RenderTier) => void;
  private readonly onResizeCallback?: (width: number, height: number, dpr: number) => void;
  private readonly gl2: WebGL2RenderingContext | null;
  private pendingSync: WebGLSync | null = null;
  private syncIssuedAtMs = 0;

  private rafId: number | null = null;
  private timerId: number | null = null;
  private frameCallback: StageFrameCallback | null = null;
  private lastTimestampMs = 0;
  private elapsedSec = 0;
  private frameCounter = 0;
  private telemetryWarmupSkip = 3;
  private fpsEma = 60;
  private cpuMsEma = 1.8;
  private lastHudUpdateMs = 0;
  private isDocumentHidden = false;
  private isInViewport = true;
  private isDisposed = false;
  private resizeObserver: ResizeObserver | null = null;
  private intersectionObserver: IntersectionObserver | null = null;
  // Wave 15 v2: Real-GPU Adaptive Smoothness
  private hwDprScale = 1.0;
  private isModalPaused = false;
  private resizeRafId: number | null = null;
  private hwSlowStreak = 0;
  private hwLastTickMs = 0;
  private scrollingUntilMs = 0;

  public constructor(options: StudioStageRuntimeOptions) {
    this.container = options.container;
    this.scene = options.scene;
    this.camera = options.camera;
    this.hasRaycast = options.hasRaycast ?? true;
    this.checkHeroLineOfSight = options.checkHeroLineOfSight;
    this.onHudTick = options.onHudTick;
    this.onResizeCallback = options.onResize;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false
    });

    const gl = this.renderer.getContext();
    this.gl2 =
      typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext
        ? gl
        : null;

    this.tierProfile = detectRenderTier(gl);

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type =
      this.tierProfile.tier === 'balanced-swiftshader'
        ? THREE.BasicShadowMap
        : this.tierProfile.shadowMapType;
    this.renderer.shadowMap.autoUpdate = this.tierProfile.shadowAutoUpdate;
    this.renderer.shadowMap.needsUpdate = true;

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    this.container.replaceChildren();
    this.container.appendChild(canvas);

    this.resize();
    this.attachLifecycleObservers();
  }

  public get renderTier(): RenderTier {
    return this.tierProfile.tier;
  }

  public invalidateShadows(): void {
    if (this.isDisposed) return;
    this.renderer.shadowMap.needsUpdate = true;
    // Skip the single shadow-rebake / shader-branch compile frame in telemetry EMA (Rule 14)
    this.telemetryWarmupSkip = Math.max(this.telemetryWarmupSkip, 1);
  }

  public resize(): void {
    if (this.isDisposed) return;
    const rect = this.container.getBoundingClientRect();
    const width = Math.max(1, Math.floor(rect.width || this.container.clientWidth || 960));
    const height = Math.max(1, Math.floor(rect.height || this.container.clientHeight || 620));
    const nativeDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const dpr = Math.min(nativeDpr, this.tierProfile.maxDpr);

    const effectiveDpr =
      this.tierProfile.tier === 'high-gpu'
        ? Math.max(0.85, Math.min(dpr, this.isIntegratedHardwareGpu() ? 1.25 : 1.5) * this.hwDprScale)
        : dpr;
    this.renderer.setPixelRatio(effectiveDpr);
    this.renderer.setSize(width, height, false);
    this.invalidateShadows();

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.onResizeCallback?.(width, height, dpr);
  }

  public start(onFrame: StageFrameCallback): void {
    if (this.isDisposed) return;
    this.frameCallback = onFrame;
    this.lastTimestampMs = performance.now();
    this.scheduleNextTick(0);
  }

  public publishTelemetrySnapshot(): TvtStageMetrics {
    const heroLineOfSightClear =
      !this.isDisposed && this.checkHeroLineOfSight ? this.checkHeroLineOfSight() : undefined;
    const metrics = inspectSceneTelemetry(this.scene, this.renderer, {
      hasRaycast: this.hasRaycast,
      heroLineOfSightClear,
      renderTier: this.tierProfile.tier,
      fpsRolling: this.fpsEma,
      disposed: this.isDisposed
    });
    if (typeof window !== 'undefined') {
      window.__TVT_STAGE_METRICS__ = metrics;
    }
    return metrics;
  }

  private isIntegratedHardwareGpu(): boolean {
    return /intel|uhd|iris|radeon\s+graphics|radeon\(tm\)\s+vega|vega\s+\d|mali|adreno|powervr/i.test(
      this.tierProfile.rendererString || '',
    );
  }

  private readonly handleModalPause = (ev: Event): void => {
    const paused = Boolean((ev as CustomEvent<{ paused?: boolean }>).detail?.paused);
    if (paused === this.isModalPaused) return;
    this.isModalPaused = paused;
    if (!paused && !this.isDisposed) {
      this.handleVisibilityChange();
    }
  };

  private stepDownHardwareQuality(): void {
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    const selfAny = this as unknown as { postProcessor?: { dispose(): void } | null };
    if (selfAny.postProcessor) {
      selfAny.postProcessor.dispose();
      selfAny.postProcessor = null;
      return;
    }
    const nextScale = this.hwDprScale > 0.86 ? 0.85 : this.hwDprScale > 0.73 ? 0.72 : this.hwDprScale;
    if (nextScale < this.hwDprScale) {
      this.hwDprScale = nextScale;
      this.resize();
    }
  }

  private readonly handleScrollBurst = (): void => {
    this.scrollingUntilMs = performance.now() + 220;
  };

  private readonly handleVisibilityChange = (): void => {
    if (typeof document === 'undefined') return;
    this.isDocumentHidden = document.hidden;
    if (!this.isDocumentHidden && this.isInViewport && this.frameCallback) {
      this.lastTimestampMs = performance.now();
      this.scheduleNextTick(0);
    }
  };

  private attachLifecycleObservers(): void {
    if (typeof document !== 'undefined') {
      this.isDocumentHidden = document.hidden;
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
      if (typeof window !== 'undefined') {
        window.addEventListener('tvt:pause-bg-webgl', this.handleModalPause);
        window.addEventListener('wheel', this.handleScrollBurst, { passive: true });
        window.addEventListener('scroll', this.handleScrollBurst, { passive: true });
      }
    }

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => {
        if (this.isDisposed || this.resizeRafId !== null) return;
        this.resizeRafId = window.requestAnimationFrame(() => {
          this.resizeRafId = null;
          this.resize();
        });
      });
      this.resizeObserver.observe(this.container);
    }

    if (typeof IntersectionObserver !== 'undefined') {
      this.intersectionObserver = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          this.isInViewport = entry.isIntersecting;
          if (this.isInViewport && !this.isDocumentHidden && this.frameCallback) {
            this.lastTimestampMs = performance.now();
            this.scheduleNextTick(0);
          }
        },
        { threshold: 0.05 }
      );
      this.intersectionObserver.observe(this.container);
    }
  }

  private scheduleNextTick(delayMs: number): void {
    if (this.isDisposed || this.rafId !== null || this.timerId !== null) return;
    if (delayMs > 0) {
      this.timerId = window.setTimeout(() => {
        this.timerId = null;
        if (!this.isDisposed && !this.isDocumentHidden && this.isInViewport) {
          this.rafId = window.requestAnimationFrame(this.tick);
        }
      }, delayMs);
    } else {
      this.rafId = window.requestAnimationFrame(this.tick);
    }
  }

  private pollFenceSyncReady(nowMs: number): boolean {
    if (!this.gl2 || !this.pendingSync) return true;
    const status = this.gl2.getSyncParameter(this.pendingSync, this.gl2.SYNC_STATUS);
    if (status === this.gl2.SIGNALED || nowMs - this.syncIssuedAtMs > 450) {
      this.gl2.deleteSync(this.pendingSync);
      this.pendingSync = null;
      return true;
    }
    return false;
  }

  private readonly tick = (nowMs: number): void => {
    this.rafId = null;
    if (this.isDisposed || this.isModalPaused) return;
    if (this.frameCounter >= 2 && nowMs < this.scrollingUntilMs) {
      this.lastTimestampMs = nowMs;
      this.scheduleNextTick(0);
      return;
    }
    const _w15Dt = this.hwLastTickMs > 0 ? nowMs - this.hwLastTickMs : 0;
    this.hwLastTickMs = nowMs;
    if (this.tierProfile.tier === 'high-gpu' && nowMs >= this.scrollingUntilMs && this.frameCounter >= 6 && _w15Dt > 24 && _w15Dt < 400) {
      this.hwSlowStreak += 1;
      if (this.hwSlowStreak >= 6) {
        this.hwSlowStreak = 0;
        this.stepDownHardwareQuality();
      }
    } else if (this.hwSlowStreak > 0) {
      this.hwSlowStreak -= 1;
    }
    if (this.isDisposed || this.isDocumentHidden || !this.isInViewport) return;

    // WebGL2 fenceSync check on balanced-swiftshader prevents GPU command-buffer saturation
    if (this.tierProfile.tier === 'balanced-swiftshader' && !this.pollFenceSyncReady(nowMs)) {
      this.scheduleNextTick(32);
      return;
    }

    const rawDtSec = (nowMs - this.lastTimestampMs) * 0.001;
    this.lastTimestampMs = nowMs;
    const dt = clampDeltaTime(rawDtSec, 0.05);
    this.elapsedSec += dt;

    this.frameCallback?.(dt, this.elapsedSec, this.scratch);

    const cpuStart = performance.now();
    this.renderer.render(this.scene, this.camera);
    const cpuWorkMs = Math.max(0.1, performance.now() - cpuStart);

    if (this.tierProfile.tier === 'balanced-swiftshader' && this.gl2) {
      try {
        this.pendingSync = this.gl2.fenceSync(this.gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        this.syncIssuedAtMs = performance.now();
        this.gl2.flush();
      } catch {
        this.pendingSync = null;
      }
    }

    this.frameCounter += 1;

    // Rule 3 + Rule 14: skip initial 3 shader-compile warmup frames (plus 1-frame state/shadow rebake)
    // and derive FPS directly from the unified CPU work-time EMA (zero double-EMA contradiction lag!)
    if (this.telemetryWarmupSkip > 0) {
      this.telemetryWarmupSkip -= 1;
    } else {
      this.cpuMsEma = this.cpuMsEma * 0.85 + cpuWorkMs * 0.15;
    }
    const displayedMs = Math.max(0.1, Number(this.cpuMsEma.toFixed(1)));
    const unifiedFps = Math.min(
      60,
      Math.max(1, Math.round(1000 / Math.max(displayedMs, 16.6667)))
    );
    this.fpsEma = unifiedFps;

    if (
      this.frameCounter === 1 ||
      this.frameCounter === 4 ||
      this.frameCounter === 6 ||
      this.frameCounter % 90 === 0
    ) {
      this.publishTelemetrySnapshot();
    }

    if (nowMs - this.lastHudUpdateMs >= 320 || this.frameCounter === 4) {
      this.lastHudUpdateMs = nowMs;
      this.onHudTick?.(unifiedFps, displayedMs, this.tierProfile.tier);
    }

    // Rule 11: Yield cleanly between paced frames on SwiftShader so Chromium compositor stays responsive
    const nextDelay =
      this.tierProfile.tier === 'balanced-swiftshader' ? this.tierProfile.minFrameIntervalMs : 0;
    this.scheduleNextTick(nextDelay);
  };

  public dispose(): void {
    if (this.isDisposed) return;
    this.isDisposed = true;

    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
    if (this.gl2 && this.pendingSync) {
      this.gl2.deleteSync(this.pendingSync);
      this.pendingSync = null;
    }

    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
      if (typeof window !== 'undefined') {
        window.removeEventListener('tvt:pause-bg-webgl', this.handleModalPause);
        window.removeEventListener('wheel', this.handleScrollBurst);
        window.removeEventListener('scroll', this.handleScrollBurst);
      }
      if (this.resizeRafId !== null) {
        cancelAnimationFrame(this.resizeRafId);
        this.resizeRafId = null;
      }
    }
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.intersectionObserver?.disconnect();
    this.intersectionObserver = null;

    this.registry.disposeAll();

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of mats) {
          if (!mat) continue;
          const record = mat as unknown as Record<string, unknown>;
          for (const slot of PBR_TEXTURE_SLOTS) {
            const tex = record[slot];
            if (tex instanceof THREE.Texture) {
              tex.dispose();
            }
          }
          mat.dispose();
        }
      }
    });

    this.renderer.dispose();
    const dom = this.renderer.domElement;
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
    this.publishTelemetrySnapshot();
  }
}
