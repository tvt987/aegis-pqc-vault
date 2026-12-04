import { describe, expect, it } from 'vitest';
import {
  DEFAULT_ENTERPRISE_CBOM,
  NIST_FIPS_PRIMITIVES,
  TLS_SUITES,
  analyzeHandshake,
  auditCbomInventory,
  classifyShorQubitScale,
  evaluateCnsaCompliance,
  evaluateMoscaRisk,
  generateCycloneDxCbomJson,
  generateEnvoyPqcConfig,
  generateExecutiveDossierJson,
  generateExecutiveDossierMarkdown,
  generateNginxPqcConfig,
  remediateAssetAlgorithm,
  simulateKmsRotation
} from './pqcEngine';
import { UI_COPY } from '../i18n/translations';
import {
  flipFirstBitOfBase64,
  sealHybridEnvelope,
  verifyAndUnsealHybridEnvelope
} from './webCryptoLab';

describe('NIST FIPS 203 & 204 Parameter Parity', () => {
  it('verifies ML-KEM-512 exact FIPS 203 byte constants', () => {
    const p = NIST_FIPS_PRIMITIVES['ML-KEM-512'];
    expect(p.publicKeyBytes).toBe(800);
    expect(p.privateKeyBytes).toBe(1632);
    expect(p.ciphertextOrSignatureBytes).toBe(768);
    expect(p.sharedSecretBytes).toBe(32);
    expect(p.securityCategory).toBe(1);
    expect(p.modulusQ).toBe(3329);
  });

  it('verifies ML-KEM-768 exact FIPS 203 byte constants', () => {
    const p = NIST_FIPS_PRIMITIVES['ML-KEM-768'];
    expect(p.publicKeyBytes).toBe(1184);
    expect(p.privateKeyBytes).toBe(2400);
    expect(p.ciphertextOrSignatureBytes).toBe(1088);
    expect(p.sharedSecretBytes).toBe(32);
    expect(p.securityCategory).toBe(3);
  });

  it('verifies ML-KEM-1024 exact FIPS 203 byte constants', () => {
    const p = NIST_FIPS_PRIMITIVES['ML-KEM-1024'];
    expect(p.publicKeyBytes).toBe(1568);
    expect(p.privateKeyBytes).toBe(3168);
    expect(p.ciphertextOrSignatureBytes).toBe(1568);
    expect(p.securityCategory).toBe(5);
  });

  it('verifies ML-DSA-44 / 65 / 87 exact FIPS 204 signature & public key bytes', () => {
    expect(NIST_FIPS_PRIMITIVES['ML-DSA-44'].publicKeyBytes).toBe(1312);
    expect(NIST_FIPS_PRIMITIVES['ML-DSA-44'].ciphertextOrSignatureBytes).toBe(2420);
    expect(NIST_FIPS_PRIMITIVES['ML-DSA-65'].publicKeyBytes).toBe(1952);
    expect(NIST_FIPS_PRIMITIVES['ML-DSA-65'].privateKeyBytes).toBe(4032);
    expect(NIST_FIPS_PRIMITIVES['ML-DSA-65'].ciphertextOrSignatureBytes).toBe(3309);
    expect(NIST_FIPS_PRIMITIVES['ML-DSA-87'].publicKeyBytes).toBe(2592);
    expect(NIST_FIPS_PRIMITIVES['ML-DSA-87'].ciphertextOrSignatureBytes).toBe(4627);
  });

  it('verifies hybrid X25519MLKEM768 key share byte sum matches .NET backend', () => {
    const suite = TLS_SUITES.TLS13_X25519MLKEM768_ECDSA;
    expect(suite.clientKeyShareBytes).toBe(1216);
    expect(suite.serverKeyShareBytes).toBe(1120);
    expect(suite.isHybrid).toBe(true);
    expect(suite.isQuantumSafe).toBe(true);
  });
});

describe('TLS 1.3 Wire Budget & MTU Fragmentation Engine', () => {
  it('computes classical baseline with zero wire overhead and 1-packet ClientHello', () => {
    const res = analyzeHandshake({
      suiteId: 'TLS13_X25519_ECDSA_P256',
      mtuBytes: 1500,
      certChainLength: 2,
      networkRttMs: 20
    });
    expect(res.isQuantumSafe).toBe(false);
    expect(res.clientHelloBytes).toBe(272);
    expect(res.wireOverheadVsClassicalBytes).toBe(0);
    expect(res.wireOverheadRatio).toBe(1);
    expect(res.fragmentationRisk).toBe('NONE');
  });

  it('fits X25519MLKEM768 ClientHello in 1 IPv4 MSS (1460B) and splits into 2 on IPv6 (1440B)', () => {
    const ipv4 = analyzeHandshake({ suiteId: 'TLS13_X25519MLKEM768_ECDSA', mtuBytes: 1500, isIpv6: false });
    const ipv6 = analyzeHandshake({ suiteId: 'TLS13_X25519MLKEM768_ECDSA', mtuBytes: 1500, isIpv6: true });

    expect(ipv4.clientHelloBytes).toBe(1456);
    expect(ipv4.exceedsClientHelloSingleMtu).toBe(false);
    expect(ipv4.clientHelloPackets).toBe(1);
    expect(ipv4.fragmentationRisk).toBe('NONE');

    expect(ipv6.exceedsClientHelloSingleMtu).toBe(true);
    expect(ipv6.clientHelloPackets).toBe(2);
    expect(ipv6.fragmentationRisk).toBe('MODERATE');
  });

  it('detects WireGuard VPN MTU 1420 fragmentation for Hybrid X25519MLKEM768', () => {
    const vpn = analyzeHandshake({ suiteId: 'TLS13_X25519MLKEM768_ECDSA', mtuBytes: 1420, isIpv6: false });
    expect(vpn.mssBytes).toBe(1380);
    expect(vpn.exceedsClientHelloSingleMtu).toBe(true);
    expect(vpn.clientHelloPackets).toBe(2);
  });

  it('applies +1 RTT InitCwnd stall for deep ML-KEM-1024 + ML-DSA-87 certificate chains', () => {
    const res = analyzeHandshake({
      suiteId: 'TLS13_MLKEM1024_MLDSA87',
      mtuBytes: 1500,
      certChainLength: 3,
      networkRttMs: 30,
      initCwndPackets: 10
    });
    expect(res.exceedsServerInitCwnd).toBe(true);
    expect(res.fragmentationRisk).toBe('HIGH');
    expect(res.networkLatencyMs).toBe(60);
    expect(res.totalHandshakeLatencyMs).toBeGreaterThan(60);
  });

  it('throws on unknown TLS suite identifier', () => {
    expect(() => analyzeHandshake({ suiteId: 'TLS_UNKNOWN_SUITE' })).toThrow();
  });
});

describe('Mosca Inequality HNDL Risk Engine (X + Y > Z)', () => {
  it('flags CRITICAL HNDL exposure when X + Y exceeds Z by >= 5 years', () => {
    const res = evaluateMoscaRisk({
      dataShelfLifeYears: 12,
      migrationDurationYears: 3,
      quantumCrqcHorizonYears: 9,
      isQuantumSafeSuite: false,
      baseYear: 2026
    });
    expect(res.hndlActiveNow).toBe(true);
    expect(res.exposureWindowYears).toBe(6);
    expect(res.riskLevel).toBe('CRITICAL');
    expect(res.recommendedMigrationDeadlineYear).toBe(2026);
  });

  it('flags HIGH HNDL exposure when deficit is strictly between 0 and 5 years', () => {
    const res = evaluateMoscaRisk({
      dataShelfLifeYears: 7,
      migrationDurationYears: 3,
      quantumCrqcHorizonYears: 8,
      isQuantumSafeSuite: false,
      baseYear: 2026
    });
    expect(res.hndlActiveNow).toBe(true);
    expect(res.exposureWindowYears).toBe(2);
    expect(res.riskLevel).toBe('HIGH');
    expect(res.recommendedMigrationDeadlineYear).toBe(2027);
  });

  it('evaluates ELEVATED and MODERATE bands accurately', () => {
    const elevated = evaluateMoscaRisk({
      dataShelfLifeYears: 5,
      migrationDurationYears: 3,
      quantumCrqcHorizonYears: 9
    });
    const moderate = evaluateMoscaRisk({
      dataShelfLifeYears: 3,
      migrationDurationYears: 2,
      quantumCrqcHorizonYears: 10
    });
    expect(elevated.riskLevel).toBe('ELEVATED');
    expect(elevated.hndlActiveNow).toBe(false);
    expect(moderate.riskLevel).toBe('MODERATE');
    expect(moderate.hndlActiveNow).toBe(false);
  });

  it('mitigates HNDL exposure when quantum-safe FIPS 203 suite is deployed', () => {
    const res = evaluateMoscaRisk({
      dataShelfLifeYears: 25,
      migrationDurationYears: 4,
      quantumCrqcHorizonYears: 8,
      isQuantumSafeSuite: true
    });
    expect(res.riskLevel).toBe('MITIGATED');
    expect(res.hndlActiveNow).toBe(false);
    expect(res.breachProbabilityIndex).toBe(0.04);
  });
});

describe('Enterprise CBOM Risk Auditor & Infrastructure Exporters', () => {
  it('audits default enterprise inventory and identifies critical legacy primitives', () => {
    const audit = auditCbomInventory(DEFAULT_ENTERPRISE_CBOM, 9);
    expect(audit.totalAssets).toBe(8);
    expect(audit.cnsa20Compliant).toBe(false);
    expect(audit.compliantCount).toBe(2);
    expect(audit.criticalCount).toBeGreaterThanOrEqual(3);
    expect(audit.totalMigrationEffortDays).toBeGreaterThan(40);
    expect(audit.findings[0].riskScore).toBeGreaterThanOrEqual(audit.findings[audit.findings.length - 1].riskScore);
  });

  it('remediates entire enterprise CBOM to CNSA 2.0 quantum-safe compliance', () => {
    const remediated = DEFAULT_ENTERPRISE_CBOM.map(remediateAssetAlgorithm);
    const audit = auditCbomInventory(remediated, 9);
    expect(audit.cnsa20Compliant).toBe(true);
    expect(audit.criticalCount).toBe(0);
    expect(audit.totalMigrationEffortDays).toBe(0);
    expect(audit.quantumReadinessScore).toBeGreaterThanOrEqual(90);
  });

  it('generates valid CycloneDX CBOM JSON, Nginx PQC config, and Envoy YAML', () => {
    const audit = auditCbomInventory(DEFAULT_ENTERPRISE_CBOM);
    const cbom = JSON.parse(generateCycloneDxCbomJson(DEFAULT_ENTERPRISE_CBOM, audit));
    expect(cbom.bomFormat).toBe('CycloneDX');
    expect(cbom.components).toHaveLength(8);

    const nginx = generateNginxPqcConfig('pqc.swissbank.ch');
    expect(nginx).toContain('ssl_ecdh_curve X25519MLKEM768:X25519');
    expect(nginx).toContain('pqc.swissbank.ch');

    const envoy = generateEnvoyPqcConfig('kms_cluster');
    expect(envoy).toContain('X25519MLKEM768');
    expect(envoy).toContain('kms_cluster');
  });
});

describe('Live WebCrypto HKDF-SHA256 & AES-256-GCM Envelope Lab', () => {
  it('seals and unseals hybrid envelope with exact plaintext recovery', async () => {
    const payload = '{"vaultTxn":"CH-2026-7712","settlementUsd":12500000}';
    const sealed = await sealHybridEnvelope({
      keyId: 'kms-mlkem768-zurich-01',
      tenantId: 'alpine-clearing',
      suiteId: 'X25519MLKEM768',
      plaintext: payload
    });

    expect(sealed.associatedData).toBe('kms-mlkem768-zurich-01|X25519MLKEM768|alpine-clearing');
    expect(sealed.keyCommitmentHmacHex).toHaveLength(64);
    expect(sealed.plaintextSha256Hex).toHaveLength(64);

    const verified = await verifyAndUnsealHybridEnvelope(sealed);
    expect(verified.verified).toBe(true);
    expect(verified.keyCommitmentValid).toBe(true);
    expect(verified.recoveredPlaintext).toBe(payload);
  });

  it('rejects single-bit ciphertext tampering via real AES-256-GCM authentication tag', async () => {
    const sealed = await sealHybridEnvelope({
      keyId: 'kms-tamper-01',
      tenantId: 'tenant-beta',
      suiteId: 'ML-KEM-1024',
      plaintext: 'AUTHENTICATED-QUANTUM-SAFE-RECORD'
    });

    const tampered = {
      ...sealed,
      ciphertextBase64: flipFirstBitOfBase64(sealed.ciphertextBase64)
    };

    const verified = await verifyAndUnsealHybridEnvelope(tampered);
    expect(verified.verified).toBe(false);
    expect(verified.recoveredPlaintext).toBeNull();
    expect(verified.statusMessage).toContain('TAMPER DETECTED');
  });

  it('rejects mutated AAD cross-tenant context binding', async () => {
    const sealed = await sealHybridEnvelope({
      keyId: 'kms-aad-02',
      tenantId: 'tenant-legit',
      suiteId: 'X25519MLKEM768',
      plaintext: 'TENANT-BOUND-SECRET'
    });

    const mutatedAad = {
      ...sealed,
      associatedData: 'kms-aad-02|X25519MLKEM768|tenant-forged'
    };

    const verified = await verifyAndUnsealHybridEnvelope(mutatedAad);
    expect(verified.verified).toBe(false);
    expect(verified.recoveredPlaintext).toBeNull();
  });

  it('rejects forged HMAC-SHA256 key-commitment digest', async () => {
    const sealed = await sealHybridEnvelope({
      keyId: 'kms-hmac-03',
      tenantId: 'tenant-gamma',
      suiteId: 'X25519MLKEM768',
      plaintext: 'COMMITMENT-VERIFICATION-CHECK'
    });

    const forgedHex =
      (sealed.keyCommitmentHmacHex[0] === '0' ? 'f' : '0') +
      sealed.keyCommitmentHmacHex.slice(1);

    const verified = await verifyAndUnsealHybridEnvelope({
      ...sealed,
      keyCommitmentHmacHex: forgedHex
    });
    expect(verified.verified).toBe(false);
    expect(verified.keyCommitmentValid).toBe(false);
    expect(verified.recoveredPlaintext).toBeNull();
  });
});

describe('NSA CNSA 2.0 (2025-2033) Compliance Readiness Scorer', () => {
  it('passes CNSA_2_0_READY at 2033 when all five infrastructure tracks reach 100%', () => {
    const res = evaluateCnsaCompliance({
      evaluationYear: 2033,
      softwareSigningCoveragePct: 100,
      edgeTlsPqcCoveragePct: 100,
      networkingVpnPqcCoveragePct: 100,
      osKmsPqcCoveragePct: 100,
      symmetricAes256CoveragePct: 100
    });
    expect(res.certificationGate).toBe('CNSA_2_0_READY');
    expect(res.milestoneReadinessScore).toBe(100);
    expect(res.blockingTracksCount).toBe(0);
    expect(res.compliantTracksCount).toBe(5);
  });

  it('triggers AUDIT_BLOCKED with 5 blocking tracks at 2030 when coverage is 0%', () => {
    const res = evaluateCnsaCompliance({
      evaluationYear: 2030,
      softwareSigningCoveragePct: 0,
      edgeTlsPqcCoveragePct: 0,
      networkingVpnPqcCoveragePct: 0,
      osKmsPqcCoveragePct: 0,
      symmetricAes256CoveragePct: 0
    });
    expect(res.certificationGate).toBe('AUDIT_BLOCKED');
    expect(res.blockingTracksCount).toBe(5);
    expect(res.nextMandatoryDeadlineYear).toBe(2030);
  });

  it('tightens milestone readiness monotonically from 2026 to 2030 to 2033', () => {
    const base = {
      softwareSigningCoveragePct: 55,
      edgeTlsPqcCoveragePct: 65,
      networkingVpnPqcCoveragePct: 45,
      osKmsPqcCoveragePct: 35,
      symmetricAes256CoveragePct: 85
    };
    const r2026 = evaluateCnsaCompliance({ ...base, evaluationYear: 2026 });
    const r2030 = evaluateCnsaCompliance({ ...base, evaluationYear: 2030 });
    const r2033 = evaluateCnsaCompliance({ ...base, evaluationYear: 2033 });

    expect(r2026.milestoneReadinessScore).toBeGreaterThan(r2030.milestoneReadinessScore);
    expect(r2030.milestoneReadinessScore).toBeGreaterThan(r2033.milestoneReadinessScore);
    expect(r2026.weightedCoveragePct).toBe(r2033.weightedCoveragePct);
  });

  it('evaluates TRANSITION_ON_TRACK and REMEDIATION_REQUIRED gates identically to .NET backend', () => {
    const onTrack = evaluateCnsaCompliance({
      evaluationYear: 2030,
      softwareSigningCoveragePct: 80,
      edgeTlsPqcCoveragePct: 62,
      networkingVpnPqcCoveragePct: 80,
      osKmsPqcCoveragePct: 56,
      symmetricAes256CoveragePct: 62
    });
    expect(onTrack.blockingTracksCount).toBe(0);
    expect(onTrack.certificationGate).toBe('TRANSITION_ON_TRACK');

    const remediation = evaluateCnsaCompliance({
      evaluationYear: 2030,
      softwareSigningCoveragePct: 40,
      edgeTlsPqcCoveragePct: 85,
      networkingVpnPqcCoveragePct: 50,
      osKmsPqcCoveragePct: 75,
      symmetricAes256CoveragePct: 90
    });
    expect(remediation.blockingTracksCount).toBe(2);
    expect(remediation.certificationGate).toBe('REMEDIATION_REQUIRED');
  });

  it('clamps out-of-range evaluation years and percentages and sums weights to 1.0', () => {
    const res = evaluateCnsaCompliance({
      evaluationYear: 2048,
      softwareSigningCoveragePct: 140,
      edgeTlsPqcCoveragePct: -15,
      networkingVpnPqcCoveragePct: 100,
      osKmsPqcCoveragePct: 60,
      symmetricAes256CoveragePct: 80
    });
    expect(res.evaluationYear).toBe(2035);
    expect(res.tracks[0].coveragePct).toBe(100);
    expect(res.tracks[1].coveragePct).toBe(0);
    const weightSum = res.tracks.reduce((acc, t) => acc + t.weight, 0);
    expect(weightSum).toBeCloseTo(1.0, 6);
    expect(res.nextMandatoryDeadlineYear).toBe(2033);
  });
});

describe('Multi-Epoch Dual-Wrap KMS Zero-Downtime Rotation Simulator', () => {
  it('simulates nominal 10M secrets cutover with exact .NET 10 byte and phase parity', () => {
    const res = simulateKmsRotation({
      vaultedSecretsCount: 10_000_000,
      hsmClusterNodes: 8,
      targetKekProfile: 'HYBRID_X25519_MLKEM1024',
      rewrapBatchSize: 1000,
      maxBackgroundCpuBudgetPct: 35,
      dualWrapSoakHours: 24,
      simulateCanaryFault: false
    });
    expect(res.zeroDowntimeGuaranteed).toBe(true);
    expect(res.rollbackState).toBe('DUAL_WRAP_ACTIVE_CUTOVER_SAFE');
    expect(res.dualWrapHeaderOverheadBytes).toBe(1856);
    expect(res.transientStorageOverheadGb).toBe(18.56);
    expect(res.phases).toHaveLength(5);
    expect(res.phases[2].state).toBe('COMPLETED');
    expect(res.phases[4].state).toBe('SHREDDED_FIPS_140_3');
    expect(res.totalCutoverHours).toBe(Math.round((res.reencryptionDurationHours + 24) * 100) / 100);
  });

  it('halts backfill via circuit breaker on canary fault with 4s atomic Epoch N rollback', () => {
    const res = simulateKmsRotation({
      vaultedSecretsCount: 50_000_000,
      hsmClusterNodes: 16,
      targetKekProfile: 'PURE_MLKEM1024_CNSA',
      simulateCanaryFault: true
    });
    expect(res.zeroDowntimeGuaranteed).toBe(true);
    expect(res.rollbackState).toBe('CANARY_FAULT_ROLLED_BACK_ZERO_LOSS');
    expect(res.instantRollbackRtoSeconds).toBe(4);
    expect(res.phases[1].state).toBe('FAULT_ABORTED_SAFE');
    expect(res.phases[2].state).toBe('HALTED_BY_CIRCUIT_BREAKER');
    expect(res.phases[4].state).toBe('PROTECTED_EPOCH_N_RETAINED');
    expect(res.phases.every((p) => p.rollbackSafe)).toBe(true);
  });

  it('scales effective throughput linearly with HSM nodes and respects ML-KEM-768 vs 1024 delta', () => {
    const small = simulateKmsRotation({
      vaultedSecretsCount: 20_000_000,
      hsmClusterNodes: 4,
      targetKekProfile: 'HYBRID_X25519_MLKEM768',
      maxBackgroundCpuBudgetPct: 40
    });
    const large = simulateKmsRotation({
      vaultedSecretsCount: 20_000_000,
      hsmClusterNodes: 16,
      targetKekProfile: 'HYBRID_X25519_MLKEM768',
      maxBackgroundCpuBudgetPct: 40
    });
    const kem1024 = simulateKmsRotation({
      vaultedSecretsCount: 20_000_000,
      hsmClusterNodes: 4,
      targetKekProfile: 'HYBRID_X25519_MLKEM1024',
      maxBackgroundCpuBudgetPct: 40
    });

    expect(large.effectiveThroughputSecretsPerSec).toBeGreaterThan(
      small.effectiveThroughputSecretsPerSec * 3.9
    );
    expect(large.reencryptionDurationHours).toBeLessThan(small.reencryptionDurationHours);
    expect(small.transientStorageOverheadGb).toBeLessThan(kem1024.transientStorageOverheadGb);
  });

  it('throws on unsupported KEK profile and clamps extreme scale inputs', () => {
    expect(() => simulateKmsRotation({ targetKekProfile: 'RSA1024_OBSOLETE' })).toThrow();

    const clamped = simulateKmsRotation({
      vaultedSecretsCount: 999_999_999_999,
      hsmClusterNodes: 500,
      rewrapBatchSize: 999_999,
      maxBackgroundCpuBudgetPct: 99,
      dualWrapSoakHours: 500
    });
    expect(clamped.vaultedSecretsCount).toBe(100_000_000);
    expect(clamped.hsmClusterNodes).toBe(64);
    expect(clamped.rewrapBatchSize).toBe(10_000);
    expect(clamped.maxBackgroundCpuBudgetPct).toBe(80);
    expect(clamped.dualWrapSoakHours).toBe(168);
  });
});

describe('Shor Qubit Classifier, Executive Dossier Exporters & i18n Parity', () => {
  it('classifies NISQ, Early FTQC, and Gidney-Ekera 20M-qubit CRQC tiers accurately', () => {
    const nisq = classifyShorQubitScale(2_000);
    const ftqc = classifyShorQubitScale(500_000);
    const crqc = classifyShorQubitScale(20_000_000);

    expect(nisq.tier).toBe('NISQ_BELOW_THRESHOLD');
    expect(nisq.intensityNorm).toBe(0);
    expect(nisq.rsa2048EstimatedBreakHours).toBeNull();

    expect(ftqc.tier).toBe('EARLY_FTQC_ECC_RISK');
    expect(ftqc.intensityNorm).toBeGreaterThan(0.5);

    expect(crqc.tier).toBe('CRQC_RSA2048_BROKEN');
    expect(crqc.intensityNorm).toBe(1);
    expect(crqc.rsa2048EstimatedBreakHours).toBe(8);
  });

  it('generates complete Markdown and machine-readable JSON Executive Migration Dossiers', () => {
    const handshake = analyzeHandshake({ suiteId: 'TLS13_X25519MLKEM768_ECDSA' });
    const mosca = evaluateMoscaRisk({
      dataShelfLifeYears: 12,
      migrationDurationYears: 3,
      quantumCrqcHorizonYears: 9,
      isQuantumSafeSuite: true
    });
    const cnsa = evaluateCnsaCompliance({
      evaluationYear: 2026,
      softwareSigningCoveragePct: 60,
      edgeTlsPqcCoveragePct: 75,
      networkingVpnPqcCoveragePct: 50,
      osKmsPqcCoveragePct: 45,
      symmetricAes256CoveragePct: 90
    });
    const kms = simulateKmsRotation({ vaultedSecretsCount: 25_000_000, hsmClusterNodes: 12 });

    const md = generateExecutiveDossierMarkdown({
      handshake,
      mosca,
      cnsa,
      kms,
      shorQubitCount: 20_000_000
    });
    expect(md).toContain('AEGIS PQC VAULT // EXECUTIVE MIGRATION DOSSIER (v2.0)');
    expect(md).toContain('CNSA-EDGE-TLS');
    expect(md).toContain('HYBRID_X25519_MLKEM1024');

    const json = JSON.parse(
      generateExecutiveDossierJson({ handshake, mosca, cnsa, kms, shorQubitCount: 20_000_000 })
    );
    expect(json.schema).toBe('aegis-pqc-vault/executive-migration-dossier/v2.0');
    expect(json.cnsa20Compliance.tracks).toHaveLength(5);
    expect(json.kmsDualWrapRotation.phases).toHaveLength(5);
  });

  it('maintains 100% key parity across EN and VI bilingual dictionaries with zero emojis', () => {
    const enKeys = Object.keys(UI_COPY.EN).sort();
    const viKeys = Object.keys(UI_COPY.VI).sort();
    expect(enKeys).toEqual(viKeys);
    const emojiPattern = /\p{Extended_Pictographic}/u;
    for (const key of enKeys) {
      expect(emojiPattern.test(UI_COPY.EN[key as keyof typeof UI_COPY.EN])).toBe(false);
      expect(emojiPattern.test(UI_COPY.VI[key as keyof typeof UI_COPY.VI])).toBe(false);
    }
  });
});
