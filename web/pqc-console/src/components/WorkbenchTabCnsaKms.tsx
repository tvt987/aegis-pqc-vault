import React, { startTransition, useDeferredValue, useMemo, useState } from 'react';
import {
  HandshakeAnalysisResult,
  KmsKekProfileId,
  MoscaRiskResult,
  evaluateCnsaCompliance,
  generateExecutiveDossierJson,
  generateExecutiveDossierMarkdown,
  simulateKmsRotation
} from '../engines/pqcEngine';
import { buildKmsAuditLedger, verifyKmsAuditLedger } from '../engines/nttLatticeEngine';
import { Lang, UI_COPY } from '../i18n/translations';

interface WorkbenchTabCnsaKmsProps {
  lang: Lang;
  handshakeResult: HandshakeAnalysisResult;
  moscaResult: MoscaRiskResult;
  shorQubitCount: number;
}

type DossierFormat = 'MARKDOWN' | 'JSON';

export const WorkbenchTabCnsaKms: React.FC<WorkbenchTabCnsaKmsProps> = ({
  lang,
  handshakeResult,
  moscaResult,
  shorQubitCount
}) => {
  const copy = UI_COPY[lang];

  // NSA CNSA 2.0 (2025-2033) Compliance Scorer state
  const [evaluationYear, setEvaluationYear] = useState<number>(2026);
  const [swSigningPct, setSwSigningPct] = useState<number>(52);
  const [edgeTlsPct, setEdgeTlsPct] = useState<number>(65);
  const [netVpnPct, setNetVpnPct] = useState<number>(38);
  const [osKmsPct, setOsKmsPct] = useState<number>(44);
  const [symAes256Pct, setSymAes256Pct] = useState<number>(88);

  // Multi-Epoch Dual-Wrap KMS Zero-Downtime Rotation state
  const [vaultedSecretsMillions, setVaultedSecretsMillions] = useState<number>(15);
  const [hsmNodes, setHsmNodes] = useState<number>(8);
  const [targetKekProfile, setTargetKekProfile] = useState<KmsKekProfileId>(
    'HYBRID_X25519_MLKEM1024'
  );
  const [batchSize, setBatchSize] = useState<number>(1000);
  const [cpuBudgetPct, setCpuBudgetPct] = useState<number>(35);
  const [soakHours, setSoakHours] = useState<number>(24);
  const [simulateCanaryFault, setSimulateCanaryFault] = useState<boolean>(false);

  // Executive Dossier export & SHA-256 Audit Ledger tamper test state
  const [dossierFormat, setDossierFormat] = useState<DossierFormat>('MARKDOWN');
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);
  const [tamperAuditSeq, setTamperAuditSeq] = useState<number | null>(null);

  const deferredEvaluationYear = useDeferredValue(evaluationYear);
  const deferredSwSigningPct = useDeferredValue(swSigningPct);
  const deferredEdgeTlsPct = useDeferredValue(edgeTlsPct);
  const deferredNetVpnPct = useDeferredValue(netVpnPct);
  const deferredOsKmsPct = useDeferredValue(osKmsPct);
  const deferredSymAes256Pct = useDeferredValue(symAes256Pct);
  const deferredVaultedSecretsMillions = useDeferredValue(vaultedSecretsMillions);
  const deferredHsmNodes = useDeferredValue(hsmNodes);
  const deferredBatchSize = useDeferredValue(batchSize);
  const deferredCpuBudgetPct = useDeferredValue(cpuBudgetPct);
  const deferredSoakHours = useDeferredValue(soakHours);

  const cnsaResult = useMemo(
    () =>
      evaluateCnsaCompliance({
        evaluationYear: deferredEvaluationYear,
        softwareSigningCoveragePct: deferredSwSigningPct,
        edgeTlsPqcCoveragePct: deferredEdgeTlsPct,
        networkingVpnPqcCoveragePct: deferredNetVpnPct,
        osKmsPqcCoveragePct: deferredOsKmsPct,
        symmetricAes256CoveragePct: deferredSymAes256Pct
      }),
    [
      deferredEvaluationYear,
      deferredSwSigningPct,
      deferredEdgeTlsPct,
      deferredNetVpnPct,
      deferredOsKmsPct,
      deferredSymAes256Pct
    ]
  );

  const kmsRequest = useMemo(
    () => ({
      vaultedSecretsCount: deferredVaultedSecretsMillions * 1_000_000,
      hsmClusterNodes: deferredHsmNodes,
      targetKekProfile,
      rewrapBatchSize: deferredBatchSize,
      maxBackgroundCpuBudgetPct: deferredCpuBudgetPct,
      dualWrapSoakHours: deferredSoakHours,
      simulateCanaryFault
    }),
    [
      deferredVaultedSecretsMillions,
      deferredHsmNodes,
      targetKekProfile,
      deferredBatchSize,
      deferredCpuBudgetPct,
      deferredSoakHours,
      simulateCanaryFault
    ]
  );

  const kmsResult = useMemo(() => simulateKmsRotation(kmsRequest), [kmsRequest]);

  const auditLedger = useMemo(() => buildKmsAuditLedger(kmsRequest), [kmsRequest]);

  const auditVerify = useMemo(() => {
    const entries =
      tamperAuditSeq === null
        ? auditLedger.entries
        : auditLedger.entries.map((entry) =>
            entry.sequence === tamperAuditSeq ? { ...entry, state: 'FORGED_AUDIT_BYPASS' } : entry
          );
    return verifyKmsAuditLedger(
      entries,
      auditLedger.targetKekProfile,
      auditLedger.vaultedSecretsCount,
      auditLedger.hsmClusterNodes
    );
  }, [auditLedger, tamperAuditSeq]);

  const dossierContent = useMemo(() => {
    const payload = {
      handshake: handshakeResult,
      mosca: moscaResult,
      cnsa: cnsaResult,
      kms: kmsResult,
      shorQubitCount
    };
    return dossierFormat === 'MARKDOWN'
      ? generateExecutiveDossierMarkdown(payload)
      : generateExecutiveDossierJson(payload);
  }, [dossierFormat, handshakeResult, moscaResult, cnsaResult, kmsResult, shorQubitCount]);

  const applyCnsaPreset = (preset: 'BASELINE_2026' | 'STRESS_2030' | 'FULL_READY') => {
    startTransition(() => {
      if (preset === 'BASELINE_2026') {
        setEvaluationYear(2026);
        setSwSigningPct(52);
        setEdgeTlsPct(65);
        setNetVpnPct(38);
        setOsKmsPct(44);
        setSymAes256Pct(88);
      } else if (preset === 'STRESS_2030') {
        setEvaluationYear(2030);
        setSwSigningPct(58);
        setEdgeTlsPct(70);
        setNetVpnPct(45);
        setOsKmsPct(60);
        setSymAes256Pct(92);
      } else {
        setEvaluationYear(2033);
        setSwSigningPct(100);
        setEdgeTlsPct(100);
        setNetVpnPct(100);
        setOsKmsPct(100);
        setSymAes256Pct(100);
      }
    });
  };

  const handleCopyDossier = async () => {
    try {
      await navigator.clipboard.writeText(dossierContent);
      setCopiedNotice('DOSSIER COPIED TO CLIPBOARD');
      window.setTimeout(() => setCopiedNotice(null), 2400);
    } catch {
      setCopiedNotice('CLIPBOARD UNAVAILABLE — USE DOWNLOAD');
      window.setTimeout(() => setCopiedNotice(null), 2400);
    }
  };

  const handleDownloadDossier = () => {
    const isMd = dossierFormat === 'MARKDOWN';
    const filename = isMd
      ? `aegis-pqc-executive-dossier-${evaluationYear}.md`
      : `aegis-pqc-executive-dossier-${evaluationYear}.json`;
    const blob = new Blob([dossierContent], {
      type: isMd ? 'text/markdown;charset=utf-8' : 'application/json;charset=utf-8'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  // CNSA 2.0 Timeline SVG Geometry (2025 -> 2033)
  const svgW = 580;
  const svgH = 220;
  const tLeft = 178;
  const tRight = 32;
  const tPlotW = svgW - tLeft - tRight;
  const yearMin = 2025;
  const yearMax = 2033;
  const yearToX = (yr: number) =>
    tLeft + ((Math.max(yearMin, Math.min(yearMax, yr)) - yearMin) / (yearMax - yearMin)) * tPlotW;

  const gateAccent =
    cnsaResult.certificationGate === 'CNSA_2_0_READY'
      ? 'accent-emerald'
      : cnsaResult.certificationGate === 'TRANSITION_ON_TRACK'
        ? 'accent-cobalt'
        : cnsaResult.certificationGate === 'REMEDIATION_REQUIRED'
          ? 'accent-amber'
          : 'accent-crimson';

  return (
    <div>
      {/* KPI Telemetry Strip */}
      <div className="kpi-grid">
        <div className={`kpi-card ${gateAccent}`}>
          <div className="kpi-label">{copy.cnsaKpiGate}</div>
          <div className="kpi-value" style={{ fontSize: 18 }}>
            {cnsaResult.certificationGate.replace(/_/g, ' ')}
          </div>
          <div className="kpi-meta">
            YEAR {cnsaResult.evaluationYear} | {cnsaResult.compliantTracksCount}/5 COMPLIANT | NEXT:{' '}
            {cnsaResult.nextMandatoryDeadlineYear}
          </div>
        </div>

        <div className={`kpi-card ${gateAccent}`}>
          <div className="kpi-label">{copy.cnsaKpiReadiness}</div>
          <div className="kpi-value">{cnsaResult.milestoneReadinessScore.toFixed(1)} / 100</div>
          <div className="kpi-meta">
            WEIGHTED PQC COVERAGE: {cnsaResult.weightedCoveragePct.toFixed(1)}% | BLOCKERS:{' '}
            {cnsaResult.blockingTracksCount}
          </div>
        </div>

        <div className="kpi-card accent-cobalt">
          <div className="kpi-label">{copy.cnsaKpiThroughput}</div>
          <div className="kpi-value">
            {kmsResult.effectiveThroughputSecretsPerSec.toLocaleString()} /s
          </div>
          <div className="kpi-meta">
            {kmsResult.reencryptionDurationHours.toFixed(2)}h SWEEP + {kmsResult.dualWrapSoakHours}h
            SOAK = {kmsResult.totalCutoverHours.toFixed(2)}h
          </div>
        </div>

        <div
          className={`kpi-card ${
            kmsResult.simulateCanaryFault ? 'accent-amber' : 'accent-emerald'
          }`}
        >
          <div className="kpi-label">{copy.cnsaKpiStorageRto}</div>
          <div className="kpi-value">
            +{kmsResult.transientStorageOverheadGb.toFixed(2)} GB / {kmsResult.instantRollbackRtoSeconds}s
          </div>
          <div className="kpi-meta">
            {kmsResult.simulateCanaryFault
              ? 'CANARY CIRCUIT-BREAKER ROLLED BACK (0 LOSS)'
              : 'ZERO-DOWNTIME DUAL-WRAP ROLLBACK READY'}
          </div>
        </div>
      </div>

      {/* Main Two-Column Engine Grid */}
      <div className="two-col-equal" style={{ marginBottom: 16 }}>
        {/* Left Panel: NSA CNSA 2.0 (2025 -> 2033) Scorer + SVG Timeline */}
        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">{copy.cnsaPanelTitle}</h2>
            <div className="btn-row">
              <button
                type="button"
                className="btn sm"
                onClick={() => applyCnsaPreset('BASELINE_2026')}
              >
                {copy.cnsaPreset2026}
              </button>
              <button
                type="button"
                className="btn sm"
                onClick={() => applyCnsaPreset('STRESS_2030')}
              >
                {copy.cnsaPreset2030Stress}
              </button>
              <button
                type="button"
                className="btn emerald sm"
                onClick={() => applyCnsaPreset('FULL_READY')}
              >
                {copy.cnsaPresetReady}
              </button>
            </div>
          </div>

          <div className="panel-body">
            <div className="control-group">
              <div className="control-label">
                <span>{copy.cnsaYearLabel}</span>
                <span className="control-val">{evaluationYear}</span>
              </div>
              <input
                type="range"
                aria-label="CNSA 2.0 evaluation year"
                className="range-input"
                min={2025}
                max={2033}
                step={1}
                value={evaluationYear}
                onChange={(e) => setEvaluationYear(Number(e.target.value))}
              />
            </div>

            {[
              {
                label: 'SW / FIRMWARE SIGNING (ML-DSA-87 / LMS)',
                val: swSigningPct,
                set: setSwSigningPct,
                track: cnsaResult.tracks[0]
              },
              {
                label: 'EDGE TLS & CLOUD GATEWAYS (ML-KEM)',
                val: edgeTlsPct,
                set: setEdgeTlsPct,
                track: cnsaResult.tracks[1]
              },
              {
                label: 'NETWORKING / IPSEC / VPN MESH',
                val: netVpnPct,
                set: setNetVpnPct,
                track: cnsaResult.tracks[2]
              },
              {
                label: 'OS & CORE VAULT KMS (FIPS 203/204)',
                val: osKmsPct,
                set: setOsKmsPct,
                track: cnsaResult.tracks[3]
              },
              {
                label: 'ENTERPRISE APPS & DB TDE (AES-256-GCM)',
                val: symAes256Pct,
                set: setSymAes256Pct,
                track: cnsaResult.tracks[4]
              }
            ].map((item) => (
              <div className="control-group" key={item.track.trackId} style={{ marginBottom: 11 }}>
                <div className="control-label">
                  <span>{item.label}</span>
                  <span className="control-val">
                    {item.val}% / REQ {item.track.requiredPctAtYear}% ({item.track.status})
                  </span>
                </div>
                <input
                  type="range"
                  aria-label={item.label}
                  className="range-input"
                  min={0}
                  max={100}
                  step={1}
                  value={item.val}
                  onChange={(e) => item.set(Number(e.target.value))}
                />
              </div>
            ))}

            {/* SVG NSA CNSA 2.0 Mandate Roadmap */}
            <div
              className="mono"
              style={{
                fontSize: 10,
                fontWeight: 700,
                color: '#475569',
                marginTop: 14,
                marginBottom: 6,
                letterSpacing: '0.05em'
              }}
            >
              {copy.cnsaTimelineTitle}
            </div>
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              style={{ width: '100%', height: 'auto', display: 'block', border: '1px solid #e2e8f0', background: '#fbfcfa' }}
              role="img"
              aria-label="NSA CNSA 2.0 2025 to 2033 compliance timeline"
            >
              {[2025, 2027, 2029, 2030, 2033].map((yr, idx, arr) => {
                const x = yearToX(yr);
                const anchor = idx === 0 ? 'start' : idx === arr.length - 1 ? 'end' : 'middle';
                return (
                  <g key={yr}>
                    <line x1={x} y1={18} x2={x} y2={192} stroke="#e2e8f0" strokeWidth={1} />
                    <text
                      x={x}
                      y={208}
                      textAnchor={anchor}
                      fontSize={9.5}
                      fontFamily="JetBrains Mono, monospace"
                      fill="#64748b"
                    >
                      {yr}
                    </text>
                  </g>
                );
              })}

              {cnsaResult.tracks.map((tr, idx) => {
                const y = 30 + idx * 32;
                const xStart = yearToX(tr.preferYear);
                const xEnd = yearToX(tr.exclusiveYear);
                const barW = Math.max(12, xEnd - xStart);
                const fillW = (tr.coveragePct / 100) * barW;
                const statusColor =
                  tr.status === 'COMPLIANT'
                    ? '#047857'
                    : tr.status === 'AT_RISK'
                      ? '#b45309'
                      : '#dc2626';

                return (
                  <g key={tr.trackId}>
                    <text
                      x={tLeft - 8}
                      y={y + 12}
                      textAnchor="end"
                      fontSize={9.5}
                      fontWeight={600}
                      fontFamily="JetBrains Mono, monospace"
                      fill="#0f172a"
                    >
                      {tr.trackId}
                    </text>
                    <rect
                      x={xStart}
                      y={y}
                      width={barW}
                      height={16}
                      fill="#e2e8f0"
                      stroke="#cbd5e1"
                    />
                    <rect x={xStart} y={y} width={fillW} height={16} fill={statusColor} fillOpacity={0.86} />
                    <circle cx={xEnd} cy={y + 8} r={3.5} fill="#0f172a" />
                    <text
                      x={xStart + 4}
                      y={y + 11.5}
                      fontSize={8.5}
                      fontWeight={700}
                      fontFamily="JetBrains Mono, monospace"
                      fill={fillW > 38 ? '#ffffff' : '#0f172a'}
                    >
                      {tr.coveragePct.toFixed(0)}%
                    </text>
                  </g>
                );
              })}

              {/* Evaluation Year Cursor */}
              <line
                x1={yearToX(evaluationYear)}
                y1={14}
                x2={yearToX(evaluationYear)}
                y2={195}
                stroke="#1d4ed8"
                strokeWidth={2}
                strokeDasharray="4 2"
              />
              <rect
                x={Math.min(svgW - tRight - 54, Math.max(tLeft, yearToX(evaluationYear) - 27))}
                y={2}
                width={54}
                height={14}
                fill="#1d4ed8"
              />
              <text
                x={Math.min(svgW - tRight - 27, Math.max(tLeft + 27, yearToX(evaluationYear)))}
                y={12}
                textAnchor="middle"
                fontSize={8.5}
                fontWeight={700}
                fontFamily="JetBrains Mono, monospace"
                fill="#ffffff"
              >
                {evaluationYear}
              </text>
            </svg>

            <div
              className={`callout-box ${
                cnsaResult.certificationGate === 'CNSA_2_0_READY'
                  ? 'safe'
                  : cnsaResult.certificationGate === 'AUDIT_BLOCKED'
                    ? 'breach'
                    : 'warn'
              }`}
              style={{ marginTop: 12 }}
            >
              {cnsaResult.executiveSummary}
            </div>
          </div>
        </div>

        {/* Right Panel: Multi-Epoch Dual-Wrap KMS Zero-Downtime Rotation Simulator */}
        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">{copy.kmsPanelTitle}</h2>
            <button
              type="button"
              className={`btn sm ${simulateCanaryFault ? 'danger' : 'danger-outline'}`}
              onClick={() => setSimulateCanaryFault(!simulateCanaryFault)}
            >
              {simulateCanaryFault ? copy.kmsClearFault : copy.kmsInjectFault}
            </button>
          </div>

          <div className="panel-body">
            <div className="control-group">
              <label className="control-label" htmlFor="kms-kek-profile">
                <span>{copy.kmsProfileLabel}</span>
              </label>
              <select
                id="kms-kek-profile"
                className="select-input"
                value={targetKekProfile}
                onChange={(e) => setTargetKekProfile(e.target.value as KmsKekProfileId)}
              >
                <option value="HYBRID_X25519_MLKEM768">
                  Hybrid X25519 + ML-KEM-768 KEK (Cat 3 / +1,376B Dual-Wrap)
                </option>
                <option value="HYBRID_X25519_MLKEM1024">
                  Hybrid X25519 + ML-KEM-1024 KEK (Cat 5 / +1,856B Dual-Wrap)
                </option>
                <option value="PURE_MLKEM1024_CNSA">
                  Pure CNSA 2.0 ML-KEM-1024 KEK (Cat 5 / +1,824B Dual-Wrap)
                </option>
              </select>
            </div>

            <div className="control-group">
              <div className="control-label">
                <span>{copy.kmsSecretsLabel}</span>
                <span className="control-val">
                  {(vaultedSecretsMillions * 1_000_000).toLocaleString()} SECRETS
                </span>
              </div>
              <input
                type="range"
                aria-label="Vaulted secrets count in millions"
                className="range-input"
                min={1}
                max={100}
                step={1}
                value={vaultedSecretsMillions}
                onChange={(e) => setVaultedSecretsMillions(Number(e.target.value))}
              />
            </div>

            <div className="two-col-equal" style={{ gap: 12 }}>
              <div className="control-group">
                <div className="control-label">
                  <span>{copy.kmsNodesLabel}</span>
                  <span className="control-val">{hsmNodes} NODES</span>
                </div>
                <input
                  type="range"
                  aria-label="HSM cluster nodes"
                  className="range-input"
                  min={1}
                  max={64}
                  step={1}
                  value={hsmNodes}
                  onChange={(e) => setHsmNodes(Number(e.target.value))}
                />
              </div>

              <div className="control-group">
                <div className="control-label">
                  <span>{copy.kmsCpuLabel}</span>
                  <span className="control-val">{cpuBudgetPct}% CPU</span>
                </div>
                <input
                  type="range"
                  aria-label="Max background CPU budget"
                  className="range-input"
                  min={10}
                  max={80}
                  step={5}
                  value={cpuBudgetPct}
                  onChange={(e) => setCpuBudgetPct(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="two-col-equal" style={{ gap: 12 }}>
              <div className="control-group">
                <div className="control-label">
                  <span>{copy.kmsBatchLabel}</span>
                  <span className="control-val">{batchSize.toLocaleString()} / BATCH</span>
                </div>
                <input
                  type="range"
                  aria-label="Rewrap batch size"
                  className="range-input"
                  min={100}
                  max={10000}
                  step={100}
                  value={batchSize}
                  onChange={(e) => setBatchSize(Number(e.target.value))}
                />
              </div>

              <div className="control-group">
                <div className="control-label">
                  <span>{copy.kmsSoakLabel}</span>
                  <span className="control-val">{soakHours} HOURS</span>
                </div>
                <input
                  type="range"
                  aria-label="Dual wrap soak hours"
                  className="range-input"
                  min={1}
                  max={168}
                  step={1}
                  value={soakHours}
                  onChange={(e) => setSoakHours(Number(e.target.value))}
                />
              </div>
            </div>

            <div
              className="mono"
              style={{
                fontSize: 10,
                fontWeight: 700,
                color: '#475569',
                marginTop: 6,
                marginBottom: 6,
                letterSpacing: '0.05em'
              }}
            >
              {copy.kmsPhaseTableTitle}
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>PHASE</th>
                    <th>EPOCH STAGE</th>
                    <th>READ</th>
                    <th>DURATION</th>
                    <th>STATE</th>
                  </tr>
                </thead>
                <tbody className="mono">
                  {kmsResult.phases.map((p) => {
                    const badgeClass =
                      p.state.includes('FAULT') || p.state.includes('HALTED')
                        ? 'CRITICAL'
                        : p.state.includes('SKIPPED') || p.state.includes('PROTECTED')
                          ? 'HIGH'
                          : 'COMPLIANT';
                    return (
                      <tr key={p.phaseId}>
                        <td className="nowrap" style={{ fontWeight: 700 }}>
                          {p.phaseId}
                        </td>
                        <td>{p.epochLabel}</td>
                        <td className="nowrap">{p.activeReadEpochs}</td>
                        <td className="nowrap">{p.durationHours.toFixed(2)}h</td>
                        <td className="nowrap">
                          <span className={`severity-badge ${badgeClass}`}>{p.state}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div
              className={`callout-box ${simulateCanaryFault ? 'warn' : 'safe'}`}
              style={{ marginTop: 12 }}
            >
              {kmsResult.recommendation}
            </div>
          </div>
        </div>
      </div>

      {/* Deterministic SHA-256 Hash-Chained Key-Rotation Audit Ledger */}
      <div className="panel" style={{ marginBottom: 16 }}>
        <div className="panel-header">
          <div className="btn-row" style={{ alignItems: 'center' }}>
            <h3 className="panel-title">
              {lang === 'VI'
                ? 'SỔ CÁI KIỂM TOÁN XOAY KHÓA SHA-256 (ĐỒNG BỘ .NET 10)'
                : 'SHA-256 HASH-CHAINED KMS ROTATION AUDIT LEDGER (.NET 10 PARITY)'}
            </h3>
            <span className={`severity-badge ${auditVerify.valid ? 'COMPLIANT' : 'CRITICAL'}`}>
              {auditVerify.valid
                ? 'CHAIN VERIFIED'
                : `TAMPER BROKEN AT SEQ #${auditVerify.brokenAtSequence}`}
            </span>
          </div>
          <div className="btn-row">
            <button
              type="button"
              className={`btn sm ${tamperAuditSeq !== null ? 'danger' : 'danger-outline'}`}
              onClick={() => setTamperAuditSeq((prev) => (prev === null ? 3 : null))}
            >
              {tamperAuditSeq !== null
                ? lang === 'VI'
                  ? 'Khôi Phục Chuỗi'
                  : 'Restore Ledger Chain'
                : lang === 'VI'
                  ? 'Thử Giả Mạo P3'
                  : 'Probe Tamper P3'}
            </button>
          </div>
        </div>
        <div className="panel-body">
          <div className="control-group" style={{ marginBottom: 10 }}>
            <div className="control-label">
              <span>ROOT MERKLE / CHAIN DIGEST (SHA-256)</span>
              <span className="control-val">
                {auditVerify.valid ? 'EXACT MATCH' : 'SIGNATURE MISMATCH'}
              </span>
            </div>
            <div className="hex-field">{auditLedger.rootHashHex}</div>
          </div>
          <div className="table-wrap scroll-contain">
            <table className="data-table compact">
              <thead>
                <tr>
                  <th>SEQ</th>
                  <th>PHASE</th>
                  <th>STATE</th>
                  <th>PREV HASH (PREFIX)</th>
                  <th>ENTRY SHA-256 (PREFIX)</th>
                </tr>
              </thead>
              <tbody className="mono">
                {auditLedger.entries.map((entry) => {
                  const isTampered = tamperAuditSeq === entry.sequence;
                  return (
                    <tr key={entry.sequence}>
                      <td style={{ fontWeight: 700 }}>#{entry.sequence}</td>
                      <td>{entry.phaseId}</td>
                      <td>
                        <span className={`severity-badge ${isTampered ? 'CRITICAL' : 'COMPLIANT'}`}>
                          {isTampered ? 'FORGED_AUDIT_BYPASS' : entry.state}
                        </span>
                      </td>
                      <td>{entry.prevHashHex.slice(0, 16)}</td>
                      <td style={{ fontWeight: 700 }}>{entry.entryHashHex.slice(0, 24)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Bottom Panel: 1-Click Executive Migration Dossier Exporter (Markdown, JSON & A4 PDF) */}
      <div className="panel">
        <div className="panel-header">
          <div className="btn-row" style={{ alignItems: 'center' }}>
            <span className="panel-title" style={{ marginRight: 8 }}>
              {copy.dossierTitle}
            </span>
            <button
              type="button"
              className={`btn sm ${dossierFormat === 'MARKDOWN' ? 'active-toggle' : ''}`}
              onClick={() => setDossierFormat('MARKDOWN')}
            >
              {copy.dossierMdTab}
            </button>
            <button
              type="button"
              className={`btn sm ${dossierFormat === 'JSON' ? 'active-toggle' : ''}`}
              onClick={() => setDossierFormat('JSON')}
            >
              {copy.dossierJsonTab}
            </button>
          </div>
          <div className="btn-row" style={{ alignItems: 'center' }}>
            {copiedNotice && (
              <span className="spec-pill emerald" style={{ fontSize: 10 }}>
                {copiedNotice}
              </span>
            )}
            <button type="button" className="btn sm" onClick={() => void handleCopyDossier()}>
              {copy.dossierCopy}
            </button>
            <button type="button" className="btn primary sm" onClick={handleDownloadDossier}>
              {copy.dossierDownload}
            </button>
            <button
              type="button"
              className="btn emerald sm"
              onClick={() => window.print()}
            >
              {lang === 'VI' ? 'In Playbook PDF A4' : 'Export A4 PDF'}
            </button>
          </div>
        </div>
        <div className="panel-body">
          <pre className="code-block scroll-contain">{dossierContent}</pre>
        </div>
      </div>
    </div>
  );
};

export default WorkbenchTabCnsaKms;
