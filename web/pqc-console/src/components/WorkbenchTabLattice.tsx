import React, { Suspense, lazy } from 'react';
import {
  HandshakeAnalysisResult,
  MoscaRiskResult,
  NIST_FIPS_PRIMITIVES,
  TLS_SUITE_LIST
} from '../engines/pqcEngine';
import { Lang, UI_COPY } from '../i18n/translations';
import { HandshakeMoscaChart } from './HandshakeMoscaChart';

const LatticeFortress3D = lazy(() => import('./LatticeFortress3D'));
const QuicTransportBenchPanel = lazy(() => import('./QuicTransportBenchPanel'));

interface WorkbenchTabLatticeProps {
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
  shorAttackActive: boolean;
  setShorAttackActive: (v: boolean) => void;
  shorQubitCount: number;
  setShorQubitCount: (v: number) => void;
  shelfLifeYears: number;
  setShelfLifeYears: (v: number) => void;
  migrationYears: number;
  setMigrationYears: (v: number) => void;
  crqcHorizonYears: number;
  setCrqcHorizonYears: (v: number) => void;
  handshakeResult: HandshakeAnalysisResult;
  moscaResult: MoscaRiskResult;
  lang: Lang;
  stagePaused?: boolean;
  cameraResetTick?: number;
  onTogglePause?: () => void;
}

export const WorkbenchTabLattice: React.FC<WorkbenchTabLatticeProps> = ({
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
  shorAttackActive,
  setShorAttackActive,
  shorQubitCount,
  setShorQubitCount,
  shelfLifeYears,
  setShelfLifeYears,
  migrationYears,
  setMigrationYears,
  crqcHorizonYears,
  setCrqcHorizonYears,
  handshakeResult,
  moscaResult,
  lang,
  stagePaused = false,
  cameraResetTick = 0,
  onTogglePause
}) => {
  const copy = UI_COPY[lang];

  const applyPreset = (preset: 'CLOUDFLARE_2026' | 'LEGACY_BREACH' | 'CNSA_VAULT' | 'VPN_MTU') => {
    if (preset === 'CLOUDFLARE_2026') {
      setSuiteId('TLS13_X25519MLKEM768_ECDSA');
      setMtuBytes(1500);
      setIsIpv6(false);
      setCertChainLength(2);
      setNetworkRttMs(22);
      setShelfLifeYears(10);
      setMigrationYears(2.5);
      setCrqcHorizonYears(9);
      setShorQubitCount(4_000_000);
      setShorAttackActive(false);
    } else if (preset === 'LEGACY_BREACH') {
      setSuiteId('TLS13_RSA2048_LEGACY');
      setMtuBytes(1500);
      setIsIpv6(false);
      setCertChainLength(2);
      setNetworkRttMs(26);
      setShelfLifeYears(15);
      setMigrationYears(3.5);
      setCrqcHorizonYears(9);
      setShorQubitCount(20_000_000);
      setShorAttackActive(true);
    } else if (preset === 'CNSA_VAULT') {
      setSuiteId('TLS13_MLKEM1024_MLDSA87');
      setMtuBytes(1500);
      setIsIpv6(false);
      setCertChainLength(3);
      setNetworkRttMs(28);
      setShelfLifeYears(25);
      setMigrationYears(3);
      setCrqcHorizonYears(8);
      setShorQubitCount(20_000_000);
      setShorAttackActive(true);
    } else {
      setSuiteId('TLS13_X25519MLKEM768_MLDSA65');
      setMtuBytes(1420);
      setIsIpv6(true);
      setCertChainLength(2);
      setNetworkRttMs(38);
      setShelfLifeYears(12);
      setMigrationYears(3);
      setCrqcHorizonYears(9);
      setShorQubitCount(2_000_000);
      setShorAttackActive(false);
    }
  };

  return (
    <div>
      {/* Scenario Presets + Shor Attack Trigger */}
      <div className="preset-strip">
        <div className="btn-row" style={{ alignItems: 'center' }}>
          <span className="preset-label">{copy.scenarioPresets}</span>
          <button type="button" className="btn sm" onClick={() => applyPreset('CLOUDFLARE_2026')}>
            {copy.presetHybridEdge}
          </button>
          <button type="button" className="btn sm" onClick={() => applyPreset('LEGACY_BREACH')}>
            {copy.presetLegacyBreach}
          </button>
          <button type="button" className="btn sm" onClick={() => applyPreset('CNSA_VAULT')}>
            {copy.presetCnsaVault}
          </button>
          <button type="button" className="btn sm" onClick={() => applyPreset('VPN_MTU')}>
            {copy.presetVpnMtu}
          </button>
        </div>

        <button
          type="button"
          className={`btn ${shorAttackActive ? 'danger' : 'danger-outline'}`}
          onClick={() => setShorAttackActive(!shorAttackActive)}
        >
          {shorAttackActive ? copy.stopShor : copy.injectShor}
        </button>
      </div>

      {/* Live Telemetry KPI Strip */}
      <div className="kpi-grid">
        <div
          className={`kpi-card ${
            shorAttackActive && !handshakeResult.isQuantumSafe
              ? 'accent-crimson'
              : handshakeResult.isQuantumSafe
                ? 'accent-emerald'
                : 'accent-amber'
          }`}
        >
          <div className="kpi-label">{copy.kpiQuantumPosture}</div>
          <div className="kpi-value">
            {handshakeResult.isQuantumSafe ? `NIST CAT ${handshakeResult.nistSecurityCategory}` : 'BROKEN'}
          </div>
          <div className="kpi-meta">IANA {handshakeResult.ianaCodePoint}</div>
        </div>

        <div className="kpi-card accent-cobalt">
          <div className="kpi-label">{copy.kpiTotalWire}</div>
          <div className="kpi-value">{handshakeResult.totalHandshakeBytes.toLocaleString()} B</div>
          <div className="kpi-meta">
            {handshakeResult.wireOverheadVsClassicalBytes >= 0 ? '+' : ''}
            {handshakeResult.wireOverheadVsClassicalBytes.toLocaleString()} B ({handshakeResult.wireOverheadRatio}x vs X25519)
          </div>
        </div>

        <div
          className={`kpi-card ${
            handshakeResult.fragmentationRisk === 'NONE'
              ? 'accent-emerald'
              : handshakeResult.fragmentationRisk === 'MODERATE'
                ? 'accent-amber'
                : 'accent-crimson'
          }`}
        >
          <div className="kpi-label">{copy.kpiClientHelloMss}</div>
          <div className="kpi-value">
            {handshakeResult.clientHelloBytes} / {handshakeResult.mssBytes} B
          </div>
          <div className="kpi-meta">
            {handshakeResult.clientHelloPackets} TCP SEG | SERVER: {handshakeResult.serverFlightPackets} PKTS
          </div>
        </div>

        <div className="kpi-card accent-cobalt">
          <div className="kpi-label">{copy.kpiTlsLatency}</div>
          <div className="kpi-value">{handshakeResult.totalHandshakeLatencyMs.toFixed(2)} ms</div>
          <div className="kpi-meta">
            NET {handshakeResult.networkLatencyMs.toFixed(1)}ms + CPU {handshakeResult.cryptoCpuMs.toFixed(3)}ms
          </div>
        </div>

        <div
          className={`kpi-card ${
            moscaResult.riskLevel === 'MITIGATED'
              ? 'accent-emerald'
              : moscaResult.riskLevel === 'CRITICAL'
                ? 'accent-crimson'
                : 'accent-amber'
          }`}
        >
          <div className="kpi-label">{copy.kpiMoscaHndl}</div>
          <div className="kpi-value">{moscaResult.riskLevel}</div>
          <div className="kpi-meta">
            X+Y={moscaResult.totalProtectionHorizonYears}y vs Z={moscaResult.quantumCrqcHorizonYears}y
          </div>
        </div>
      </div>

      {/* Left Control Column + Right 3D Lattice Viewport */}
      <div className="lattice-layout">
        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">{copy.panelHandshakeParams}</h2>
          </div>
          <div className="panel-body">
            <div className="control-group">
              <label className="control-label" htmlFor="suite-select">
                <span>{copy.lblSuiteProfile}</span>
              </label>
              <select
                id="suite-select"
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

            <div className="control-group">
              <div className="control-label">
                <span>{copy.lblPathMtu}</span>
                <span className="control-val">
                  {mtuBytes} B (MSS {handshakeResult.mssBytes} B)
                </span>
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
                  IPv4 (40B HDR)
                </button>
                <button
                  type="button"
                  className={`btn sm ${isIpv6 ? 'active-toggle' : ''}`}
                  onClick={() => setIsIpv6(true)}
                >
                  IPv6 (60B HDR)
                </button>
              </div>
            </div>

            <div className="control-group">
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

            <div className="control-group">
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

            <hr style={{ border: 'none', borderTop: '1px solid #cbd5e1', margin: '14px 0' }} />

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

            <div className="control-group" style={{ marginBottom: 8 }}>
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

            <div
              className={`callout-box ${handshakeResult.isQuantumSafe ? 'safe' : 'breach'}`}
              style={{ marginTop: 12 }}
            >
              {handshakeResult.recommendation}
            </div>
          </div>
        </div>

        <Suspense
          fallback={
            <div className="panel arch-skeleton" role="status" aria-live="polite">
              <div className="mono" style={{ fontSize: 11, fontWeight: 700, color: '#1d4ed8' }}>
                {copy.loadingModule}
              </div>
              <div className="arch-skeleton-bar" style={{ width: '50%' }} />
              <div className="arch-skeleton-bar" style={{ width: '90%', height: 220 }} />
              <div className="arch-skeleton-bar" style={{ width: '70%' }} />
            </div>
          }
        >
          <LatticeFortress3D
            suiteId={handshakeResult.suiteId}
            isQuantumSafe={handshakeResult.isQuantumSafe}
            isHybrid={handshakeResult.isHybrid}
            nistCategory={handshakeResult.nistSecurityCategory}
            shorAttackActive={shorAttackActive}
            shorQubitCount={shorQubitCount}
            setShorQubitCount={setShorQubitCount}
            fragmentationRisk={handshakeResult.fragmentationRisk}
            clientHelloBytes={handshakeResult.clientHelloBytes}
            totalHandshakeBytes={handshakeResult.totalHandshakeBytes}
            lang={lang}
            paused={stagePaused}
            cameraResetTick={cameraResetTick}
            onTogglePause={onTogglePause}
          />
        </Suspense>
      </div>

      {/* Dual Analytical SVG Charts */}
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

      {/* v3.0 QUIC vs TCP IW10 Packet-Loss & Anti-Amplification Stress Benchmarker */}
      <Suspense
        fallback={
          <div className="panel arch-skeleton" style={{ marginTop: 16 }} role="status">
            <div className="mono" style={{ fontSize: 11, fontWeight: 700, color: '#1d4ed8' }}>
              {copy.loadingModule}
            </div>
            <div className="arch-skeleton-bar" style={{ width: '65%' }} />
            <div className="arch-skeleton-bar" style={{ width: '92%' }} />
          </div>
        }
      >
        <QuicTransportBenchPanel
          mtuBytes={mtuBytes}
          certChainLength={certChainLength}
          lang={lang}
        />
      </Suspense>

      {/* Authoritative NIST FIPS 203 / 204 Parameter Reference Table */}
      <div className="panel cv-auto" style={{ marginTop: 16 }}>
        <div className="panel-header">
          <h3 className="panel-title">{copy.matrixTitle}</h3>
          <span className="mono" style={{ fontSize: 11, color: '#64748b' }}>
            {copy.matrixParityNote}
          </span>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>PRIMITIVE</th>
                <th>STANDARD</th>
                <th>NIST CAT</th>
                <th>PUBLIC KEY (B)</th>
                <th>PRIVATE KEY (B)</th>
                <th>CT / SIG (B)</th>
                <th>SHARED SECRET (B)</th>
                <th>MODULUS q</th>
                <th>QUANTUM SAFE</th>
              </tr>
            </thead>
            <tbody className="mono">
              {Object.values(NIST_FIPS_PRIMITIVES).map((p) => (
                <tr key={p.id}>
                  <td className="nowrap" style={{ fontWeight: 700, color: '#0f172a' }}>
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
  );
};
