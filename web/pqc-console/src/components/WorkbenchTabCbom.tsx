import React, { useMemo, useState } from 'react';
import {
  CbomAssetInput,
  DEFAULT_ENTERPRISE_CBOM,
  auditCbomInventory,
  generateCycloneDxCbomJson,
  generateEnvoyPqcConfig,
  generateNginxPqcConfig,
  remediateAssetAlgorithm
} from '../engines/pqcEngine';
import { Lang, UI_COPY } from '../i18n/translations';

const ALGORITHM_OPTIONS = [
  'RSA-2048',
  'RSA-4096',
  'ECDSA-P256',
  'X25519',
  'SHA-1',
  '3DES',
  'AES-128-CBC',
  'AES-256-GCM',
  'X25519MLKEM768',
  'ML-KEM-768',
  'ML-KEM-1024',
  'ML-DSA-65',
  'ML-DSA-87'
];

const LAYER_OPTIONS = [
  'Edge TLS',
  'KMS / Envelope',
  'Code Signing',
  'JWT / OAuth',
  'mTLS Mesh',
  'Database TDE'
];

type ExportTab = 'CBOM_JSON' | 'NGINX_PQC' | 'ENVOY_PQC';

export const WorkbenchTabCbom: React.FC<{ crqcHorizonYears: number; lang: Lang }> = ({
  crqcHorizonYears,
  lang
}) => {
  const copy = UI_COPY[lang];
  const [assets, setAssets] = useState<CbomAssetInput[]>(DEFAULT_ENTERPRISE_CBOM);
  const [exportTab, setExportTab] = useState<ExportTab>('NGINX_PQC');
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);

  const [newName, setNewName] = useState('Partner Webhook Ingress');
  const [newLayer, setNewLayer] = useState('Edge TLS');
  const [newAlgo, setNewAlgo] = useState('RSA-2048');

  const audit = useMemo(
    () => auditCbomInventory(assets, crqcHorizonYears),
    [assets, crqcHorizonYears]
  );

  const exportContent = useMemo(() => {
    if (exportTab === 'CBOM_JSON') {
      return generateCycloneDxCbomJson(assets, audit);
    }
    if (exportTab === 'NGINX_PQC') {
      return generateNginxPqcConfig('edge.aegis-vault.enterprise');
    }
    return generateEnvoyPqcConfig('aegis_pqc_kms_cluster');
  }, [exportTab, assets, audit]);

  const updateAlgorithm = (assetId: string, algorithm: string) => {
    setAssets((prev) => prev.map((a) => (a.assetId === assetId ? { ...a, algorithm } : a)));
  };

  const toggleExposed = (assetId: string) => {
    setAssets((prev) =>
      prev.map((a) => (a.assetId === assetId ? { ...a, internetExposed: !a.internetExposed } : a))
    );
  };

  const remediateAll = () => {
    setAssets((prev) => prev.map(remediateAssetAlgorithm));
  };

  const resetInventory = () => {
    setAssets(DEFAULT_ENTERPRISE_CBOM);
  };

  const addAsset = () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    const nextIdx = assets.length + 1;
    const id = `CBOM-${String(nextIdx).padStart(3, '0')}`;
    setAssets((prev) => [
      ...prev,
      {
        assetId: id,
        serviceName: trimmed,
        layer: newLayer,
        algorithm: newAlgo,
        keySizeBits: newAlgo.includes('2048') ? 2048 : newAlgo.includes('1024') ? 1568 : 256,
        dataShelfLifeYears: 12,
        requestsPerSecond: 1800,
        internetExposed: newLayer === 'Edge TLS' || newLayer === 'JWT / OAuth'
      }
    ]);
    setNewName('');
  };

  const handleCopyExport = async () => {
    try {
      await navigator.clipboard.writeText(exportContent);
      setCopiedNotice(`${exportTab} COPIED TO CLIPBOARD`);
      window.setTimeout(() => setCopiedNotice(null), 2400);
    } catch {
      setCopiedNotice('CLIPBOARD UNAVAILABLE — USE DOWNLOAD ARTIFACT');
      window.setTimeout(() => setCopiedNotice(null), 2400);
    }
  };

  const handleDownloadExport = () => {
    const fileMap: Record<ExportTab, { name: string; mime: string }> = {
      CBOM_JSON: { name: 'aegis-cyclonedx-cbom.json', mime: 'application/json' },
      NGINX_PQC: { name: 'nginx-hybrid-pqc-tls13.conf', mime: 'text/plain' },
      ENVOY_PQC: { name: 'envoy-hybrid-pqc-listener.yaml', mime: 'text/yaml' }
    };
    const meta = fileMap[exportTab];
    const blob = new Blob([exportContent], { type: meta.mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = meta.name;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      {/* Portfolio KPI Strip */}
      <div className="kpi-grid">
        <div
          className={`kpi-card ${
            audit.quantumReadinessScore >= 85
              ? 'accent-emerald'
              : audit.quantumReadinessScore >= 55
                ? 'accent-amber'
                : 'accent-crimson'
          }`}
        >
          <div className="kpi-label">{copy.cbomKpiReadiness}</div>
          <div className="kpi-value">{audit.quantumReadinessScore.toFixed(1)} / 100</div>
          <div className="kpi-meta">CRQC EVALUATION HORIZON: {crqcHorizonYears} YRS</div>
        </div>

        <div className={`kpi-card ${audit.criticalCount > 0 ? 'accent-crimson' : 'accent-emerald'}`}>
          <div className="kpi-label">{copy.cbomKpiFindings}</div>
          <div className="kpi-value">
            {audit.criticalCount} CRIT / {audit.highCount} HIGH
          </div>
          <div className="kpi-meta">{audit.compliantCount} OF {audit.totalAssets} ASSETS COMPLIANT</div>
        </div>

        <div className="kpi-card accent-cobalt">
          <div className="kpi-label">{copy.cbomKpiEffort}</div>
          <div className="kpi-value">{audit.totalMigrationEffortDays} ENG-DAYS</div>
          <div className="kpi-meta">NIST FIPS 203/204 + SP 800-38D MIGRATION</div>
        </div>

        <div className={`kpi-card ${audit.cnsa20Compliant ? 'accent-emerald' : 'accent-crimson'}`}>
          <div className="kpi-label">{copy.cbomKpiCnsa}</div>
          <div className="kpi-value">{audit.cnsa20Compliant ? 'COMPLIANT' : 'NON-COMPLIANT'}</div>
          <div className="kpi-meta">ZERO SHOR-VULNERABLE PRIMITIVES REQUIRED</div>
        </div>
      </div>

      {/* Action & Quick Add Bar */}
      <div className="preset-strip">
        <div className="btn-row" style={{ alignItems: 'center' }}>
          <span className="preset-label">{copy.cbomActions}</span>
          <button type="button" className="btn emerald sm" onClick={remediateAll}>
            {copy.cbomAutoRemediate}
          </button>
          <button type="button" className="btn sm" onClick={resetInventory}>
            {copy.cbomResetBaseline}
          </button>
        </div>

        <div className="btn-row" style={{ alignItems: 'center' }}>
          <input
            type="text"
            className="text-input"
            style={{ width: 200, padding: '5px 8px' }}
            placeholder="New Service Name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <select
            className="select-input"
            style={{ width: 135, padding: '5px 8px' }}
            value={newLayer}
            onChange={(e) => setNewLayer(e.target.value)}
          >
            {LAYER_OPTIONS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
          <select
            className="select-input"
            style={{ width: 140, padding: '5px 8px' }}
            value={newAlgo}
            onChange={(e) => setNewAlgo(e.target.value)}
          >
            {ALGORITHM_OPTIONS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
          <button type="button" className="btn primary sm" onClick={addAsset}>
            {copy.cbomAddAsset}
          </button>
        </div>
      </div>

      {/* Interactive Enterprise CBOM Table */}
      <div className="panel" style={{ marginBottom: 16 }}>
        <div className="panel-header">
          <h2 className="panel-title">{copy.cbomTableTitle}</h2>
          <span className="mono" style={{ fontSize: 11, color: '#64748b' }}>
            {copy.cbomTableHint}
          </span>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>ASSET ID</th>
                <th>SERVICE / WORKLOAD</th>
                <th>LAYER</th>
                <th>ACTIVE ALGORITHM</th>
                <th>EXPOSURE</th>
                <th>RISK</th>
                <th>SEVERITY</th>
                <th>FIPS 203/204 TARGET REMEDIATION</th>
                <th>EFFORT</th>
              </tr>
            </thead>
            <tbody>
              {audit.findings.map((finding) => {
                const src = assets.find((a) => a.assetId === finding.assetId);
                return (
                  <tr key={finding.assetId}>
                    <td className="mono" style={{ fontWeight: 700 }}>
                      {finding.assetId}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: '#0f172a' }}>{finding.serviceName}</div>
                      <div className="mono" style={{ fontSize: 10, color: '#64748b' }}>
                        {finding.rationale}
                      </div>
                    </td>
                    <td className="mono" style={{ whiteSpace: 'nowrap' }}>
                      {finding.layer}
                    </td>
                    <td>
                      <select
                        aria-label={`Algorithm for ${finding.serviceName}`}
                        className="select-input"
                        style={{ padding: '4px 6px', minWidth: 145 }}
                        value={finding.currentAlgorithm}
                        onChange={(e) => updateAlgorithm(finding.assetId, e.target.value)}
                      >
                        {ALGORITHM_OPTIONS.map((alg) => (
                          <option key={alg} value={alg}>
                            {alg}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`btn sm ${src?.internetExposed ? 'danger-outline' : ''}`}
                        onClick={() => toggleExposed(finding.assetId)}
                      >
                        {src?.internetExposed ? 'PUBLIC' : 'INTERNAL'}
                      </button>
                    </td>
                    <td className="mono" style={{ fontWeight: 700 }}>
                      {finding.riskScore}
                    </td>
                    <td>
                      <span className={`severity-badge ${finding.severity}`}>{finding.severity}</span>
                    </td>
                    <td className="mono" style={{ fontSize: 11, color: '#0f172a' }}>
                      {finding.targetFipsRemediation}
                    </td>
                    <td className="mono" style={{ whiteSpace: 'nowrap' }}>
                      {finding.estimatedEffortDays}d
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Infrastructure-as-Code & CycloneDX CBOM Exporter */}
      <div className="panel">
        <div className="panel-header">
          <div className="btn-row">
            <button
              type="button"
              className={`btn sm ${exportTab === 'NGINX_PQC' ? 'active-toggle' : ''}`}
              onClick={() => setExportTab('NGINX_PQC')}
            >
              NGINX 1.27+ HYBRID PQC CONFIG
            </button>
            <button
              type="button"
              className={`btn sm ${exportTab === 'ENVOY_PQC' ? 'active-toggle' : ''}`}
              onClick={() => setExportTab('ENVOY_PQC')}
            >
              ENVOY PROXY X25519MLKEM768 YAML
            </button>
            <button
              type="button"
              className={`btn sm ${exportTab === 'CBOM_JSON' ? 'active-toggle' : ''}`}
              onClick={() => setExportTab('CBOM_JSON')}
            >
              CYCLONEDX 1.6 CBOM JSON
            </button>
          </div>
          <div className="btn-row" style={{ alignItems: 'center' }}>
            {copiedNotice && (
              <span className="spec-pill emerald" style={{ fontSize: 10 }}>
                {copiedNotice}
              </span>
            )}
            <button type="button" className="btn sm" onClick={() => void handleCopyExport()}>
              {copy.copyArtifact}
            </button>
            <button type="button" className="btn primary sm" onClick={handleDownloadExport}>
              {copy.downloadFile}
            </button>
          </div>
        </div>
        <div className="panel-body">
          <pre className="code-block">{exportContent}</pre>
        </div>
      </div>
    </div>
  );
};

export default WorkbenchTabCbom;
