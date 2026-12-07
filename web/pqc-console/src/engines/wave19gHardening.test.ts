import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import {
  canEnableLazyPostProcessing,
  detectRenderTier
} from '../graphics/studioStageRuntime';
import { computeVaultColonnadeCutaway } from '../graphics/vaultOrreryScene';
import {
  AudioContextLike,
  createPqcAudioFoley
} from './pqcAudioFoley';
import {
  PQC_GUIDED_TOUR_STOPS,
  advanceGuidedTourState,
  cancelGuidedTour,
  createIdleGuidedTourState,
  evaluateGuidedTourPoseInto,
  getGuidedTourStop,
  jumpToGuidedTourStop,
  shortestAngleDelta,
  smootherstepC2,
  startGuidedTour
} from './pqcGuidedTour';

function createMockGl(rendererStr: string, vendorStr = 'MockVendor'): WebGLRenderingContext {
  const debugExt = {
    UNMASKED_RENDERER_WEBGL: 0x9246,
    UNMASKED_VENDOR_WEBGL: 0x9245
  };
  return {
    RENDERER: 0x1f01,
    VENDOR: 0x1f00,
    getExtension: (name: string) => (name === 'WEBGL_debug_renderer_info' ? debugExt : null),
    getParameter: (param: number) => {
      if (param === debugExt.UNMASKED_RENDERER_WEBGL || param === 0x1f01) return rendererStr;
      if (param === debugExt.UNMASKED_VENDOR_WEBGL || param === 0x1f00) return vendorStr;
      return '';
    }
  } as unknown as WebGLRenderingContext;
}

function createMockAudioContext() {
  let state: AudioContextState = 'running';
  const oscCalls = { created: 0, started: 0, stopped: 0 };
  const suspendSpy = vi.fn(() => {
    state = 'suspended';
    return Promise.resolve();
  });
  const resumeSpy = vi.fn(() => {
    state = 'running';
    return Promise.resolve();
  });
  const closeSpy = vi.fn(() => {
    state = 'closed';
    return Promise.resolve();
  });

  const makeParam = () => ({
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    setTargetAtTime: vi.fn(),
    cancelScheduledValues: vi.fn()
  });

  const ctx: AudioContextLike = {
    get state() {
      return state;
    },
    currentTime: 1.0,
    destination: {} as AudioNode,
    createOscillator: () => {
      oscCalls.created += 1;
      return {
        type: 'sine',
        frequency: makeParam(),
        connect: vi.fn(),
        disconnect: vi.fn(),
        start: vi.fn(() => {
          oscCalls.started += 1;
        }),
        stop: vi.fn(() => {
          oscCalls.stopped += 1;
        })
      } as unknown as OscillatorNode;
    },
    createGain: () =>
      ({
        gain: makeParam(),
        connect: vi.fn(),
        disconnect: vi.fn()
      }) as unknown as GainNode,
    createBiquadFilter: () =>
      ({
        type: 'lowpass',
        frequency: makeParam(),
        Q: makeParam(),
        connect: vi.fn(),
        disconnect: vi.fn()
      }) as unknown as BiquadFilterNode,
    resume: resumeSpy,
    suspend: suspendSpy,
    close: closeSpy
  };

  return { ctx, oscCalls, suspendSpy, resumeSpy, closeSpy };
}

describe('Wave 19G Zero-Lag Hardening, Guided Tour & Procedural Web Audio Foley', () => {
  it('enforces lean T=0 Vite bundle hygiene & modulePreload exclusion rules', () => {
    const viteCfg = readFileSync(resolve(process.cwd(), 'vite.config.ts'), 'utf-8');
    expect(viteCfg).toContain('modulePreload');
    expect(viteCfg).toContain('resolveDependencies');
    expect(viteCfg).toContain('ProjectDocsDrawer');
    expect(viteCfg).toContain('workbench-deep');
    expect(viteCfg).toContain('postprocessing');
    expect(viteCfg).toContain('three-postprocessing');
    expect(viteCfg).toContain("vite/preload-helper");
    expect(viteCfg).toContain("'core-shell'");
    expect(viteCfg).toContain("'vendor-react'");
  });

  it('clamps shadow maps <= 1024 on discrete GPU and 512 BasicShadowMap on SwiftShader, bypassing postprocessing on SW/iGPU', () => {
    const swProfile = detectRenderTier(createMockGl('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device))'));
    expect(swProfile.tier).toBe('balanced-swiftshader');
    expect(swProfile.shadowMapSize).toBe(512);
    expect(swProfile.shadowMapType).toBe(THREE.BasicShadowMap);
    expect(swProfile.shadowAutoUpdate).toBe(false);
    expect(canEnableLazyPostProcessing(swProfile)).toBe(false);

    const nullProfile = detectRenderTier(null);
    expect(nullProfile.tier).toBe('balanced-swiftshader');
    expect(nullProfile.shadowMapSize).toBe(512);
    expect(nullProfile.shadowMapType).toBe(THREE.BasicShadowMap);

    const igpuProfile = detectRenderTier(createMockGl('ANGLE (Intel, Intel(R) Iris(R) Xe Graphics Direct3D11)'));
    expect(igpuProfile.tier).toBe('high-gpu');
    expect(igpuProfile.isIntegratedGpu).toBe(true);
    expect(igpuProfile.shadowMapSize).toBe(512);
    expect(igpuProfile.shadowAutoUpdate).toBe(false);
    expect(canEnableLazyPostProcessing(igpuProfile)).toBe(false);

    const dgpuProfile = detectRenderTier(createMockGl('ANGLE (NVIDIA, NVIDIA GeForce RTX 4080 Direct3D11)'));
    expect(dgpuProfile.tier).toBe('high-gpu');
    expect(dgpuProfile.isIntegratedGpu).toBe(false);
    expect(dgpuProfile.shadowMapSize).toBeLessThanOrEqual(1024);
    expect(dgpuProfile.shadowMapSize).toBe(1024);
    expect(canEnableLazyPostProcessing(dgpuProfile)).toBe(true);

    // Verify ZERO static EffectComposer/UnrealBloomPass/OutputPass/PointLight/backdrop-filter
    const runtimeSrc = readFileSync(resolve(process.cwd(), 'src/graphics/studioStageRuntime.ts'), 'utf-8');
    const sceneSrc = readFileSync(resolve(process.cwd(), 'src/graphics/vaultOrreryScene.ts'), 'utf-8');
    const cssSrc = readFileSync(resolve(process.cwd(), 'src/styles/theme.css'), 'utf-8');

    expect(runtimeSrc).not.toContain('shadowMapSize: 2048');
    expect(runtimeSrc).toContain('THREE.BasicShadowMap');
    expect(sceneSrc).not.toContain('EffectComposer');
    expect(sceneSrc).not.toContain('UnrealBloomPass');
    expect(sceneSrc).not.toContain('OutputPass');
    expect(sceneSrc).not.toContain('new THREE.PointLight');
    expect(cssSrc).not.toContain('backdrop-filter');
  });

  it('wraps heavy React cryptographic/lattice/slider/preset updates in useDeferredValue & startTransition', () => {
    const appSrc = readFileSync(resolve(process.cwd(), 'src/App.tsx'), 'utf-8');
    const deepSrc = readFileSync(resolve(process.cwd(), 'src/components/WorkbenchDeepSuite.tsx'), 'utf-8');
    const nttSrc = readFileSync(resolve(process.cwd(), 'src/components/NttLatticeLabPanel.tsx'), 'utf-8');
    const chartSrc = readFileSync(resolve(process.cwd(), 'src/components/HandshakeMoscaChart.tsx'), 'utf-8');
    const quicSrc = readFileSync(resolve(process.cwd(), 'src/components/QuicTransportBenchPanel.tsx'), 'utf-8');
    const cnsaSrc = readFileSync(resolve(process.cwd(), 'src/components/WorkbenchTabCnsaKms.tsx'), 'utf-8');

    for (const src of [appSrc, deepSrc, nttSrc, chartSrc, quicSrc, cnsaSrc]) {
      expect(src).toContain('useDeferredValue');
    }
    for (const src of [appSrc, deepSrc, nttSrc, cnsaSrc]) {
      expect(src).toContain('startTransition');
    }
  });

  it('validates 4-Stop Guided Cinematic Camera Tour C2 smoothstep math, spherical wraparound, & transitions', () => {
    expect(PQC_GUIDED_TOUR_STOPS).toHaveLength(4);
    expect(PQC_GUIDED_TOUR_STOPS[0].id).toBe('HSM_ROBOTIC_TERMINAL');
    expect(PQC_GUIDED_TOUR_STOPS[0].title.EN).toContain('Titanium HSM');
    expect(PQC_GUIDED_TOUR_STOPS[0].title.EN).toContain('FIPS-203');
    const emojiRe = /\p{Extended_Pictographic}/u;
    for (const stop of PQC_GUIDED_TOUR_STOPS) {
      expect(stop.title.EN.length).toBeGreaterThan(5);
      expect(stop.title.VI.length).toBeGreaterThan(5);
      expect(stop.title.EN.toLowerCase()).not.toContain('cryptographer');
      expect(stop.caption.EN.toLowerCase()).not.toContain('cryptographer');
      expect(stop.title.VI.toLowerCase()).not.toContain('chuyên gia');
      expect(stop.caption.VI.toLowerCase()).not.toContain('chuyên gia');
      expect(stop.glideSec).toBeGreaterThan(0);
      expect(stop.dwellSec).toBeGreaterThan(0);
      expect(emojiRe.test(stop.title.EN)).toBe(false);
      expect(emojiRe.test(stop.title.VI)).toBe(false);
      expect(emojiRe.test(stop.caption.EN)).toBe(false);
      expect(emojiRe.test(stop.caption.VI)).toBe(false);
    }

    // C2 smootherstep boundary values & zero boundary slope/curvature
    expect(smootherstepC2(-0.5)).toBe(0);
    expect(smootherstepC2(0)).toBe(0);
    expect(smootherstepC2(0.5)).toBeCloseTo(0.5, 6);
    expect(smootherstepC2(1)).toBe(1);
    expect(smootherstepC2(1.5)).toBe(1);
    const eps = 1e-4;
    expect(smootherstepC2(eps) / eps).toBeLessThan(1e-6);
    expect((1 - smootherstepC2(1 - eps)) / eps).toBeLessThan(1e-6);

    // Shortest spherical azimuth delta across +/-PI seam
    expect(shortestAngleDelta(Math.PI - 0.1, -Math.PI + 0.1)).toBeCloseTo(0.2, 5);
    expect(shortestAngleDelta(-Math.PI + 0.1, Math.PI - 0.1)).toBeCloseTo(-0.2, 5);

    // State lifecycle: idle -> start -> glide -> dwell -> next stop -> jump -> cancel
    const idle = createIdleGuidedTourState();
    expect(idle.active).toBe(false);

    const originPos = { x: 6.95, y: 5.0, z: 8.65 };
    const originLook = { x: -0.35, y: 2.38, z: 0.25 };
    let st = startGuidedTour(originPos, originLook, 0);
    expect(st.active).toBe(true);
    expect(st.stopIndex).toBe(0);
    expect(st.segmentMode).toBe('GLIDE');

    const outPos = { x: 0, y: 0, z: 0 };
    const outLook = { x: 0, y: 0, z: 0 };
    evaluateGuidedTourPoseInto(st, outPos, outLook, false);
    expect(outPos.x).toBeCloseTo(originPos.x, 3);
    expect(outPos.y).toBeCloseTo(originPos.y, 3);
    expect(outPos.z).toBeCloseTo(originPos.z, 3);

    // Paused never advances
    const pausedRes = advanceGuidedTourState(st, 0.2, true);
    expect(pausedRes.state).toBe(st);

    // Advance past glide into DWELL
    for (let i = 0; i < 10; i += 1) {
      st = advanceGuidedTourState(st, 0.2, false).state;
    }
    expect(st.segmentMode).toBe('DWELL');
    evaluateGuidedTourPoseInto(st, outPos, outLook, true);
    const stop0 = getGuidedTourStop(0);
    expect(outPos.x).toBeCloseTo(stop0.position.x, 2);
    expect(outPos.y).toBeCloseTo(stop0.position.y, 2);
    expect(outPos.z).toBeCloseTo(stop0.position.z, 2);

    // Advance past dwell into Stop 02
    let changed = false;
    for (let i = 0; i < 40; i += 1) {
      const res = advanceGuidedTourState(st, 0.2, false);
      st = res.state;
      if (res.stopChanged) {
        changed = true;
        break;
      }
    }
    expect(changed).toBe(true);
    expect(st.stopIndex).toBe(1);
    expect(st.segmentMode).toBe('GLIDE');

    // Direct jump to Stop 03 + graceful cancel
    const jumped = jumpToGuidedTourStop(st, 2, outPos, outLook);
    expect(jumped.active).toBe(true);
    expect(jumped.stopIndex).toBe(2);
    const cancelled = cancelGuidedTour(jumped);
    expect(cancelled.active).toBe(false);
  });

  it('enforces opt-in Web Audio foley: zero AudioContext until click, safe no-op fallback, pause/docs auto-silence & clean dispose', () => {
    // 1. Safe no-op fallback when AudioContext is unavailable
    const noAudio = createPqcAudioFoley({
      createAudioContext: () => null,
      attachWindowListeners: false
    });
    expect(noAudio.isEnabled()).toBe(false);
    expect(noAudio.getState().contextCreated).toBe(false);
    expect(noAudio.toggle()).toBe(false);
    expect(() => noAudio.triggerKeyEncapsSequence(true)).not.toThrow();
    expect(() => noAudio.triggerPhaseTransition('VAULT_SEALED', true)).not.toThrow();
    expect(() => noAudio.triggerTourStopCue(1)).not.toThrow();
    expect(() => noAudio.dispose()).not.toThrow();

    // 2. Deterministic mock AudioContext lifecycle
    const mock = createMockAudioContext();
    const factory = vi.fn(() => mock.ctx);
    const foley = createPqcAudioFoley({
      createAudioContext: factory,
      attachWindowListeners: false
    });

    // Zero AudioContext created before explicit user opt-in!
    expect(factory).not.toHaveBeenCalled();
    expect(foley.getState().enabled).toBe(false);
    expect(foley.getState().contextCreated).toBe(false);

    // Enabling creates AudioContext + ambient bed + initial ML-KEM key-encaps sequence
    expect(foley.setEnabled(true)).toBe(true);
    expect(factory).toHaveBeenCalledTimes(1);
    expect(foley.getState().enabled).toBe(true);
    expect(foley.getState().contextCreated).toBe(true);
    expect(foley.getState().suspended).toBe(false);
    const createdAfterEnable = mock.oscCalls.created;
    expect(createdAfterEnable).toBeGreaterThanOrEqual(4);

    // Trigger all 4 ceremony phase cues + tour cue
    foley.triggerPhaseTransition('HSM_KEYGEN', true);
    foley.triggerPhaseTransition('QUANTUM_ATTACK', true);
    foley.triggerPhaseTransition('QUANTUM_ATTACK', false);
    foley.triggerPhaseTransition('ML_DSA_SIGN', true);
    foley.triggerPhaseTransition('VAULT_SEALED', true);
    foley.triggerTourStopCue(2);
    expect(mock.oscCalls.created).toBeGreaterThan(createdAfterEnable);

    // Auto-silence immediately when Docs drawer or tvt:pause-bg-webgl pauses audio
    foley.setPaused('docs', true);
    expect(foley.getState().suspended).toBe(true);
    expect(mock.suspendSpy).toHaveBeenCalledTimes(1);

    // While paused, phase triggers do NOT spawn new oscillators
    const countWhilePaused = mock.oscCalls.created;
    foley.triggerPhaseTransition('VAULT_SEALED', true);
    expect(mock.oscCalls.created).toBe(countWhilePaused);

    // Multi-source pause stays silent until ALL pause sources clear
    foley.setPaused('webgl-event', true);
    foley.setPaused('docs', false);
    expect(foley.getState().suspended).toBe(true);
    foley.setPaused('webgl-event', false);
    expect(foley.getState().suspended).toBe(false);
    expect(mock.resumeSpy).toHaveBeenCalledTimes(1);

    // Dispose stops oscillators and closes AudioContext cleanly
    foley.dispose();
    expect(foley.getState().disposed).toBe(true);
    expect(foley.getState().enabled).toBe(false);
    expect(mock.closeSpy).toHaveBeenCalledTimes(1);
    expect(mock.oscCalls.stopped).toBeGreaterThanOrEqual(4);
  });

  it('guarantees zero colonnade wall or emitter occlusion across 360 deg orbit & top-down gimbal views', () => {
    // Default HERO view keeps all 3 colonnade wings & overhead emitter visible
    const hero = computeVaultColonnadeCutaway(6.95, 5.0, 8.65, false);
    expect(hero).toEqual({
      showWestWing: true,
      showNorthWing: true,
      showEastWing: true,
      showOverheadEmitter: true
    });

    // Orbiting behind rear North colonnade (z = -10.5) hides all obstructing rear wings cleanly
    const rear = computeVaultColonnadeCutaway(0, 4.8, -10.5, false);
    expect(rear.showNorthWing).toBe(false);
    expect(rear.showWestWing).toBe(false);
    expect(rear.showEastWing).toBe(false);

    // Orbiting to East flank hides East wing while keeping West backdrop solid
    const eastFlank = computeVaultColonnadeCutaway(9.8, 4.5, -2.5, false);
    expect(eastFlank.showEastWing).toBe(false);
    expect(eastFlank.showWestWing).toBe(true);

    // Orbiting to West flank hides West wing while keeping East backdrop solid
    const westFlank = computeVaultColonnadeCutaway(-9.8, 4.5, -2.5, false);
    expect(westFlank.showWestWing).toBe(false);
    expect(westFlank.showEastWing).toBe(true);

    // Top Gimbal overhead hides emitter when Shor is idle, keeps emitter when Shor beam is firing
    const topIdle = computeVaultColonnadeCutaway(0.05, 10.6, 2.4, false);
    expect(topIdle.showOverheadEmitter).toBe(false);
    expect(topIdle.showNorthWing).toBe(true);

    const topShor = computeVaultColonnadeCutaway(0.05, 10.6, 2.4, true);
    expect(topShor.showOverheadEmitter).toBe(true);
  });
});
