import React, {
  Suspense,
  lazy,
  startTransition,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import { HERO_COPY, HERO_SUITES, computeHeroTelemetry } from './engines/heroSummary';
import {
  VaultActivityState,
  VaultCeremonyPhaseId,
  advanceVaultActivityState,
  createVaultActivityState,
  selectVaultCeremonyPhase,
  toggleVaultAutoCycle
} from './engines/vaultActivityDirector';
import {
  PqcAudioFoleyController,
  createPqcAudioFoley
} from './engines/pqcAudioFoley';
import { GuidedTourStopId, getGuidedTourStop } from './engines/pqcGuidedTour';
import type { Lang } from './i18n/translations';
import type { VaultLightingMode } from './graphics/proceduralPmrem';
import type { VaultCameraPreset, VaultPickTargetId } from './graphics/vaultOrreryScene';
import type { GuidedTourCommand } from './components/VaultOrreryStage3D';
import type { DeepModuleId } from './components/WorkbenchDeepSuite';

const VaultOrreryStage3D = lazy(() => import('./components/VaultOrreryStage3D'));
const WorkbenchDeepSuite = lazy(() => import('./components/WorkbenchDeepSuite'));
const loadProjectDocsDrawer = () => import('./components/ProjectDocsDrawer');
const ProjectDocsDrawer = lazy(loadProjectDocsDrawer);

const LOG_MIN_QUBITS = Math.log10(2_000);
const LOG_MAX_QUBITS = Math.log10(20_000_000);

function qubitsToSlider(qubits: number): number {
  const clamped = Math.max(2_000, Math.min(20_000_000, qubits));
  return Math.round(
    ((Math.log10(clamped) - LOG_MIN_QUBITS) / (LOG_MAX_QUBITS - LOG_MIN_QUBITS)) * 1000
  );
}

function sliderToQubits(sliderVal: number): number {
  const frac = Math.max(0, Math.min(1, sliderVal / 1000));
  const raw = 10 ** (LOG_MIN_QUBITS + frac * (LOG_MAX_QUBITS - LOG_MIN_QUBITS));
  if (raw < 10_000) return Math.round(raw / 500) * 500;
  if (raw < 100_000) return Math.round(raw / 5_000) * 5_000;
  if (raw < 1_000_000) return Math.round(raw / 25_000) * 25_000;
  return Math.round(raw / 250_000) * 250_000;
}

const StageSkeleton: React.FC<{ label: string }> = ({ label }) => (
  <div className="hero-stage-shell hero-skeleton" role="status" aria-live="polite">
    <div className="mono skeleton-tag">{label}</div>
  </div>
);

export const App: React.FC = () => {
  const [lang, setLang] = useState<Lang>('EN');
  const [deepMounted, setDeepMounted] = useState<boolean>(false);
  const [activeModule, setActiveModule] = useState<DeepModuleId>('TLS_WIRE');

  // Interactive 3D Stage & Cryptographic State
  const [suiteId, setSuiteId] = useState<string>('TLS13_X25519MLKEM768_ECDSA');
  const [mtuBytes, setMtuBytes] = useState<number>(1500);
  const [certChainLength, setCertChainLength] = useState<number>(2);
  const [networkRttMs, setNetworkRttMs] = useState<number>(22);
  const [isIpv6, setIsIpv6] = useState<boolean>(false);
  const [shorAttackActive, setShorAttackActive] = useState<boolean>(false);
  const [shorQubitCount, setShorQubitCount] = useState<number>(4_000_000);
  const [cutawayActive, setCutawayActive] = useState<boolean>(false);
  const [encapsFlowActive, setEncapsFlowActive] = useState<boolean>(true);
  const [lightingMode, setLightingMode] = useState<VaultLightingMode>('DAYLIGHT');
  const [cameraPreset, setCameraPreset] = useState<VaultCameraPreset>('HERO');
  const [stagePaused, setStagePaused] = useState<boolean>(false);
  const [cameraResetTick, setCameraResetTick] = useState<number>(0);
  const [showShortcuts, setShowShortcuts] = useState<boolean>(false);
  const [docsOpen, setDocsOpen] = useState<boolean>(false);
  const [ceremonyState, setCeremonyState] = useState<VaultActivityState>(() =>
    createVaultActivityState('HSM_KEYGEN', false)
  );

  // Wave 19G: Guided 4-Stop Cinematic Camera Tour & Opt-In Procedural Web Audio Foley
  const [tourActive, setTourActive] = useState<boolean>(false);
  const [tourStopIndex, setTourStopIndex] = useState<number>(0);
  const [tourCommand, setTourCommand] = useState<GuidedTourCommand>({
    active: false,
    stopIndex: 0,
    seq: 0
  });
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const audioFoleyRef = useRef<PqcAudioFoleyController | null>(null);
  const prevPhaseRef = useRef<VaultCeremonyPhaseId>(ceremonyState.activePhase);

  // Mosca HNDL risk parameters
  const [shelfLifeYears, setShelfLifeYears] = useState<number>(12);
  const [migrationYears, setMigrationYears] = useState<number>(3);
  const [crqcHorizonYears, setCrqcHorizonYears] = useState<number>(9);

  // Wave 19G: Defer non-urgent cryptographic telemetry & workbench recomputations for <16ms INP
  const deferredSuiteId = useDeferredValue(suiteId);
  const deferredMtuBytes = useDeferredValue(mtuBytes);
  const deferredCertChainLength = useDeferredValue(certChainLength);
  const deferredNetworkRttMs = useDeferredValue(networkRttMs);
  const deferredIsIpv6 = useDeferredValue(isIpv6);
  const deferredShorQubitCount = useDeferredValue(shorQubitCount);
  const deferredShelfLifeYears = useDeferredValue(shelfLifeYears);
  const deferredMigrationYears = useDeferredValue(migrationYears);
  const deferredCrqcHorizonYears = useDeferredValue(crqcHorizonYears);

  const copy = HERO_COPY[lang];

  // Create opt-in Web Audio foley controller (ZERO AudioContext created until user clicks Sound)
  useEffect(() => {
    const foley = createPqcAudioFoley();
    audioFoleyRef.current = foley;
    return () => {
      foley.dispose();
      audioFoleyRef.current = null;
    };
  }, []);

  // Auto-silence Web Audio immediately on stage pause or docs drawer open
  useEffect(() => {
    audioFoleyRef.current?.setPaused('stage', stagePaused);
  }, [stagePaused]);

  useEffect(() => {
    audioFoleyRef.current?.setPaused('docs', docsOpen);
  }, [docsOpen]);

  // Rule 5: Defer below-the-fold workbench-deep & docs drawer module warm-cache until after initial hero paint
  useEffect(() => {
    const deepTimer = window.setTimeout(() => setDeepMounted(true), 220);
    const docsWarmTimer = window.setTimeout(() => {
      void loadProjectDocsDrawer();
    }, 650);
    return () => {
      window.clearTimeout(deepTimer);
      window.clearTimeout(docsWarmTimer);
    };
  }, []);

  // Wave 18 Living Ceremony Auto-Cycle Timer (0 overhead when disabled, paused, or tour-driven)
  useEffect(() => {
    if (!ceremonyState.autoCycle || stagePaused || tourActive) return;
    const id = window.setInterval(() => {
      setCeremonyState((prev) => advanceVaultActivityState(prev, 0.25, false));
    }, 250);
    return () => window.clearInterval(id);
  }, [ceremonyState.autoCycle, stagePaused, tourActive]);

  const heroStats = useMemo(
    () =>
      computeHeroTelemetry({
        suiteId: deferredSuiteId,
        mtuBytes: deferredMtuBytes,
        certChainLength: deferredCertChainLength,
        isIpv6: deferredIsIpv6,
        shelfLifeYears: deferredShelfLifeYears,
        migrationYears: deferredMigrationYears,
        crqcHorizonYears: deferredCrqcHorizonYears,
        shorQubitCount: deferredShorQubitCount
      }),
    [
      deferredSuiteId,
      deferredMtuBytes,
      deferredCertChainLength,
      deferredIsIpv6,
      deferredShelfLifeYears,
      deferredMigrationYears,
      deferredCrqcHorizonYears,
      deferredShorQubitCount
    ]
  );

  // Trigger procedural Web Audio cue on ceremony phase transitions when Sound is ON
  useEffect(() => {
    if (prevPhaseRef.current !== ceremonyState.activePhase) {
      prevPhaseRef.current = ceremonyState.activePhase;
      audioFoleyRef.current?.triggerPhaseTransition(
        ceremonyState.activePhase,
        heroStats.suite.isQuantumSafe
      );
    }
  }, [ceremonyState.activePhase, heroStats.suite.isQuantumSafe]);

  const issueTourCommand = useCallback((active: boolean, stopIndex: number) => {
    setTourCommand((prev) => ({ active, stopIndex, seq: prev.seq + 1 }));
  }, []);

  const syncPhaseForTourStop = useCallback((stopIndex: number) => {
    const stop = getGuidedTourStop(stopIndex);
    const phaseId = stop.recommendedPhase;
    startTransition(() => {
      setCeremonyState((prev) => selectVaultCeremonyPhase(prev, phaseId));
      setShorAttackActive(phaseId === 'QUANTUM_ATTACK');
      setCutawayActive(false);
    });
  }, []);

  const handleToggleTour = useCallback(() => {
    setTourActive((prev) => {
      const nextActive = !prev;
      if (nextActive) {
        setTourStopIndex(0);
        setStagePaused(false);
        issueTourCommand(true, 0);
        syncPhaseForTourStop(0);
        audioFoleyRef.current?.triggerTourStopCue(0);
      } else {
        issueTourCommand(false, tourStopIndex);
      }
      return nextActive;
    });
  }, [issueTourCommand, syncPhaseForTourStop, tourStopIndex]);

  const handleSelectTourStop = useCallback(
    (stopIndex: number) => {
      setTourActive(true);
      setTourStopIndex(stopIndex);
      setStagePaused(false);
      issueTourCommand(true, stopIndex);
      syncPhaseForTourStop(stopIndex);
      audioFoleyRef.current?.triggerTourStopCue(stopIndex);
    },
    [issueTourCommand, syncPhaseForTourStop]
  );

  const handleTourStateChange = useCallback(
    (active: boolean, stopIndex: number, _stopId: GuidedTourStopId) => {
      setTourActive(active);
      setTourStopIndex(stopIndex);
      if (active) {
        syncPhaseForTourStop(stopIndex);
        audioFoleyRef.current?.triggerTourStopCue(stopIndex);
      }
    },
    [syncPhaseForTourStop]
  );

  const handleToggleSound = useCallback(() => {
    const foley = audioFoleyRef.current;
    if (!foley) return;
    const next = foley.toggle();
    setSoundEnabled(next);
  }, []);

  const applyPreset = (preset: 'HYBRID' | 'BREACH' | 'CNSA' | 'VPN') => {
    startTransition(() => {
      if (preset === 'HYBRID') {
        setSuiteId('TLS13_X25519MLKEM768_ECDSA');
        setMtuBytes(1500);
        setIsIpv6(false);
        setCertChainLength(2);
        setShorQubitCount(4_000_000);
        setShorAttackActive(false);
        setCeremonyState((c) => selectVaultCeremonyPhase(c, 'HSM_KEYGEN'));
      } else if (preset === 'BREACH') {
        setSuiteId('TLS13_RSA2048_LEGACY');
        setMtuBytes(1500);
        setIsIpv6(false);
        setCertChainLength(2);
        setShorQubitCount(20_000_000);
        setShorAttackActive(true);
        setCeremonyState((c) => selectVaultCeremonyPhase(c, 'QUANTUM_ATTACK'));
      } else if (preset === 'CNSA') {
        setSuiteId('TLS13_MLKEM1024_MLDSA87');
        setMtuBytes(1500);
        setIsIpv6(false);
        setCertChainLength(3);
        setShorQubitCount(20_000_000);
        setShorAttackActive(true);
        setCeremonyState((c) => selectVaultCeremonyPhase(c, 'QUANTUM_ATTACK'));
      } else {
        setSuiteId('TLS13_X25519MLKEM768_MLDSA65');
        setMtuBytes(1420);
        setIsIpv6(true);
        setCertChainLength(2);
        setShorAttackActive(false);
        setCeremonyState((c) => selectVaultCeremonyPhase(c, 'ML_DSA_SIGN'));
      }
    });
    audioFoleyRef.current?.triggerKeyEncapsSequence(preset !== 'BREACH');
  };

  const handleCameraPresetChange = useCallback(
    (preset: VaultCameraPreset) => {
      if (tourActive) {
        setTourActive(false);
        issueTourCommand(false, tourStopIndex);
      }
      setCameraPreset(preset);
      if (preset === 'HSM_CUTAWAY') {
        setCutawayActive(true);
      }
    },
    [issueTourCommand, tourActive, tourStopIndex]
  );

  const handleToggleCutaway = useCallback(() => {
    if (tourActive) {
      setTourActive(false);
      issueTourCommand(false, tourStopIndex);
    }
    setCutawayActive((prev) => {
      const next = !prev;
      setCameraPreset(next ? 'HSM_CUTAWAY' : 'HERO');
      return next;
    });
  }, [issueTourCommand, tourActive, tourStopIndex]);

  const handleToggleShor = useCallback(() => {
    startTransition(() => {
      setShorAttackActive((prev) => {
        const next = !prev;
        if (next) {
          setCameraPreset((cam) => (cam === 'HSM_CUTAWAY' ? 'HERO' : cam));
          setCeremonyState((c) => selectVaultCeremonyPhase(c, 'QUANTUM_ATTACK'));
        } else {
          setCeremonyState((c) =>
            c.activePhase === 'QUANTUM_ATTACK' ? selectVaultCeremonyPhase(c, 'HSM_KEYGEN') : c
          );
        }
        return next;
      });
    });
  }, []);

  const handleSelectCeremonyPhase = useCallback((phaseId: VaultCeremonyPhaseId) => {
    startTransition(() => {
      setCeremonyState((prev) => selectVaultCeremonyPhase(prev, phaseId));
      if (phaseId === 'QUANTUM_ATTACK') {
        setShorAttackActive(true);
        setCameraPreset((cam) => (cam === 'HSM_CUTAWAY' ? 'HERO' : cam));
      } else {
        setShorAttackActive(false);
      }
    });
  }, []);

  const handleToggleCeremonyAutoCycle = useCallback(() => {
    setCeremonyState((prev) => toggleVaultAutoCycle(prev));
  }, []);

  const handlePickTarget = useCallback((targetId: VaultPickTargetId) => {
    startTransition(() => {
      if (targetId === 'ml-kem-core') {
        setSuiteId((prev) =>
          prev === 'TLS13_MLKEM1024_MLDSA87'
            ? 'TLS13_X25519MLKEM768_ECDSA'
            : 'TLS13_MLKEM1024_MLDSA87'
        );
        audioFoleyRef.current?.triggerKeyEncapsSequence(true);
      } else if (targetId === 'rsa-ring') {
        setSuiteId((prev) => {
          if (prev === 'TLS13_RSA2048_LEGACY') {
            setShorAttackActive(false);
            return 'TLS13_X25519MLKEM768_ECDSA';
          }
          setShorAttackActive(true);
          setShorQubitCount(20_000_000);
          return 'TLS13_RSA2048_LEGACY';
        });
      } else if (targetId === 'hsm-housing') {
        setCutawayActive((prev) => {
          const next = !prev;
          setCameraPreset(next ? 'HSM_CUTAWAY' : 'HERO');
          return next;
        });
      } else {
        const order: readonly VaultCameraPreset[] = ['HERO', 'LATTICE_MACRO', 'HSM_CUTAWAY', 'TOP_GIMBAL'];
        setCameraPreset((prev) => order[(order.indexOf(prev) + 1) % order.length]);
      }
    });
  }, []);

  const jumpToModule = (mod: DeepModuleId) => {
    startTransition(() => {
      setDeepMounted(true);
      setActiveModule(mod);
    });
    // Rule 12: explicit smooth scroll ONLY inside explicit user navigation button click
    const target = document.getElementById('deep-workbench-root');
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  useEffect(() => {
    const MOD_ORDER: readonly DeepModuleId[] = [
      'TLS_WIRE',
      'QUIC_BENCH',
      'NTT_SECURITY',
      'WEBCRYPTO',
      'CBOM',
      'CNSA_KMS'
    ];
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (docsOpen) {
        if (e.key === 'Escape') {
          setDocsOpen(false);
        }
        return;
      }

      if (e.key >= '1' && e.key <= '6') {
        const nextMod = MOD_ORDER[Number(e.key) - 1];
        if (nextMod) {
          startTransition(() => {
            setDeepMounted(true);
            setActiveModule(nextMod);
          });
        }
      } else if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        setStagePaused((p) => !p);
      } else if (e.key === 'r' || e.key === 'R') {
        setTourActive(false);
        issueTourCommand(false, tourStopIndex);
        setCameraPreset('HERO');
        setCameraResetTick((c) => c + 1);
      } else if (e.key === 'c' || e.key === 'C') {
        handleToggleCutaway();
      } else if (e.key === 'd' || e.key === 'D') {
        setLightingMode((m) => (m === 'DAYLIGHT' ? 'VAULT_DUSK' : 'DAYLIGHT'));
      } else if (e.key === 't' || e.key === 'T') {
        handleToggleTour();
      } else if (e.key === 'm' || e.key === 'M') {
        handleToggleSound();
      } else if (e.key === 'l' || e.key === 'L') {
        startTransition(() => {
          setLang((prev) => (prev === 'EN' ? 'VI' : 'EN'));
        });
      } else if (e.key === '?') {
        setShowShortcuts((s) => !s);
      } else if (e.key === 'Escape') {
        setShowShortcuts(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [docsOpen, handleToggleCutaway, handleToggleSound, handleToggleTour, issueTourCommand, tourStopIndex]);

  const isBreached = shorAttackActive && !heroStats.suite.isQuantumSafe;

  return (
    <div className="app-shell">
      <header className="masthead">
        <div className="masthead-inner">
          <div className="brand-block">
            <div className="brand-mark" aria-hidden="true">
              <div className="brand-mark-inner" />
            </div>
            <div className="brand-text">
              <h1 className="brand-title">AEGIS PQC VAULT</h1>
              <p className="brand-subtitle">{copy.brandSub}</p>
            </div>
          </div>

          <div className="masthead-telemetry">
            <span className="spec-pill gold">{copy.twinBadge}</span>
            <span
              className={`spec-pill ${
                isBreached ? 'crimson' : heroStats.suite.isQuantumSafe ? 'emerald' : 'amber'
              }`}
            >
              {isBreached
                ? copy.statusBreach
                : heroStats.suite.isQuantumSafe
                  ? `CAT ${heroStats.suite.nistCategory} · ${heroStats.suite.ianaCodePoint}`
                  : copy.statusExposed}
            </span>
            <div className="header-utility-cluster">
              <button
                type="button"
                data-testid="project-docs-launcher"
                onPointerEnter={() => void loadProjectDocsDrawer()}
                onMouseEnter={() => void loadProjectDocsDrawer()}
                onFocus={() => void loadProjectDocsDrawer()}
                onClick={() => {
                  const nextOpen = !docsOpen;
                  window.dispatchEvent(
                    new CustomEvent('tvt:pause-bg-webgl', { detail: { paused: nextOpen } })
                  );
                  void loadProjectDocsDrawer();
                  setDocsOpen(nextOpen);
                }}
                aria-expanded={docsOpen}
                aria-haspopup="dialog"
                className={`btn sm docs-launcher-btn ${docsOpen ? 'active-toggle' : ''}`}
              >
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M3 2.5h7.5L13 5v8.5H3z" />
                  <path d="M10.5 2.5V5H13" />
                  <path d="M5.5 8h5" />
                  <path d="M5.5 10.5h3.5" />
                </svg>
                <span>{copy.docsLauncher}</span>
              </button>
              <div className="lang-toggle" role="group" aria-label="Language selector">
                <button
                  type="button"
                  className={`lang-btn ${lang === 'EN' ? 'active' : ''}`}
                  onClick={() => startTransition(() => setLang('EN'))}
                >
                  EN
                </button>
                <button
                  type="button"
                  className={`lang-btn ${lang === 'VI' ? 'active' : ''}`}
                  onClick={() => startTransition(() => setLang('VI'))}
                >
                  VI
                </button>
              </div>
              <button
                type="button"
                data-testid="shortcuts-toggle-btn"
                onClick={() => setShowShortcuts((s) => !s)}
                aria-expanded={showShortcuts}
                title={copy.shortcutTitle}
                className={`btn sm ${showShortcuts ? 'active-toggle' : ''}`}
              >
                ?
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="main-container">
        {/* Wave 11 Archetype A5 Hero: >= 70% x 660px 3D Geneva Atelier Orrery + Precision Vault Deck */}
        <section className="hero-theater-grid" aria-label="3D Lattice HSM Vault Stage">
          <Suspense fallback={<StageSkeleton label="INITIALIZING GENEVA HSM ORRERY..." />}>
            <VaultOrreryStage3D
              lang={lang}
              suiteId={heroStats.suite.suiteId}
              isQuantumSafe={heroStats.suite.isQuantumSafe}
              isHybrid={heroStats.suite.isHybrid}
              nistCategory={heroStats.suite.nistCategory}
              shorAttackActive={shorAttackActive}
              shorQubitCount={deferredShorQubitCount}
              shorIntensityNorm={heroStats.shorIntensityNorm}
              cutawayActive={cutawayActive}
              encapsFlowActive={encapsFlowActive}
              lightingMode={lightingMode}
              cameraPreset={cameraPreset}
              ceremonyPhase={ceremonyState.activePhase}
              ceremonyAutoCycle={ceremonyState.autoCycle}
              paused={stagePaused}
              clientHelloBytes={heroStats.clientHelloBytes}
              mssBytes={heroStats.mssBytes}
              quantumCoreSvpBits={heroStats.suite.quantumCoreSvpBits}
              cameraResetTick={cameraResetTick}
              tourActive={tourActive}
              tourStopIndex={tourStopIndex}
              tourCommand={tourCommand}
              soundEnabled={soundEnabled}
              labels={{
                camHero: copy.camHero,
                camMacro: copy.camMacro,
                camCutaway: copy.camCutaway,
                camTop: copy.camTop,
                lightDay: copy.lightDay,
                lightDusk: copy.lightDusk,
                hudHint: copy.hudHint,
                resetView: copy.resetView,
                pausedBadge: copy.pausedBadge,
                statusBreach: copy.statusBreach,
                statusDeflected: copy.statusDeflected,
                statusArmed: copy.statusArmed,
                statusExposed: copy.statusExposed,
                ceremonyTitle: copy.ceremonyTitle,
                autoCycleOn: copy.autoCycleOn,
                autoCycleOff: copy.autoCycleOff,
                tourStart: copy.tourStart,
                tourStop: copy.tourStop,
                soundOff: copy.soundOff,
                soundOn: copy.soundOn
              }}
              onCameraPresetChange={handleCameraPresetChange}
              onLightingModeToggle={() =>
                setLightingMode((m) => (m === 'DAYLIGHT' ? 'VAULT_DUSK' : 'DAYLIGHT'))
              }
              onTogglePause={() => setStagePaused((p) => !p)}
              onPickTarget={handlePickTarget}
              onSelectCeremonyPhase={handleSelectCeremonyPhase}
              onToggleCeremonyAutoCycle={handleToggleCeremonyAutoCycle}
              onToggleTour={handleToggleTour}
              onSelectTourStop={handleSelectTourStop}
              onTourStateChange={handleTourStateChange}
              onToggleSound={handleToggleSound}
            />
          </Suspense>

          <aside className="vault-control-rail" aria-label={copy.railTitle}>
            <div className="rail-header">
              <h2 className="rail-title">{copy.railTitle}</h2>
              <span className="mono rail-badge">q = 3329</span>
            </div>

            <div className="rail-body">
              <div className="rail-section">
                <label className="control-label" htmlFor="hero-suite-select">
                  <span>{copy.suiteLabel}</span>
                </label>
                <select
                  id="hero-suite-select"
                  className="select-input"
                  value={suiteId}
                  onChange={(e) => {
                    const nextSuite = e.target.value;
                    startTransition(() => setSuiteId(nextSuite));
                  }}
                >
                  {HERO_SUITES.map((s) => (
                    <option key={s.suiteId} value={s.suiteId}>
                      {s.displayName}
                    </option>
                  ))}
                </select>

                <div className="preset-grid">
                  <button type="button" className="btn sm" onClick={() => applyPreset('HYBRID')}>
                    {copy.presetHybrid}
                  </button>
                  <button type="button" className="btn sm" onClick={() => applyPreset('BREACH')}>
                    {copy.presetBreach}
                  </button>
                  <button type="button" className="btn sm" onClick={() => applyPreset('CNSA')}>
                    {copy.presetCnsa}
                  </button>
                  <button type="button" className="btn sm" onClick={() => applyPreset('VPN')}>
                    {copy.presetVpn}
                  </button>
                </div>
              </div>

              <div className="rail-section">
                <div className="action-stack">
                  <button
                    type="button"
                    data-testid="shor-attack-btn"
                    className={`btn full-w ${shorAttackActive ? 'danger' : 'danger-outline'}`}
                    onClick={handleToggleShor}
                  >
                    {shorAttackActive ? copy.stopShor : copy.injectShor}
                  </button>

                  <div className="two-btn-grid">
                    <button
                      type="button"
                      data-testid="hsm-cutaway-btn"
                      className={`btn sm ${cutawayActive ? 'active-toggle' : ''}`}
                      onClick={handleToggleCutaway}
                    >
                      {cutawayActive ? copy.cutawayOn : copy.cutawayOff}
                    </button>
                    <button
                      type="button"
                      data-testid="encaps-flow-btn"
                      className={`btn sm ${encapsFlowActive ? 'active-toggle' : ''}`}
                      onClick={() => setEncapsFlowActive((v) => !v)}
                    >
                      {encapsFlowActive ? copy.encapsOn : copy.encapsOff}
                    </button>
                  </div>
                </div>

                <div className="control-group" style={{ marginTop: 10, marginBottom: 0 }}>
                  <div className="control-label">
                    <span>{copy.qubitsLabel}</span>
                    <span className="control-val">
                      {(shorQubitCount / 1_000_000).toFixed(2)}M (~{heroStats.logicalQubits}L)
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
              </div>

              <div className="rail-kpi-grid">
                <div
                  className={`mini-kpi ${
                    isBreached ? 'crimson' : heroStats.suite.isQuantumSafe ? 'emerald' : 'amber'
                  }`}
                >
                  <span className="mini-kpi-lbl">{copy.kpiPosture}</span>
                  <span className="mini-kpi-val">
                    {heroStats.suite.isQuantumSafe
                      ? `CAT ${heroStats.suite.nistCategory}`
                      : 'BROKEN'}
                  </span>
                </div>
                <div className="mini-kpi prussian">
                  <span className="mini-kpi-lbl">{copy.kpiWire}</span>
                  <span className="mini-kpi-val">
                    {heroStats.clientHelloBytes}B ({heroStats.clientHelloPackets}p)
                  </span>
                </div>
                <div
                  className={`mini-kpi ${
                    heroStats.moscaRisk === 'MITIGATED'
                      ? 'emerald'
                      : heroStats.moscaRisk === 'CRITICAL'
                        ? 'crimson'
                        : 'amber'
                  }`}
                >
                  <span className="mini-kpi-lbl">{copy.kpiMosca}</span>
                  <span className="mini-kpi-val">{heroStats.moscaRisk}</span>
                </div>
                <div className="mini-kpi gold">
                  <span className="mini-kpi-lbl">{copy.kpiSvp}</span>
                  <span className="mini-kpi-val">
                    {heroStats.suite.quantumCoreSvpBits > 0
                      ? `${heroStats.suite.quantumCoreSvpBits}b Q`
                      : '0b SHOR'}
                  </span>
                </div>
              </div>

              <div className="rail-wire-strip">
                <div className="rail-wire-head">
                  <span>{copy.wireStripTitle}</span>
                  <span
                    className={`rail-wire-tag ${heroStats.clientHelloPackets <= 1 ? 'ok' : 'warn'}`}
                  >
                    {heroStats.clientHelloPackets <= 1 ? copy.mssFitOk : copy.mssFitFrag}
                  </span>
                </div>
                <div className="rail-wire-metrics mono">
                  <span>PK {heroStats.suite.clientKeyShareBytes}B</span>
                  <span>CT {heroStats.suite.serverKeyShareBytes}B</span>
                  <span>SIG {heroStats.suite.sigBytes}B</span>
                </div>
                <div className="rail-wire-bar" aria-hidden="true">
                  <div
                    className={`rail-wire-fill ${heroStats.clientHelloPackets <= 1 ? 'ok' : 'warn'}`}
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round((heroStats.clientHelloBytes / heroStats.mssBytes) * 100)
                      )}%`
                    }}
                  />
                </div>
              </div>

              <div className="rail-section rail-jump-section">
                <div className="control-label" style={{ marginBottom: 6 }}>
                  <span>{copy.jumpLabel}</span>
                </div>
                <div className="jump-grid">
                  <button
                    type="button"
                    className={`btn sm ${activeModule === 'TLS_WIRE' || activeModule === 'QUIC_BENCH' ? 'active-toggle' : ''}`}
                    onClick={() => jumpToModule('TLS_WIRE')}
                  >
                    {copy.jumpTls}
                  </button>
                  <button
                    type="button"
                    className={`btn sm ${activeModule === 'NTT_SECURITY' ? 'active-toggle' : ''}`}
                    onClick={() => jumpToModule('NTT_SECURITY')}
                  >
                    {copy.jumpNtt}
                  </button>
                  <button
                    type="button"
                    className={`btn sm ${activeModule === 'WEBCRYPTO' ? 'active-toggle' : ''}`}
                    onClick={() => jumpToModule('WEBCRYPTO')}
                  >
                    {copy.jumpWebCrypto}
                  </button>
                  <button
                    type="button"
                    className={`btn sm ${activeModule === 'CBOM' ? 'active-toggle' : ''}`}
                    onClick={() => jumpToModule('CBOM')}
                  >
                    {copy.jumpCbom}
                  </button>
                  <button
                    type="button"
                    className={`btn sm jump-span-2 ${activeModule === 'CNSA_KMS' ? 'active-toggle' : ''}`}
                    onClick={() => jumpToModule('CNSA_KMS')}
                  >
                    {copy.jumpCnsa}
                  </button>
                </div>
              </div>
            </div>
          </aside>
        </section>

        {/* Single Deferred Below-the-Fold Chunk (Rule 5: workbench-deep) */}
        {deepMounted ? (
          <Suspense
            fallback={
              <section id="deep-workbench-root" className="deep-workbench-placeholder" role="status">
                <div className="mono">{copy.workbenchLoading}</div>
              </section>
            }
          >
            <WorkbenchDeepSuite
              activeModule={activeModule}
              setActiveModule={(mod) => startTransition(() => setActiveModule(mod))}
              suiteId={deferredSuiteId}
              setSuiteId={(next) => startTransition(() => setSuiteId(next))}
              mtuBytes={deferredMtuBytes}
              setMtuBytes={setMtuBytes}
              certChainLength={deferredCertChainLength}
              setCertChainLength={setCertChainLength}
              networkRttMs={deferredNetworkRttMs}
              setNetworkRttMs={setNetworkRttMs}
              isIpv6={deferredIsIpv6}
              setIsIpv6={setIsIpv6}
              shorQubitCount={deferredShorQubitCount}
              shelfLifeYears={deferredShelfLifeYears}
              setShelfLifeYears={setShelfLifeYears}
              migrationYears={deferredMigrationYears}
              setMigrationYears={setMigrationYears}
              crqcHorizonYears={deferredCrqcHorizonYears}
              setCrqcHorizonYears={setCrqcHorizonYears}
              lang={lang}
            />
          </Suspense>
        ) : (
          <section id="deep-workbench-root" className="deep-workbench-placeholder" role="status">
            <div className="mono">{copy.workbenchLoading}</div>
          </section>
        )}
      </main>

      <footer className="footer-bar">
        <div className="footer-inner">
          <span>{copy.footerLeft}</span>
          <span>{copy.footerRight}</span>
        </div>
      </footer>

      {showShortcuts && (
        <aside
          data-testid="shortcut-legend-pill"
          className="shortcut-popover"
          aria-label={copy.shortcutTitle}
        >
          <div className="shortcut-head">
            <span>{copy.shortcutTitle}</span>
            <button
              type="button"
              onClick={() => setShowShortcuts(false)}
              className="btn sm"
              style={{ padding: '2px 6px', fontSize: 9 }}
            >
              {copy.shortcutClose}
            </button>
          </div>
          <div className="shortcut-grid">
            <div className="shortcut-row">
              <span>Labs</span>
              <kbd className="shortcut-kbd">1-6</kbd>
            </div>
            <div className="shortcut-row">
              <span>Play / Pause</span>
              <kbd className="shortcut-kbd">Space</kbd>
            </div>
            <div className="shortcut-row">
              <span>Guided Tour</span>
              <kbd className="shortcut-kbd">T</kbd>
            </div>
            <div className="shortcut-row">
              <span>Vault Audio</span>
              <kbd className="shortcut-kbd">M</kbd>
            </div>
            <div className="shortcut-row">
              <span>Cutaway</span>
              <kbd className="shortcut-kbd">C</kbd>
            </div>
            <div className="shortcut-row">
              <span>Day / Dusk</span>
              <kbd className="shortcut-kbd">D</kbd>
            </div>
            <div className="shortcut-row">
              <span>Reset Cam</span>
              <kbd className="shortcut-kbd">R</kbd>
            </div>
            <div className="shortcut-row">
              <span>EN / VI</span>
              <kbd className="shortcut-kbd">L</kbd>
            </div>
          </div>
        </aside>
      )}

      {docsOpen && (
        <Suspense fallback={null}>
          <ProjectDocsDrawer
            isOpen={docsOpen}
            onClose={() => setDocsOpen(false)}
            lang={lang}
            hideLauncher
          />
        </Suspense>
      )}
    </div>
  );
};

export default App;
