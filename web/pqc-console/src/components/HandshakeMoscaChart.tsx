import React, { useDeferredValue, useMemo } from 'react';
import {
  HandshakeAnalysisResult,
  MoscaRiskResult,
  TLS_SUITE_LIST,
  analyzeHandshake
} from '../engines/pqcEngine';
import { Lang, UI_COPY } from '../i18n/translations';

interface HandshakeMoscaChartProps {
  activeSuiteId: string;
  mtuBytes: number;
  certChainLength: number;
  networkRttMs: number;
  isIpv6: boolean;
  moscaResult: MoscaRiskResult;
  onSelectSuite: (suiteId: string) => void;
  lang: Lang;
}

const SHORT_LABELS: Record<string, string> = {
  TLS13_RSA2048_LEGACY: 'RSA-2048 + X25519',
  TLS13_X25519_ECDSA_P256: 'X25519 + ECDSA-P256',
  TLS13_X25519MLKEM768_ECDSA: 'X25519MLKEM768 + ECDSA',
  TLS13_X25519MLKEM768_MLDSA65: 'X25519MLKEM768 + ML-DSA-65',
  TLS13_MLKEM1024_MLDSA87: 'ML-KEM-1024 + ML-DSA-87'
};

export const HandshakeMoscaChart: React.FC<HandshakeMoscaChartProps> = ({
  activeSuiteId,
  mtuBytes,
  certChainLength,
  networkRttMs,
  isIpv6,
  moscaResult,
  onSelectSuite,
  lang
}) => {
  const copy = UI_COPY[lang];
  const deferredMtu = useDeferredValue(mtuBytes);
  const deferredChain = useDeferredValue(certChainLength);
  const deferredRtt = useDeferredValue(networkRttMs);
  const deferredIpv6 = useDeferredValue(isIpv6);

  const comparisons: HandshakeAnalysisResult[] = useMemo(
    () =>
      TLS_SUITE_LIST.map((s) =>
        analyzeHandshake({
          suiteId: s.suiteId,
          mtuBytes: deferredMtu,
          certChainLength: deferredChain,
          networkRttMs: deferredRtt,
          isIpv6: deferredIpv6
        })
      ),
    [deferredMtu, deferredChain, deferredRtt, deferredIpv6]
  );

  const maxBytes = Math.max(...comparisons.map((c) => c.totalHandshakeBytes), 16000);
  const iw10Bytes = comparisons[0].mssBytes * 10;

  // SVG Layout dimensions for Handshake Wire Budget
  const barChartWidth = 650;
  const barChartHeight = 268;
  const leftPad = 192;
  const rightPad = 88;
  const plotW = barChartWidth - leftPad - rightPad;

  const scaleX = (bytes: number) => leftPad + (bytes / maxBytes) * plotW;

  // SVG Layout for Mosca HNDL Timeline (generous margins prevent right-edge tick clipping)
  const moscaWidth = 560;
  const moscaHeight = 268;
  const mLeft = 40;
  const mRight = 50;
  const mPlotW = moscaWidth - mLeft - mRight;
  const maxYears = Math.max(
    20,
    Math.ceil(Math.max(moscaResult.totalProtectionHorizonYears, moscaResult.quantumCrqcHorizonYears) + 3)
  );
  const yearToX = (yr: number) => mLeft + (yr / maxYears) * mPlotW;

  const migStart = 0;
  const migEnd = moscaResult.migrationDurationYears;
  const shelfEnd = moscaResult.totalProtectionHorizonYears;
  const crqcZ = moscaResult.quantumCrqcHorizonYears;
  const isVulnerableOverlap = moscaResult.hndlActiveNow && moscaResult.riskLevel !== 'MITIGATED';

  const yearTicks = [0, 5, 10, 15, 20, maxYears].filter(
    (v, idx, arr) => v <= maxYears && arr.indexOf(v) === idx
  );

  return (
    <div className="charts-grid">
      {/* Left Chart: Stacked TLS 1.3 Handshake Wire Budget */}
      <div className="panel">
        <div className="panel-header">
          <h3 className="panel-title">{copy.chartWireTitle}</h3>
          <div className="mono" style={{ fontSize: 10, color: '#475569' }}>
            MSS: {comparisons[0].mssBytes}B | IW10: {iw10Bytes.toLocaleString()}B
          </div>
        </div>
        <div className="panel-body" style={{ padding: '12px 14px' }}>
          <svg
            viewBox={`0 0 ${barChartWidth} ${barChartHeight}`}
            style={{ width: '100%', height: 'auto', display: 'block' }}
            role="img"
            aria-label="TLS 1.3 handshake byte budget comparison"
          >
            {/* Background Gridlines */}
            {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
              const x = leftPad + frac * plotW;
              const bVal = Math.round(frac * maxBytes);
              return (
                <g key={frac}>
                  <line x1={x} y1={16} x2={x} y2={214} stroke="#e2e8f0" strokeWidth={1} />
                  <text
                    x={x}
                    y={230}
                    textAnchor="middle"
                    fontSize={9.5}
                    fontFamily="JetBrains Mono, monospace"
                    fill="#64748b"
                  >
                    {(bVal / 1000).toFixed(1)}KB
                  </text>
                </g>
              );
            })}

            {/* IW10 Threshold Line */}
            {iw10Bytes <= maxBytes && (
              <g>
                <line
                  x1={scaleX(iw10Bytes)}
                  y1={12}
                  x2={scaleX(iw10Bytes)}
                  y2={216}
                  stroke="#dc2626"
                  strokeWidth={1.25}
                  strokeDasharray="4 3"
                />
                <text
                  x={scaleX(iw10Bytes) - 4}
                  y={10}
                  textAnchor="end"
                  fontSize={9}
                  fontWeight={700}
                  fontFamily="JetBrains Mono, monospace"
                  fill="#dc2626"
                >
                  IW10 LIMIT ({(iw10Bytes / 1000).toFixed(1)}KB)
                </text>
              </g>
            )}

            {/* Stacked Bars */}
            {comparisons.map((c, idx) => {
              const y = 26 + idx * 37;
              const isSelected = c.suiteId === activeSuiteId;
              const wCh = (c.clientHelloBytes / maxBytes) * plotW;
              const wSh = (c.serverHelloBytes / maxBytes) * plotW;
              const wCert = (c.certificateFlightBytes / maxBytes) * plotW;

              return (
                <g
                  key={c.suiteId}
                  onClick={() => onSelectSuite(c.suiteId)}
                  style={{ cursor: 'pointer' }}
                >
                  {isSelected && (
                    <rect
                      x={2}
                      y={y - 5}
                      width={barChartWidth - 4}
                      height={30}
                      fill="#eff6ff"
                      stroke="#bfdbfe"
                      strokeWidth={1}
                    />
                  )}
                  <text
                    x={leftPad - 8}
                    y={y + 13}
                    textAnchor="end"
                    fontSize={10}
                    fontWeight={isSelected ? 700 : 500}
                    fontFamily="JetBrains Mono, monospace"
                    fill={isSelected ? '#1d4ed8' : '#0f172a'}
                  >
                    {SHORT_LABELS[c.suiteId] ?? c.suiteId}
                  </text>

                  {/* ClientHello */}
                  <rect x={leftPad} y={y + 2} width={Math.max(3, wCh)} height={16} fill="#1d4ed8" />
                  {/* ServerHello */}
                  <rect
                    x={leftPad + wCh}
                    y={y + 2}
                    width={Math.max(3, wSh)}
                    height={16}
                    fill="#047857"
                  />
                  {/* Certificate + CertificateVerify */}
                  <rect
                    x={leftPad + wCh + wSh}
                    y={y + 2}
                    width={Math.max(3, wCert)}
                    height={16}
                    fill={c.isQuantumSafe ? '#64748b' : '#dc2626'}
                    fillOpacity={c.isQuantumSafe ? 0.78 : 0.72}
                  />

                  <text
                    x={leftPad + wCh + wSh + wCert + 6}
                    y={y + 13}
                    fontSize={10}
                    fontWeight={700}
                    fontFamily="JetBrains Mono, monospace"
                    fill="#0f172a"
                  >
                    {c.totalHandshakeBytes.toLocaleString()}B
                  </text>
                </g>
              );
            })}

            {/* Legend */}
            <g transform="translate(174, 248)">
              <rect x={0} y={0} width={10} height={10} fill="#1d4ed8" />
              <text x={14} y={9} fontSize={9.5} fontFamily="JetBrains Mono, monospace" fill="#334155">
                ClientHello
              </text>
              <rect x={96} y={0} width={10} height={10} fill="#047857" />
              <text x={110} y={9} fontSize={9.5} fontFamily="JetBrains Mono, monospace" fill="#334155">
                ServerHello
              </text>
              <rect x={196} y={0} width={10} height={10} fill="#64748b" />
              <text x={210} y={9} fontSize={9.5} fontFamily="JetBrains Mono, monospace" fill="#334155">
                Cert Chain (PQC)
              </text>
              <rect x={324} y={0} width={10} height={10} fill="#dc2626" fillOpacity={0.75} />
              <text x={338} y={9} fontSize={9.5} fontFamily="JetBrains Mono, monospace" fill="#334155">
                Cert (Classical)
              </text>
            </g>
          </svg>
        </div>
      </div>

      {/* Right Chart: Mosca's Inequality HNDL Timeline (X + Y > Z) */}
      <div className="panel">
        <div className="panel-header">
          <h3 className="panel-title">{copy.chartMoscaTitle}</h3>
          <span
            className={`spec-pill ${
              moscaResult.riskLevel === 'MITIGATED'
                ? 'emerald'
                : moscaResult.riskLevel === 'CRITICAL'
                  ? 'crimson'
                  : moscaResult.riskLevel === 'HIGH'
                    ? 'amber'
                    : 'cobalt'
            }`}
          >
            {moscaResult.riskLevel}
          </span>
        </div>
        <div className="panel-body" style={{ padding: '12px 14px' }}>
          <svg
            viewBox={`0 0 ${moscaWidth} ${moscaHeight}`}
            style={{ width: '100%', height: 'auto', display: 'block' }}
            role="img"
            aria-label="Mosca inequality harvest now decrypt later timeline"
          >
            {/* Axis baseline */}
            <line x1={mLeft} y1={196} x2={moscaWidth - mRight} y2={196} stroke="#94a3b8" strokeWidth={1.2} />

            {/* Year Ticks */}
            {yearTicks.map((yr, idx) => {
              const x = yearToX(yr);
              const anchor =
                idx === 0 ? 'start' : idx === yearTicks.length - 1 ? 'end' : 'middle';
              return (
                <g key={yr}>
                  <line x1={x} y1={24} x2={x} y2={196} stroke="#e2e8f0" strokeWidth={1} />
                  <line x1={x} y1={196} x2={x} y2={202} stroke="#64748b" strokeWidth={1} />
                  <text
                    x={x}
                    y={216}
                    textAnchor={anchor}
                    fontSize={9.5}
                    fontFamily="JetBrains Mono, monospace"
                    fill="#475569"
                  >
                    {2026 + yr} (+{yr}y)
                  </text>
                </g>
              );
            })}

            {/* Exposure Overlap Shading if X + Y > Z */}
            {isVulnerableOverlap && (
              <g>
                <rect
                  x={yearToX(crqcZ)}
                  y={36}
                  width={Math.max(4, yearToX(shelfEnd) - yearToX(crqcZ))}
                  height={160}
                  fill="#dc2626"
                  fillOpacity={0.12}
                />
                <text
                  x={Math.min(moscaWidth - mRight - 4, (yearToX(crqcZ) + yearToX(shelfEnd)) / 2)}
                  y={52}
                  textAnchor="middle"
                  fontSize={9.5}
                  fontWeight={700}
                  fontFamily="JetBrains Mono, monospace"
                  fill="#dc2626"
                >
                  HNDL BREACH: +{moscaResult.exposureWindowYears.toFixed(1)}y
                </text>
              </g>
            )}

            {/* Row 1: Migration Duration Y */}
            <text
              x={mLeft}
              y={72}
              fontSize={10}
              fontWeight={700}
              fontFamily="JetBrains Mono, monospace"
              fill="#334155"
            >
              Y: ENTERPRISE MIGRATION ({moscaResult.migrationDurationYears}y)
            </text>
            <rect
              x={yearToX(migStart)}
              y={79}
              width={Math.max(6, yearToX(migEnd) - yearToX(migStart))}
              height={22}
              fill="#1d4ed8"
            />

            {/* Row 2: Confidentiality Shelf-Life X stacked after Y */}
            <text
              x={mLeft}
              y={122}
              fontSize={10}
              fontWeight={700}
              fontFamily="JetBrains Mono, monospace"
              fill="#334155"
            >
              X: DATA SECRECY SHELF-LIFE ({moscaResult.dataShelfLifeYears}y) — TOTAL X+Y ={' '}
              {moscaResult.totalProtectionHorizonYears}y
            </text>
            <rect
              x={yearToX(migEnd)}
              y={129}
              width={Math.max(6, yearToX(shelfEnd) - yearToX(migEnd))}
              height={22}
              fill={moscaResult.riskLevel === 'MITIGATED' ? '#047857' : isVulnerableOverlap ? '#dc2626' : '#047857'}
              fillOpacity={0.85}
            />
            <rect
              x={yearToX(migStart)}
              y={129}
              width={Math.max(4, yearToX(migEnd) - yearToX(migStart))}
              height={22}
              fill="#93c5fd"
            />

            {/* Vertical CRQC Horizon Z Marker */}
            <line
              x1={yearToX(crqcZ)}
              y1={20}
              x2={yearToX(crqcZ)}
              y2={200}
              stroke="#dc2626"
              strokeWidth={2}
              strokeDasharray="5 3"
            />
            <rect
              x={Math.min(moscaWidth - mRight - 134, Math.max(mLeft, yearToX(crqcZ) - 67))}
              y={4}
              width={134}
              height={18}
              fill="#dc2626"
            />
            <text
              x={Math.min(moscaWidth - mRight - 67, Math.max(mLeft + 67, yearToX(crqcZ)))}
              y={16}
              textAnchor="middle"
              fontSize={9.5}
              fontWeight={700}
              fontFamily="JetBrains Mono, monospace"
              fill="#ffffff"
            >
              Z: CRQC HORIZON ({2026 + crqcZ})
            </text>

            {/* Footer telemetry line */}
            <text
              x={mLeft}
              y={246}
              fontSize={10}
              fontFamily="JetBrains Mono, monospace"
              fill={moscaResult.riskLevel === 'MITIGATED' ? '#047857' : '#0f172a'}
            >
              URGENCY RATIO (X+Y)/Z: {moscaResult.urgencyRatio.toFixed(2)}x | DEADLINE:{' '}
              {moscaResult.recommendedMigrationDeadlineYear} | BREACH IDX:{' '}
              {(moscaResult.breachProbabilityIndex * 100).toFixed(0)}%
            </text>
          </svg>
        </div>
      </div>
    </div>
  );
};
