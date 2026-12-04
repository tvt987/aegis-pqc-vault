import React from 'react';
import {
  HandshakeAnalysisResult,
  MoscaRiskResult,
  NIST_FIPS_PRIMITIVES,
  TLS_SUITE_LIST
} from '../engines/pqcEngine';
import { LatticeFortress3D } from './LatticeFortress3D';
import { HandshakeMoscaChart } from './HandshakeMoscaChart';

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
  shelfLifeYears: number;
  setShelfLifeYears: (v: number) => void;
  migrationYears: number;
  setMigrationYears: (v: number) => void;
  crqcHorizonYears: number;
  setCrqcHorizonYears: (v: number) => void;
  handshakeResult: HandshakeAnalysisResult;
  moscaResult: MoscaRiskResult;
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
  shelfLifeYears,
  setShelfLifeYears,
  migrationYears,
  setMigrationYears,
  crqcHorizonYears,
  setCrqcHorizonYears,
  handshakeResult,
  moscaResult
}) => {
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
      setShorAttackActive(false);
    }
  };

  return (
    <div>
      {/* Scenario Presets + Shor Attack Trigger */}
      <div className="preset-strip">
        <div className="btn-row" style={{ alignItems: 'center' }}>
          <span className="preset-label">SCENARIO PRESETS:</span>
          <button type="button" className="btn sm" onClick={() => applyPreset('CLOUDFLARE_2026')}>
            IETF HYBRID EDGE (2026)
          </button>
          <button type="button" className="btn sm" onClick={() => applyPreset('LEGACY_BREACH')}>
            LEGACY RSA-2048 HNDL BREACH
          </button>
          <button type="button" className="btn sm" onClick={() => applyPreset('CNSA_VAULT')}>
            CNSA 2.0 CAT-5 VAULT
          </button>
          <button type="button" className="btn sm" onClick={() => applyPreset('VPN_MTU')}>
            WIREGUARD IPv6 MTU 1420
          </button>
        </div>

        <button
          type="button"
          className={`btn ${shorAttackActive ? 'danger' : 'danger-outline'}`}
          onClick={() => setShorAttackActive(!shorAttackActive)}
        >
          {shorAttackActive ? 'STOP SHOR CRQC ATTACK' : 'INJECT SHOR CRQC ATTACK'}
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
          <div className="kpi-label">QUANTUM POSTURE</div>
          <div className="kpi-value">
            {handshakeResult.isQuantumSafe ? `NIST CAT ${handshakeResult.nistSecurityCategory}` : 'BROKEN'}
          </div>
          <div className="kpi-meta">IANA {handshakeResult.ianaCodePoint}</div>
        </div>

        <div className="kpi-card accent-cobalt">
          <div className="kpi-label">TOTAL HANDSHAKE WIRE</div>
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
          <div className="kpi-label">CLIENT HELLO / MSS</div>
          <div className="kpi-value">
            {handshakeResult.clientHelloBytes} / {handshakeResult.mssBytes} B
          </div>
          <div className="kpi-meta">
            {handshakeResult.clientHelloPackets} TCP SEG | SERVER: {handshakeResult.serverFlightPackets} PKTS
          </div>
        </div>

        <div className="kpi-card accent-cobalt">
          <div className="kpi-label">ESTIMATED TLS LATENCY</div>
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
          <div className="kpi-label">MOSCA HNDL EXPOSURE</div>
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
            <h2 className="panel-title">HANDSHAKE &amp; MOSCA PARAMETERS</h2>
          </div>
          <div className="panel-body">
            <div className="control-group">
              <label className="control-label" htmlFor="suite-select">
                <span>TLS 1.3 CIPHER / KEM PROFILE</span>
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
                <span>NETWORK PATH MTU</span>
                <span className="control-val">
                  {mtuBytes} B (MSS {handshakeResult.mssBytes} B)
                </span>
              </div>
              <input
                type="range"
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
                <span>IP HEADER OVERHEAD</span>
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
                <span>X.509 CERT CHAIN DEPTH</span>
                <span className="control-val">{certChainLength} CERTS</span>
              </div>
              <input
                type="range"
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
                <span>NETWORK BASE RTT</span>
                <span className="control-val">{networkRttMs} ms</span>
              </div>
              <input
                type="range"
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
                <span>MOSCA X // DATA SHELF-LIFE</span>
                <span className="control-val">{shelfLifeYears} YRS</span>
              </div>
              <input
                type="range"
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
                <span>MOSCA Y // MIGRATION DURATION</span>
                <span className="control-val">{migrationYears} YRS</span>
              </div>
              <input
                type="range"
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
                <span>MOSCA Z // CRQC ARRIVAL HORIZON</span>
                <span className="control-val">{crqcHorizonYears} YRS ({2026 + crqcHorizonYears})</span>
              </div>
              <input
                type="range"
                className="range-input"
                min={4}
                max={20}
                step={1}
                value={crqcHorizonYears}
                onChange={(e) => setCrqcHorizonYears(Number(e.target.value))}
              />
            </div>

            <div
              className="hex-field"
              style={{
                marginTop: 12,
                background: handshakeResult.isQuantumSafe ? '#ecfdf5' : '#fef2f2',
                borderColor: handshakeResult.isQuantumSafe ? '#a7f3d0' : '#fecaca',
                color: handshakeResult.isQuantumSafe ? '#047857' : '#dc2626'
              }}
            >
              {handshakeResult.recommendation}
            </div>
          </div>
        </div>

        <LatticeFortress3D
          suiteId={handshakeResult.suiteId}
          isQuantumSafe={handshakeResult.isQuantumSafe}
          isHybrid={handshakeResult.isHybrid}
          nistCategory={handshakeResult.nistSecurityCategory}
          shorAttackActive={shorAttackActive}
          fragmentationRisk={handshakeResult.fragmentationRisk}
          clientHelloBytes={handshakeResult.clientHelloBytes}
          totalHandshakeBytes={handshakeResult.totalHandshakeBytes}
        />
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
      />

      {/* Authoritative NIST FIPS 203 / 204 Parameter Reference Table */}
      <div className="panel" style={{ marginTop: 16 }}>
        <div className="panel-header">
          <h3 className="panel-title">NIST FIPS 203 (ML-KEM) &amp; FIPS 204 (ML-DSA) PARAMETER MATRIX</h3>
          <span className="mono" style={{ fontSize: 11, color: '#64748b' }}>
            DETERMINISTIC PARITY WITH .NET 10 PqcVault.Core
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
                  <td style={{ fontWeight: 700, color: '#0f172a' }}>{p.id}</td>
                  <td>{p.standard}</td>
                  <td>{p.securityCategory > 0 ? `CAT ${p.securityCategory}` : 'LEGACY'}</td>
                  <td>{p.publicKeyBytes.toLocaleString()}</td>
                  <td>{p.privateKeyBytes.toLocaleString()}</td>
                  <td>{p.ciphertextOrSignatureBytes.toLocaleString()}</td>
                  <td>{p.sharedSecretBytes > 0 ? p.sharedSecretBytes : '--'}</td>
                  <td>{p.modulusQ > 0 ? p.modulusQ.toLocaleString() : 'N/A'}</td>
                  <td>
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
