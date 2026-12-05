import { KmsRotationRequest, simulateKmsRotation } from './pqcEngine';
import { sha256HexUtf8 } from './pureCryptoPrimitives';

export const NTT_RING_DIMENSION_N = 256;
export const NTT_MODULUS_Q = 3329;
export const NTT_PRIMITIVE_ROOT_ZETA = 17;
export const NTT_INVERSE_128_MOD_Q = 3303;

export const KMS_AUDIT_GENESIS_HASH_HEX =
  '0000000000000000000000000000000000000000000000000000000000000000';

export interface NttMultiplyResult {
  ringDimensionN: number;
  modulusQ: number;
  primitiveRootZeta: number;
  productCoefficients: number[];
  first16Coefficients: number[];
  nttProductFirst8: number[];
  matchesSchoolbookNegacyclic: boolean;
  weightedChecksumMod1e9Plus7: number;
}

export interface SecurityBitStrengthProfile {
  algorithmId: string;
  standard: string;
  nistCategory: number;
  classicalBits: number;
  quantumCoreSvpOrGroverBits: number;
  groverSymmetricEquivalentBits: number;
  shorBroken: boolean;
  shorLogicalQubitsRequired: number | null;
  latticeDimensionN: number;
  modulusQ: number;
  hardnessAssumption: string;
}

export interface KmsAuditLedgerEntry {
  sequence: number;
  phaseId: string;
  epochLabel: string;
  state: string;
  activeReadEpochs: string;
  writeMode: string;
  durationHours: number;
  rollbackSafe: boolean;
  prevHashHex: string;
  entryHashHex: string;
}

export interface KmsAuditLedgerResult {
  targetKekProfile: string;
  vaultedSecretsCount: number;
  hsmClusterNodes: number;
  simulateCanaryFault: boolean;
  genesisHashHex: string;
  rootHashHex: string;
  chainValid: boolean;
  entries: KmsAuditLedgerEntry[];
}

export interface KmsAuditVerifyResult {
  valid: boolean;
  brokenAtSequence: number | null;
  expectedRootHashHex: string;
}

export function bitRev7(value: number): number {
  const v = value & 0x7f;
  let reversed = 0;
  for (let bit = 0; bit < 7; bit += 1) {
    reversed = (reversed << 1) | ((v >> bit) & 1);
  }
  return reversed;
}

export function modQ(value: number): number {
  const r = value % NTT_MODULUS_Q;
  return r < 0 ? r + NTT_MODULUS_Q : r;
}

export function modPowQ(baseVal: number, exponent: number): number {
  let result = 1;
  let b = modQ(baseVal);
  let e = exponent;
  while (e > 0) {
    if ((e & 1) === 1) {
      result = (result * b) % NTT_MODULUS_Q;
    }
    b = (b * b) % NTT_MODULUS_Q;
    e >>= 1;
  }
  return result;
}

export function normalizePolynomial(coeffs: readonly number[]): number[] {
  if (coeffs.length > NTT_RING_DIMENSION_N) {
    throw new Error(`Polynomial length must not exceed ${NTT_RING_DIMENSION_N}.`);
  }
  const normalized = new Array<number>(NTT_RING_DIMENSION_N).fill(0);
  for (let i = 0; i < coeffs.length; i += 1) {
    normalized[i] = modQ(Math.trunc(coeffs[i]));
  }
  return normalized;
}

/** NIST FIPS 203 Algorithm 9: Forward NTT in R_3329 = Z_3329[X]/(X^256 + 1). */
export function forwardNtt(polynomial: readonly number[]): number[] {
  const f = normalizePolynomial(polynomial);
  let i = 1;
  for (let len = 128; len >= 2; len >>= 1) {
    for (let start = 0; start < NTT_RING_DIMENSION_N; start += 2 * len) {
      const zeta = modPowQ(NTT_PRIMITIVE_ROOT_ZETA, bitRev7(i));
      i += 1;
      for (let j = start; j < start + len; j += 1) {
        const t = (zeta * f[j + len]) % NTT_MODULUS_Q;
        f[j + len] = modQ(f[j] - t);
        f[j] = (f[j] + t) % NTT_MODULUS_Q;
      }
    }
  }
  return f;
}

/** NIST FIPS 203 Algorithm 10: Inverse NTT in R_3329. */
export function inverseNtt(nttForm: readonly number[]): number[] {
  const f = normalizePolynomial(nttForm);
  let i = 127;
  for (let len = 2; len <= 128; len <<= 1) {
    for (let start = 0; start < NTT_RING_DIMENSION_N; start += 2 * len) {
      const zeta = modPowQ(NTT_PRIMITIVE_ROOT_ZETA, bitRev7(i));
      i -= 1;
      for (let j = start; j < start + len; j += 1) {
        const t = f[j];
        f[j] = (t + f[j + len]) % NTT_MODULUS_Q;
        f[j + len] = (zeta * modQ(f[j + len] - t)) % NTT_MODULUS_Q;
      }
    }
  }
  for (let j = 0; j < NTT_RING_DIMENSION_N; j += 1) {
    f[j] = (f[j] * NTT_INVERSE_128_MOD_Q) % NTT_MODULUS_Q;
  }
  return f;
}

/** NIST FIPS 203 Algorithms 11 & 12: BaseCaseMultiply in NTT domain. */
export function multiplyNttDomain(fHat: readonly number[], gHat: readonly number[]): number[] {
  const a = normalizePolynomial(fHat);
  const b = normalizePolynomial(gHat);
  const h = new Array<number>(NTT_RING_DIMENSION_N).fill(0);

  for (let i = 0; i < 128; i += 1) {
    const gamma = modPowQ(NTT_PRIMITIVE_ROOT_ZETA, 2 * bitRev7(i) + 1);
    const a0 = a[2 * i];
    const a1 = a[2 * i + 1];
    const b0 = b[2 * i];
    const b1 = b[2 * i + 1];
    const a1b1 = (a1 * b1) % NTT_MODULUS_Q;
    h[2 * i] = (a0 * b0 + a1b1 * gamma) % NTT_MODULUS_Q;
    h[2 * i + 1] = (a0 * b1 + a1 * b0) % NTT_MODULUS_Q;
  }
  return h;
}

/** Reference O(N^2) negacyclic schoolbook convolution mod (X^256 + 1, 3329). */
export function schoolbookNegacyclicMultiply(
  polyA: readonly number[],
  polyB: readonly number[]
): number[] {
  const a = normalizePolynomial(polyA);
  const b = normalizePolynomial(polyB);
  const res = new Array<number>(NTT_RING_DIMENSION_N).fill(0);

  for (let i = 0; i < NTT_RING_DIMENSION_N; i += 1) {
    if (a[i] === 0) continue;
    for (let j = 0; j < NTT_RING_DIMENSION_N; j += 1) {
      if (b[j] === 0) continue;
      const prod = (a[i] * b[j]) % NTT_MODULUS_Q;
      const idx = i + j;
      if (idx < NTT_RING_DIMENSION_N) {
        res[idx] = (res[idx] + prod) % NTT_MODULUS_Q;
      } else {
        res[idx - NTT_RING_DIMENSION_N] = modQ(res[idx - NTT_RING_DIMENSION_N] - prod);
      }
    }
  }
  return res;
}

export function multiplyAndVerifyNtt(
  polyA: readonly number[],
  polyB: readonly number[]
): NttMultiplyResult {
  const a = normalizePolynomial(polyA);
  const b = normalizePolynomial(polyB);

  const nttA = forwardNtt(a);
  const nttB = forwardNtt(b);
  const nttProd = multiplyNttDomain(nttA, nttB);
  const nttResult = inverseNtt(nttProd);
  const schoolbookResult = schoolbookNegacyclicMultiply(a, b);

  let exactMatch = true;
  let checksum = 0;
  for (let i = 0; i < NTT_RING_DIMENSION_N; i += 1) {
    if (nttResult[i] !== schoolbookResult[i]) {
      exactMatch = false;
    }
    checksum = (checksum + (i + 1) * nttResult[i]) % 1_000_000_007;
  }

  return {
    ringDimensionN: NTT_RING_DIMENSION_N,
    modulusQ: NTT_MODULUS_Q,
    primitiveRootZeta: NTT_PRIMITIVE_ROOT_ZETA,
    productCoefficients: nttResult,
    first16Coefficients: nttResult.slice(0, 16),
    nttProductFirst8: nttProd.slice(0, 8),
    matchesSchoolbookNegacyclic: exactMatch,
    weightedChecksumMod1e9Plus7: checksum
  };
}

export const SECURITY_BIT_STRENGTH_PROFILES: Record<string, SecurityBitStrengthProfile> = {
  'ML-KEM-512': {
    algorithmId: 'ML-KEM-512',
    standard: 'NIST FIPS 203',
    nistCategory: 1,
    classicalBits: 118,
    quantumCoreSvpOrGroverBits: 107,
    groverSymmetricEquivalentBits: 128,
    shorBroken: false,
    shorLogicalQubitsRequired: null,
    latticeDimensionN: 512,
    modulusQ: 3329,
    hardnessAssumption: 'Module-LWE (k=2, n=256, q=3329)'
  },
  'ML-KEM-768': {
    algorithmId: 'ML-KEM-768',
    standard: 'NIST FIPS 203',
    nistCategory: 3,
    classicalBits: 183,
    quantumCoreSvpOrGroverBits: 166,
    groverSymmetricEquivalentBits: 192,
    shorBroken: false,
    shorLogicalQubitsRequired: null,
    latticeDimensionN: 768,
    modulusQ: 3329,
    hardnessAssumption: 'Module-LWE (k=3, n=256, q=3329)'
  },
  'ML-KEM-1024': {
    algorithmId: 'ML-KEM-1024',
    standard: 'NIST FIPS 203',
    nistCategory: 5,
    classicalBits: 256,
    quantumCoreSvpOrGroverBits: 232,
    groverSymmetricEquivalentBits: 256,
    shorBroken: false,
    shorLogicalQubitsRequired: null,
    latticeDimensionN: 1024,
    modulusQ: 3329,
    hardnessAssumption: 'Module-LWE (k=4, n=256, q=3329)'
  },
  'ML-DSA-44': {
    algorithmId: 'ML-DSA-44',
    standard: 'NIST FIPS 204',
    nistCategory: 2,
    classicalBits: 128,
    quantumCoreSvpOrGroverBits: 116,
    groverSymmetricEquivalentBits: 128,
    shorBroken: false,
    shorLogicalQubitsRequired: null,
    latticeDimensionN: 1024,
    modulusQ: 8380417,
    hardnessAssumption: 'Module-LWE / Module-SIS (k=4, l=4, q=8380417)'
  },
  'ML-DSA-65': {
    algorithmId: 'ML-DSA-65',
    standard: 'NIST FIPS 204',
    nistCategory: 3,
    classicalBits: 192,
    quantumCoreSvpOrGroverBits: 174,
    groverSymmetricEquivalentBits: 192,
    shorBroken: false,
    shorLogicalQubitsRequired: null,
    latticeDimensionN: 1536,
    modulusQ: 8380417,
    hardnessAssumption: 'Module-LWE / Module-SIS (k=6, l=5, q=8380417)'
  },
  'ML-DSA-87': {
    algorithmId: 'ML-DSA-87',
    standard: 'NIST FIPS 204',
    nistCategory: 5,
    classicalBits: 255,
    quantumCoreSvpOrGroverBits: 231,
    groverSymmetricEquivalentBits: 256,
    shorBroken: false,
    shorLogicalQubitsRequired: null,
    latticeDimensionN: 2048,
    modulusQ: 8380417,
    hardnessAssumption: 'Module-LWE / Module-SIS (k=8, l=7, q=8380417)'
  },
  X25519: {
    algorithmId: 'X25519',
    standard: 'RFC 7748',
    nistCategory: 0,
    classicalBits: 128,
    quantumCoreSvpOrGroverBits: 0,
    groverSymmetricEquivalentBits: 0,
    shorBroken: true,
    shorLogicalQubitsRequired: 2330,
    latticeDimensionN: 0,
    modulusQ: 0,
    hardnessAssumption: 'Curve25519 ECDLP (Broken by Shor)'
  },
  'ECDSA-P256': {
    algorithmId: 'ECDSA-P256',
    standard: 'FIPS 186-5',
    nistCategory: 0,
    classicalBits: 128,
    quantumCoreSvpOrGroverBits: 0,
    groverSymmetricEquivalentBits: 0,
    shorBroken: true,
    shorLogicalQubitsRequired: 2330,
    latticeDimensionN: 0,
    modulusQ: 0,
    hardnessAssumption: 'NIST P-256 ECDLP (Broken by Shor)'
  },
  'RSA-2048': {
    algorithmId: 'RSA-2048',
    standard: 'PKCS #1 v2.2',
    nistCategory: 0,
    classicalBits: 112,
    quantumCoreSvpOrGroverBits: 0,
    groverSymmetricEquivalentBits: 0,
    shorBroken: true,
    shorLogicalQubitsRequired: 4098,
    latticeDimensionN: 0,
    modulusQ: 0,
    hardnessAssumption: 'Integer Factorization IFP (Broken by Shor)'
  },
  'AES-128-GCM': {
    algorithmId: 'AES-128-GCM',
    standard: 'NIST SP 800-38D',
    nistCategory: 0,
    classicalBits: 128,
    quantumCoreSvpOrGroverBits: 64,
    groverSymmetricEquivalentBits: 64,
    shorBroken: false,
    shorLogicalQubitsRequired: null,
    latticeDimensionN: 0,
    modulusQ: 0,
    hardnessAssumption: 'Grover Quadratic Search (2^64)'
  },
  'AES-256-GCM': {
    algorithmId: 'AES-256-GCM',
    standard: 'NIST SP 800-38D',
    nistCategory: 5,
    classicalBits: 256,
    quantumCoreSvpOrGroverBits: 128,
    groverSymmetricEquivalentBits: 128,
    shorBroken: false,
    shorLogicalQubitsRequired: null,
    latticeDimensionN: 0,
    modulusQ: 0,
    hardnessAssumption: 'Grover Quadratic Search (2^128, CNSA 2.0)'
  }
};

export const SECURITY_BIT_STRENGTH_LIST: SecurityBitStrengthProfile[] = Object.values(
  SECURITY_BIT_STRENGTH_PROFILES
);

export function evaluateSecurityBitStrength(algorithmId: string): SecurityBitStrengthProfile {
  const key = Object.keys(SECURITY_BIT_STRENGTH_PROFILES).find(
    (k) => k.toUpperCase() === algorithmId.trim().toUpperCase()
  );
  if (!key) {
    throw new Error(`Unknown cryptographic algorithm '${algorithmId}'.`);
  }
  return SECURITY_BIT_STRENGTH_PROFILES[key];
}

export function evaluateGroverPostQuantumBits(symmetricKeyBits: number): number {
  const clamped = Math.min(512, Math.max(64, Math.trunc(symmetricKeyBits)));
  return Math.floor(clamped / 2);
}

function computeKmsEntryHash(
  prevHash: string,
  sequence: number,
  phaseId: string,
  epochLabel: string,
  state: string,
  activeReadEpochs: string,
  writeMode: string,
  durationHours: number,
  targetKekProfile: string,
  vaultedSecretsCount: number,
  hsmClusterNodes: number,
  rollbackSafe: boolean
): string {
  const durStr = durationHours.toFixed(2);
  const rollbackToken = rollbackSafe ? 'SAFE' : 'FINAL';
  const payload = `${prevHash}|${sequence}|${phaseId}|${epochLabel}|${state}|${activeReadEpochs}|${writeMode}|${durStr}|${targetKekProfile}|${vaultedSecretsCount}|${hsmClusterNodes}|${rollbackToken}`;
  return sha256HexUtf8(payload);
}

export function buildKmsAuditLedger(req: KmsRotationRequest): KmsAuditLedgerResult {
  const sim = simulateKmsRotation(req);
  const entries: KmsAuditLedgerEntry[] = [];
  let prevHash = KMS_AUDIT_GENESIS_HASH_HEX;

  for (let idx = 0; idx < sim.phases.length; idx += 1) {
    const seq = idx + 1;
    const phase = sim.phases[idx];
    const entryHash = computeKmsEntryHash(
      prevHash,
      seq,
      phase.phaseId,
      phase.epochLabel,
      phase.state,
      phase.activeReadEpochs,
      phase.writeMode,
      phase.durationHours,
      sim.targetKekProfile,
      sim.vaultedSecretsCount,
      sim.hsmClusterNodes,
      phase.rollbackSafe
    );

    entries.push({
      sequence: seq,
      phaseId: phase.phaseId,
      epochLabel: phase.epochLabel,
      state: phase.state,
      activeReadEpochs: phase.activeReadEpochs,
      writeMode: phase.writeMode,
      durationHours: phase.durationHours,
      rollbackSafe: phase.rollbackSafe,
      prevHashHex: prevHash,
      entryHashHex: entryHash
    });
    prevHash = entryHash;
  }

  const verify = verifyKmsAuditLedger(
    entries,
    sim.targetKekProfile,
    sim.vaultedSecretsCount,
    sim.hsmClusterNodes
  );

  return {
    targetKekProfile: sim.targetKekProfile,
    vaultedSecretsCount: sim.vaultedSecretsCount,
    hsmClusterNodes: sim.hsmClusterNodes,
    simulateCanaryFault: sim.simulateCanaryFault,
    genesisHashHex: KMS_AUDIT_GENESIS_HASH_HEX,
    rootHashHex: prevHash,
    chainValid: verify.valid,
    entries
  };
}

export function verifyKmsAuditLedger(
  entries: readonly KmsAuditLedgerEntry[],
  targetKekProfile: string,
  vaultedSecretsCount: number,
  hsmClusterNodes: number
): KmsAuditVerifyResult {
  let prevHash = KMS_AUDIT_GENESIS_HASH_HEX;

  for (let idx = 0; idx < entries.length; idx += 1) {
    const e = entries[idx];
    const expected = computeKmsEntryHash(
      prevHash,
      e.sequence,
      e.phaseId,
      e.epochLabel,
      e.state,
      e.activeReadEpochs,
      e.writeMode,
      e.durationHours,
      targetKekProfile,
      vaultedSecretsCount,
      hsmClusterNodes,
      e.rollbackSafe
    );

    if (
      e.prevHashHex.toLowerCase() !== prevHash.toLowerCase() ||
      e.entryHashHex.toLowerCase() !== expected.toLowerCase()
    ) {
      return {
        valid: false,
        brokenAtSequence: e.sequence,
        expectedRootHashHex: expected
      };
    }
    prevHash = expected;
  }

  return {
    valid: true,
    brokenAtSequence: null,
    expectedRootHashHex: prevHash
  };
}
