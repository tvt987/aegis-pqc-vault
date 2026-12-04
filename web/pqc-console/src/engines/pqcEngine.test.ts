import { describe, expect, it } from 'vitest';
import {
  DEFAULT_ENTERPRISE_CBOM,
  NIST_FIPS_PRIMITIVES,
  TLS_SUITES,
  analyzeHandshake,
  auditCbomInventory,
  evaluateMoscaRisk,
  generateCycloneDxCbomJson,
  generateEnvoyPqcConfig,
  generateNginxPqcConfig,
  remediateAssetAlgorithm
} from './pqcEngine';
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
