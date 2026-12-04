import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_ENTERPRISE_CBOM,
  NIST_FIPS_PRIMITIVES,
  QUIC_ANTI_AMPLIFICATION_BUDGET_BYTES,
  QUIC_INITIAL_DATAGRAM_BYTES,
  TLS_SUITES,
  analyzeHandshake,
  auditCbomInventory,
  benchmarkQuicVsTcp,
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

describe('QUIC (RFC 9000) vs TCP IW10 PQC Transport Stress Benchmarker', () => {
  it('enforces RFC 9000 3x 1,200B = 3,600B anti-amplification budget identically to .NET 10', () => {
    expect(QUIC_INITIAL_DATAGRAM_BYTES).toBe(1200);
    expect(QUIC_ANTI_AMPLIFICATION_BUDGET_BYTES).toBe(3600);

    const res = benchmarkQuicVsTcp({
      baseRttMs: 48,
      packetLossPct: 1.2,
      certChainLength: 2,
      mtuBytes: 1500,
      quicAddressValidated: false,
      enableQuic0Rtt: false
    });

    expect(res.profiles).toHaveLength(3);
    expect(res.pqcLossCurve).toHaveLength(7);
    expect(res.profiles[0].exceedsQuicAntiAmplification).toBe(false);
    expect(res.profiles[1].exceedsQuicAntiAmplification).toBe(false);
    expect(res.profiles[2].exceedsQuicAntiAmplification).toBe(true);
    expect(res.profiles[2].serverFlightBytes).toBeGreaterThan(16_000);
    expect(res.profiles[2].quicAntiAmplificationRatio).toBeGreaterThan(4.0);
    expect(res.profiles[2].exceedsTcpIw10).toBe(true);
  });

  it('produces identical Mean/P50/P95/P99 at 0% packet loss', () => {
    const res = benchmarkQuicVsTcp({ baseRttMs: 50, packetLossPct: 0, quicAddressValidated: true });
    for (const p of res.profiles) {
      expect(p.tcpMeanMs).toBe(p.tcpP50Ms);
      expect(p.tcpP50Ms).toBe(p.tcpP95Ms);
      expect(p.tcpP95Ms).toBe(p.tcpP99Ms);
      expect(p.quicMeanMs).toBe(p.quicP50Ms);
      expect(p.quicP50Ms).toBe(p.quicP95Ms);
      expect(p.quicP95Ms).toBe(p.quicP99Ms);
    }
  });

  it('preserves P50 <= P95 <= P99 quantile ordering and monotonic loss sweep', () => {
    const res = benchmarkQuicVsTcp({ baseRttMs: 80, packetLossPct: 3.5, certChainLength: 3 });
    for (const p of res.profiles) {
      expect(p.tcpP50Ms).toBeLessThanOrEqual(p.tcpP95Ms);
      expect(p.tcpP95Ms).toBeLessThanOrEqual(p.tcpP99Ms);
      expect(p.quicP50Ms).toBeLessThanOrEqual(p.quicP95Ms);
      expect(p.quicP95Ms).toBeLessThanOrEqual(p.quicP99Ms);
    }
    for (let i = 1; i < res.pqcLossCurve.length; i += 1) {
      expect(res.pqcLossCurve[i].tcpP95Ms).toBeGreaterThanOrEqual(res.pqcLossCurve[i - 1].tcpP95Ms);
      expect(res.pqcLossCurve[i].quicP95Ms).toBeGreaterThanOrEqual(res.pqcLossCurve[i - 1].quicP95Ms);
    }
  });

  it('lifts QUIC anti-amplification stall when NEW_TOKEN address validation is enabled', () => {
    const unval = benchmarkQuicVsTcp({ baseRttMs: 60, packetLossPct: 0, quicAddressValidated: false });
    const val = benchmarkQuicVsTcp({ baseRttMs: 60, packetLossPct: 0, quicAddressValidated: true });
    expect(unval.profiles[2].exceedsQuicAntiAmplification).toBe(true);
    expect(val.profiles[2].exceedsQuicAntiAmplification).toBe(false);
    expect(val.profiles[2].quicBaseRtts).toBeLessThan(unval.profiles[2].quicBaseRtts);
    expect(val.profiles[2].quicP50Ms).toBeLessThan(unval.profiles[2].quicP50Ms);
  });

  it('achieves sub-1-RTT 0.5 RTT base latency on Hybrid X25519+ML-KEM-768 with QUIC 0-RTT', () => {
    const oneRtt = benchmarkQuicVsTcp({ baseRttMs: 60, packetLossPct: 0, quicAddressValidated: true, enableQuic0Rtt: false });
    const zeroRtt = benchmarkQuicVsTcp({ baseRttMs: 60, packetLossPct: 0, quicAddressValidated: true, enableQuic0Rtt: true });
    expect(oneRtt.profiles[1].quicBaseRtts).toBe(1.0);
    expect(zeroRtt.profiles[1].quicBaseRtts).toBe(0.5);
    expect(zeroRtt.profiles[1].quicP50Ms).toBeLessThan(oneRtt.profiles[1].quicP50Ms);
  });

  it('matches exact Hybrid X25519+ML-KEM-768 wire bytes (1456B client / 2454B server)', () => {
    const res = benchmarkQuicVsTcp({ baseRttMs: 40, packetLossPct: 0.5, certChainLength: 2 });
    expect(res.profiles[1].clientInitialBytes).toBe(1456);
    expect(res.profiles[1].serverFlightBytes).toBe(2454);
    expect(res.profiles[1].exceedsQuicAntiAmplification).toBe(false);
    expect(res.profiles[1].quicAdvantageP95Ms).toBeGreaterThan(0);
  });

  it('amplifies heavy ML-KEM-1024 + ML-DSA-65 tail latency over Classical at 5% loss', () => {
    const res = benchmarkQuicVsTcp({ baseRttMs: 50, packetLossPct: 5.0, quicAddressValidated: true });
    expect(res.profiles[2].tcpP99Ms).toBeGreaterThan(res.profiles[0].tcpP99Ms);
    expect(res.profiles[2].quicP99Ms).toBeGreaterThan(res.profiles[0].quicP99Ms);
    expect(res.profiles[2].tcpMeanMs).toBeGreaterThan(res.profiles[0].tcpMeanMs);
  });

  it('clamps extreme RTT, packet loss, certificate depth, and MTU inputs cleanly', () => {
    const res = benchmarkQuicVsTcp({
      baseRttMs: 999,
      packetLossPct: 45,
      certChainLength: 99,
      mtuBytes: 400
    });
    expect(res.baseRttMs).toBe(240);
    expect(res.packetLossPct).toBe(5);
    expect(res.certChainLength).toBe(4);
    expect(res.mtuBytes).toBe(1280);
    expect(res.tcpMssBytes).toBe(1240);
  });

  it('scales latencies monotonically with RTT and increases server packets at MTU 1280', () => {
    const lowRtt = benchmarkQuicVsTcp({ baseRttMs: 20, packetLossPct: 1 });
    const highRtt = benchmarkQuicVsTcp({ baseRttMs: 180, packetLossPct: 1 });
    for (let i = 0; i < 3; i += 1) {
      expect(highRtt.profiles[i].tcpP50Ms).toBeGreaterThan(lowRtt.profiles[i].tcpP50Ms);
      expect(highRtt.profiles[i].quicP50Ms).toBeGreaterThan(lowRtt.profiles[i].quicP50Ms);
    }

    const mtu1500 = benchmarkQuicVsTcp({ mtuBytes: 1500, certChainLength: 2 });
    const mtu1280 = benchmarkQuicVsTcp({ mtuBytes: 1280, certChainLength: 2 });
    expect(mtu1280.profiles[2].tcpServerPackets).toBeGreaterThan(mtu1500.profiles[2].tcpServerPackets);
  });

  it('handles deep 4-cert chains and full 4-corner fuzz grid with finite positive metrics', () => {
    const grid = [
      { baseRttMs: 10, packetLossPct: 0, certChainLength: 1, mtuBytes: 1500 },
      { baseRttMs: 45, packetLossPct: 1.0, certChainLength: 2, mtuBytes: 1420 },
      { baseRttMs: 120, packetLossPct: 2.5, certChainLength: 3, mtuBytes: 1280 },
      { baseRttMs: 240, packetLossPct: 5.0, certChainLength: 4, mtuBytes: 1500 }
    ];
    for (const cfg of grid) {
      const res = benchmarkQuicVsTcp(cfg);
      for (const p of res.profiles) {
        expect(Number.isFinite(p.tcpMeanMs) && p.tcpMeanMs > 0).toBe(true);
        expect(Number.isFinite(p.quicMeanMs) && p.quicMeanMs > 0).toBe(true);
        expect(p.tcpClientPackets).toBeGreaterThanOrEqual(1);
        expect(p.quicServerPackets).toBeGreaterThanOrEqual(1);
      }
    }
  });
});

describe('Security Hardening: Strict CSP, Zero-SAST & Zero-Emoji UI Invariants', () => {
  it('enforces Strict CSP in index.html without unsafe-eval', () => {
    const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf-8');
    expect(html).toContain('Content-Security-Policy');
    expect(html).toContain("script-src 'self'");
    expect(html).toContain("object-src 'none'");
    expect(html).not.toContain('unsafe-eval');
  });

  it('contains zero innerHTML, dangerouslySetInnerHTML, or eval across all frontend components', () => {
    const compDir = resolve(process.cwd(), 'src/components');
    const files = readdirSync(compDir).filter((f) => f.endsWith('.tsx'));
    expect(files.length).toBeGreaterThanOrEqual(6);
    for (const file of files) {
      const content = readFileSync(join(compDir, file), 'utf-8');
      expect(content).not.toMatch(/innerHTML/);
      expect(content).not.toMatch(/dangerouslySetInnerHTML/);
      expect(content).not.toMatch(/\beval\s*\(/);
      expect(content).not.toMatch(/\p{Extended_Pictographic}/u);
    }
  });

  it('lazy-loads Tabs 02/03/04, LatticeFortress3D, and QuicTransportBenchPanel via React.lazy', () => {
    const appSrc = readFileSync(resolve(process.cwd(), 'src/App.tsx'), 'utf-8');
    const latticeSrc = readFileSync(resolve(process.cwd(), 'src/components/WorkbenchTabLattice.tsx'), 'utf-8');
    expect(appSrc).toContain("lazy(() => import('./components/WorkbenchTabWebCrypto'))");
    expect(appSrc).toContain("lazy(() => import('./components/WorkbenchTabCbom'))");
    expect(appSrc).toContain("lazy(() => import('./components/WorkbenchTabCnsaKms'))");
    expect(latticeSrc).toContain("lazy(() => import('./LatticeFortress3D'))");
    expect(latticeSrc).toContain("lazy(() => import('./QuicTransportBenchPanel'))");
  });
});
