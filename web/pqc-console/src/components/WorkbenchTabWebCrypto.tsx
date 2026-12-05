import React, { useEffect, useState } from 'react';
import {
  HybridEnvelopeRecord,
  HybridEnvelopeVerifyResult,
  flipFirstBitOfBase64,
  generateRandomSecretHex,
  sealHybridEnvelope,
  verifyAndUnsealHybridEnvelope
} from '../engines/webCryptoLab';
import { Lang, UI_COPY } from '../i18n/translations';

export const WorkbenchTabWebCrypto: React.FC<{ lang: Lang }> = ({ lang }) => {
  const copy = UI_COPY[lang];
  const [keyId, setKeyId] = useState('kms-mlkem768-zurich-prod-01');
  const [tenantId, setTenantId] = useState('swiss-clearing-core');
  const [suiteId, setSuiteId] = useState('X25519MLKEM768');
  const [plaintext, setPlaintext] = useState(
    '{"instructionId":"SEPA-2026-90481","counterparty":"ZURICH-CLEARING-AG","amountChf":14250000,"classification":"CONFIDENTIAL-20Y"}'
  );

  const [classicalHex, setClassicalHex] = useState(() => generateRandomSecretHex(32));
  const [pqcHex, setPqcHex] = useState(() => generateRandomSecretHex(32));

  const [envelope, setEnvelope] = useState<HybridEnvelopeRecord | null>(null);
  const [verifyResult, setVerifyResult] = useState<HybridEnvelopeVerifyResult | null>(null);
  const [tamperMode, setTamperMode] = useState<'NONE' | 'CIPHERTEXT_BITFLIP' | 'AAD_MUTATED' | 'HMAC_FORGED'>('NONE');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [latencyMs, setLatencyMs] = useState<number>(0);

  const runSeal = async (cHex = classicalHex, pHex = pqcHex) => {
    try {
      setErrorMsg(null);
      const t0 = performance.now();
      const sealed = await sealHybridEnvelope({
        keyId,
        tenantId,
        suiteId,
        plaintext,
        classicalSharedSecretHex: cHex,
        pqcSharedSecretHex: pHex
      });
      const verified = await verifyAndUnsealHybridEnvelope(sealed);
      const t1 = performance.now();

      setEnvelope(sealed);
      setVerifyResult(verified);
      setTamperMode('NONE');
      setLatencyMs(Math.round((t1 - t0) * 100) / 100);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'WebCrypto operation failed.');
    }
  };

  useEffect(() => {
    void runSeal(classicalHex, pqcHex);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRotateSecrets = async () => {
    const nextClassical = generateRandomSecretHex(32);
    const nextPqc = generateRandomSecretHex(32);
    setClassicalHex(nextClassical);
    setPqcHex(nextPqc);
    await runSeal(nextClassical, nextPqc);
  };

  const handleTamperCiphertext = async () => {
    if (!envelope) return;
    const tampered: HybridEnvelopeRecord = {
      ...envelope,
      ciphertextBase64: flipFirstBitOfBase64(envelope.ciphertextBase64)
    };
    const res = await verifyAndUnsealHybridEnvelope(tampered);
    setEnvelope(tampered);
    setVerifyResult(res);
    setTamperMode('CIPHERTEXT_BITFLIP');
  };

  const handleTamperAad = async () => {
    if (!envelope) return;
    const tampered: HybridEnvelopeRecord = {
      ...envelope,
      associatedData: `${envelope.keyId}|${envelope.suiteId}|rogue-tenant-hijack`
    };
    const res = await verifyAndUnsealHybridEnvelope(tampered);
    setEnvelope(tampered);
    setVerifyResult(res);
    setTamperMode('AAD_MUTATED');
  };

  const handleTamperCommitment = async () => {
    if (!envelope) return;
    const mutatedHmac =
      (envelope.keyCommitmentHmacHex[0] === '0' ? 'f' : '0') +
      envelope.keyCommitmentHmacHex.slice(1);
    const tampered: HybridEnvelopeRecord = {
      ...envelope,
      keyCommitmentHmacHex: mutatedHmac
    };
    const res = await verifyAndUnsealHybridEnvelope(tampered);
    setEnvelope(tampered);
    setVerifyResult(res);
    setTamperMode('HMAC_FORGED');
  };

  return (
    <div>
      {/* KPI Telemetry Strip */}
      <div className="kpi-grid">
        <div className="kpi-card accent-cobalt">
          <div className="kpi-label">{copy.wcKpiEngine}</div>
          <div className="kpi-value">
            {envelope?.engineProvider === 'DETERMINISTIC_PURE_TS' ? 'PURE-TS' : 'WEBCRYPTO'}
          </div>
          <div className="kpi-meta">
            {envelope?.engineProvider === 'DETERMINISTIC_PURE_TS'
              ? 'NON-HTTPS SP 800-38D FALLBACK'
              : 'NATIVE crypto.subtle HARDWARE AES-NI'}
          </div>
        </div>
        <div className="kpi-card accent-cobalt">
          <div className="kpi-label">{copy.wcKpiKdf}</div>
          <div className="kpi-value">HKDF-SHA256</div>
          <div className="kpi-meta">IKM = X25519(32B) || ML-KEM(32B)</div>
        </div>
        <div className="kpi-card accent-emerald">
          <div className="kpi-label">{copy.wcKpiAead}</div>
          <div className="kpi-value">AES-256-GCM</div>
          <div className="kpi-meta">96-BIT NONCE / 128-BIT TAG / POST-GROVER 128b</div>
        </div>
        <div
          className={`kpi-card ${
            verifyResult?.verified ? 'accent-emerald' : 'accent-crimson'
          }`}
        >
          <div className="kpi-label">{copy.wcKpiIntegrity}</div>
          <div className="kpi-value">{verifyResult?.verified ? 'VERIFIED' : 'REJECTED'}</div>
          <div className="kpi-meta">
            ROUNDTRIP: {latencyMs.toFixed(2)} ms | FAULT: {tamperMode}
          </div>
        </div>
      </div>

      <div className="two-col-equal">
        {/* Left: Input Controls & Hybrid Shared Secrets */}
        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">{copy.wcInputTitle}</h2>
            <button type="button" className="btn sm" onClick={() => void handleRotateSecrets()}>
              {copy.wcRotateSecrets}
            </button>
          </div>
          <div className="panel-body">
            <div className="two-col-equal" style={{ gap: 10 }}>
              <div className="control-group">
                <label className="control-label" htmlFor="kms-key-id">
                  <span>KMS KEY IDENTIFIER</span>
                </label>
                <input
                  id="kms-key-id"
                  type="text"
                  className="text-input"
                  value={keyId}
                  onChange={(e) => setKeyId(e.target.value)}
                />
              </div>

              <div className="control-group">
                <label className="control-label" htmlFor="kms-tenant-id">
                  <span>TENANT AAD CONTEXT</span>
                </label>
                <input
                  id="kms-tenant-id"
                  type="text"
                  className="text-input"
                  value={tenantId}
                  onChange={(e) => setTenantId(e.target.value)}
                />
              </div>
            </div>

            <div className="control-group">
              <label className="control-label" htmlFor="kms-suite">
                <span>HYBRID KEM COMBINER PROFILE</span>
              </label>
              <select
                id="kms-suite"
                className="select-input"
                value={suiteId}
                onChange={(e) => setSuiteId(e.target.value)}
              >
                <option value="X25519MLKEM768">X25519 + NIST FIPS 203 ML-KEM-768 (Cat 3)</option>
                <option value="X25519MLKEM1024">X25519 + NIST FIPS 203 ML-KEM-1024 (Cat 5)</option>
                <option value="ML-KEM-1024">Pure CNSA 2.0 ML-KEM-1024 (Cat 5)</option>
              </select>
            </div>

            <div className="control-group">
              <label className="control-label" htmlFor="kms-plaintext">
                <span>CONFIDENTIAL PAYLOAD (UTF-8)</span>
              </label>
              <textarea
                id="kms-plaintext"
                className="textarea-input"
                value={plaintext}
                onChange={(e) => setPlaintext(e.target.value)}
              />
            </div>

            <div className="control-group">
              <div className="control-label">
                <span>CLASSICAL X25519 SHARED SECRET (32B HEX)</span>
              </div>
              <div className="hex-field">{classicalHex}</div>
            </div>

            <div className="control-group">
              <div className="control-label">
                <span>FIPS 203 ML-KEM SHARED SECRET (32B HEX)</span>
              </div>
              <div className="hex-field">{pqcHex}</div>
            </div>

            {errorMsg && (
              <div
                className="hex-field"
                style={{
                  background: '#fef2f2',
                  borderColor: '#fecaca',
                  color: '#dc2626',
                  marginBottom: 12
                }}
              >
                {errorMsg}
              </div>
            )}

            <div className="btn-row">
              <button type="button" className="btn primary" onClick={() => void runSeal()}>
                {copy.wcSealVerify}
              </button>
              <button
                type="button"
                className="btn danger-outline"
                onClick={() => void handleTamperCiphertext()}
              >
                {copy.wcFlipBit}
              </button>
              <button
                type="button"
                className="btn danger-outline"
                onClick={() => void handleTamperAad()}
              >
                {copy.wcMutateAad}
              </button>
              <button
                type="button"
                className="btn danger-outline"
                onClick={() => void handleTamperCommitment()}
              >
                {copy.wcForgeHmac}
              </button>
            </div>
          </div>
        </div>

        {/* Right: Cryptographic Envelope Telemetry & Live Verification Trace */}
        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">{copy.wcOutputTitle}</h2>
            {verifyResult && (
              <span className={`severity-badge ${verifyResult.verified ? 'COMPLIANT' : 'CRITICAL'}`}>
                {verifyResult.verified ? 'AUTH TAG VALID' : 'TAMPER DETECTED'}
              </span>
            )}
          </div>
          <div className="panel-body">
            {envelope && verifyResult ? (
              <>
                <div
                  className={`callout-box ${verifyResult.verified ? 'safe' : 'breach'}`}
                  style={{ marginBottom: 12, fontWeight: 600 }}
                >
                  {verifyResult.statusMessage}
                </div>

                <div className="control-group">
                  <div className="control-label">
                    <span>ASSOCIATED AUTHENTICATED DATA (AAD)</span>
                  </div>
                  <div className="hex-field">{envelope.associatedData}</div>
                </div>

                <div className="two-col-equal" style={{ gap: 10 }}>
                  <div className="control-group">
                    <div className="control-label">
                      <span>HKDF SALT (32B BASE64)</span>
                    </div>
                    <div className="hex-field">{envelope.saltBase64}</div>
                  </div>
                  <div className="control-group">
                    <div className="control-label">
                      <span>AES-GCM NONCE (12B / 96-BIT)</span>
                    </div>
                    <div className="hex-field">{envelope.nonceBase64}</div>
                  </div>
                </div>

                <div className="control-group">
                  <div className="control-label">
                    <span>AES-256-GCM CIPHERTEXT (BASE64)</span>
                    <span className="control-val">{tamperMode === 'CIPHERTEXT_BITFLIP' ? '1-BIT CORRUPTED' : 'SEALED'}</span>
                  </div>
                  <div className="hex-field">{envelope.ciphertextBase64}</div>
                </div>

                <div className="control-group">
                  <div className="control-label">
                    <span>GCM AUTHENTICATION TAG (16B / 128-BIT)</span>
                  </div>
                  <div className="hex-field">{envelope.authTagBase64}</div>
                </div>

                <div className="control-group">
                  <div className="control-label">
                    <span>HMAC-SHA256 KEY-COMMITMENT DIGEST</span>
                    <span className="control-val">
                      {verifyResult.keyCommitmentValid ? 'MATCH' : 'MISMATCH'}
                    </span>
                  </div>
                  <div className="hex-field">{envelope.keyCommitmentHmacHex}</div>
                </div>

                <div className="control-group" style={{ marginBottom: 0 }}>
                  <div className="control-label">
                    <span>UNSEALED PLAINTEXT VERIFICATION</span>
                  </div>
                  <div
                    className="hex-field"
                    style={{
                      color: verifyResult.verified ? '#0f172a' : '#dc2626',
                      background: verifyResult.verified ? '#f8fafc' : '#fef2f2'
                    }}
                  >
                    {verifyResult.recoveredPlaintext ??
                      '[DECRYPTION ABORTED — ZERO BYTES RELEASED UPON AUTHENTICATION FAILURE]'}
                  </div>
                </div>
              </>
            ) : (
              <div className="mono" style={{ fontSize: 12, color: '#64748b' }}>
                Initializing WebCrypto SubtleCrypto context...
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default WorkbenchTabWebCrypto;
