import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { HERO_COPY, HERO_SUITES, computeHeroTelemetry } from './engines/heroSummary';
import {
  VaultActivityState,
  VaultCeremonyPhaseId,
  advanceVaultActivityState,
  createVaultActivityState,
  selectVaultCeremonyPhase,
  toggleVaultAutoCycle
} from './engines/vaultActivityDirector';
import type { Lang } from './i18n/translations';
import type { VaultLightingMode } from './graphics/proceduralPmrem';
import type { VaultCameraPreset, VaultPickTargetId } from './graphics/vaultOrreryScene';
import type { DeepModuleId } from './components/WorkbenchDeepSuite';

const VaultOrreryStage3D = lazy(() => import('./components/VaultOrreryStage3D'));
const WorkbenchDeepSuite = lazy(() => import('./components/WorkbenchDeepSuite'));
const ProjectDocsDrawer = lazy(() => import('./components/ProjectDocsDrawer'));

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

  // Mosca HNDL risk parameters
  const [shelfLifeYears, setShelfLifeYears] = useState<number>(12);
  const [migrationYears, setMigrationYears] = useState<number>(3);
  const [crqcHorizonYears, setCrqcHorizonYears] = useState<number>(9);

  const copy = HERO_COPY[lang];

  // Rule 5: Defer single workbench-deep chunk until after initial hero paint (<= 4 T=0 JS chunks!)
  useEffect(() => {
    const timer = window.setTimeout(() => setDeepMounted(true), 220);
    return () => window.clearTimeout(timer);
  }, []);

  // Wave 18 Living Ceremony Auto-Cycle Timer (0 overhead when disabled or paused)
  useEffect(() => {
    if (!ceremonyState.autoCycle || stagePaused) return;
    const id = window.setInterval(() => {
      setCeremonyState((prev) => advanceVaultActivityState(prev, 0.25, false));
    }, 250);
    return () => window.clearInterval(id);
  }, [ceremonyState.autoCycle, stagePaused]);

  const heroStats = useMemo(
    () =>
      computeHeroTelemetry({
        suiteId,
        mtuBytes,
        certChainLength,
        isIpv6,
        shelfLifeYears,
        migrationYears,
        crqcHorizonYears,
        shorQubitCount
      }),
    [
      suiteId,
      mtuBytes,
      certChainLength,
      isIpv6,
      shelfLifeYears,
      migrationYears,
      crqcHorizonYears,
      shorQubitCount
    ]
  );

  const applyPreset = (preset: 'HYBRID' | 'BREACH' | 'CNSA' | 'VPN') => {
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
  };

  const handleCameraPresetChange = useCallback((preset: VaultCameraPreset) => {
    setCameraPreset(preset);
    if (preset === 'HSM_CUTAWAY') {
      setCutawayActive(true);
    }
  }, []);

  const handleToggleCutaway = useCallback(() => {
    setCutawayActive((prev) => {
      const next = !prev;
      setCameraPreset(next ? 'HSM_CUTAWAY' : 'HERO');
      return next;
    });
  }, []);

  const handleToggleShor = useCallback(() => {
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
  }, []);

  const handleSelectCeremonyPhase = useCallback((phaseId: VaultCeremonyPhaseId) => {
    setCeremonyState((prev) => selectVaultCeremonyPhase(prev, phaseId));
    if (phaseId === 'QUANTUM_ATTACK') {
      setShorAttackActive(true);
      setCameraPreset((cam) => (cam === 'HSM_CUTAWAY' ? 'HERO' : cam));
    } else {
      setShorAttackActive(false);
    }
  }, []);

  const handleToggleCeremonyAutoCycle = useCallback(() => {
    setCeremonyState((prev) => toggleVaultAutoCycle(prev));
  }, []);

  const handlePickTarget = useCallback((targetId: VaultPickTargetId) => {
    if (targetId === 'ml-kem-core') {
      setSuiteId((prev) =>
        prev === 'TLS13_MLKEM1024_MLDSA87'
          ? 'TLS13_X25519MLKEM768_ECDSA'
          : 'TLS13_MLKEM1024_MLDSA87'
      );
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
  }, []);

  const jumpToModule = (mod: DeepModuleId) => {
    setDeepMounted(true);
    setActiveModule(mod);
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
          setDeepMounted(true);
          setActiveModule(nextMod);
        }
      } else if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        setStagePaused((p) => !p);
      } else if (e.key === 'r' || e.key === 'R') {
        setCameraPreset('HERO');
        setCameraResetTick((c) => c + 1);
      } else if (e.key === 'c' || e.key === 'C') {
        handleToggleCutaway();
      } else if (e.key === 'd' || e.key === 'D') {
        setLightingMode((m) => (m === 'DAYLIGHT' ? 'VAULT_DUSK' : 'DAYLIGHT'));
      } else if (e.key === 'l' || e.key === 'L') {
        setLang((prev) => (prev === 'EN' ? 'VI' : 'EN'));
      } else if (e.key === '?') {
        setShowShortcuts((s) => !s);
      } else if (e.key === 'Escape') {
        setShowShortcuts(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [docsOpen, handleToggleCutaway]);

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
                onClick={() => setDocsOpen((open) => !open)}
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
                  onClick={() => setLang('EN')}
                >
                  EN
                </button>
                <button
                  type="button"
                  className={`lang-btn ${lang === 'VI' ? 'active' : ''}`}
                  onClick={() => setLang('VI')}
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
              shorQubitCount={shorQubitCount}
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
                autoCycleOff: copy.autoCycleOff
              }}
              onCameraPresetChange={handleCameraPresetChange}
              onLightingModeToggle={() =>
                setLightingMode((m) => (m === 'DAYLIGHT' ? 'VAULT_DUSK' : 'DAYLIGHT'))
              }
              onTogglePause={() => setStagePaused((p) => !p)}
              onPickTarget={handlePickTarget}
              onSelectCeremonyPhase={handleSelectCeremonyPhase}
              onToggleCeremonyAutoCycle={handleToggleCeremonyAutoCycle}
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
                  onChange={(e) => setSuiteId(e.target.value)}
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
              setActiveModule={setActiveModule}
              suiteId={suiteId}
              setSuiteId={setSuiteId}
              mtuBytes={mtuBytes}
              setMtuBytes={setMtuBytes}
              certChainLength={certChainLength}
              setCertChainLength={setCertChainLength}
              networkRttMs={networkRttMs}
              setNetworkRttMs={setNetworkRttMs}
              isIpv6={isIpv6}
              setIsIpv6={setIsIpv6}
              shorQubitCount={shorQubitCount}
              shelfLifeYears={shelfLifeYears}
              setShelfLifeYears={setShelfLifeYears}
              migrationYears={migrationYears}
              setMigrationYears={setMigrationYears}
              crqcHorizonYears={crqcHorizonYears}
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
