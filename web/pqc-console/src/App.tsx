import React, { useMemo, useState } from 'react';
import { analyzeHandshake, evaluateMoscaRisk } from './engines/pqcEngine';
import { Lang, UI_COPY } from './i18n/translations';
import { WorkbenchTabLattice } from './components/WorkbenchTabLattice';
import { WorkbenchTabWebCrypto } from './components/WorkbenchTabWebCrypto';
import { WorkbenchTabCbom } from './components/WorkbenchTabCbom';
import { WorkbenchTabCnsaKms } from './components/WorkbenchTabCnsaKms';

type ActiveTab = 'LATTICE' | 'WEBCRYPTO' | 'CBOM' | 'CNSA_KMS';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('LATTICE');
  const [lang, setLang] = useState<Lang>('EN');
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
          />
        )}

        {activeTab === 'WEBCRYPTO' && <WorkbenchTabWebCrypto lang={lang} />}

        {activeTab === 'CBOM' && <WorkbenchTabCbom crqcHorizonYears={crqcHorizonYears} lang={lang} />}

        {activeTab === 'CNSA_KMS' && (
          <WorkbenchTabCnsaKms
            lang={lang}
            handshakeResult={handshakeResult}
            moscaResult={moscaResult}
            shorQubitCount={shorQubitCount}
          />
        )}
      </main>

      <footer className="footer-bar">
        <div className="footer-inner">
          <span>{copy.footerLeft}</span>
          <span>{copy.footerRight}</span>
        </div>
      </footer>
    </div>
  );
};

export default App;
