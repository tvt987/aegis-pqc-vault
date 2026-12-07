import React, { startTransition, useDeferredValue, useMemo } from 'react';
import {
  NIST_FIPS_PRIMITIVES,
  TLS_SUITE_LIST,
  analyzeHandshake,
  evaluateMoscaRisk
} from '../engines/pqcEngine';
import { Lang, UI_COPY } from '../i18n/translations';
import { HandshakeMoscaChart } from './HandshakeMoscaChart';
import { QuicTransportBenchPanel } from './QuicTransportBenchPanel';
import { NttLatticeLabPanel } from './NttLatticeLabPanel';
import { WorkbenchTabWebCrypto } from './WorkbenchTabWebCrypto';
import { WorkbenchTabCbom } from './WorkbenchTabCbom';
import { WorkbenchTabCnsaKms } from './WorkbenchTabCnsaKms';

export type DeepModuleId = 'TLS_WIRE' | 'QUIC_BENCH' | 'NTT_SECURITY' | 'WEBCRYPTO' | 'CBOM' | 'CNSA_KMS';

export interface WorkbenchDeepSuiteProps {
  activeModule: DeepModuleId;
  setActiveModule: (m: DeepModuleId) => void;
  suiteId: string;
  setSuiteId: (v: string) => void;
  mtuBytes: number;
  setMtuBytes: (v: number) => void;
  certChainLength: number;
  setCertChainLength: (v: number) => void;
  networkRttMs: number;
  setNetworkRttMs: (v: number) => void;
  isIpv6: boolean;
  setIsIpv6: (v: boolean) => void;
  shorQubitCount: number;
  shelfLifeYears: number;
  setShelfLifeYears: (v: number) => void;
  migrationYears: number;
  setMigrationYears: (v: number) => void;
  crqcHorizonYears: number;
  setCrqcHorizonYears: (v: number) => void;
  lang: Lang;
}

const MODULE_LABELS: Record<Lang, Record<DeepModuleId, string>> = {
  EN: {
    TLS_WIRE: 'TLS 1.3 & Mosca',
    QUIC_BENCH: 'QUIC vs TCP Bench',
    NTT_SECURITY: 'NTT q=3329 & SVP',
    WEBCRYPTO: 'AEAD Seal Lab',
    CBOM: 'CBOM & IaC',
    CNSA_KMS: 'CNSA 2.0 & KMS'
  },
  VI: {
    TLS_WIRE: 'TLS 1.3 & Mosca',
    QUIC_BENCH: 'Đo QUIC / TCP',
    NTT_SECURITY: 'NTT q=3329 & SVP',
    WEBCRYPTO: 'Lab AEAD Seal',
    CBOM: 'CBOM & IaC',
    CNSA_KMS: 'CNSA 2.0 & KMS'
  }
};

export const WorkbenchDeepSuite: React.FC<WorkbenchDeepSuiteProps> = ({
  activeModule,
  setActiveModule,
  suiteId,
  setSuiteId,
  mtuBytes,
  setMtuBytes,
  certChainLength,
  setCertChainLength,
  networkRttMs,
  setNetworkRttMs,
  isIpv6,
  setIsIpv6,
  shorQubitCount,
  shelfLifeYears,
  setShelfLifeYears,
  migrationYears,
  setMigrationYears,
  crqcHorizonYears,
  setCrqcHorizonYears,
  lang
}) => {
  const copy = UI_COPY[lang];
  const modLabels = MODULE_LABELS[lang];

  const deferredSuiteId = useDeferredValue(suiteId);
  const deferredMtuBytes = useDeferredValue(mtuBytes);
  const deferredCertChainLength = useDeferredValue(certChainLength);
  const deferredNetworkRttMs = useDeferredValue(networkRttMs);
  const deferredIsIpv6 = useDeferredValue(isIpv6);
  const deferredShelfLifeYears = useDeferredValue(shelfLifeYears);
  const deferredMigrationYears = useDeferredValue(migrationYears);
  const deferredCrqcHorizonYears = useDeferredValue(crqcHorizonYears);

  const handshakeResult = useMemo(
    () =>
      analyzeHandshake({
        suiteId: deferredSuiteId,
        mtuBytes: deferredMtuBytes,
        certChainLength: deferredCertChainLength,
        networkRttMs: deferredNetworkRttMs,
        isIpv6: deferredIsIpv6
      }),
    [deferredSuiteId, deferredMtuBytes, deferredCertChainLength, deferredNetworkRttMs, deferredIsIpv6]
  );

  const moscaResult = useMemo(
    () =>
      evaluateMoscaRisk({
        dataShelfLifeYears: deferredShelfLifeYears,
        migrationDurationYears: deferredMigrationYears,
        quantumCrqcHorizonYears: deferredCrqcHorizonYears,
        isQuantumSafeSuite: handshakeResult.isQuantumSafe,
        baseYear: 2026
      }),
    [
      deferredShelfLifeYears,
      deferredMigrationYears,
      deferredCrqcHorizonYears,
      handshakeResult.isQuantumSafe
    ]
  );

  return (
    <section
      id="deep-workbench-root"
      className="deep-workbench-section"
      aria-label="Cryptographic Engineering Workbench"
    >
      <div className="workbench-nav-header">
        <div className="workbench-nav-title-wrap">
          <span className="workbench-kicker">
            {lang === 'VI' ? 'PHÒNG LAB MẬT MÃ CHUYÊN SÂU' : 'CRYPTOGRAPHIC ENGINEERING WORKBENCH'}
          </span>
          <span className="workbench-parity-tag">
            {lang === 'VI' ? 'ĐỒNG BỘ .NET 10 + GOLDEN VECTORS' : '.NET 10 + GOLDEN VECTORS PARITY'}
          </span>
        </div>

        <div className="workbench-tab-strip" role="tablist" aria-label="Deep Engineering Modules">
          {(
            [
              'TLS_WIRE',
              'QUIC_BENCH',
              'NTT_SECURITY',
              'WEBCRYPTO',
              'CBOM',
              'CNSA_KMS'
            ] as DeepModuleId[]
          ).map((modId) => (
            <button
              key={modId}
              type="button"
              role="tab"
              aria-selected={activeModule === modId}
              data-testid={`deep-tab-${modId.toLowerCase()}`}
              className={`deep-tab-btn ${activeModule === modId ? 'active' : ''}`}
              onClick={() => startTransition(() => setActiveModule(modId))}
            >
              {modLabels[modId]}
            </button>
          ))}
        </div>
      </div>

      {activeModule === 'TLS_WIRE' && (
        <div>
          <div className="two-col-equal" style={{ marginBottom: 16 }}>
            <div className="panel">
              <div className="panel-header">
                <h2 className="panel-title">{copy.panelHandshakeParams}</h2>
                <span className="spec-pill prussian">MSS {handshakeResult.mssBytes} B</span>
              </div>
              <div className="panel-body">
                <div className="control-group">
                  <label className="control-label" htmlFor="deep-suite-select">
                    <span>{copy.lblSuiteProfile}</span>
                  </label>
                  <select
                    id="deep-suite-select"
                    className="select-input"
                    value={suiteId}
                    onChange={(e) => setSuiteId(e.target.value)}
                  >
                    {TLS_SUITE_LIST.map((s) => (
                      <option key={s.suiteId} value={s.suiteId}>
                        {s.displayName}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="two-col-equal" style={{ gap: 12 }}>
                  <div className="control-group">
                    <div className="control-label">
                      <span>{copy.lblPathMtu}</span>
                      <span className="control-val">{mtuBytes} B</span>
                    </div>
                    <input
                      type="range"
                      aria-label="Network path MTU"
                      className="range-input"
                      min={1280}
                      max={1500}
                      step={4}
                      value={mtuBytes}
                      onChange={(e) => setMtuBytes(Number(e.target.value))}
                    />
                  </div>

                  <div className="control-group">
                    <div className="control-label">
                      <span>{copy.lblIpHeader}</span>
                      <span className="control-val">{isIpv6 ? 'IPv6 (60B)' : 'IPv4 (40B)'}</span>
                    </div>
                    <div className="btn-row">
                      <button
                        type="button"
                        className={`btn sm ${!isIpv6 ? 'active-toggle' : ''}`}
                        onClick={() => setIsIpv6(false)}
                      >
                        IPv4
                      </button>
                      <button
                        type="button"
                        className={`btn sm ${isIpv6 ? 'active-toggle' : ''}`}
                        onClick={() => setIsIpv6(true)}
                      >
                        IPv6
                      </button>
                    </div>
                  </div>
                </div>

                <div className="two-col-equal" style={{ gap: 12 }}>
                  <div className="control-group" style={{ marginBottom: 0 }}>
                    <div className="control-label">
                      <span>{copy.lblCertChain}</span>
                      <span className="control-val">{certChainLength} CERTS</span>
                    </div>
                    <input
                      type="range"
                      aria-label="Certificate chain depth"
                      className="range-input"
                      min={1}
                      max={4}
                      step={1}
                      value={certChainLength}
                      onChange={(e) => setCertChainLength(Number(e.target.value))}
                    />
                  </div>

                  <div className="control-group" style={{ marginBottom: 0 }}>
                    <div className="control-label">
                      <span>{copy.lblBaseRtt}</span>
                      <span className="control-val">{networkRttMs} ms</span>
                    </div>
                    <input
                      type="range"
                      aria-label="Network base RTT"
                      className="range-input"
                      min={4}
                      max={120}
                      step={2}
                      value={networkRttMs}
                      onChange={(e) => setNetworkRttMs(Number(e.target.value))}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="panel">
              <div className="panel-header">
                <h2 className="panel-title">
                  {lang === 'VI' ? 'THAM SỐ BẤT ĐẲNG THỨC MOSCA (X + Y > Z)' : 'MOSCA HNDL INEQUALITY (X + Y > Z)'}
                </h2>
                <span
                  className={`spec-pill ${
                    moscaResult.riskLevel === 'MITIGATED'
                      ? 'emerald'
                      : moscaResult.riskLevel === 'CRITICAL'
                        ? 'crimson'
                        : 'amber'
                  }`}
                >
                  {moscaResult.riskLevel}
                </span>
              </div>
              <div className="panel-body">
                <div className="control-group">
                  <div className="control-label">
                    <span>{copy.lblMoscaX}</span>
                    <span className="control-val">{shelfLifeYears} YRS</span>
                  </div>
                  <input
                    type="range"
                    aria-label="Mosca data shelf life years"
                    className="range-input"
                    min={1}
                    max={25}
                    step={1}
                    value={shelfLifeYears}
                    onChange={(e) => setShelfLifeYears(Number(e.target.value))}
                  />
                </div>

                <div className="control-group">
                  <div className="control-label">
                    <span>{copy.lblMoscaY}</span>
                    <span className="control-val">{migrationYears} YRS</span>
                  </div>
                  <input
                    type="range"
                    aria-label="Mosca migration duration years"
                    className="range-input"
                    min={0.5}
                    max={8}
                    step={0.5}
                    value={migrationYears}
                    onChange={(e) => setMigrationYears(Number(e.target.value))}
                  />
                </div>

                <div className="control-group">
                  <div className="control-label">
                    <span>{copy.lblMoscaZ}</span>
                    <span className="control-val">
                      {crqcHorizonYears} YRS ({2026 + crqcHorizonYears})
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label="Mosca CRQC horizon years"
                    className="range-input"
                    min={4}
                    max={20}
                    step={1}
                    value={crqcHorizonYears}
                    onChange={(e) => setCrqcHorizonYears(Number(e.target.value))}
                  />
                </div>

                <div className={`callout-box ${handshakeResult.isQuantumSafe ? 'safe' : 'breach'}`}>
                  {handshakeResult.recommendation}
                </div>
              </div>
            </div>
          </div>

          <HandshakeMoscaChart
            activeSuiteId={suiteId}
            mtuBytes={mtuBytes}
            certChainLength={certChainLength}
            networkRttMs={networkRttMs}
            isIpv6={isIpv6}
            moscaResult={moscaResult}
            onSelectSuite={setSuiteId}
            lang={lang}
          />

          <div className="panel cv-auto" style={{ marginTop: 16 }}>
            <div className="panel-header">
              <h3 className="panel-title">{copy.matrixTitle}</h3>
              <span className="mono" style={{ fontSize: 11, color: '#475569' }}>
                {copy.matrixParityNote}
              </span>
            </div>
            <div className="table-wrap scroll-contain">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>PRIMITIVE</th>
                    <th>STANDARD</th>
                    <th>NIST CAT</th>
                    <th>PUBLIC KEY (B)</th>
                    <th>PRIVATE KEY (B)</th>
                    <th>CT / SIG (B)</th>
                    <th>SECRET (B)</th>
                    <th>MODULUS q</th>
                    <th>STATUS</th>
                  </tr>
                </thead>
                <tbody className="mono">
                  {Object.values(NIST_FIPS_PRIMITIVES).map((p) => (
                    <tr key={p.id}>
                      <td className="nowrap" style={{ fontWeight: 700 }}>
                        {p.id}
                      </td>
                      <td className="nowrap">{p.standard}</td>
                      <td className="nowrap">
                        {p.securityCategory > 0 ? `CAT ${p.securityCategory}` : 'LEGACY'}
                      </td>
                      <td className="nowrap">{p.publicKeyBytes.toLocaleString()}</td>
                      <td className="nowrap">{p.privateKeyBytes.toLocaleString()}</td>
                      <td className="nowrap">{p.ciphertextOrSignatureBytes.toLocaleString()}</td>
                      <td className="nowrap">{p.sharedSecretBytes > 0 ? p.sharedSecretBytes : '--'}</td>
                      <td className="nowrap">{p.modulusQ > 0 ? p.modulusQ.toLocaleString() : 'N/A'}</td>
                      <td className="nowrap">
                        <span className={`severity-badge ${p.isQuantumSafe ? 'COMPLIANT' : 'CRITICAL'}`}>
                          {p.isQuantumSafe ? 'QUANTUM-SAFE' : 'SHOR BROKEN'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeModule === 'QUIC_BENCH' && (
        <QuicTransportBenchPanel mtuBytes={mtuBytes} certChainLength={certChainLength} lang={lang} />
      )}

      {activeModule === 'NTT_SECURITY' && <NttLatticeLabPanel lang={lang} />}

      {activeModule === 'WEBCRYPTO' && <WorkbenchTabWebCrypto lang={lang} />}

      {activeModule === 'CBOM' && (
        <WorkbenchTabCbom crqcHorizonYears={crqcHorizonYears} lang={lang} />
      )}

      {activeModule === 'CNSA_KMS' && (
        <WorkbenchTabCnsaKms
          lang={lang}
          handshakeResult={handshakeResult}
          moscaResult={moscaResult}
          shorQubitCount={shorQubitCount}
        />
      )}
    </section>
  );
};

export default WorkbenchDeepSuite;
