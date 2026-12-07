import type { VaultCeremonyPhaseId } from './vaultActivityDirector';

export type AudioFoleyPauseSource = 'stage' | 'docs' | 'webgl-event' | 'visibility';

export interface PqcAudioFoleyState {
  readonly enabled: boolean;
  readonly suspended: boolean;
  readonly contextCreated: boolean;
  readonly supported: boolean;
  readonly disposed: boolean;
  readonly activePauseSources: readonly AudioFoleyPauseSource[];
}

export interface AudioContextLike {
  readonly state: AudioContextState | string;
  readonly currentTime: number;
  readonly destination: AudioNode;
  createOscillator(): OscillatorNode;
  createGain(): GainNode;
  createBiquadFilter(): BiquadFilterNode;
  resume(): Promise<void> | void;
  suspend(): Promise<void> | void;
  close(): Promise<void> | void;
}

export interface PqcAudioFoleyOptions {
  readonly createAudioContext?: () => AudioContextLike | null;
  readonly attachWindowListeners?: boolean;
}

export interface PqcAudioFoleyController {
  isEnabled(): boolean;
  getState(): PqcAudioFoleyState;
  setEnabled(nextEnabled: boolean): boolean;
  toggle(): boolean;
  setPaused(source: AudioFoleyPauseSource, paused: boolean): void;
  triggerKeyEncapsSequence(isQuantumSafe: boolean): void;
  triggerPhaseTransition(phaseId: VaultCeremonyPhaseId, isQuantumSafe: boolean): void;
  triggerTourStopCue(stopIndex: number): void;
  dispose(): void;
}

function defaultCreateAudioContext(): AudioContextLike | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    AudioContext?: new () => AudioContextLike;
    webkitAudioContext?: new () => AudioContextLike;
  };
  const Ctor = win.AudioContext ?? win.webkitAudioContext;
  if (typeof Ctor !== 'function') return null;
  try {
    return new Ctor();
  } catch {
    return null;
  }
}

function isAudioApiAvailable(customFactory?: () => AudioContextLike | null): boolean {
  if (customFactory) return true;
  if (typeof window === 'undefined') return false;
  const win = window as unknown as {
    AudioContext?: unknown;
    webkitAudioContext?: unknown;
  };
  return typeof win.AudioContext === 'function' || typeof win.webkitAudioContext === 'function';
}

const TOUR_PENTATONIC_HZ = [528, 660, 792, 1056] as const;

/**
 * Procedural Web Audio Post-Quantum Vault Foley Engine ($0, zero external assets, CSP-safe):
 * - Strictly opt-in & muted by default; creates ZERO AudioContext until explicit user click.
 * - Synthesizes cryogenic HSM lattice harmonic bed, horological ML-KEM-768/1024 key-encapsulation
 *   tick cascades, Shor deflection cues, and FIPS-203/204 quantum-resistant signature lock chords.
 * - Immediately silences on tvt:pause-bg-webgl, document.hidden, Docs drawer, stage pause, or dispose().
 */
export function createPqcAudioFoley(
  options: PqcAudioFoleyOptions = {}
): PqcAudioFoleyController {
  const ctxFactory = options.createAudioContext ?? defaultCreateAudioContext;
  const attachListeners = options.attachWindowListeners ?? true;
  const supported = isAudioApiAvailable(options.createAudioContext);

  let enabled = false;
  let disposed = false;
  let ctx: AudioContextLike | null = null;
  let masterGain: GainNode | null = null;
  let bedFilter: BiquadFilterNode | null = null;
  let bedGain: GainNode | null = null;
  let bedOscA: OscillatorNode | null = null;
  let bedOscB: OscillatorNode | null = null;
  let bedOscShimmer: OscillatorNode | null = null;
  let bedLfo: OscillatorNode | null = null;
  let bedLfoGain: GainNode | null = null;

  const pauseSources = new Set<AudioFoleyPauseSource>();

  const isAudible = (): boolean => !disposed && enabled && pauseSources.size === 0;

  const applyGainState = (): void => {
    if (!ctx || !masterGain || disposed) return;
    const now = ctx.currentTime;
    const active = isAudible();
    try {
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setTargetAtTime(active ? 0.85 : 0.0001, now, active ? 0.045 : 0.02);
      if (active) {
        if (ctx.state === 'suspended') {
          void Promise.resolve(ctx.resume()).catch(() => {});
        }
      } else if (ctx.state === 'running') {
        void Promise.resolve(ctx.suspend()).catch(() => {});
      }
    } catch {
      // Defensive silent fallback for mock/closed contexts
    }
  };

  const ensureContextAndBed = (): boolean => {
    if (disposed) return false;
    if (ctx && masterGain) return true;

    const created = ctxFactory();
    if (!created) return false;

    try {
      ctx = created;
      masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      masterGain.connect(ctx.destination);

      // Subtle cryogenic HSM + crystalline lattice harmonic resonance bed
      bedFilter = ctx.createBiquadFilter();
      bedFilter.type = 'lowpass';
      bedFilter.frequency.setValueAtTime(640, ctx.currentTime);
      bedFilter.Q.setValueAtTime(1.6, ctx.currentTime);

      bedGain = ctx.createGain();
      bedGain.gain.setValueAtTime(0.032, ctx.currentTime);

      bedOscA = ctx.createOscillator();
      bedOscA.type = 'sine';
      bedOscA.frequency.setValueAtTime(110, ctx.currentTime); // A2 cryogenic chamber fundamental

      bedOscB = ctx.createOscillator();
      bedOscB.type = 'triangle';
      bedOscB.frequency.setValueAtTime(165, ctx.currentTime); // E3 pure fifth

      bedOscShimmer = ctx.createOscillator();
      bedOscShimmer.type = 'sine';
      bedOscShimmer.frequency.setValueAtTime(495, ctx.currentTime); // B4 crystalline lattice overtone

      const shimmerGain = ctx.createGain();
      shimmerGain.gain.setValueAtTime(0.18, ctx.currentTime);

      bedLfo = ctx.createOscillator();
      bedLfo.type = 'sine';
      bedLfo.frequency.setValueAtTime(0.18, ctx.currentTime);

      bedLfoGain = ctx.createGain();
      bedLfoGain.gain.setValueAtTime(0.009, ctx.currentTime);

      bedOscA.connect(bedFilter);
      bedOscB.connect(bedFilter);
      bedOscShimmer.connect(shimmerGain);
      shimmerGain.connect(bedFilter);
      bedFilter.connect(bedGain);
      bedGain.connect(masterGain);

      bedLfo.connect(bedLfoGain);
      bedLfoGain.connect(bedGain.gain);

      bedOscA.start(ctx.currentTime);
      bedOscB.start(ctx.currentTime);
      bedOscShimmer.start(ctx.currentTime);
      bedLfo.start(ctx.currentTime);

      return true;
    } catch {
      ctx = null;
      masterGain = null;
      return false;
    }
  };

  const scheduleTone = (params: {
    readonly freqStart: number;
    readonly freqEnd?: number;
    readonly delaySec?: number;
    readonly durationSec: number;
    readonly peakGain: number;
    readonly type?: OscillatorType;
    readonly filterFreq?: number;
  }): void => {
    if (!isAudible() || !ctx || !masterGain) return;
    try {
      const t0 = ctx.currentTime + (params.delaySec ?? 0);
      const tEnd = t0 + Math.max(0.03, params.durationSec);

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = params.type ?? 'sine';
      osc.frequency.setValueAtTime(params.freqStart, t0);
      if (params.freqEnd !== undefined && params.freqEnd !== params.freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, params.freqEnd), tEnd);
      }

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(params.peakGain, t0 + Math.min(0.014, params.durationSec * 0.2));
      gain.gain.exponentialRampToValueAtTime(0.0001, tEnd);

      if (params.filterFreq) {
        const flt = ctx.createBiquadFilter();
        flt.type = 'bandpass';
        flt.frequency.setValueAtTime(params.filterFreq, t0);
        flt.Q.setValueAtTime(3.2, t0);
        osc.connect(flt);
        flt.connect(gain);
      } else {
        osc.connect(gain);
      }

      gain.connect(masterGain);
      osc.start(t0);
      osc.stop(tEnd + 0.02);
    } catch {
      // Safe no-op on transient audio node errors
    }
  };

  const triggerKeyEncapsSequence = (isQuantumSafe: boolean): void => {
    if (!isAudible() || !ctx) return;
    const baseTicks = isQuantumSafe ? [1320, 1760, 2200, 2640] : [660, 740, 587, 523];
    for (let i = 0; i < baseTicks.length; i += 1) {
      scheduleTone({
        freqStart: baseTicks[i],
        freqEnd: baseTicks[i] * 1.015,
        delaySec: i * 0.055,
        durationSec: 0.075,
        peakGain: 0.042,
        type: 'triangle',
        filterFreq: baseTicks[i]
      });
    }
  };

  const triggerPhaseTransition = (phaseId: VaultCeremonyPhaseId, isQuantumSafe: boolean): void => {
    if (!isAudible() || !ctx) return;

    if (phaseId === 'HSM_KEYGEN') {
      // Crisp titanium hardware token detent + ML-KEM lattice tick cascade
      scheduleTone({
        freqStart: 420,
        freqEnd: 880,
        delaySec: 0,
        durationSec: 0.06,
        peakGain: 0.05,
        type: 'triangle'
      });
      triggerKeyEncapsSequence(isQuantumSafe);
      return;
    }

    if (phaseId === 'QUANTUM_ATTACK') {
      // Sub-harmonic QFT interference sweep + emerald shield deflection shimmer (or muted alert)
      scheduleTone({
        freqStart: 320,
        freqEnd: 155,
        delaySec: 0,
        durationSec: 0.34,
        peakGain: 0.055,
        type: 'sawtooth',
        filterFreq: 420
      });
      if (isQuantumSafe) {
        scheduleTone({
          freqStart: 1480,
          freqEnd: 1760,
          delaySec: 0.14,
          durationSec: 0.42,
          peakGain: 0.045,
          type: 'sine'
        });
        scheduleTone({
          freqStart: 2220,
          freqEnd: 2640,
          delaySec: 0.18,
          durationSec: 0.38,
          peakGain: 0.026,
          type: 'sine'
        });
      } else {
        scheduleTone({
          freqStart: 160,
          freqEnd: 110,
          delaySec: 0.12,
          durationSec: 0.45,
          peakGain: 0.06,
          type: 'triangle'
        });
      }
      return;
    }

    if (phaseId === 'ML_DSA_SIGN') {
      // Crisp FIPS-204 ML-DSA-87 verification lock arpeggio
      const notes = [660, 990, 1320];
      notes.forEach((hz, idx) => {
        scheduleTone({
          freqStart: hz,
          delaySec: idx * 0.075,
          durationSec: 0.28,
          peakGain: 0.042,
          type: 'sine'
        });
      });
      return;
    }

    // VAULT_SEALED — Shimmering quantum-resistant signature lock major-9th chord
    const chord = [523.25, 783.99, 1174.66, 1318.51]; // C5, G5, D6, E6
    chord.forEach((hz, idx) => {
      scheduleTone({
        freqStart: hz,
        freqEnd: hz * 1.003,
        delaySec: idx * 0.04,
        durationSec: 1.15,
        peakGain: 0.032 - idx * 0.004,
        type: 'sine'
      });
    });
  };

  const triggerTourStopCue = (stopIndex: number): void => {
    if (!isAudible() || !ctx) return;
    const hz = TOUR_PENTATONIC_HZ[((stopIndex % TOUR_PENTATONIC_HZ.length) + TOUR_PENTATONIC_HZ.length) % TOUR_PENTATONIC_HZ.length];
    scheduleTone({
      freqStart: hz,
      delaySec: 0,
      durationSec: 0.36,
      peakGain: 0.036,
      type: 'sine'
    });
    scheduleTone({
      freqStart: hz * 1.5,
      delaySec: 0.045,
      durationSec: 0.26,
      peakGain: 0.018,
      type: 'sine'
    });
  };

  const setPaused = (source: AudioFoleyPauseSource, paused: boolean): void => {
    if (disposed) return;
    const prevSize = pauseSources.size;
    if (paused) {
      pauseSources.add(source);
    } else {
      pauseSources.delete(source);
    }
    if (pauseSources.size !== prevSize) {
      applyGainState();
    }
  };

  const handleVisibilityChange = (): void => {
    if (typeof document === 'undefined') return;
    setPaused('visibility', document.hidden);
  };

  const handlePauseBgWebgl = (ev: Event): void => {
    const paused = Boolean((ev as CustomEvent<{ paused?: boolean }>).detail?.paused);
    setPaused('webgl-event', paused);
  };

  if (attachListeners && typeof document !== 'undefined') {
    if (document.hidden) {
      pauseSources.add('visibility');
    }
    document.addEventListener('visibilitychange', handleVisibilityChange);
  }
  if (attachListeners && typeof window !== 'undefined') {
    window.addEventListener('tvt:pause-bg-webgl', handlePauseBgWebgl);
  }

  const setEnabled = (nextEnabled: boolean): boolean => {
    if (disposed) return false;
    if (!nextEnabled) {
      enabled = false;
      applyGainState();
      return false;
    }

    if (!ensureContextAndBed()) {
      enabled = false;
      return false;
    }

    enabled = true;
    applyGainState();
    if (isAudible()) {
      triggerKeyEncapsSequence(true);
    }
    return true;
  };

  const toggle = (): boolean => setEnabled(!enabled);

  const getState = (): PqcAudioFoleyState => ({
    enabled,
    suspended: !isAudible(),
    contextCreated: ctx !== null,
    supported,
    disposed,
    activePauseSources: Array.from(pauseSources)
  });

  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    enabled = false;
    pauseSources.clear();

    if (attachListeners && typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    }
    if (attachListeners && typeof window !== 'undefined') {
      window.removeEventListener('tvt:pause-bg-webgl', handlePauseBgWebgl);
    }

    for (const osc of [bedOscA, bedOscB, bedOscShimmer, bedLfo]) {
      if (osc) {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
          // Ignore already stopped oscillators
        }
      }
    }
    for (const node of [bedLfoGain, bedFilter, bedGain, masterGain]) {
      if (node) {
        try {
          node.disconnect();
        } catch {
          // Ignore disconnect errors
        }
      }
    }

    bedOscA = null;
    bedOscB = null;
    bedOscShimmer = null;
    bedLfo = null;
    bedLfoGain = null;
    bedFilter = null;
    bedGain = null;
    masterGain = null;

    if (ctx) {
      const closing = ctx;
      ctx = null;
      try {
        void Promise.resolve(closing.close()).catch(() => {});
      } catch {
        // Ignore close errors
      }
    }
  };

  return {
    isEnabled: () => enabled,
    getState,
    setEnabled,
    toggle,
    setPaused,
    triggerKeyEncapsSequence,
    triggerPhaseTransition,
    triggerTourStopCue,
    dispose
  };
}
