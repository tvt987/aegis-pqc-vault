import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { analyzeHandshake, evaluateMoscaRisk } from './engines/pqcEngine';
import { Lang, UI_COPY } from './i18n/translations';
import { WorkbenchTabLattice } from './components/WorkbenchTabLattice';

const WorkbenchTabWebCrypto = lazy(() => import('./components/WorkbenchTabWebCrypto'));
const WorkbenchTabCbom = lazy(() => import('./components/WorkbenchTabCbom'));
const WorkbenchTabCnsaKms = lazy(() => import('./components/WorkbenchTabCnsaKms'));

type ActiveTab = 'LATTICE' | 'WEBCRYPTO' | 'CBOM' | 'CNSA_KMS';

const ArchitecturalSkeleton: React.FC<{ label: string }> = ({ label }) => (
  <div className="arch-skeleton" role="status" aria-live="polite">
    <div className="mono" style={{ fontSize: 11, fontWeight: 700, color: '#1d4ed8' }}>
      {label}
    </div>
    <div className="arch-skeleton-bar" style={{ width: '42%' }} />
    <div className="arch-skeleton-bar" style={{ width: '88%' }} />
    <div className="arch-skeleton-bar" style={{ width: '74%' }} />
    <div className="arch-skeleton-bar" style={{ width: '61%' }} />
  </div>
);

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('LATTICE');
  const [lang, setLang] = useState<Lang>('EN');
  const [stagePaused, setStagePaused] = useState(false);
  const [cameraResetTick, setCameraResetTick] = useState(0);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const copy = UI_COPY[lang];

  // Shared deterministic engine state
  const [suiteId, setSuiteId] = useState<string>('TLS13_X25519MLKEM768_ECDSA');
  const [mtuBytes, setMtuBytes] = useState<number>(1500);
  const [certChainLength, setCertChainLength] = useState<number>(2);
  const [networkRttMs, setNetworkRttMs] = useState<number>(22);
  const [isIpv6, setIsIpv6] = useState<boolean>(false);
  const [shorAttackActive, setShorAttackActive] = useState<boolean>(false);
  const [shorQubitCount, setShorQubitCount] = useState<number>(4_000_000);

  // Mosca HNDL risk parameters
  const [shelfLifeYears, setShelfLifeYears] = useState<number>(12);
  const [migrationYears, setMigrationYears] = useState<number>(3);
  const [crqcHorizonYears, setCrqcHorizonYears] = useState<number>(9);

  const handshakeResult = useMemo(
    () =>
      analyzeHandshake({
        suiteId,
        mtuBytes,
        certChainLength,
        networkRttMs,
        isIpv6
      }),
    [suiteId, mtuBytes, certChainLength, networkRttMs, isIpv6]
  );

  const moscaResult = useMemo(
    () =>
      evaluateMoscaRisk({
        dataShelfLifeYears: shelfLifeYears,
        migrationDurationYears: migrationYears,
        quantumCrqcHorizonYears: crqcHorizonYears,
        isQuantumSafeSuite: handshakeResult.isQuantumSafe,
        baseYear: 2026
      }),
    [shelfLifeYears, migrationYears, crqcHorizonYears, handshakeResult.isQuantumSafe]
  );

  useEffect(() => {
    const TAB_ORDER: readonly ActiveTab[] = ['LATTICE', 'WEBCRYPTO', 'CBOM', 'CNSA_KMS'];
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

      if (e.key >= '1' && e.key <= '4') {
        const nextTab = TAB_ORDER[Number(e.key) - 1];
        if (nextTab) setActiveTab(nextTab);
      } else if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        setStagePaused((p) => !p);
      } else if (e.key === 'r' || e.key === 'R') {
        setCameraResetTick((c) => c + 1);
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
  }, []);

  return (
    <div className="app-shell">
      <header className="masthead">
        <div className="masthead-inner">
          <div className="brand-block">
            <div className="brand-mark" aria-hidden="true">
              <div className="brand-mark-inner" />
            </div>
            <div>
              <h1 className="brand-title">AEGIS PQC VAULT</h1>
              <p className="brand-subtitle">{copy.brandSubtitle}</p>
            </div>
          </div>

          <div className="masthead-telemetry">
            <span className="spec-pill cobalt">NIST FIPS 203 ML-KEM</span>
            <span className="spec-pill cobalt">NIST FIPS 204 ML-DSA</span>
            <span
              className={`spec-pill ${
                shorAttackActive && !handshakeResult.isQuantumSafe
                  ? 'crimson'
                  : handshakeResult.isQuantumSafe
                    ? 'emerald'
                    : 'amber'
              }`}
            >
              {shorAttackActive && !handshakeResult.isQuantumSafe
                ? copy.statusBreach
                : handshakeResult.isQuantumSafe
                  ? `ACTIVE: ${handshakeResult.ianaCodePoint}`
                  : copy.statusClassical}
            </span>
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
              title={copy.shortcutLegend}
              className={`btn sm ${showShortcuts ? 'active-toggle' : ''}`}
            >
              ?
            </button>
          </div>
        </div>
      </header>

      <nav className="tab-bar-wrap" aria-label="Workbench Views">
        <div className="tab-bar">
          <button
            type="button"
            className={`tab-btn ${activeTab === 'LATTICE' ? 'active' : ''}`}
            onClick={() => setActiveTab('LATTICE')}
          >
            {copy.tab01}
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'WEBCRYPTO' ? 'active' : ''}`}
            onClick={() => setActiveTab('WEBCRYPTO')}
          >
            {copy.tab02}
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'CBOM' ? 'active' : ''}`}
            onClick={() => setActiveTab('CBOM')}
          >
            {copy.tab03}
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'CNSA_KMS' ? 'active' : ''}`}
            onClick={() => setActiveTab('CNSA_KMS')}
          >
            {copy.tab04}
          </button>
        </div>
      </nav>

      <main className="main-container">
        {activeTab === 'LATTICE' && (
          <WorkbenchTabLattice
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
            shorAttackActive={shorAttackActive}
            setShorAttackActive={setShorAttackActive}
            shorQubitCount={shorQubitCount}
            setShorQubitCount={setShorQubitCount}
            shelfLifeYears={shelfLifeYears}
            setShelfLifeYears={setShelfLifeYears}
            migrationYears={migrationYears}
            setMigrationYears={setMigrationYears}
            crqcHorizonYears={crqcHorizonYears}
            setCrqcHorizonYears={setCrqcHorizonYears}
            handshakeResult={handshakeResult}
            moscaResult={moscaResult}
            lang={lang}
            stagePaused={stagePaused}
            cameraResetTick={cameraResetTick}
            onTogglePause={() => setStagePaused((p) => !p)}
          />
        )}

        {activeTab === 'WEBCRYPTO' && (
          <Suspense fallback={<ArchitecturalSkeleton label={copy.loadingModule} />}>
            <WorkbenchTabWebCrypto lang={lang} />
          </Suspense>
        )}

        {activeTab === 'CBOM' && (
          <Suspense fallback={<ArchitecturalSkeleton label={copy.loadingModule} />}>
            <WorkbenchTabCbom crqcHorizonYears={crqcHorizonYears} lang={lang} />
          </Suspense>
        )}

        {activeTab === 'CNSA_KMS' && (
          <Suspense fallback={<ArchitecturalSkeleton label={copy.loadingModule} />}>
            <WorkbenchTabCnsaKms
              lang={lang}
              handshakeResult={handshakeResult}
              moscaResult={moscaResult}
              shorQubitCount={shorQubitCount}
            />
          </Suspense>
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
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border-hairline)', paddingBottom: 6 }}>
            <span style={{ fontWeight: 700, color: 'var(--cobalt)', fontSize: 10 }}>{copy.shortcutTitle}</span>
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
              <span>{copy.shortcutTabs}</span>
              <kbd className="shortcut-kbd">1-4</kbd>
            </div>
            <div className="shortcut-row">
              <span>{copy.shortcutPlayPause}</span>
              <kbd className="shortcut-kbd">Space</kbd>
            </div>
            <div className="shortcut-row">
              <span>{copy.shortcutResetCam}</span>
              <kbd className="shortcut-kbd">R</kbd>
            </div>
            <div className="shortcut-row">
              <span>{copy.shortcutLang}</span>
              <kbd className="shortcut-kbd">L</kbd>
            </div>
            <div className="shortcut-row" style={{ gridColumn: '1 / -1', borderTop: '1px solid var(--border-hairline)', paddingTop: 6 }}>
              <span>{copy.shortcutLegend}</span>
              <kbd className="shortcut-kbd">?</kbd>
            </div>
          </div>
        </aside>
      )}
    </div>
  );
};

export default App;
