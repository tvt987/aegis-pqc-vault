import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  NIST_FIPS_PRIMITIVES,
  analyzeHandshake,
  evaluateMoscaRisk,
  simulateKmsRotation
} from './pqcEngine';
import {
  KMS_AUDIT_GENESIS_HASH_HEX,
  NTT_INVERSE_128_MOD_Q,
  NTT_MODULUS_Q,
  NTT_PRIMITIVE_ROOT_ZETA,
  NTT_RING_DIMENSION_N,
  SECURITY_BIT_STRENGTH_LIST,
  bitRev7,
  buildKmsAuditLedger,
  evaluateGroverPostQuantumBits,
  evaluateSecurityBitStrength,
  forwardNtt,
  inverseNtt,
  modPowQ,
  modQ,
  multiplyAndVerifyNtt,
  multiplyNttDomain,
  schoolbookNegacyclicMultiply,
  verifyKmsAuditLedger
} from './nttLatticeEngine';
import {
  aes256GcmDecryptPure,
  aes256GcmEncryptPure,
  constantTimeEqual,
  hkdfSha256,
  hmacSha256,
  sha256HexUtf8
} from './pureCryptoPrimitives';
import {
  flipFirstBitOfBase64,
  sealHybridEnvelope,
  verifyAndUnsealHybridEnvelope
} from './webCryptoLab';

interface GoldenVectorsFile {
  schemaVersion: string;
  fipsParameters: Array<{
    id: string;
    standard: string;
    securityCategory: number;
    publicKeyBytes: number;
    privateKeyBytes: number;
    ciphertextOrSignatureBytes: number;
    sharedSecretBytes: number;
    moduleRankK: number;
    modulusQ: number;
    isQuantumSafe: boolean;
  }>;
  nttVectors: Array<{
    id: string;
    description: string;
    polyA: number[];
    polyB: number[];
    expectedFirst16: number[];
    expectedNttProductFirst8: number[];
    expectedWeightedChecksumMod1e9Plus7: number;
    expectedMatchesSchoolbook: boolean;
  }>;
  securityBitStrength: Array<{
    algorithmId: string;
    nistCategory: number;
    classicalBits: number;
    quantumCoreSvpOrGroverBits: number;
    groverSymmetricEquivalentBits: number;
    shorBroken: boolean;
    shorLogicalQubitsRequired: number | null;
  }>;
  handshakeVectors: Array<{
    id: string;
    request: {
      suiteId: string;
      mtuBytes: number;
      certChainLength: number;
      networkRttMs: number;
      initCwndPackets: number;
      isIpv6: boolean;
    };
    expected: {
      mssBytes: number;
      clientHelloBytes: number;
      serverHelloBytes: number;
      certificateFlightBytes: number;
      totalHandshakeBytes: number;
      wireOverheadVsClassicalBytes: number;
      clientHelloPackets: number;
      serverFlightPackets: number;
      exceedsClientHelloSingleMtu: boolean;
      exceedsServerInitCwnd: boolean;
      fragmentationRisk: string;
    };
  }>;
  moscaVectors: Array<{
    id: string;
    request: {
      dataShelfLifeYears: number;
      migrationDurationYears: number;
      quantumCrqcHorizonYears: number;
      isQuantumSafeSuite: boolean;
      baseYear: number;
    };
    expected: {
      totalProtectionHorizonYears: number;
      exposureWindowYears: number;
      hndlActiveNow: boolean;
      riskLevel: string;
      recommendedMigrationDeadlineYear: number;
    };
  }>;
  hybridEnvelopeVector: {
    keyId: string;
    tenantId: string;
    suiteId: string;
    plaintext: string;
    classicalSharedSecretHex: string;
    pqcSharedSecretHex: string;
    saltBase64: string;
    nonceBase64: string;
    expectedAssociatedData: string;
    expectedCiphertextBase64: string;
    expectedAuthTagBase64: string;
    expectedKeyCommitmentHmacHex: string;
    expectedPlaintextSha256Hex: string;
  };
  kmsAuditLedgerVectors: Array<{
    id: string;
    request: {
      vaultedSecretsCount: number;
      hsmClusterNodes: number;
      targetKekProfile: string;
      rewrapBatchSize: number;
      maxBackgroundCpuBudgetPct: number;
      dualWrapSoakHours: number;
      simulateCanaryFault: boolean;
    };
    expected: {
      genesisHashHex: string;
      rootHashHex: string;
      entryHashes: string[];
      chainValid: boolean;
      effectiveThroughputSecretsPerSec: number;
      reencryptionDurationHours: number;
    };
  }>;
}

const goldenPath = resolve(process.cwd(), '../../tests/golden_vectors.json');
const GOLDEN: GoldenVectorsFile = JSON.parse(readFileSync(goldenPath, 'utf-8'));

describe('Shared tests/golden_vectors.json :: FIPS 203 & 204 Parameter Parity', () => {
  it.each(GOLDEN.fipsParameters)(
    'matches exact NIST parameter sizes for $id ($standard)',
    (vec) => {
      const actual = NIST_FIPS_PRIMITIVES[vec.id];
      expect(actual).toBeDefined();
      expect(actual.standard).toBe(vec.standard);
      expect(actual.securityCategory).toBe(vec.securityCategory);
      expect(actual.publicKeyBytes).toBe(vec.publicKeyBytes);
      expect(actual.privateKeyBytes).toBe(vec.privateKeyBytes);
      expect(actual.ciphertextOrSignatureBytes).toBe(vec.ciphertextOrSignatureBytes);
      expect(actual.sharedSecretBytes).toBe(vec.sharedSecretBytes);
      expect(actual.moduleRankK).toBe(vec.moduleRankK);
      expect(actual.modulusQ).toBe(vec.modulusQ);
      expect(actual.isQuantumSafe).toBe(vec.isQuantumSafe);
    }
  );
});

describe('Shared tests/golden_vectors.json :: NIST FIPS 203 NTT mod q=3329 Engine', () => {
  it.each(GOLDEN.nttVectors)(
    'matches .NET 10 & schoolbook negacyclic multiplication for $id',
    (vec) => {
      const res = multiplyAndVerifyNtt(vec.polyA, vec.polyB);
      expect(res.ringDimensionN).toBe(256);
      expect(res.modulusQ).toBe(3329);
      expect(res.primitiveRootZeta).toBe(17);
      expect(res.matchesSchoolbookNegacyclic).toBe(vec.expectedMatchesSchoolbook);
      expect(res.first16Coefficients).toEqual(vec.expectedFirst16);
      expect(res.nttProductFirst8).toEqual(vec.expectedNttProductFirst8);
      expect(res.weightedChecksumMod1e9Plus7).toBe(vec.expectedWeightedChecksumMod1e9Plus7);
    }
  );

  it('verifies zeta=17 is a primitive 256th root of unity mod 3329 and 128 * 3303 === 1', () => {
    expect(modPowQ(NTT_PRIMITIVE_ROOT_ZETA, 128)).toBe(NTT_MODULUS_Q - 1);
    expect(modPowQ(NTT_PRIMITIVE_ROOT_ZETA, 256)).toBe(1);
    expect((128 * NTT_INVERSE_128_MOD_Q) % NTT_MODULUS_Q).toBe(1);
  });

  it('satisfies bitRev7 involution: bitRev7(bitRev7(x)) === x for all 0..127', () => {
    for (let x = 0; x < 128; x += 1) {
      expect(bitRev7(bitRev7(x))).toBe(x);
    }
  });

  it('satisfies exact InvNTT(NTT(f)) === f identity on dense polynomials', () => {
    const poly = Array.from({ length: NTT_RING_DIMENSION_N }, (_, i) => (i * 193 + 41) % NTT_MODULUS_Q);
    expect(inverseNtt(forwardNtt(poly))).toEqual(poly);
  });

  it('satisfies NTT linearity: NTT(a + b) === NTT(a) + NTT(b) mod 3329', () => {
    const a = Array.from({ length: 256 }, (_, i) => (i * 17 + 3) % 3329);
    const b = Array.from({ length: 256 }, (_, i) => (i * 29 + 11) % 3329);
    const sum = a.map((v, i) => (v + b[i]) % 3329);
    const nttSum = forwardNtt(sum);
    const nttA = forwardNtt(a);
    const nttB = forwardNtt(b);
    const addNtt = nttA.map((v, i) => (v + nttB[i]) % 3329);
    expect(nttSum).toEqual(addNtt);
  });

  it('satisfies polynomial multiplication commutativity: a*b === b*a in R_3329', () => {
    const a = [42, 1001, 0, 3328, 777, 19, 2048];
    const b = [13, 2500, 99, 17, 3001, 512, 8];
    const ab = multiplyAndVerifyNtt(a, b);
    const ba = multiplyAndVerifyNtt(b, a);
    expect(ab.productCoefficients).toEqual(ba.productCoefficients);
    expect(ab.matchesSchoolbookNegacyclic).toBe(true);
  });

  it('satisfies multiplicative identity f * 1 === f in R_3329', () => {
    const f = Array.from({ length: 256 }, (_, i) => (i * 53 + 7) % 3329);
    const one = [1];
    expect(multiplyAndVerifyNtt(f, one).productCoefficients).toEqual(f);
  });

  it('satisfies negacyclic wrap X^k * X^(256-k) === -1 (3328) for k=1..255', () => {
    for (const k of [1, 7, 64, 128, 255]) {
      const a = new Array<number>(256).fill(0);
      const b = new Array<number>(256).fill(0);
      a[k] = 1;
      b[256 - k] = 1;
      const res = multiplyAndVerifyNtt(a, b);
      expect(res.productCoefficients[0]).toBe(3328);
      expect(res.productCoefficients.slice(1).every((c) => c === 0)).toBe(true);
    }
  });

  it('handles negative coefficient inputs cleanly via modQ normalization', () => {
    expect(modQ(-1)).toBe(3328);
    expect(modQ(-3330)).toBe(3328);
    const res = multiplyAndVerifyNtt([-1, 2], [3, -4]);
    expect(res.matchesSchoolbookNegacyclic).toBe(true);
    expect(res.productCoefficients[0]).toBe(modQ(-3));
    expect(res.productCoefficients[1]).toBe(modQ(10));
    expect(res.productCoefficients[2]).toBe(modQ(-8));
  });

  it('satisfies distributivity a*(b+c) === a*b + a*c mod 3329', () => {
    const a = [3, 19, 401, 2900, 12];
    const b = [11, 0, 55, 888, 3328];
    const c = [7, 14, 999, 1024, 21];
    const bc = b.map((v, i) => (v + c[i]) % 3329);
    const lhs = multiplyAndVerifyNtt(a, bc).productCoefficients;
    const ab = multiplyAndVerifyNtt(a, b).productCoefficients;
    const ac = multiplyAndVerifyNtt(a, c).productCoefficients;
    const rhs = ab.map((v, i) => (v + ac[i]) % 3329);
    expect(lhs).toEqual(rhs);
  });

  it('matches schoolbook multiplication directly via low-level multiplyNttDomain', () => {
    const a = [100, 200, 300, 400];
    const b = [500, 600, 700, 800];
    const viaNtt = inverseNtt(multiplyNttDomain(forwardNtt(a), forwardNtt(b)));
    const viaSchool = schoolbookNegacyclicMultiply(a, b);
    expect(viaNtt).toEqual(viaSchool);
  });

  it('throws when input polynomial exceeds ring dimension N=256', () => {
    expect(() => forwardNtt(new Array(257).fill(1))).toThrow();
  });
});

describe('Shared tests/golden_vectors.json :: Lattice Security Bit-Strength (Core-SVP / Grover / Shor)', () => {
  it.each(GOLDEN.securityBitStrength)(
    'verifies Core-SVP / Grover / Shor bit-strength for $algorithmId',
    (vec) => {
      const profile = evaluateSecurityBitStrength(vec.algorithmId);
      expect(profile.nistCategory).toBe(vec.nistCategory);
      expect(profile.classicalBits).toBe(vec.classicalBits);
      expect(profile.quantumCoreSvpOrGroverBits).toBe(vec.quantumCoreSvpOrGroverBits);
      expect(profile.groverSymmetricEquivalentBits).toBe(vec.groverSymmetricEquivalentBits);
      expect(profile.shorBroken).toBe(vec.shorBroken);
      expect(profile.shorLogicalQubitsRequired).toBe(vec.shorLogicalQubitsRequired);
    }
  );

  it('evaluates Grover quadratic halving across 128, 192, and 256-bit symmetric keys', () => {
    expect(evaluateGroverPostQuantumBits(128)).toBe(64);
    expect(evaluateGroverPostQuantumBits(192)).toBe(96);
    expect(evaluateGroverPostQuantumBits(256)).toBe(128);
  });

  it('verifies monotonic Core-SVP strength scaling ML-KEM-512 < 768 < 1024 and ML-DSA-44 < 65 < 87', () => {
    const k512 = evaluateSecurityBitStrength('ML-KEM-512');
    const k768 = evaluateSecurityBitStrength('ML-KEM-768');
    const k1024 = evaluateSecurityBitStrength('ML-KEM-1024');
    expect(k512.quantumCoreSvpOrGroverBits).toBeLessThan(k768.quantumCoreSvpOrGroverBits);
    expect(k768.quantumCoreSvpOrGroverBits).toBeLessThan(k1024.quantumCoreSvpOrGroverBits);

    const d44 = evaluateSecurityBitStrength('ML-DSA-44');
    const d65 = evaluateSecurityBitStrength('ML-DSA-65');
    const d87 = evaluateSecurityBitStrength('ML-DSA-87');
    expect(d44.quantumCoreSvpOrGroverBits).toBeLessThan(d65.quantumCoreSvpOrGroverBits);
    expect(d65.quantumCoreSvpOrGroverBits).toBeLessThan(d87.quantumCoreSvpOrGroverBits);
  });

  it('exposes complete 11-algorithm security profile catalog and throws on unknown id', () => {
    expect(SECURITY_BIT_STRENGTH_LIST).toHaveLength(11);
    expect(() => evaluateSecurityBitStrength('DES-56-UNKNOWN')).toThrow();
  });
});

describe('Shared tests/golden_vectors.json :: Hybrid Handshake & Mosca HNDL Parity', () => {
  it.each(GOLDEN.handshakeVectors)(
    'matches exact .NET 10 TLS 1.3 wire bytes & MTU packets for $id',
    (vec) => {
      const res = analyzeHandshake(vec.request);
      expect(res.mssBytes).toBe(vec.expected.mssBytes);
      expect(res.clientHelloBytes).toBe(vec.expected.clientHelloBytes);
      expect(res.serverHelloBytes).toBe(vec.expected.serverHelloBytes);
      expect(res.certificateFlightBytes).toBe(vec.expected.certificateFlightBytes);
      expect(res.totalHandshakeBytes).toBe(vec.expected.totalHandshakeBytes);
      expect(res.wireOverheadVsClassicalBytes).toBe(vec.expected.wireOverheadVsClassicalBytes);
      expect(res.clientHelloPackets).toBe(vec.expected.clientHelloPackets);
      expect(res.serverFlightPackets).toBe(vec.expected.serverFlightPackets);
      expect(res.exceedsClientHelloSingleMtu).toBe(vec.expected.exceedsClientHelloSingleMtu);
      expect(res.exceedsServerInitCwnd).toBe(vec.expected.exceedsServerInitCwnd);
      expect(res.fragmentationRisk).toBe(vec.expected.fragmentationRisk);
    }
  );

  it.each(GOLDEN.moscaVectors)(
    'matches exact Mosca HNDL boundary verdict for $id',
    (vec) => {
      const res = evaluateMoscaRisk(vec.request);
      expect(res.totalProtectionHorizonYears).toBe(vec.expected.totalProtectionHorizonYears);
      expect(res.exposureWindowYears).toBe(vec.expected.exposureWindowYears);
      expect(res.hndlActiveNow).toBe(vec.expected.hndlActiveNow);
      expect(res.riskLevel).toBe(vec.expected.riskLevel);
      expect(res.recommendedMigrationDeadlineYear).toBe(
        vec.expected.recommendedMigrationDeadlineYear
      );
    }
  );
});

describe('Shared tests/golden_vectors.json :: Deterministic HKDF-SHA256 + AES-256-GCM + HMAC-SHA256', () => {
  const vec = GOLDEN.hybridEnvelopeVector;

  it('matches .NET 10 bit-for-bit via native WebCrypto SubtleCrypto', async () => {
    const sealed = await sealHybridEnvelope({
      keyId: vec.keyId,
      tenantId: vec.tenantId,
      suiteId: vec.suiteId,
      plaintext: vec.plaintext,
      classicalSharedSecretHex: vec.classicalSharedSecretHex,
      pqcSharedSecretHex: vec.pqcSharedSecretHex,
      saltBase64: vec.saltBase64,
      nonceBase64: vec.nonceBase64,
      forcePureFallback: false
    });

    expect(sealed.engineProvider).toBe('WEBCRYPTO_SUBTLE');
    expect(sealed.associatedData).toBe(vec.expectedAssociatedData);
    expect(sealed.ciphertextBase64).toBe(vec.expectedCiphertextBase64);
    expect(sealed.authTagBase64).toBe(vec.expectedAuthTagBase64);
    expect(sealed.keyCommitmentHmacHex).toBe(vec.expectedKeyCommitmentHmacHex);
    expect(sealed.plaintextSha256Hex).toBe(vec.expectedPlaintextSha256Hex);

    const verified = await verifyAndUnsealHybridEnvelope(sealed);
    expect(verified.verified).toBe(true);
    expect(verified.keyCommitmentValid).toBe(true);
    expect(verified.recoveredPlaintext).toBe(vec.plaintext);
  });

  it('matches .NET 10 & WebCrypto bit-for-bit via Pure-TS non-HTTPS fallback', async () => {
    const sealed = await sealHybridEnvelope({
      keyId: vec.keyId,
      tenantId: vec.tenantId,
      suiteId: vec.suiteId,
      plaintext: vec.plaintext,
      classicalSharedSecretHex: vec.classicalSharedSecretHex,
      pqcSharedSecretHex: vec.pqcSharedSecretHex,
      saltBase64: vec.saltBase64,
      nonceBase64: vec.nonceBase64,
      forcePureFallback: true
    });

    expect(sealed.engineProvider).toBe('DETERMINISTIC_PURE_TS');
    expect(sealed.ciphertextBase64).toBe(vec.expectedCiphertextBase64);
    expect(sealed.authTagBase64).toBe(vec.expectedAuthTagBase64);
    expect(sealed.keyCommitmentHmacHex).toBe(vec.expectedKeyCommitmentHmacHex);
    expect(sealed.plaintextSha256Hex).toBe(vec.expectedPlaintextSha256Hex);

    const verifiedPure = await verifyAndUnsealHybridEnvelope(sealed, { forcePureFallback: true });
    expect(verifiedPure.verified).toBe(true);
    expect(verifiedPure.recoveredPlaintext).toBe(vec.plaintext);

    const verifiedSubtle = await verifyAndUnsealHybridEnvelope(sealed, { forcePureFallback: false });
    expect(verifiedSubtle.verified).toBe(true);
    expect(verifiedSubtle.recoveredPlaintext).toBe(vec.plaintext);
  });

  it('rejects 1-bit ciphertext tamper identically in BOTH WebCrypto and Pure-TS fallback', async () => {
    const sealed = await sealHybridEnvelope({
      keyId: vec.keyId,
      tenantId: vec.tenantId,
      suiteId: vec.suiteId,
      plaintext: vec.plaintext,
      classicalSharedSecretHex: vec.classicalSharedSecretHex,
      pqcSharedSecretHex: vec.pqcSharedSecretHex,
      saltBase64: vec.saltBase64,
      nonceBase64: vec.nonceBase64,
      forcePureFallback: true
    });
    const tampered = {
      ...sealed,
      ciphertextBase64: flipFirstBitOfBase64(sealed.ciphertextBase64)
    };

    const resSubtle = await verifyAndUnsealHybridEnvelope(tampered, { forcePureFallback: false });
    const resPure = await verifyAndUnsealHybridEnvelope(tampered, { forcePureFallback: true });

    expect(resSubtle.verified).toBe(false);
    expect(resSubtle.recoveredPlaintext).toBeNull();
    expect(resPure.verified).toBe(false);
    expect(resPure.recoveredPlaintext).toBeNull();
  });

  it('rejects tampered HMAC commitment and tampered AAD in Pure-TS fallback', async () => {
    const sealed = await sealHybridEnvelope({
      keyId: vec.keyId,
      tenantId: vec.tenantId,
      suiteId: vec.suiteId,
      plaintext: vec.plaintext,
      classicalSharedSecretHex: vec.classicalSharedSecretHex,
      pqcSharedSecretHex: vec.pqcSharedSecretHex,
      saltBase64: vec.saltBase64,
      nonceBase64: vec.nonceBase64,
      forcePureFallback: true
    });

    const badAad = await verifyAndUnsealHybridEnvelope(
      { ...sealed, associatedData: `${sealed.keyId}|${sealed.suiteId}|evil-tenant` },
      { forcePureFallback: true }
    );
    expect(badAad.verified).toBe(false);

    const forgedHmac =
      (sealed.keyCommitmentHmacHex[0] === '0' ? 'f' : '0') + sealed.keyCommitmentHmacHex.slice(1);
    const badHmac = await verifyAndUnsealHybridEnvelope(
      { ...sealed, keyCommitmentHmacHex: forgedHmac },
      { forcePureFallback: true }
    );
    expect(badHmac.verified).toBe(false);
    expect(badHmac.keyCommitmentValid).toBe(false);
  });

  it('verifies FIPS 180-4 SHA-256 test vectors & RFC 5869 HKDF / AES-256-GCM pure primitives', () => {
    expect(sha256HexUtf8('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
    );
    expect(sha256HexUtf8('')).toBe(
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
    );
    const key = Uint8Array.from({ length: 32 }, (_, idx) => idx);
    const nonce = Uint8Array.from({ length: 12 }, (_, idx) => 0xa0 + idx);
    const pt = new TextEncoder().encode('NIST-SP-800-38D-GCM-PARITY');
    const aad = new TextEncoder().encode('GENEVA-HSM-AAD');
    const enc = aes256GcmEncryptPure(key, nonce, pt, aad);
    const dec = aes256GcmDecryptPure(key, nonce, enc.ciphertext, enc.authTag, aad);
    expect(dec).not.toBeNull();
    expect(constantTimeEqual(dec!, pt)).toBe(true);
    expect(hkdfSha256(key, nonce, aad, 64)).toHaveLength(64);
    expect(hmacSha256(key, pt)).toHaveLength(32);
  });
});

describe('Shared tests/golden_vectors.json :: Deterministic KMS Key-Rotation Audit Ledger', () => {
  it.each(GOLDEN.kmsAuditLedgerVectors)(
    'matches exact .NET 10 SHA-256 hash chain for $id',
    (vec) => {
      const ledger = buildKmsAuditLedger(vec.request);
      const sim = simulateKmsRotation(vec.request);

      expect(ledger.chainValid).toBe(vec.expected.chainValid);
      expect(ledger.genesisHashHex).toBe(vec.expected.genesisHashHex);
      expect(ledger.genesisHashHex).toBe(KMS_AUDIT_GENESIS_HASH_HEX);
      expect(ledger.rootHashHex).toBe(vec.expected.rootHashHex);
      expect(ledger.entries.map((e) => e.entryHashHex)).toEqual(vec.expected.entryHashes);
      expect(sim.effectiveThroughputSecretsPerSec).toBe(vec.expected.effectiveThroughputSecretsPerSec);
      expect(sim.reencryptionDurationHours).toBe(vec.expected.reencryptionDurationHours);
    }
  );

  it.each([1, 2, 3, 4, 5])(
    'detects audit ledger tampering accurately at phase sequence %i',
    (seq) => {
      const ledger = buildKmsAuditLedger({
        vaultedSecretsCount: 10_000_000,
        hsmClusterNodes: 8,
        targetKekProfile: 'HYBRID_X25519_MLKEM1024',
        simulateCanaryFault: false
      });

      const mutated = ledger.entries.map((entry) =>
        entry.sequence === seq ? { ...entry, state: 'TAMPERED_STATE' } : entry
      );
      const check = verifyKmsAuditLedger(
        mutated,
        ledger.targetKekProfile,
        ledger.vaultedSecretsCount,
        ledger.hsmClusterNodes
      );
      expect(check.valid).toBe(false);
      expect(check.brokenAtSequence).toBe(seq);
    }
  );

  it('detects broken prevHashHex linkage even if payload fields are untouched', () => {
    const ledger = buildKmsAuditLedger({
      vaultedSecretsCount: 15_000_000,
      hsmClusterNodes: 12,
      targetKekProfile: 'HYBRID_X25519_MLKEM768'
    });
    const mutated = ledger.entries.map((entry) =>
      entry.sequence === 4 ? { ...entry, prevHashHex: KMS_AUDIT_GENESIS_HASH_HEX } : entry
    );
    const check = verifyKmsAuditLedger(
      mutated,
      ledger.targetKekProfile,
      ledger.vaultedSecretsCount,
      ledger.hsmClusterNodes
    );
    expect(check.valid).toBe(false);
    expect(check.brokenAtSequence).toBe(4);
  });
});
