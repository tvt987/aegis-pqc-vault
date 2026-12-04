import React, { useMemo, useState } from 'react';
import { analyzeHandshake, evaluateMoscaRisk } from './engines/pqcEngine';
import { WorkbenchTabLattice } from './components/WorkbenchTabLattice';
import { WorkbenchTabWebCrypto } from './components/WorkbenchTabWebCrypto';
import { WorkbenchTabCbom } from './components/WorkbenchTabCbom';

type ActiveTab = 'LATTICE' | 'WEBCRYPTO' | 'CBOM';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('LATTICE');

  // Shared deterministic engine state
  const [suiteId, setSuiteId] = useState<string>('TLS13_X25519MLKEM768_ECDSA');
  const [mtuBytes, setMtuBytes] = useState<number>(1500);
  const [certChainLength, setCertChainLength] = useState<number>(2);
  const [networkRttMs, setNetworkRttMs] = useState<number>(22);
  const [isIpv6, setIsIpv6] = useState<boolean>(false);
  const [shorAttackActive, setShorAttackActive] = useState<boolean>(false);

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
              <p className="brand-subtitle">
                POST-QUANTUM CRYPTOGRAPHY MIGRATION &amp; ZERO-TRUST KMS WORKBENCH
              </p>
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
                ? 'SHOR CRQC BREACH ACTIVE'
                : handshakeResult.isQuantumSafe
                  ? `ACTIVE: ${handshakeResult.ianaCodePoint}`
                  : 'CLASSICAL HNDL EXPOSURE'}
            </span>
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
            01 // 3D LATTICE FORTRESS &amp; HYBRID TLS 1.3
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'WEBCRYPTO' ? 'active' : ''}`}
            onClick={() => setActiveTab('WEBCRYPTO')}
          >
            02 // LIVE WEBCRYPTO AES-256-GCM &amp; HKDF SEAL LAB
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'CBOM' ? 'active' : ''}`}
            onClick={() => setActiveTab('CBOM')}
          >
            03 // ENTERPRISE CBOM SCANNER &amp; MIGRATION PLAYBOOK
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
            shelfLifeYears={shelfLifeYears}
            setShelfLifeYears={setShelfLifeYears}
            migrationYears={migrationYears}
            setMigrationYears={setMigrationYears}
            crqcHorizonYears={crqcHorizonYears}
            setCrqcHorizonYears={setCrqcHorizonYears}
            handshakeResult={handshakeResult}
            moscaResult={moscaResult}
          />
        )}

        {activeTab === 'WEBCRYPTO' && <WorkbenchTabWebCrypto />}

        {activeTab === 'CBOM' && <WorkbenchTabCbom crqcHorizonYears={crqcHorizonYears} />}
      </main>

      <footer className="footer-bar">
        <div className="footer-inner">
          <span>
            AEGIS PQC VAULT // DETERMINISTIC .NET 10 + TYPESCRIPT CRYPTO-AGILITY TWIN // ZERO BACKEND COLD-START
          </span>
          <span>ARCHITECT: TRUONG VAN TINH (github.com/tvt987/aegis-pqc-vault)</span>
        </div>
      </footer>
    </div>
  );
};

export default App;
