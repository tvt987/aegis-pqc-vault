import React, { useEffect, useRef } from 'react';
import {
  HoverCalloutDisplay,
  VaultCameraPreset,
  VaultOrreryController,
  VaultPickTargetId,
  VaultSceneState,
  mountVaultOrreryScene
} from '../graphics/vaultOrreryScene';
import { VaultLightingMode } from '../graphics/proceduralPmrem';
import {
  VAULT_CEREMONY_PHASES,
  VaultCeremonyPhaseId,
  getVaultCeremonyPhaseSpec
} from '../engines/vaultActivityDirector';
import {
  GuidedTourStopId,
  PQC_GUIDED_TOUR_STOPS,
  getGuidedTourStop
} from '../engines/pqcGuidedTour';
import type { Lang } from '../i18n/translations';

export interface GuidedTourCommand {
  readonly active: boolean;
  readonly stopIndex: number;
  readonly seq: number;
}

export interface VaultOrreryStage3DProps {
  lang: Lang;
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
  ceremonyAutoCycle: boolean;
  paused: boolean;
  clientHelloBytes: number;
  mssBytes: number;
  quantumCoreSvpBits: number;
  cameraResetTick: number;
  tourActive: boolean;
  tourStopIndex: number;
  tourCommand: GuidedTourCommand;
  soundEnabled: boolean;
  labels: {
    camHero: string;
    camMacro: string;
    camCutaway: string;
    camTop: string;
    lightDay: string;
    lightDusk: string;
    hudHint: string;
    resetView: string;
    pausedBadge: string;
    statusBreach: string;
    statusDeflected: string;
    statusArmed: string;
    statusExposed: string;
    ceremonyTitle: string;
    autoCycleOn: string;
    autoCycleOff: string;
    tourStart: string;
    tourStop: string;
    soundOff: string;
    soundOn: string;
  };
  onCameraPresetChange: (preset: VaultCameraPreset) => void;
  onLightingModeToggle: () => void;
  onTogglePause: () => void;
  onPickTarget: (targetId: VaultPickTargetId) => void;
  onSelectCeremonyPhase: (phaseId: VaultCeremonyPhaseId) => void;
  onToggleCeremonyAutoCycle: () => void;
  onToggleTour: () => void;
  onSelectTourStop: (stopIndex: number) => void;
  onTourStateChange: (active: boolean, stopIndex: number, stopId: GuidedTourStopId) => void;
  onToggleSound: () => void;
}

export const VaultOrreryStage3D: React.FC<VaultOrreryStage3DProps> = ({
  lang,
  suiteId,
  isQuantumSafe,
  isHybrid,
  nistCategory,
  shorAttackActive,
  shorQubitCount,
  shorIntensityNorm,
  cutawayActive,
  encapsFlowActive,
  lightingMode,
  cameraPreset,
  ceremonyPhase,
  ceremonyAutoCycle,
  paused,
  clientHelloBytes,
  mssBytes,
  quantumCoreSvpBits,
  cameraResetTick,
  tourActive,
  tourStopIndex,
  tourCommand,
  soundEnabled,
  labels,
  onCameraPresetChange,
  onLightingModeToggle,
  onTogglePause,
  onPickTarget,
  onSelectCeremonyPhase,
  onToggleCeremonyAutoCycle,
  onToggleTour,
  onSelectTourStop,
  onTourStateChange,
  onToggleSound
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<VaultOrreryController | null>(null);
  const fpsRef = useRef<HTMLSpanElement | null>(null);
  const lastHandledTourSeqRef = useRef<number>(0);

  const calloutRef = useRef<HTMLDivElement | null>(null);
  const calloutTitleRef = useRef<HTMLDivElement | null>(null);
  const calloutSubRef = useRef<HTMLDivElement | null>(null);
  const calloutBadgeRef = useRef<HTMLSpanElement | null>(null);
  const onPickRef = useRef(onPickTarget);
  onPickRef.current = onPickTarget;
  const onTourStateRef = useRef(onTourStateChange);
  onTourStateRef.current = onTourStateChange;

  const initialStateRef = useRef<VaultSceneState>({
    suiteId,
    isQuantumSafe,
    isHybrid,
    nistCategory,
    shorAttackActive,
    shorQubitCount,
    shorIntensityNorm,
    cutawayActive,
    encapsFlowActive,
    lightingMode,
    cameraPreset,
    ceremonyPhase,
    paused,
    clientHelloBytes,
    mssBytes,
    quantumCoreSvpBits
  });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateCalloutDom = (callout: HoverCalloutDisplay | null) => {
      const box = calloutRef.current;
      if (!box) return;
      if (!callout || !callout.visible) {
        box.style.opacity = '0';
        box.style.pointerEvents = 'none';
        return;
      }
      const maxX = Math.max(12, el.clientWidth - 252);
      const maxY = Math.max(54, el.clientHeight - 84);
      const left = Math.min(maxX, Math.max(12, callout.x + 16));
      const top = Math.min(maxY, Math.max(54, callout.y - 68));
      box.style.transform = `translate3d(${left.toFixed(0)}px, ${top.toFixed(0)}px, 0)`;
      box.style.opacity = '1';
      box.dataset.accent = callout.accent;
      if (calloutTitleRef.current) calloutTitleRef.current.textContent = callout.title;
      if (calloutSubRef.current) calloutSubRef.current.textContent = callout.subtitle;
      if (calloutBadgeRef.current) calloutBadgeRef.current.textContent = callout.badge;
    };

    const ctrl = mountVaultOrreryScene({
      container: el,
      initialState: initialStateRef.current,
      onHudTick: (fpsClamped, cpuMs, tier) => {
        if (!fpsRef.current) return;
        const suffix = tier === 'balanced-swiftshader' ? 'SW' : 'GPU';
        fpsRef.current.textContent = initialStateRef.current.paused
          ? `${labels.pausedBadge} · ${cpuMs.toFixed(1)}ms | ${suffix}`
          : `${fpsClamped} FPS · ${cpuMs.toFixed(1)}ms | ${suffix}`;
      },
      onHoverChange: updateCalloutDom,
      onPickTarget: (targetId) => onPickRef.current(targetId),
      onTourStateChange: (active, stopIndex, stopId) =>
        onTourStateRef.current(active, stopIndex, stopId)
    });
    controllerRef.current = ctrl;

    return () => {
      ctrl.dispose();
      controllerRef.current = null;
    };
    // Mount WebGL2 canvas ONCE for zero unmount churn across state transitions
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const nextState: VaultSceneState = {
      suiteId,
      isQuantumSafe,
      isHybrid,
      nistCategory,
      shorAttackActive,
      shorQubitCount,
      shorIntensityNorm,
      cutawayActive,
      encapsFlowActive,
      lightingMode,
      cameraPreset,
      ceremonyPhase,
      paused,
      clientHelloBytes,
      mssBytes,
      quantumCoreSvpBits
    };
    initialStateRef.current = nextState;
    controllerRef.current?.syncStateToScene(nextState);
  }, [
    suiteId,
    isQuantumSafe,
    isHybrid,
    nistCategory,
    shorAttackActive,
    shorQubitCount,
    shorIntensityNorm,
    cutawayActive,
    encapsFlowActive,
    lightingMode,
    cameraPreset,
    ceremonyPhase,
    paused,
    clientHelloBytes,
    mssBytes,
    quantumCoreSvpBits
  ]);

  useEffect(() => {
    if (cameraResetTick > 0) {
      controllerRef.current?.resetOrbit();
    }
  }, [cameraResetTick]);

  useEffect(() => {
    if (tourCommand.seq <= lastHandledTourSeqRef.current) return;
    lastHandledTourSeqRef.current = tourCommand.seq;
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    if (!tourCommand.active) {
      ctrl.cancelTour();
    } else if (tourActive) {
      ctrl.jumpToTourStop(tourCommand.stopIndex);
    } else {
      ctrl.startTour(tourCommand.stopIndex);
    }
  }, [tourCommand, tourActive]);

  const effectiveShor = shorAttackActive || ceremonyPhase === 'QUANTUM_ATTACK';
  const isBreached = effectiveShor && !isQuantumSafe;
  const isDusk = lightingMode === 'VAULT_DUSK';
  const activePhaseSpec = getVaultCeremonyPhaseSpec(ceremonyPhase);
  const activeTourStop = getGuidedTourStop(tourStopIndex);

  const statusText = isBreached
    ? labels.statusBreach
    : effectiveShor && isQuantumSafe
      ? labels.statusDeflected
      : isQuantumSafe
        ? labels.statusArmed
        : labels.statusExposed;

  const statusTone = isBreached ? 'crimson' : isQuantumSafe ? 'emerald' : 'amber';

  return (
    <div className={`hero-stage-shell ${isDusk ? 'is-dusk' : 'is-daylight'}`}>
      <div
        ref={containerRef}
        className="hero-webgl-canvas-wrap"
        data-testid="vault-orrery-stage"
      />

      <div className="stage-hud-top-left">
        <div className="stage-hud-card">
          <div className="stage-hud-kicker">
            <span>{suiteId}</span>
            <span className={`stage-status-dot ${statusTone}`} />
          </div>
          <div className="stage-hud-meta">
            <span>q = 3329 MLWE</span>
            <span>
              {clientHelloBytes}B / {mssBytes}B MSS
            </span>
            <span>{quantumCoreSvpBits > 0 ? `${quantumCoreSvpBits}b Q-SVP` : 'SHOR VULN'}</span>
          </div>
        </div>

        <div className={`stage-status-pill ${statusTone}`} data-testid="stage-posture-pill">
          {statusText}
          {cutawayActive ? ' · CUTAWAY' : ''}
          {isDusk ? ' · DUSK' : ' · DAYLIGHT'}
        </div>

        <div
          className={`stage-ceremony-telemetry accent-${activePhaseSpec.accent}`}
          data-testid="ceremony-telemetry-badge"
        >
          <span className={`ceremony-dot ${activePhaseSpec.accent}`} aria-hidden="true" />
          <span className="ceremony-telemetry-code">{activePhaseSpec.telemetryCode}</span>
        </div>

        {tourActive && (
          <div
            className="stage-tour-banner"
            data-testid="guided-tour-banner"
            role="status"
            aria-live="polite"
          >
            <div className="stage-tour-banner-head">
              <span className="stage-tour-title">{activeTourStop.title[lang]}</span>
              <span className="stage-tour-count mono">
                {activeTourStop.code}/0{PQC_GUIDED_TOUR_STOPS.length}
              </span>
            </div>
            <p className="stage-tour-caption">{activeTourStop.caption[lang]}</p>
            <div className="stage-tour-stops" role="group" aria-label="Guided Tour Stops">
              {PQC_GUIDED_TOUR_STOPS.map((stop, idx) => (
                <button
                  key={stop.id}
                  type="button"
                  data-testid={`guided-tour-stop-${idx}`}
                  aria-pressed={idx === tourStopIndex}
                  title={stop.title[lang]}
                  className={`hud-btn tour-stop-chip ${idx === tourStopIndex ? 'active' : ''}`}
                  onClick={() => onSelectTourStop(idx)}
                >
                  {stop.code}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="stage-hud-top-right">
        <div className="stage-pill-group" role="group" aria-label="Camera Presets">
          {(
            [
              ['HERO', labels.camHero],
              ['LATTICE_MACRO', labels.camMacro],
              ['HSM_CUTAWAY', labels.camCutaway],
              ['TOP_GIMBAL', labels.camTop]
            ] as const
          ).map(([presetId, text]) => (
            <button
              key={presetId}
              type="button"
              className={`hud-btn ${!tourActive && cameraPreset === presetId ? 'active' : ''}`}
              onClick={() => onCameraPresetChange(presetId)}
            >
              {text}
            </button>
          ))}
        </div>

        <div className="stage-pill-group">
          <button
            type="button"
            data-testid="guided-tour-btn"
            aria-pressed={tourActive}
            title={tourActive ? labels.tourStop : labels.tourStart}
            className={`hud-btn hud-pill-icon ${tourActive ? 'active-tour' : ''}`}
            onClick={onToggleTour}
          >
            <svg
              width="11"
              height="11"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="3.5" cy="12" r="2" />
              <circle cx="12.5" cy="4" r="2" />
              <path d="M5.2 10.6C7 8.5 9 7.5 10.8 5.4" />
            </svg>
            <span>{tourActive ? labels.tourStop : labels.tourStart}</span>
          </button>

          <button
            type="button"
            data-testid="sound-foley-btn"
            aria-pressed={soundEnabled}
            title={soundEnabled ? labels.soundOn : labels.soundOff}
            className={`hud-btn hud-pill-icon ${soundEnabled ? 'active-sound' : ''}`}
            onClick={onToggleSound}
          >
            {soundEnabled ? (
              <svg
                width="11"
                height="11"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.65"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M2.5 6.2h2.7l3.3-2.7v9l-3.3-2.7H2.5z" />
                <path d="M11 5.6a3.5 3.5 0 0 1 0 4.8" />
                <path d="M13 3.8a6 6 0 0 1 0 8.4" />
              </svg>
            ) : (
              <svg
                width="11"
                height="11"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.65"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M2.5 6.2h2.7l3.3-2.7v9l-3.3-2.7H2.5z" />
                <path d="M11 6l3 4" />
                <path d="M14 6l-3 4" />
              </svg>
            )}
            <span>{soundEnabled ? labels.soundOn : labels.soundOff}</span>
          </button>

          <button
            type="button"
            data-testid="lighting-mode-btn"
            className={`hud-btn ${isDusk ? 'active-dusk' : ''}`}
            onClick={onLightingModeToggle}
          >
            {isDusk ? labels.lightDay : labels.lightDusk}
          </button>

          <button
            type="button"
            data-testid="fps-telemetry-pill"
            className={`hud-btn fps-pill ${paused ? 'paused' : ''}`}
            onClick={onTogglePause}
            title="Toggle 3D Stage (Space)"
          >
            <span className={`fps-dot ${paused ? 'amber' : 'emerald'}`} />
            <span ref={fpsRef}>60 FPS · 1.8ms | SW</span>
          </button>
        </div>
      </div>

      <div className="stage-hud-bottom-left">
        <div className="stage-pill-group stage-zoom-cluster" role="group" aria-label="Zoom Controls">
          <button
            type="button"
            className="hud-btn icon-btn"
            aria-label="Zoom in 3D view"
            onClick={() => controllerRef.current?.nudgeZoom(-1)}
          >
            +
          </button>
          <button
            type="button"
            className="hud-btn icon-btn"
            aria-label="Zoom out 3D view"
            onClick={() => controllerRef.current?.nudgeZoom(1)}
          >
            -
          </button>
          <button
            type="button"
            className="hud-btn"
            onClick={() => {
              controllerRef.current?.resetOrbit();
              onCameraPresetChange('HERO');
            }}
          >
            {labels.resetView}
          </button>
        </div>

        <div
          className="ceremony-director-bar"
          role="group"
          aria-label={labels.ceremonyTitle}
          data-testid="vault-ceremony-bar"
        >
          <span className="ceremony-bar-kicker">
            <span className={`ceremony-dot ${activePhaseSpec.accent}`} aria-hidden="true" />
            <span>{labels.ceremonyTitle}</span>
          </span>

          <div className="ceremony-phase-list">
            {VAULT_CEREMONY_PHASES.map((phase) => {
              const isActive = phase.id === ceremonyPhase;
              return (
                <button
                  key={phase.id}
                  type="button"
                  data-testid={`ceremony-phase-${phase.id}`}
                  aria-pressed={isActive}
                  title={phase.caption[lang]}
                  className={`hud-btn ceremony-phase-btn accent-${phase.accent} ${
                    isActive ? 'active' : ''
                  }`}
                  onClick={() => onSelectCeremonyPhase(phase.id)}
                >
                  <span className="ceremony-step-idx">0{phase.stepNumber}</span>
                  <span>{phase.label[lang]}</span>
                </button>
              );
            })}

            <button
              type="button"
              data-testid="ceremony-autocycle-btn"
              aria-pressed={ceremonyAutoCycle}
              className={`hud-btn ceremony-auto-btn ${ceremonyAutoCycle ? 'active-auto' : ''}`}
              onClick={onToggleCeremonyAutoCycle}
            >
              <svg
                className="ceremony-auto-icon"
                viewBox="0 0 16 16"
                width="11"
                height="11"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M13 6.5A5.2 5.2 0 0 0 3.7 4.4" />
                <path d="M3 2.5v2.6h2.6" />
                <path d="M3 9.5a5.2 5.2 0 0 0 9.3 2.1" />
                <path d="M13 13.5v-2.6h-2.6" />
              </svg>
              <span>{ceremonyAutoCycle ? labels.autoCycleOn : labels.autoCycleOff}</span>
            </button>
          </div>
        </div>
      </div>

      <div
        ref={calloutRef}
        className="stage-hover-callout"
        style={{ opacity: 0, pointerEvents: 'none' }}
        aria-hidden="true"
      >
        <div className="stage-callout-head">
          <div ref={calloutTitleRef} className="stage-callout-title" />
          <span ref={calloutBadgeRef} className="stage-callout-badge" />
        </div>
        <div ref={calloutSubRef} className="stage-callout-sub" />
      </div>
    </div>
  );
};

export default VaultOrreryStage3D;
