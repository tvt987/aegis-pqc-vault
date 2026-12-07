import React, { useDeferredValue, useMemo, useState } from 'react';
import { benchmarkQuicVsTcp } from '../engines/pqcEngine';
import { Lang, UI_COPY } from '../i18n/translations';

interface QuicTransportBenchPanelProps {
  mtuBytes: number;
  certChainLength: number;
  lang: Lang;
}

export const QuicTransportBenchPanel: React.FC<QuicTransportBenchPanelProps> = ({
  mtuBytes,
  certChainLength,
  lang
}) => {
  const copy = UI_COPY[lang];
  const [expanded, setExpanded] = useState<boolean>(true);
  const [baseRttMs, setBaseRttMs] = useState<number>(48);
  const [packetLossPct, setPacketLossPct] = useState<number>(1.2);
  const [quicAddressValidated, setQuicAddressValidated] = useState<boolean>(false);
  const [enableQuic0Rtt, setEnableQuic0Rtt] = useState<boolean>(false);

  const deferredBaseRttMs = useDeferredValue(baseRttMs);
  const deferredPacketLossPct = useDeferredValue(packetLossPct);
  const deferredMtuBytes = useDeferredValue(mtuBytes);
  const deferredCertChainLength = useDeferredValue(certChainLength);

  const bench = useMemo(
    () =>
      benchmarkQuicVsTcp({
        baseRttMs: deferredBaseRttMs,
        packetLossPct: deferredPacketLossPct,
        certChainLength: deferredCertChainLength,
        mtuBytes: deferredMtuBytes,
        quicAddressValidated,
        enableQuic0Rtt
      }),
    [
      deferredBaseRttMs,
      deferredPacketLossPct,
      deferredCertChainLength,
      deferredMtuBytes,
      quicAddressValidated,
      enableQuic0Rtt
    ]
  );

  // SVG P50/P95/P99 Curve Geometry
  const svgW = 620;
  const svgH = 264;
  const padL = 56;
  const padR = 26;
  const padT = 22;
  const padB = 46;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const maxLatency = Math.max(
    200,
    ...bench.pqcLossCurve.flatMap((pt) => [pt.tcpP99Ms, pt.quicP99Ms])
  );
  const yCeiling = Math.ceil(maxLatency / 50) * 50;

  const xOfLoss = (loss: number) => padL + (loss / 5.0) * plotW;
  const yOfMs = (ms: number) => padT + plotH - (ms / yCeiling) * plotH;

  const buildPath = (getter: (pt: (typeof bench.pqcLossCurve)[number]) => number) =>
    bench.pqcLossCurve
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${xOfLoss(pt.packetLossPct).toFixed(1)} ${yOfMs(getter(pt)).toFixed(1)}`)
      .join(' ');

  const tcpP50Path = buildPath((p) => p.tcpP50Ms);
  const tcpP95Path = buildPath((p) => p.tcpP95Ms);
  const tcpP99Path = buildPath((p) => p.tcpP99Ms);
  const quicP50Path = buildPath((p) => p.quicP50Ms);
  const quicP95Path = buildPath((p) => p.quicP95Ms);
  const quicP99Path = buildPath((p) => p.quicP99Ms);

  const activeLossX = xOfLoss(packetLossPct);

  return (
    <div className="panel" style={{ marginTop: 16 }}>
      <div className="panel-header">
        <div className="btn-row" style={{ alignItems: 'center' }}>
          <h3 className="panel-title">{copy.quicBenchTitle}</h3>
          <span className="spec-pill cobalt">RFC 9000 // 3x 1,200B = 3,600B</span>
        </div>
        <button
          type="button"
          className="btn sm"
          onClick={() => setExpanded((prev) => !prev)}
        >
          {expanded ? copy.quicBenchToggleClose : copy.quicBenchToggleOpen}
        </button>
      </div>

      {expanded && (
        <div className="panel-body">
          {/* Interactive Controls Bar */}
          <div className="two-col-equal" style={{ marginBottom: 14 }}>
            <div>
              <div className="control-group" style={{ marginBottom: 10 }}>
                <div className="control-label">
                  <span>{copy.quicRttLabel}</span>
                  <span className="control-val">{baseRttMs} ms</span>
                </div>
                <input
                  type="range"
                  aria-label="QUIC vs TCP WAN base RTT"
                  className="range-input"
                  min={10}
                  max={240}
                  step={2}
                  value={baseRttMs}
                  onChange={(e) => setBaseRttMs(Number(e.target.value))}
                />
              </div>

              <div className="control-group" style={{ marginBottom: 0 }}>
                <div className="control-label">
                  <span>{copy.quicLossLabel}</span>
                  <span className="control-val">{packetLossPct.toFixed(1)}%</span>
                </div>
                <input
                  type="range"
                  aria-label="QUIC vs TCP packet loss percentage"
                  className="range-input"
                  min={0}
                  max={5}
                  step={0.1}
                  value={packetLossPct}
                  onChange={(e) => setPacketLossPct(Number(e.target.value))}
                />
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 }}>
              <div className="btn-row">
                <button
                  type="button"
                  className={`btn sm ${quicAddressValidated ? 'emerald' : 'danger-outline'}`}
                  onClick={() => setQuicAddressValidated((v) => !v)}
                >
                  {quicAddressValidated ? copy.quicAddrValidOn : copy.quicAddrValidOff}
                </button>
                <button
                  type="button"
                  className={`btn sm ${enableQuic0Rtt ? 'active-toggle' : ''}`}
                  onClick={() => setEnableQuic0Rtt((v) => !v)}
                >
                  {enableQuic0Rtt ? copy.quicZeroRttOn : copy.quicZeroRttOff}
                </button>
              </div>

              <div
                className={`callout-box ${
                  bench.profiles[2].exceedsQuicAntiAmplification ? 'warn' : 'safe'
                }`}
              >
                {bench.executiveRecommendation}
              </div>
            </div>
          </div>

          {/* Dual Analytical Grid: SVG P50/P95/P99 Loss Curve + 3-Suite Anti-Amplification Matrix */}
          <div className="bench-grid">
            <div style={{ minWidth: 0 }}>
              <div
                className="mono"
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  color: '#475569',
                  marginBottom: 6,
                  letterSpacing: '0.04em'
                }}
              >
                {copy.quicCurveTitle}
              </div>
              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                style={{
                  width: '100%',
                  height: 'auto',
                  display: 'block',
                  border: '1px solid #e2e8f0',
                  background: '#fbfcfa'
                }}
                role="img"
                aria-label="TCP IW10 vs QUIC P50 P95 P99 handshake latency curve across packet loss"
              >
                {/* Horizontal Y gridlines */}
                {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                  const val = Math.round(frac * yCeiling);
                  const y = yOfMs(val);
                  return (
                    <g key={frac}>
                      <line x1={padL} y1={y} x2={svgW - padR} y2={y} stroke="#e2e8f0" strokeWidth={1} />
                      <text
                        x={padL - 8}
                        y={y + 3.5}
                        textAnchor="end"
                        fontSize={9.5}
                        fontFamily="JetBrains Mono, monospace"
                        fill="#64748b"
                      >
                        {val}ms
                      </text>
                    </g>
                  );
                })}

                {/* X Loss ticks */}
                {[0, 1, 2, 3, 4, 5].map((loss, idx, arr) => {
                  const x = xOfLoss(loss);
                  const anchor = idx === 0 ? 'start' : idx === arr.length - 1 ? 'end' : 'middle';
                  return (
                    <g key={loss}>
                      <line x1={x} y1={padT} x2={x} y2={padT + plotH} stroke="#e2e8f0" strokeWidth={1} />
                      <text
                        x={x}
                        y={padT + plotH + 16}
                        textAnchor={anchor}
                        fontSize={9.5}
                        fontFamily="JetBrains Mono, monospace"
                        fill="#64748b"
                      >
                        {loss}% loss
                      </text>
                    </g>
                  );
                })}

                {/* Current Packet Loss Cursor */}
                <line
                  x1={activeLossX}
                  y1={padT}
                  x2={activeLossX}
                  y2={padT + plotH}
                  stroke="#0f172a"
                  strokeWidth={1.25}
                  strokeDasharray="3 3"
                />

                {/* TCP IW10 Curves (Crimson family) */}
                <path d={tcpP99Path} fill="none" stroke="#dc2626" strokeWidth={1.6} strokeDasharray="5 3" />
                <path d={tcpP95Path} fill="none" stroke="#dc2626" strokeWidth={2.3} />
                <path d={tcpP50Path} fill="none" stroke="#f87171" strokeWidth={1.5} />

                {/* QUIC Curves (Emerald / Cobalt family) */}
                <path d={quicP99Path} fill="none" stroke="#1d4ed8" strokeWidth={1.6} strokeDasharray="5 3" />
                <path d={quicP95Path} fill="none" stroke="#047857" strokeWidth={2.4} />
                <path d={quicP50Path} fill="none" stroke="#10b981" strokeWidth={1.5} />

                {/* Data Nodes on P95 curves */}
                {bench.pqcLossCurve.map((pt) => (
                  <g key={pt.packetLossPct}>
                    <circle cx={xOfLoss(pt.packetLossPct)} cy={yOfMs(pt.tcpP95Ms)} r={3} fill="#dc2626" />
                    <circle cx={xOfLoss(pt.packetLossPct)} cy={yOfMs(pt.quicP95Ms)} r={3} fill="#047857" />
                  </g>
                ))}

                {/* Legend */}
                <g transform="translate(56, 248)">
                  <line x1={0} y1={0} x2={16} y2={0} stroke="#dc2626" strokeWidth={2.3} />
                  <text x={20} y={3.5} fontSize={9} fontFamily="JetBrains Mono, monospace" fill="#334155">
                    TCP IW10 P95
                  </text>
                  <line x1={114} y1={0} x2={130} y2={0} stroke="#dc2626" strokeWidth={1.6} strokeDasharray="4 2" />
                  <text x={134} y={3.5} fontSize={9} fontFamily="JetBrains Mono, monospace" fill="#334155">
                    TCP P99
                  </text>
                  <line x1={200} y1={0} x2={216} y2={0} stroke="#047857" strokeWidth={2.4} />
                  <text x={220} y={3.5} fontSize={9} fontFamily="JetBrains Mono, monospace" fill="#334155">
                    QUIC P95
                  </text>
                  <line x1={290} y1={0} x2={306} y2={0} stroke="#1d4ed8" strokeWidth={1.6} strokeDasharray="4 2" />
                  <text x={310} y={3.5} fontSize={9} fontFamily="JetBrains Mono, monospace" fill="#334155">
                    QUIC P99
                  </text>
                  <line x1={380} y1={0} x2={396} y2={0} stroke="#10b981" strokeWidth={1.6} />
                  <text x={400} y={3.5} fontSize={9} fontFamily="JetBrains Mono, monospace" fill="#334155">
                    QUIC P50
                  </text>
                </g>
              </svg>
            </div>

            <div style={{ minWidth: 0 }}>
              <div
                className="mono"
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  color: '#475569',
                  marginBottom: 6,
                  letterSpacing: '0.04em'
                }}
              >
                {copy.quicMatrixTitle}
              </div>
              <div className="table-wrap">
                <table className="data-table compact">
                  <thead>
                    <tr>
                      <th>PROFILE</th>
                      <th>FLIGHT</th>
                      <th>3.6KB CAP</th>
                      <th>TCP P50/95</th>
                      <th>QUIC P50/95</th>
                      <th>VERDICT</th>
                    </tr>
                  </thead>
                  <tbody className="mono">
                    {bench.profiles.map((p) => {
                      const compactVerdict = p.exceedsQuicAntiAmplification
                        ? `ANTI-AMP ${p.quicAntiAmplificationRatio.toFixed(1)}x`
                        : p.exceedsTcpIw10
                          ? 'IW10 STALL'
                          : enableQuic0Rtt
                            ? 'QUIC 0-RTT'
                            : 'QUIC -1 RTT';
                      return (
                        <tr key={p.profileId}>
                          <td style={{ fontWeight: 700, color: '#0f172a' }}>{p.displayName}</td>
                          <td className="nowrap">
                            {p.serverFlightBytes.toLocaleString()}B ({p.quicServerPackets}p)
                          </td>
                          <td className="nowrap">
                            <span
                              className={`severity-badge ${
                                p.exceedsQuicAntiAmplification ? 'CRITICAL' : 'COMPLIANT'
                              }`}
                            >
                              {p.quicAntiAmplificationRatio.toFixed(2)}x
                            </span>
                          </td>
                          <td className="nowrap">
                            {p.tcpP50Ms.toFixed(0)}/{p.tcpP95Ms.toFixed(0)}ms
                          </td>
                          <td className="nowrap" style={{ color: '#047857', fontWeight: 700 }}>
                            {p.quicP50Ms.toFixed(0)}/{p.quicP95Ms.toFixed(0)}ms
                          </td>
                          <td className="nowrap">
                            <span
                              className={`severity-badge ${
                                p.exceedsQuicAntiAmplification
                                  ? 'HIGH'
                                  : p.exceedsTcpIw10
                                    ? 'MODERATE'
                                    : 'COMPLIANT'
                              }`}
                            >
                              {compactVerdict}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuicTransportBenchPanel;
