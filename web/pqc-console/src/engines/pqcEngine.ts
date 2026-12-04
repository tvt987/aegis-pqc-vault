export type PqcPrimitiveKind =
  | 'Kem'
  | 'DigitalSignature'
  | 'ClassicalKeyExchange'
  | 'ClassicalSignature';

export interface AlgorithmParameterSet {
  id: string;
  standard: string;
  kind: PqcPrimitiveKind;
  securityCategory: number;
  publicKeyBytes: number;
  privateKeyBytes: number;
  ciphertextOrSignatureBytes: number;
  sharedSecretBytes: number;
  moduleRankK: number;
  modulusQ: number;
  isQuantumSafe: boolean;
  keyGenOrSignMs: number;
  encapsOrVerifyMs: number;
  decapsMs: number;
}

export interface TlsSuiteProfile {
  suiteId: string;
  displayName: string;
  ianaCodePoint: string;
  keyExchangeAlgorithm: string;
  signatureAlgorithm: string;
  clientKeyShareBytes: number;
  serverKeyShareBytes: number;
  sigPublicKeyBytes: number;
  sigBytes: number;
  kemCpuMs: number;
  sigSignMs: number;
  sigVerifyMs: number;
  isHybrid: boolean;
  isQuantumSafe: boolean;
  nistSecurityCategory: number;
}

export interface HandshakeAnalysisRequest {
  suiteId: string;
  mtuBytes?: number;
  certChainLength?: number;
  networkRttMs?: number;
  initCwndPackets?: number;
  isIpv6?: boolean;
}

export interface HandshakeAnalysisResult {
  suiteId: string;
  displayName: string;
  ianaCodePoint: string;
  isQuantumSafe: boolean;
  isHybrid: boolean;
  nistSecurityCategory: number;
  mtuBytes: number;
  mssBytes: number;
  clientHelloBytes: number;
  serverHelloBytes: number;
  certificateFlightBytes: number;
  totalHandshakeBytes: number;
  wireOverheadVsClassicalBytes: number;
  wireOverheadRatio: number;
  clientHelloPackets: number;
  serverFlightPackets: number;
  exceedsClientHelloSingleMtu: boolean;
  exceedsServerInitCwnd: boolean;
  fragmentationRisk: 'NONE' | 'MODERATE' | 'HIGH';
  cryptoCpuMs: number;
  networkLatencyMs: number;
  totalHandshakeLatencyMs: number;
  recommendation: string;
}

export interface MoscaRiskRequest {
  dataShelfLifeYears: number;
  migrationDurationYears: number;
  quantumCrqcHorizonYears: number;
  isQuantumSafeSuite?: boolean;
  baseYear?: number;
}

export interface MoscaRiskResult {
  dataShelfLifeYears: number;
  migrationDurationYears: number;
  quantumCrqcHorizonYears: number;
  totalProtectionHorizonYears: number;
  exposureWindowYears: number;
  urgencyRatio: number;
  hndlActiveNow: boolean;
  riskLevel: 'MITIGATED' | 'MODERATE' | 'ELEVATED' | 'HIGH' | 'CRITICAL';
  breachProbabilityIndex: number;
  recommendedMigrationDeadlineYear: number;
  assessmentSummary: string;
}

export interface CbomAssetInput {
  assetId: string;
  serviceName: string;
  layer: string;
  algorithm: string;
  keySizeBits: number;
  dataShelfLifeYears: number;
  requestsPerSecond: number;
  internetExposed: boolean;
}

export interface CbomAssetFinding {
  assetId: string;
  serviceName: string;
  layer: string;
  currentAlgorithm: string;
  isQuantumSafe: boolean;
  riskScore: number;
  severity: 'CRITICAL' | 'HIGH' | 'MODERATE' | 'COMPLIANT';
  targetFipsRemediation: string;
  estimatedEffortDays: number;
  rationale: string;
}

export interface CbomAuditResult {
  totalAssets: number;
  criticalCount: number;
  highCount: number;
  moderateCount: number;
  compliantCount: number;
  quantumReadinessScore: number;
  totalMigrationEffortDays: number;
  cnsa20Compliant: boolean;
  findings: CbomAssetFinding[];
}

export interface CnsaComplianceRequest {
  evaluationYear?: number;
  softwareSigningCoveragePct: number;
  edgeTlsPqcCoveragePct: number;
  networkingVpnPqcCoveragePct: number;
  osKmsPqcCoveragePct: number;
  symmetricAes256CoveragePct: number;
}

export interface CnsaTrackAssessment {
  trackId: string;
  trackName: string;
  targetStandard: string;
  preferYear: number;
  exclusiveYear: number;
  weight: number;
  coveragePct: number;
  requiredPctAtYear: number;
  gapPct: number;
  attainmentScore: number;
  status: 'COMPLIANT' | 'AT_RISK' | 'NON_COMPLIANT';
}

export interface CnsaComplianceResult {
  evaluationYear: number;
  weightedCoveragePct: number;
  milestoneReadinessScore: number;
  blockingTracksCount: number;
  compliantTracksCount: number;
  nextMandatoryDeadlineYear: number;
  certificationGate:
    | 'CNSA_2_0_READY'
    | 'TRANSITION_ON_TRACK'
    | 'REMEDIATION_REQUIRED'
    | 'AUDIT_BLOCKED';
  executiveSummary: string;
  tracks: CnsaTrackAssessment[];
}

export type KmsKekProfileId =
  | 'HYBRID_X25519_MLKEM768'
  | 'HYBRID_X25519_MLKEM1024'
  | 'PURE_MLKEM1024_CNSA';

export interface KmsRotationRequest {
  vaultedSecretsCount?: number;
  hsmClusterNodes?: number;
  targetKekProfile?: string;
  rewrapBatchSize?: number;
  maxBackgroundCpuBudgetPct?: number;
  dualWrapSoakHours?: number;
  simulateCanaryFault?: boolean;
}

export interface KmsRotationPhase {
  phaseId: string;
  epochLabel: string;
  state: string;
  activeReadEpochs: string;
  writeMode: string;
  durationHours: number;
  rollbackSafe: boolean;
}

export interface KmsRotationResult {
  vaultedSecretsCount: number;
  hsmClusterNodes: number;
  targetKekProfile: KmsKekProfileId;
  rewrapBatchSize: number;
  maxBackgroundCpuBudgetPct: number;
  dualWrapSoakHours: number;
  simulateCanaryFault: boolean;
  effectiveThroughputSecretsPerSec: number;
  reencryptionDurationHours: number;
  totalCutoverHours: number;
  dualWrapHeaderOverheadBytes: number;
  transientStorageOverheadGb: number;
  zeroDowntimeGuaranteed: boolean;
  instantRollbackRtoSeconds: number;
  rollbackState: 'DUAL_WRAP_ACTIVE_CUTOVER_SAFE' | 'CANARY_FAULT_ROLLED_BACK_ZERO_LOSS';
  recommendation: string;
  phases: KmsRotationPhase[];
}

export interface ShorQubitThreatInfo {
  physicalQubits: number;
  estimatedLogicalQubits: number;
  intensityNorm: number;
  tier: 'NISQ_BELOW_THRESHOLD' | 'EARLY_FTQC_ECC_RISK' | 'CRQC_RSA2048_BROKEN';
  rsa2048EstimatedBreakHours: number | null;
}

export interface ExecutiveDossierInput {
  handshake: HandshakeAnalysisResult;
  mosca: MoscaRiskResult;
  cnsa: CnsaComplianceResult;
  kms: KmsRotationResult;
  shorQubitCount: number;
}

export interface TransportBenchRequest {
  baseRttMs?: number;
  packetLossPct?: number;
  certChainLength?: number;
  mtuBytes?: number;
  quicAddressValidated?: boolean;
  enableQuic0Rtt?: boolean;
}

export interface TransportLossCurvePoint {
  packetLossPct: number;
  tcpP50Ms: number;
  tcpP95Ms: number;
  tcpP99Ms: number;
  quicP50Ms: number;
  quicP95Ms: number;
  quicP99Ms: number;
}

export interface TransportSuiteBenchResult {
  profileId: 'CLASSICAL_X25519_ECDSA' | 'HYBRID_X25519_MLKEM768' | 'PQC_MLKEM1024_MLDSA65';
  displayName: string;
  isQuantumSafe: boolean;
  clientInitialBytes: number;
  serverFlightBytes: number;
  tcpClientPackets: number;
  tcpServerPackets: number;
  quicClientPackets: number;
  quicServerPackets: number;
  exceedsTcpIw10: boolean;
  exceedsQuicAntiAmplification: boolean;
  quicAntiAmplificationRatio: number;
  tcpBaseRtts: number;
  quicBaseRtts: number;
  tcpMeanMs: number;
  tcpP50Ms: number;
  tcpP95Ms: number;
  tcpP99Ms: number;
  quicMeanMs: number;
  quicP50Ms: number;
  quicP95Ms: number;
  quicP99Ms: number;
  quicAdvantageP95Ms: number;
  bottleneckVerdict: string;
}

export interface TransportBenchResult {
  baseRttMs: number;
  packetLossPct: number;
  certChainLength: number;
  mtuBytes: number;
  tcpMssBytes: number;
  quicInitialDatagramBytes: number;
  quicAntiAmplificationBudgetBytes: number;
  quicAddressValidated: boolean;
  enableQuic0Rtt: boolean;
  executiveRecommendation: string;
  profiles: TransportSuiteBenchResult[];
  pqcLossCurve: TransportLossCurvePoint[];
}

export const CLIENT_HELLO_BASE_BYTES = 240;
export const SERVER_HELLO_BASE_BYTES = 148;
export const X509_CERT_METADATA_OVERHEAD_BYTES = 420;

export const NIST_FIPS_PRIMITIVES: Record<string, AlgorithmParameterSet> = {
  'ML-KEM-512': {
    id: 'ML-KEM-512',
    standard: 'NIST FIPS 203',
    kind: 'Kem',
    securityCategory: 1,
    publicKeyBytes: 800,
    privateKeyBytes: 1632,
    ciphertextOrSignatureBytes: 768,
    sharedSecretBytes: 32,
    moduleRankK: 2,
    modulusQ: 3329,
    isQuantumSafe: true,
    keyGenOrSignMs: 0.015,
    encapsOrVerifyMs: 0.018,
    decapsMs: 0.021
  },
  'ML-KEM-768': {
    id: 'ML-KEM-768',
    standard: 'NIST FIPS 203',
    kind: 'Kem',
    securityCategory: 3,
    publicKeyBytes: 1184,
    privateKeyBytes: 2400,
    ciphertextOrSignatureBytes: 1088,
    sharedSecretBytes: 32,
    moduleRankK: 3,
    modulusQ: 3329,
    isQuantumSafe: true,
    keyGenOrSignMs: 0.024,
    encapsOrVerifyMs: 0.028,
    decapsMs: 0.032
  },
  'ML-KEM-1024': {
    id: 'ML-KEM-1024',
    standard: 'NIST FIPS 203',
    kind: 'Kem',
    securityCategory: 5,
    publicKeyBytes: 1568,
    privateKeyBytes: 3168,
    ciphertextOrSignatureBytes: 1568,
    sharedSecretBytes: 32,
    moduleRankK: 4,
    modulusQ: 3329,
    isQuantumSafe: true,
    keyGenOrSignMs: 0.035,
    encapsOrVerifyMs: 0.041,
    decapsMs: 0.046
  },
  'ML-DSA-44': {
    id: 'ML-DSA-44',
    standard: 'NIST FIPS 204',
    kind: 'DigitalSignature',
    securityCategory: 2,
    publicKeyBytes: 1312,
    privateKeyBytes: 2560,
    ciphertextOrSignatureBytes: 2420,
    sharedSecretBytes: 0,
    moduleRankK: 4,
    modulusQ: 8380417,
    isQuantumSafe: true,
    keyGenOrSignMs: 0.11,
    encapsOrVerifyMs: 0.038,
    decapsMs: 0
  },
  'ML-DSA-65': {
    id: 'ML-DSA-65',
    standard: 'NIST FIPS 204',
    kind: 'DigitalSignature',
    securityCategory: 3,
    publicKeyBytes: 1952,
    privateKeyBytes: 4032,
    ciphertextOrSignatureBytes: 3309,
    sharedSecretBytes: 0,
    moduleRankK: 6,
    modulusQ: 8380417,
    isQuantumSafe: true,
    keyGenOrSignMs: 0.165,
    encapsOrVerifyMs: 0.054,
    decapsMs: 0
  },
  'ML-DSA-87': {
    id: 'ML-DSA-87',
    standard: 'NIST FIPS 204',
    kind: 'DigitalSignature',
    securityCategory: 5,
    publicKeyBytes: 2592,
    privateKeyBytes: 4896,
    ciphertextOrSignatureBytes: 4627,
    sharedSecretBytes: 0,
    moduleRankK: 8,
    modulusQ: 8380417,
    isQuantumSafe: true,
    keyGenOrSignMs: 0.215,
    encapsOrVerifyMs: 0.082,
    decapsMs: 0
  },
  X25519: {
    id: 'X25519',
    standard: 'RFC 7748',
    kind: 'ClassicalKeyExchange',
    securityCategory: 0,
    publicKeyBytes: 32,
    privateKeyBytes: 32,
    ciphertextOrSignatureBytes: 32,
    sharedSecretBytes: 32,
    moduleRankK: 0,
    modulusQ: 0,
    isQuantumSafe: false,
    keyGenOrSignMs: 0.018,
    encapsOrVerifyMs: 0.024,
    decapsMs: 0.024
  },
  'ECDSA-P256': {
    id: 'ECDSA-P256',
    standard: 'FIPS 186-5',
    kind: 'ClassicalSignature',
    securityCategory: 0,
    publicKeyBytes: 65,
    privateKeyBytes: 32,
    ciphertextOrSignatureBytes: 72,
    sharedSecretBytes: 0,
    moduleRankK: 0,
    modulusQ: 0,
    isQuantumSafe: false,
    keyGenOrSignMs: 0.068,
    encapsOrVerifyMs: 0.145,
    decapsMs: 0
  },
  'RSA-2048': {
    id: 'RSA-2048',
    standard: 'PKCS #1 v2.2',
    kind: 'ClassicalSignature',
    securityCategory: 0,
    publicKeyBytes: 294,
    privateKeyBytes: 1192,
    ciphertextOrSignatureBytes: 256,
    sharedSecretBytes: 0,
    moduleRankK: 0,
    modulusQ: 0,
    isQuantumSafe: false,
    keyGenOrSignMs: 1.12,
    encapsOrVerifyMs: 0.048,
    decapsMs: 0
  }
};

function buildTlsSuites(): Record<string, TlsSuiteProfile> {
  const x25519 = NIST_FIPS_PRIMITIVES.X25519;
  const ecdsa = NIST_FIPS_PRIMITIVES['ECDSA-P256'];
  const rsa = NIST_FIPS_PRIMITIVES['RSA-2048'];
  const kem768 = NIST_FIPS_PRIMITIVES['ML-KEM-768'];
  const kem1024 = NIST_FIPS_PRIMITIVES['ML-KEM-1024'];
  const dsa65 = NIST_FIPS_PRIMITIVES['ML-DSA-65'];
  const dsa87 = NIST_FIPS_PRIMITIVES['ML-DSA-87'];

  const x25519Cpu = x25519.keyGenOrSignMs + x25519.encapsOrVerifyMs + x25519.decapsMs;
  const kem768Cpu = kem768.keyGenOrSignMs + kem768.encapsOrVerifyMs + kem768.decapsMs;
  const kem1024Cpu = kem1024.keyGenOrSignMs + kem1024.encapsOrVerifyMs + kem1024.decapsMs;

  const list: TlsSuiteProfile[] = [
    {
      suiteId: 'TLS13_RSA2048_LEGACY',
      displayName: 'Legacy RSA-2048 + X25519 (Shor Vulnerable)',
      ianaCodePoint: '0x001D / RSA-PSS',
      keyExchangeAlgorithm: 'X25519',
      signatureAlgorithm: 'RSA-2048',
      clientKeyShareBytes: x25519.publicKeyBytes,
      serverKeyShareBytes: x25519.ciphertextOrSignatureBytes,
      sigPublicKeyBytes: rsa.publicKeyBytes,
      sigBytes: rsa.ciphertextOrSignatureBytes,
      kemCpuMs: x25519Cpu,
      sigSignMs: rsa.keyGenOrSignMs,
      sigVerifyMs: rsa.encapsOrVerifyMs,
      isHybrid: false,
      isQuantumSafe: false,
      nistSecurityCategory: 0
    },
    {
      suiteId: 'TLS13_X25519_ECDSA_P256',
      displayName: 'Classical X25519 + ECDSA-P256 (Baseline)',
      ianaCodePoint: '0x001D / 0x0403',
      keyExchangeAlgorithm: 'X25519',
      signatureAlgorithm: 'ECDSA-P256',
      clientKeyShareBytes: x25519.publicKeyBytes,
      serverKeyShareBytes: x25519.ciphertextOrSignatureBytes,
      sigPublicKeyBytes: ecdsa.publicKeyBytes,
      sigBytes: ecdsa.ciphertextOrSignatureBytes,
      kemCpuMs: x25519Cpu,
      sigSignMs: ecdsa.keyGenOrSignMs,
      sigVerifyMs: ecdsa.encapsOrVerifyMs,
      isHybrid: false,
      isQuantumSafe: false,
      nistSecurityCategory: 0
    },
    {
      suiteId: 'TLS13_X25519MLKEM768_ECDSA',
      displayName: 'Hybrid X25519MLKEM768 + ECDSA-P256 (IETF 2026)',
      ianaCodePoint: '0x11EC / 0x0403',
      keyExchangeAlgorithm: 'X25519MLKEM768',
      signatureAlgorithm: 'ECDSA-P256',
      clientKeyShareBytes: x25519.publicKeyBytes + kem768.publicKeyBytes,
      serverKeyShareBytes: x25519.ciphertextOrSignatureBytes + kem768.ciphertextOrSignatureBytes,
      sigPublicKeyBytes: ecdsa.publicKeyBytes,
      sigBytes: ecdsa.ciphertextOrSignatureBytes,
      kemCpuMs: x25519Cpu + kem768Cpu,
      sigSignMs: ecdsa.keyGenOrSignMs,
      sigVerifyMs: ecdsa.encapsOrVerifyMs,
      isHybrid: true,
      isQuantumSafe: true,
      nistSecurityCategory: 3
    },
    {
      suiteId: 'TLS13_X25519MLKEM768_MLDSA65',
      displayName: 'Hybrid X25519MLKEM768 + ML-DSA-65 Cert Chain',
      ianaCodePoint: '0x11EC / 0x0905',
      keyExchangeAlgorithm: 'X25519MLKEM768',
      signatureAlgorithm: 'ML-DSA-65',
      clientKeyShareBytes: x25519.publicKeyBytes + kem768.publicKeyBytes,
      serverKeyShareBytes: x25519.ciphertextOrSignatureBytes + kem768.ciphertextOrSignatureBytes,
      sigPublicKeyBytes: dsa65.publicKeyBytes,
      sigBytes: dsa65.ciphertextOrSignatureBytes,
      kemCpuMs: x25519Cpu + kem768Cpu,
      sigSignMs: dsa65.keyGenOrSignMs,
      sigVerifyMs: dsa65.encapsOrVerifyMs,
      isHybrid: true,
      isQuantumSafe: true,
      nistSecurityCategory: 3
    },
    {
      suiteId: 'TLS13_MLKEM1024_MLDSA87',
      displayName: 'CNSA 2.0 Pure ML-KEM-1024 + ML-DSA-87 (Cat 5)',
      ianaCodePoint: '0x0202 / 0x0906',
      keyExchangeAlgorithm: 'ML-KEM-1024',
      signatureAlgorithm: 'ML-DSA-87',
      clientKeyShareBytes: kem1024.publicKeyBytes,
      serverKeyShareBytes: kem1024.ciphertextOrSignatureBytes,
      sigPublicKeyBytes: dsa87.publicKeyBytes,
      sigBytes: dsa87.ciphertextOrSignatureBytes,
      kemCpuMs: kem1024Cpu,
      sigSignMs: dsa87.keyGenOrSignMs,
      sigVerifyMs: dsa87.encapsOrVerifyMs,
      isHybrid: false,
      isQuantumSafe: true,
      nistSecurityCategory: 5
    }
  ];

  return Object.fromEntries(list.map((s) => [s.suiteId, s]));
}

export const TLS_SUITES: Record<string, TlsSuiteProfile> = buildTlsSuites();
export const TLS_SUITE_LIST: TlsSuiteProfile[] = Object.values(TLS_SUITES);

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function roundTo(val: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(val * factor) / factor;
}

export function analyzeHandshake(req: HandshakeAnalysisRequest): HandshakeAnalysisResult {
  const suite = TLS_SUITES[req.suiteId];
  if (!suite) {
    throw new Error(`Unknown TLS suite '${req.suiteId}'.`);
  }
  const classicalBaseline = TLS_SUITES.TLS13_X25519_ECDSA_P256;

  const mtu = clamp(Math.round(req.mtuBytes ?? 1500), 576, 9000);
  const certChainLength = clamp(Math.round(req.certChainLength ?? 2), 1, 6);
  const rttMs = clamp(req.networkRttMs ?? 24.0, 0.5, 1000);
  const initCwndPackets = clamp(Math.round(req.initCwndPackets ?? 10), 2, 32);
  const isIpv6 = req.isIpv6 ?? false;

  const ipTcpHeaderBytes = isIpv6 ? 60 : 40;
  const mssBytes = Math.max(536, mtu - ipTcpHeaderBytes);

  const clientHelloBytes = CLIENT_HELLO_BASE_BYTES + suite.clientKeyShareBytes;
  const serverHelloBytes = SERVER_HELLO_BASE_BYTES + suite.serverKeyShareBytes;
  const certificateFlightBytes =
    certChainLength * (X509_CERT_METADATA_OVERHEAD_BYTES + suite.sigPublicKeyBytes + suite.sigBytes) +
    suite.sigBytes;
  const totalHandshakeBytes = clientHelloBytes + serverHelloBytes + certificateFlightBytes;

  const baselineClientHello = CLIENT_HELLO_BASE_BYTES + classicalBaseline.clientKeyShareBytes;
  const baselineServerHello = SERVER_HELLO_BASE_BYTES + classicalBaseline.serverKeyShareBytes;
  const baselineCertFlight =
    certChainLength *
      (X509_CERT_METADATA_OVERHEAD_BYTES +
        classicalBaseline.sigPublicKeyBytes +
        classicalBaseline.sigBytes) +
    classicalBaseline.sigBytes;
  const baselineTotalBytes = baselineClientHello + baselineServerHello + baselineCertFlight;

  const wireOverheadVsClassicalBytes = totalHandshakeBytes - baselineTotalBytes;
  const wireOverheadRatio = roundTo(totalHandshakeBytes / baselineTotalBytes, 3);

  const clientHelloPackets = Math.ceil(clientHelloBytes / mssBytes);
  const serverFlightBytes = serverHelloBytes + certificateFlightBytes;
  const serverFlightPackets = Math.ceil(serverFlightBytes / mssBytes);

  const exceedsClientHelloSingleMtu = clientHelloBytes > mssBytes;
  const exceedsServerInitCwnd = serverFlightPackets > initCwndPackets;

  let fragmentationRisk: 'NONE' | 'MODERATE' | 'HIGH';
  if (!exceedsClientHelloSingleMtu && !exceedsServerInitCwnd) {
    fragmentationRisk = 'NONE';
  } else if (clientHelloPackets === 2 && !exceedsServerInitCwnd) {
    fragmentationRisk = 'MODERATE';
  } else {
    fragmentationRisk = 'HIGH';
  }

  const cryptoCpuMs = roundTo(
    suite.kemCpuMs + suite.sigSignMs + certChainLength * suite.sigVerifyMs,
    3
  );
  const networkRtts = 1 + (exceedsServerInitCwnd ? 1 : 0);
  const networkLatencyMs = roundTo(rttMs * networkRtts, 3);
  const totalHandshakeLatencyMs = roundTo(networkLatencyMs + cryptoCpuMs, 3);

  let recommendation: string;
  if (!suite.isQuantumSafe) {
    recommendation =
      'CRITICAL: Key exchange is vulnerable to Harvest-Now-Decrypt-Later (Shor CRQC). Migrate edge TLS immediately to X25519MLKEM768 (0x11EC).';
  } else if (exceedsServerInitCwnd) {
    recommendation = `QUANTUM-SAFE WITH IW10 PENALTY: Server flight exceeds initial congestion window at MSS ${mssBytes}B (+1 RTT). Enable TLS certificate compression (RFC 8879 Brotli) or increase InitCwnd.`;
  } else if (exceedsClientHelloSingleMtu) {
    recommendation = `QUANTUM-SAFE WITH MIDDLEBOX WATCH: ClientHello spans 2 TCP segments at MSS ${mssBytes}B. Validate enterprise DPI/load-balancer TLS reassembly before global rollout.`;
  } else {
    recommendation = `OPTIMAL PRODUCTION PROFILE: Quantum-safe NIST Cat ${suite.nistSecurityCategory} handshake fits cleanly inside single-MSS ClientHello (${mssBytes}B) and RFC 6928 IW10.`;
  }

  return {
    suiteId: suite.suiteId,
    displayName: suite.displayName,
    ianaCodePoint: suite.ianaCodePoint,
    isQuantumSafe: suite.isQuantumSafe,
    isHybrid: suite.isHybrid,
    nistSecurityCategory: suite.nistSecurityCategory,
    mtuBytes: mtu,
    mssBytes,
    clientHelloBytes,
    serverHelloBytes,
    certificateFlightBytes,
    totalHandshakeBytes,
    wireOverheadVsClassicalBytes,
    wireOverheadRatio,
    clientHelloPackets,
    serverFlightPackets,
    exceedsClientHelloSingleMtu,
    exceedsServerInitCwnd,
    fragmentationRisk,
    cryptoCpuMs,
    networkLatencyMs,
    totalHandshakeLatencyMs,
    recommendation
  };
}

export function evaluateMoscaRisk(req: MoscaRiskRequest): MoscaRiskResult {
  const x = clamp(req.dataShelfLifeYears, 0.5, 50);
  const y = clamp(req.migrationDurationYears, 0.25, 15);
  const z = clamp(req.quantumCrqcHorizonYears, 1, 30);
  const baseYear = clamp(Math.round(req.baseYear ?? 2026), 2024, 2040);

  const totalHorizon = roundTo(x + y, 2);
  const exposureWindow = roundTo(totalHorizon - z, 2);
  const urgencyRatio = roundTo(totalHorizon / z, 3);

  if (req.isQuantumSafeSuite) {
    return {
      dataShelfLifeYears: x,
      migrationDurationYears: y,
      quantumCrqcHorizonYears: z,
      totalProtectionHorizonYears: totalHorizon,
      exposureWindowYears: roundTo(Math.min(0, exposureWindow), 2),
      urgencyRatio,
      hndlActiveNow: false,
      riskLevel: 'MITIGATED',
      breachProbabilityIndex: 0.04,
      recommendedMigrationDeadlineYear: baseYear,
      assessmentSummary:
        'NIST FIPS 203 lattice key-encapsulation neutralizes Harvest-Now-Decrypt-Later decryption across the full confidentiality horizon.'
    };
  }

  const hndlActiveNow = exposureWindow > 0;
  const deadlineYear = baseYear + Math.max(0, Math.floor(z - x));

  let riskLevel: MoscaRiskResult['riskLevel'];
  let breachProbabilityIndex: number;
  let assessmentSummary: string;

  if (exposureWindow >= 5.0) {
    riskLevel = 'CRITICAL';
    breachProbabilityIndex = roundTo(Math.min(0.99, 0.8 + (exposureWindow - 5.0) * 0.025), 3);
    assessmentSummary = `IMMEDIATE HNDL BREACH WINDOW (${exposureWindow.toFixed(1)}y deficit): Ciphertext intercepted today will be decrypted by CRQC before confidentiality expires.`;
  } else if (exposureWindow > 0.0) {
    riskLevel = 'HIGH';
    breachProbabilityIndex = roundTo(0.55 + (exposureWindow / 5.0) * 0.25, 3);
    assessmentSummary = `ACTIVE HNDL EXPOSURE (${exposureWindow.toFixed(1)}y deficit): X + Y exceeds CRQC horizon Z. Begin hybrid X25519MLKEM768 cutover immediately.`;
  } else if (exposureWindow >= -2.0) {
    riskLevel = 'ELEVATED';
    breachProbabilityIndex = roundTo(0.32 + ((exposureWindow + 2.0) / 2.0) * 0.2, 3);
    assessmentSummary = `NARROW MIGRATION MARGIN (${Math.abs(exposureWindow).toFixed(1)}y buffer): Initiate CBOM discovery and crypto-agile KMS rollout before ${deadlineYear}.`;
  } else {
    riskLevel = 'MODERATE';
    breachProbabilityIndex = roundTo(Math.max(0.1, 0.3 + exposureWindow * 0.03), 3);
    assessmentSummary = `CONTROLLED PLANNING WINDOW (${Math.abs(exposureWindow).toFixed(1)}y buffer): Schedule staged FIPS 203/204 transition ahead of ${deadlineYear}.`;
  }

  return {
    dataShelfLifeYears: x,
    migrationDurationYears: y,
    quantumCrqcHorizonYears: z,
    totalProtectionHorizonYears: totalHorizon,
    exposureWindowYears: exposureWindow,
    urgencyRatio,
    hndlActiveNow,
    riskLevel,
    breachProbabilityIndex,
    recommendedMigrationDeadlineYear: deadlineYear,
    assessmentSummary
  };
}

function selectAsymmetricTarget(layer: string, highAssurance: boolean): string {
  const l = layer.trim().toUpperCase();
  if (l.includes('SIGN') || l.includes('JWT') || l.includes('OAUTH') || l.includes('PKI')) {
    return highAssurance ? 'ML-DSA-87 (NIST FIPS 204 Cat 5)' : 'ML-DSA-65 (NIST FIPS 204 Cat 3)';
  }
  if (l.includes('KMS') || l.includes('ENVELOPE') || l.includes('VAULT')) {
    return highAssurance
      ? 'ML-KEM-1024 + AES-256-GCM Hybrid Envelope'
      : 'ML-KEM-768 + AES-256-GCM Hybrid Envelope';
  }
  return highAssurance
    ? 'X25519MLKEM1024 + ML-DSA-87 (CNSA 2.0 TLS 1.3)'
    : 'X25519MLKEM768 + ML-DSA-65 (NIST FIPS 203/204 TLS 1.3)';
}

export function auditCbomInventory(
  assets: CbomAssetInput[],
  quantumCrqcHorizonYears = 9.0
): CbomAuditResult {
  if (assets.length === 0) {
    return {
      totalAssets: 0,
      criticalCount: 0,
      highCount: 0,
      moderateCount: 0,
      compliantCount: 0,
      quantumReadinessScore: 100.0,
      totalMigrationEffortDays: 0,
      cnsa20Compliant: true,
      findings: []
    };
  }

  const findings: CbomAssetFinding[] = assets.map((asset) => {
    const normalized = asset.algorithm.trim().toUpperCase();
    let baseRisk: number;
    let isQuantumSafe: boolean;
    let targetFipsRemediation: string;
    let baseEffortDays: number;
    let rationale: string;

    switch (normalized) {
      case 'SHA-1':
      case 'SHA1':
        baseRisk = 96;
        isQuantumSafe = false;
        targetFipsRemediation = 'SHA-256 / SHA-3-256 (FIPS 180-4 / FIPS 202)';
        baseEffortDays = 5;
        rationale = 'Classically broken collision resistance (SHAttered); immediate compliance violation.';
        break;
      case '3DES':
      case 'TDES':
      case 'DES':
        baseRisk = 95;
        isQuantumSafe = false;
        targetFipsRemediation = 'AES-256-GCM (NIST SP 800-38D)';
        baseEffortDays = 8;
        rationale = "Deprecated 64-bit block cipher vulnerable to Sweet32 and Grover's algorithm.";
        break;
      case 'RSA-2048':
        baseRisk = 82;
        isQuantumSafe = false;
        targetFipsRemediation = selectAsymmetricTarget(asset.layer, asset.dataShelfLifeYears >= 15);
        baseEffortDays = 12;
        rationale =
          "Integer factorization broken in polynomial time by Shor's algorithm on CRQC; active HNDL target.";
        break;
      case 'RSA-4096':
        baseRisk = 76;
        isQuantumSafe = false;
        targetFipsRemediation = selectAsymmetricTarget(asset.layer, true);
        baseEffortDays = 12;
        rationale = "Shor's algorithm breaks RSA regardless of modulus length; migrate to lattice KEM/DSA.";
        break;
      case 'ECDSA-P256':
      case 'ECDSA-P384':
        baseRisk = 74;
        isQuantumSafe = false;
        targetFipsRemediation = selectAsymmetricTarget(asset.layer, asset.dataShelfLifeYears >= 15);
        baseEffortDays = 9;
        rationale = "Elliptic-curve discrete logarithm solved by Shor's algorithm; transition signatures to ML-DSA.";
        break;
      case 'X25519':
      case 'ECDHE-P256':
        baseRisk = 74;
        isQuantumSafe = false;
        targetFipsRemediation = 'Hybrid X25519MLKEM768 (NIST FIPS 203 / 0x11EC)';
        baseEffortDays = 7;
        rationale = 'Classical ephemeral ECDHE offers zero protection against Harvest-Now-Decrypt-Later collection.';
        break;
      case 'AES-128-CBC':
      case 'AES-128-GCM':
        baseRisk = 48;
        isQuantumSafe = false;
        targetFipsRemediation = 'AES-256-GCM (CNSA 2.0 128-bit Post-Grover)';
        baseEffortDays = 6;
        rationale = "Grover's quadratic speedup reduces AES-128 effective strength to 64 bits; upgrade to 256-bit AEAD.";
        break;
      case 'AES-256-GCM':
      case 'CHACHA20-POLY1305':
        baseRisk = 10;
        isQuantumSafe = true;
        targetFipsRemediation = 'Retain AES-256-GCM + Enforce HKDF-SHA256 PQC Key Wrapping';
        baseEffortDays = 0;
        rationale = "Provides 128-bit post-quantum symmetric security under Grover's bound; compliant with CNSA 2.0.";
        break;
      case 'X25519MLKEM768':
        baseRisk = 8;
        isQuantumSafe = true;
        targetFipsRemediation = 'Compliant (Monitor IETF Finalize + Add ML-DSA-65 Certs)';
        baseEffortDays = 0;
        rationale = 'Hybrid classical + NIST FIPS 203 Category 3 key encapsulation active.';
        break;
      case 'ML-KEM-768':
      case 'ML-DSA-65':
        baseRisk = 6;
        isQuantumSafe = true;
        targetFipsRemediation = 'Compliant (NIST FIPS 203/204 Category 3)';
        baseEffortDays = 0;
        rationale = 'Post-quantum lattice primitive verified compliant with NIST FIPS 203/204.';
        break;
      case 'ML-KEM-1024':
      case 'ML-DSA-87':
        baseRisk = 4;
        isQuantumSafe = true;
        targetFipsRemediation = 'Compliant (CNSA 2.0 Category 5 Vault Profile)';
        baseEffortDays = 0;
        rationale = 'Highest NIST Category 5 lattice security level active.';
        break;
      default:
        baseRisk = 65;
        isQuantumSafe = false;
        targetFipsRemediation = 'Audit & Migrate to NIST FIPS 203 ML-KEM-768 / FIPS 204 ML-DSA-65';
        baseEffortDays = 10;
        rationale = `Unclassified cryptographic primitive '${asset.algorithm}' requires crypto-agility review.`;
        break;
    }

    let risk = baseRisk;
    let effort = baseEffortDays;

    if (!isQuantumSafe) {
      if (asset.internetExposed) {
        risk += 10;
        effort += 2;
      }
      if (asset.dataShelfLifeYears >= quantumCrqcHorizonYears) {
        risk += 8;
      }
      if (asset.requestsPerSecond >= 1000) {
        risk += 5;
        effort += 3;
      }
    }

    const clampedRisk = clamp(risk, 0, 100);
    const severity: CbomAssetFinding['severity'] = isQuantumSafe
      ? 'COMPLIANT'
      : clampedRisk >= 85
        ? 'CRITICAL'
        : clampedRisk >= 65
          ? 'HIGH'
          : 'MODERATE';

    return {
      assetId: asset.assetId,
      serviceName: asset.serviceName,
      layer: asset.layer,
      currentAlgorithm: asset.algorithm,
      isQuantumSafe,
      riskScore: clampedRisk,
      severity,
      targetFipsRemediation,
      estimatedEffortDays: effort,
      rationale
    };
  });

  findings.sort((a, b) => b.riskScore - a.riskScore || a.assetId.localeCompare(b.assetId));

  const criticalCount = findings.filter((f) => f.severity === 'CRITICAL').length;
  const highCount = findings.filter((f) => f.severity === 'HIGH').length;
  const moderateCount = findings.filter((f) => f.severity === 'MODERATE').length;
  const compliantCount = findings.filter((f) => f.severity === 'COMPLIANT').length;
  const avgRisk = findings.reduce((acc, f) => acc + f.riskScore, 0) / findings.length;
  const quantumReadinessScore = roundTo(clamp(100 - avgRisk, 0, 100), 1);
  const totalMigrationEffortDays = findings.reduce((acc, f) => acc + f.estimatedEffortDays, 0);
  const cnsa20Compliant = findings.every((f) => f.isQuantumSafe);

  return {
    totalAssets: findings.length,
    criticalCount,
    highCount,
    moderateCount,
    compliantCount,
    quantumReadinessScore,
    totalMigrationEffortDays,
    cnsa20Compliant,
    findings
  };
}

export function remediateAssetAlgorithm(asset: CbomAssetInput): CbomAssetInput {
  const norm = asset.algorithm.trim().toUpperCase();
  if (['AES-256-GCM', 'X25519MLKEM768', 'ML-KEM-768', 'ML-KEM-1024', 'ML-DSA-65', 'ML-DSA-87'].includes(norm)) {
    return asset;
  }
  if (norm === '3DES' || norm === 'AES-128-CBC' || norm === 'AES-128-GCM') {
    return { ...asset, algorithm: 'AES-256-GCM', keySizeBits: 256 };
  }
  if (norm === 'SHA-1') {
    return { ...asset, algorithm: 'ML-DSA-65', keySizeBits: 1952 };
  }
  const layer = asset.layer.toUpperCase();
  if (layer.includes('JWT') || layer.includes('OAUTH') || layer.includes('SIGN')) {
    return { ...asset, algorithm: 'ML-DSA-65', keySizeBits: 1952 };
  }
  if (layer.includes('KMS') || layer.includes('ENVELOPE')) {
    return { ...asset, algorithm: 'ML-KEM-1024', keySizeBits: 1568 };
  }
  return { ...asset, algorithm: 'X25519MLKEM768', keySizeBits: 1216 };
}

export function generateNginxPqcConfig(serverName = 'vault.aegis-enterprise.internal'): string {
  return `# AEGIS PQC VAULT // Nginx 1.27+ / OpenSSL 3.5+ Hybrid NIST FIPS 203 TLS 1.3 Profile
server {
    listen 443 ssl;
    listen [::]:443 ssl;
    http2 on;
    server_name ${serverName};

    # Enforce TLS 1.3 exclusively for hybrid post-quantum key exchange
    ssl_protocols TLSv1.3;
    ssl_prefer_server_ciphers off;

    # Prioritize IETF X25519MLKEM768 (0x11EC) with classical X25519 fallback
    ssl_ecdh_curve X25519MLKEM768:X25519:secp384r1;
    ssl_conf_command Groups X25519MLKEM768:X25519;

    # Certificate chain (supports dual ECDSA-P256 / ML-DSA-65 transition)
    ssl_certificate     /etc/aegis/certs/fullchain-mldsa65.pem;
    ssl_certificate_key /etc/aegis/certs/privkey-mldsa65.pem;

    # Mitigate IW10 overhead on larger PQC certificate chains
    ssl_session_tickets off;
    ssl_session_cache shared:AEGIS_PQC:50m;
    ssl_session_timeout 1d;

    add_header Strict-Transport-Security "max-age=63072000; includeSubDomains; preload" always;
    add_header X-Aegis-PQC-Policy "NIST-FIPS-203-MLKEM768; FIPS-204-MLDSA65" always;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header X-TLS-KEX $ssl_curve;
        proxy_set_header X-TLS-Cipher $ssl_cipher;
    }
}`;
}

export function generateEnvoyPqcConfig(clusterName = 'aegis_pqc_kms_cluster'): string {
  return `# AEGIS PQC VAULT // Envoy Proxy 1.32+ BoringSSL Hybrid X25519MLKEM768 Listener
static_resources:
  listeners:
    - name: aegis_pqc_ingress_443
      address:
        socket_address: { address: 0.0.0.0, port_value: 443 }
      filter_chains:
        - transport_socket:
            name: envoy.transport_sockets.tls
            typed_config:
              "@type": type.googleapis.com/envoy.extensions.transport_sockets.tls.v3.DownstreamTlsContext
              common_tls_context:
                tls_params:
                  tls_minimum_protocol_version: TLSv1_3
                  tls_maximum_protocol_version: TLSv1_3
                  ecdh_curves:
                    - X25519MLKEM768
                    - X25519
                tls_certificates:
                  - certificate_chain: { filename: "/etc/aegis/certs/fullchain.pem" }
                    private_key: { filename: "/etc/aegis/certs/privkey.pem" }
          filters:
            - name: envoy.filters.network.http_connection_manager
              typed_config:
                "@type": type.googleapis.com/envoy.extensions.filters.network.http_connection_manager.v3.HttpConnectionManager
                stat_prefix: aegis_pqc_edge
                route_config:
                  name: local_route
                  virtual_hosts:
                    - name: pqc_vault
                      domains: ["*"]
                      routes:
                        - match: { prefix: "/" }
                          route: { cluster: ${clusterName} }`;
}

export function generateCycloneDxCbomJson(assets: CbomAssetInput[], audit: CbomAuditResult): string {
  const doc = {
    bomFormat: 'CycloneDX',
    specVersion: '1.6',
    version: 1,
    metadata: {
      timestamp: new Date().toISOString(),
      tools: [{ vendor: 'Aegis PQC Vault', name: 'CBOM Quantum Risk Auditor', version: '2.0.0' }],
      properties: [
        { name: 'aegis:quantumReadinessScore', value: String(audit.quantumReadinessScore) },
        { name: 'aegis:cnsa20Compliant', value: String(audit.cnsa20Compliant) },
        { name: 'aegis:totalMigrationEffortDays', value: String(audit.totalMigrationEffortDays) }
      ]
    },
    components: audit.findings.map((f) => {
      const src = assets.find((a) => a.assetId === f.assetId);
      return {
        type: 'cryptographic-asset',
        'bom-ref': f.assetId,
        name: f.serviceName,
        cryptoProperties: {
          assetType: 'algorithm',
          algorithmProperties: {
            primitive: f.currentAlgorithm,
            parameterSetIdentifier: String(src?.keySizeBits ?? 0),
            quantumSafe: f.isQuantumSafe
          }
        },
        properties: [
          { name: 'aegis:layer', value: f.layer },
          { name: 'aegis:riskScore', value: String(f.riskScore) },
          { name: 'aegis:severity', value: f.severity },
          { name: 'aegis:targetFipsRemediation', value: f.targetFipsRemediation },
          { name: 'aegis:estimatedEffortDays', value: String(f.estimatedEffortDays) }
        ]
      };
    })
  };
  return JSON.stringify(doc, null, 2);
}

export const DEFAULT_ENTERPRISE_CBOM: CbomAssetInput[] = [
  {
    assetId: 'CBOM-001',
    serviceName: 'Global Payment Edge Gateway',
    layer: 'Edge TLS',
    algorithm: 'RSA-2048',
    keySizeBits: 2048,
    dataShelfLifeYears: 12,
    requestsPerSecond: 6400,
    internetExposed: true
  },
  {
    assetId: 'CBOM-002',
    serviceName: 'Firmware Archive Signing Pipeline',
    layer: 'Code Signing',
    algorithm: 'SHA-1',
    keySizeBits: 160,
    dataShelfLifeYears: 15,
    requestsPerSecond: 15,
    internetExposed: false
  },
  {
    assetId: 'CBOM-003',
    serviceName: 'Legacy Core Clearing Batch TDE',
    layer: 'Database TDE',
    algorithm: '3DES',
    keySizeBits: 168,
    dataShelfLifeYears: 10,
    requestsPerSecond: 320,
    internetExposed: false
  },
  {
    assetId: 'CBOM-004',
    serviceName: 'OIDC / OAuth2 Token Signer',
    layer: 'JWT / OAuth',
    algorithm: 'ECDSA-P256',
    keySizeBits: 256,
    dataShelfLifeYears: 7,
    requestsPerSecond: 5200,
    internetExposed: true
  },
  {
    assetId: 'CBOM-005',
    serviceName: 'Zero-Trust Service Mesh East-West',
    layer: 'mTLS Mesh',
    algorithm: 'X25519',
    keySizeBits: 256,
    dataShelfLifeYears: 10,
    requestsPerSecond: 18500,
    internetExposed: false
  },
  {
    assetId: 'CBOM-006',
    serviceName: 'Distributed Redis Session Envelope',
    layer: 'KMS / Envelope',
    algorithm: 'AES-128-CBC',
    keySizeBits: 128,
    dataShelfLifeYears: 3,
    requestsPerSecond: 9100,
    internetExposed: false
  },
  {
    assetId: 'CBOM-007',
    serviceName: 'Aegis Hybrid Ingress Proxy (Canary)',
    layer: 'Edge TLS',
    algorithm: 'X25519MLKEM768',
    keySizeBits: 1216,
    dataShelfLifeYears: 15,
    requestsPerSecond: 4800,
    internetExposed: true
  },
  {
    assetId: 'CBOM-008',
    serviceName: 'HSM Master Ledger AEAD Store',
    layer: 'Database TDE',
    algorithm: 'AES-256-GCM',
    keySizeBits: 256,
    dataShelfLifeYears: 20,
    requestsPerSecond: 4100,
    internetExposed: false
  }
];

interface CnsaTrackDef {
  trackId: string;
  trackName: string;
  targetStandard: string;
  preferYear: number;
  exclusiveYear: number;
  weight: number;
}

const CNSA_TRACK_DEFINITIONS: CnsaTrackDef[] = [
  {
    trackId: 'CNSA-SW-SIGN',
    trackName: 'Software & Firmware Signing',
    targetStandard: 'ML-DSA-87 / LMS / XMSS',
    preferYear: 2025,
    exclusiveYear: 2030,
    weight: 0.22
  },
  {
    trackId: 'CNSA-EDGE-TLS',
    trackName: 'Web Browsers, Edge TLS & Cloud Gateways',
    targetStandard: 'X25519MLKEM768 -> ML-KEM-1024 + ML-DSA-87',
    preferYear: 2025,
    exclusiveYear: 2033,
    weight: 0.24
  },
  {
    trackId: 'CNSA-NET-VPN',
    trackName: 'Traditional Networking & IPSec / Mesh',
    targetStandard: 'ML-KEM-1024 / IKEv2 PQC',
    preferYear: 2026,
    exclusiveYear: 2030,
    weight: 0.18
  },
  {
    trackId: 'CNSA-OS-KMS',
    trackName: 'Operating Systems & Core Vault KMS',
    targetStandard: 'NIST FIPS 203 ML-KEM-1024 + FIPS 204',
    preferYear: 2027,
    exclusiveYear: 2033,
    weight: 0.2
  },
  {
    trackId: 'CNSA-APP-SYM',
    trackName: 'Enterprise Apps & Database TDE',
    targetStandard: 'AES-256-GCM + SHA-384 / SHA-512',
    preferYear: 2026,
    exclusiveYear: 2033,
    weight: 0.16
  }
];

function computeCnsaRequiredPct(year: number, preferYear: number, exclusiveYear: number): number {
  if (year < preferYear) return 25.0;
  if (year >= exclusiveYear) return 100.0;
  const progress = (year - preferYear) / (exclusiveYear - preferYear);
  return roundTo(40.0 + 60.0 * progress, 1);
}

export function evaluateCnsaCompliance(req: CnsaComplianceRequest): CnsaComplianceResult {
  const year = clamp(Math.round(req.evaluationYear ?? 2026), 2025, 2035);
  const coverages = [
    clamp(req.softwareSigningCoveragePct, 0, 100),
    clamp(req.edgeTlsPqcCoveragePct, 0, 100),
    clamp(req.networkingVpnPqcCoveragePct, 0, 100),
    clamp(req.osKmsPqcCoveragePct, 0, 100),
    clamp(req.symmetricAes256CoveragePct, 0, 100)
  ];

  let weightedCoverage = 0;
  let weightedAttainment = 0;

  const tracks: CnsaTrackAssessment[] = CNSA_TRACK_DEFINITIONS.map((def, idx) => {
    const cov = roundTo(coverages[idx], 1);
    const reqPct = computeCnsaRequiredPct(year, def.preferYear, def.exclusiveYear);
    const gap = roundTo(Math.max(0, reqPct - cov), 1);
    const attainment = roundTo(Math.min(100, (cov / Math.max(1, reqPct)) * 100), 1);
    const status: CnsaTrackAssessment['status'] =
      cov >= reqPct ? 'COMPLIANT' : gap <= 25 ? 'AT_RISK' : 'NON_COMPLIANT';

    weightedCoverage += cov * def.weight;
    weightedAttainment += attainment * def.weight;

    return {
      trackId: def.trackId,
      trackName: def.trackName,
      targetStandard: def.targetStandard,
      preferYear: def.preferYear,
      exclusiveYear: def.exclusiveYear,
      weight: def.weight,
      coveragePct: cov,
      requiredPctAtYear: reqPct,
      gapPct: gap,
      attainmentScore: attainment,
      status
    };
  });

  const roundedCoverage = roundTo(weightedCoverage, 1);
  const readiness = roundTo(weightedAttainment, 1);
  const blocking = tracks.filter((t) => t.status === 'NON_COMPLIANT').length;
  const compliant = tracks.filter((t) => t.status === 'COMPLIANT').length;
  const incompleteDeadlines = tracks.filter((t) => t.coveragePct < 100).map((t) => t.exclusiveYear);
  const nextDeadline = incompleteDeadlines.length > 0 ? Math.min(...incompleteDeadlines) : 2033;

  let certificationGate: CnsaComplianceResult['certificationGate'];
  let executiveSummary: string;

  if (blocking === 0 && readiness >= 90) {
    certificationGate = 'CNSA_2_0_READY';
    executiveSummary = `PASS (${year}): All five NSA CNSA 2.0 tracks satisfy milestone velocity (${readiness.toFixed(1)}/100). Maintain dual-wrap KMS hygiene through ${nextDeadline}.`;
  } else if (blocking === 0 && readiness >= 70) {
    certificationGate = 'TRANSITION_ON_TRACK';
    executiveSummary = `ON TRACK (${year}): Zero blocking tracks, ${compliant}/5 tracks compliant. Close minor coverage deltas ahead of ${nextDeadline} exclusive cutoff.`;
  } else if (blocking <= 2) {
    certificationGate = 'REMEDIATION_REQUIRED';
    executiveSummary = `ACTION REQUIRED (${year}): ${blocking} track(s) trail mandatory CNSA 2.0 ramp by >25%. Prioritize remediation before ${nextDeadline} exclusive mandate.`;
  } else {
    certificationGate = 'AUDIT_BLOCKED';
    executiveSummary = `AUDIT BLOCKED (${year}): ${blocking}/5 CNSA 2.0 tracks severely non-compliant (${readiness.toFixed(1)}/100). Immediate executive PQC migration program required.`;
  }

  return {
    evaluationYear: year,
    weightedCoveragePct: roundedCoverage,
    milestoneReadinessScore: readiness,
    blockingTracksCount: blocking,
    compliantTracksCount: compliant,
    nextMandatoryDeadlineYear: nextDeadline,
    certificationGate,
    executiveSummary,
    tracks
  };
}

export function simulateKmsRotation(req: KmsRotationRequest): KmsRotationResult {
  const secrets = clamp(Math.round(req.vaultedSecretsCount ?? 10_000_000), 100_000, 100_000_000);
  const nodes = clamp(Math.round(req.hsmClusterNodes ?? 8), 1, 64);
  const batchSize = clamp(Math.round(req.rewrapBatchSize ?? 1000), 100, 10_000);
  const cpuBudget = clamp(req.maxBackgroundCpuBudgetPct ?? 35, 10, 80);
  const soakHours = clamp(Math.round(req.dualWrapSoakHours ?? 24), 1, 168);
  const fault = req.simulateCanaryFault ?? false;

  const rawProfile = (req.targetKekProfile ?? 'HYBRID_X25519_MLKEM1024').trim().toUpperCase();
  let targetKekProfile: KmsKekProfileId;
  let baseOpsPerNode: number;
  let overheadBytes: number;

  if (rawProfile === 'HYBRID_X25519_MLKEM768') {
    targetKekProfile = 'HYBRID_X25519_MLKEM768';
    baseOpsPerNode = 11_500;
    overheadBytes = 1_376;
  } else if (rawProfile === 'HYBRID_X25519_MLKEM1024') {
    targetKekProfile = 'HYBRID_X25519_MLKEM1024';
    baseOpsPerNode = 8_800;
    overheadBytes = 1_856;
  } else if (rawProfile === 'PURE_MLKEM1024_CNSA') {
    targetKekProfile = 'PURE_MLKEM1024_CNSA';
    baseOpsPerNode = 9_400;
    overheadBytes = 1_824;
  } else {
    throw new Error(
      `Unknown KMS KEK profile '${req.targetKekProfile}'. Supported profiles: HYBRID_X25519_MLKEM768, HYBRID_X25519_MLKEM1024, PURE_MLKEM1024_CNSA.`
    );
  }

  const batchFactor = Math.min(1.18, 0.85 + Math.log10(batchSize) * 0.09);
  const effectiveThroughput = roundTo(baseOpsPerNode * nodes * (cpuBudget / 100) * batchFactor, 1);
  const reencryptionHours = roundTo(secrets / (effectiveThroughput * 3600), 2);
  const totalCutoverHours = roundTo(reencryptionHours + soakHours, 2);
  const storageGb = roundTo((secrets * overheadBytes) / 1_000_000_000, 2);
  const canaryDuration = roundTo(Math.max(0.25, reencryptionHours * 0.05), 2);

  const phases: KmsRotationPhase[] = [
    {
      phaseId: 'P1',
      epochLabel: 'Epoch N (Classical Baseline)',
      state: 'ACTIVE_ORIGIN',
      activeReadEpochs: 'N',
      writeMode: 'SINGLE_WRAP_N',
      durationHours: 0,
      rollbackSafe: true
    },
    {
      phaseId: 'P2',
      epochLabel: 'Epoch N -> N+1 Canary (1% Dual-Wrap)',
      state: fault ? 'FAULT_ABORTED_SAFE' : 'VERIFIED',
      activeReadEpochs: 'N, N+1',
      writeMode: 'DUAL_WRAP_N_AND_N1',
      durationHours: canaryDuration,
      rollbackSafe: true
    },
    {
      phaseId: 'P3',
      epochLabel: 'Epoch N+1 Backfill Sweep (100% Secrets)',
      state: fault ? 'HALTED_BY_CIRCUIT_BREAKER' : 'COMPLETED',
      activeReadEpochs: 'N, N+1',
      writeMode: 'DUAL_WRAP_N_AND_N1',
      durationHours: fault ? 0 : reencryptionHours,
      rollbackSafe: true
    },
    {
      phaseId: 'P4',
      epochLabel: 'Dual-Wrap Soak & DR Read Verification',
      state: fault ? 'SKIPPED_ROLLBACK_ACTIVE' : 'SOAK_PASSED',
      activeReadEpochs: 'N+1 (Fallback N)',
      writeMode: 'DUAL_WRAP_N_AND_N1',
      durationHours: fault ? 0 : soakHours,
      rollbackSafe: true
    },
    {
      phaseId: 'P5',
      epochLabel: 'Epoch N Retirement & FIPS 140-3 Zeroization',
      state: fault ? 'PROTECTED_EPOCH_N_RETAINED' : 'SHREDDED_FIPS_140_3',
      activeReadEpochs: fault ? 'N ONLY' : 'N+1 ONLY',
      writeMode: fault ? 'SINGLE_WRAP_N' : 'SINGLE_WRAP_N1_PQC',
      durationHours: fault ? 0 : 0.5,
      rollbackSafe: fault
    }
  ];

  const rtoSeconds = fault ? 4 : 3;
  const rollbackState: KmsRotationResult['rollbackState'] = fault
    ? 'CANARY_FAULT_ROLLED_BACK_ZERO_LOSS'
    : 'DUAL_WRAP_ACTIVE_CUTOVER_SAFE';

  const recommendation = fault
    ? `CIRCUIT BREAKER ENGAGED: Canary mismatch detected on ${targetKekProfile}. Atomic read-pointer reverted to Epoch N in ${rtoSeconds}s with 0 failed reads and 0 secret loss.`
    : `ZERO-DOWNTIME CUTOVER PLAN: ${nodes} HSM nodes re-wrap ${secrets.toLocaleString()} secrets at ${effectiveThroughput.toLocaleString()} ops/s (${reencryptionHours.toFixed(2)}h backfill + ${soakHours}h soak, +${storageGb.toFixed(2)} GB transient dual-wrap overhead).`;

  return {
    vaultedSecretsCount: secrets,
    hsmClusterNodes: nodes,
    targetKekProfile,
    rewrapBatchSize: batchSize,
    maxBackgroundCpuBudgetPct: cpuBudget,
    dualWrapSoakHours: soakHours,
    simulateCanaryFault: fault,
    effectiveThroughputSecretsPerSec: effectiveThroughput,
    reencryptionDurationHours: reencryptionHours,
    totalCutoverHours,
    dualWrapHeaderOverheadBytes: overheadBytes,
    transientStorageOverheadGb: storageGb,
    zeroDowntimeGuaranteed: true,
    instantRollbackRtoSeconds: rtoSeconds,
    rollbackState,
    recommendation,
    phases
  };
}

export function classifyShorQubitScale(physicalQubitsInput: number): ShorQubitThreatInfo {
  const physicalQubits = clamp(Math.round(physicalQubitsInput), 2_000, 20_000_000);
  const logMin = Math.log10(2_000);
  const logMax = Math.log10(20_000_000);
  const intensityNorm = roundTo(clamp((Math.log10(physicalQubits) - logMin) / (logMax - logMin), 0, 1), 3);
  const estimatedLogicalQubits = Math.max(2, Math.floor(physicalQubits / 1000));

  if (physicalQubits < 100_000) {
    return {
      physicalQubits,
      estimatedLogicalQubits,
      intensityNorm,
      tier: 'NISQ_BELOW_THRESHOLD',
      rsa2048EstimatedBreakHours: null
    };
  }
  if (physicalQubits < 4_000_000) {
    return {
      physicalQubits,
      estimatedLogicalQubits,
      intensityNorm,
      tier: 'EARLY_FTQC_ECC_RISK',
      rsa2048EstimatedBreakHours: roundTo((20_000_000 / physicalQubits) * 8, 1)
    };
  }
  return {
    physicalQubits,
    estimatedLogicalQubits,
    intensityNorm,
    tier: 'CRQC_RSA2048_BROKEN',
    rsa2048EstimatedBreakHours: roundTo((20_000_000 / physicalQubits) * 8, 1)
  };
}

export function generateExecutiveDossierMarkdown(input: ExecutiveDossierInput): string {
  const { handshake, mosca, cnsa, kms, shorQubitCount } = input;
  const qubitInfo = classifyShorQubitScale(shorQubitCount);
  const trackLines = cnsa.tracks
    .map(
      (t) =>
        `| ${t.trackId} | ${t.trackName} | ${t.targetStandard} | ${t.preferYear} -> ${t.exclusiveYear} | ${t.coveragePct.toFixed(1)}% | ${t.requiredPctAtYear.toFixed(1)}% | ${t.status} |`
    )
    .join('\n');

  const phaseLines = kms.phases
    .map(
      (p) =>
        `| ${p.phaseId} | ${p.epochLabel} | ${p.state} | ${p.activeReadEpochs} | ${p.writeMode} | ${p.durationHours.toFixed(2)}h | ${p.rollbackSafe ? 'SAFE' : 'FINAL'} |`
    )
    .join('\n');

  return `# AEGIS PQC VAULT // EXECUTIVE MIGRATION DOSSIER (v2.0)

- **Generated (UTC):** ${new Date().toISOString()}
- **Standards Scope:** NIST FIPS 203 (ML-KEM), NIST FIPS 204 (ML-DSA), NSA CNSA 2.0 (2025-2033), RFC 8446 / IETF X25519MLKEM768
- **Shor CRQC Threat Benchmark:** ${qubitInfo.physicalQubits.toLocaleString()} Physical Qubits (~${qubitInfo.estimatedLogicalQubits.toLocaleString()} Logical) — Tier: \`${qubitInfo.tier}\`

## 1. Active Edge TLS 1.3 & Mosca HNDL Posture
- **Selected Suite:** \`${handshake.suiteId}\` (${handshake.displayName}, IANA \`${handshake.ianaCodePoint}\`)
- **Quantum Posture:** ${handshake.isQuantumSafe ? `NIST Category ${handshake.nistSecurityCategory} Quantum-Safe` : 'SHOR VULNERABLE (CLASSICAL)'}
- **Wire Budget:** ClientHello \`${handshake.clientHelloBytes} B\` / MSS \`${handshake.mssBytes} B\` | Total \`${handshake.totalHandshakeBytes.toLocaleString()} B\` | Fragmentation Risk: \`${handshake.fragmentationRisk}\`
- **Mosca Inequality (X + Y > Z):** X=${mosca.dataShelfLifeYears}y + Y=${mosca.migrationDurationYears}y vs Z=${mosca.quantumCrqcHorizonYears}y -> **${mosca.riskLevel}** (Urgency Ratio: ${mosca.urgencyRatio.toFixed(2)}x)

## 2. NSA CNSA 2.0 Compliance Scorecard (Evaluation Year: ${cnsa.evaluationYear})
- **Certification Gate:** \`${cnsa.certificationGate}\`
- **Milestone Readiness Score:** \`${cnsa.milestoneReadinessScore.toFixed(1)} / 100\` (Weighted Coverage: \`${cnsa.weightedCoveragePct.toFixed(1)}%\`)
- **Blocking Tracks:** ${cnsa.blockingTracksCount} | **Next Exclusive Mandate:** ${cnsa.nextMandatoryDeadlineYear}
- **Executive Assessment:** ${cnsa.executiveSummary}

| Track ID | Infrastructure Domain | CNSA 2.0 Target Standard | Mandate Window | Coverage | Required (${cnsa.evaluationYear}) | Status |
| :--- | :--- | :--- | :---: | ---: | ---: | :---: |
${trackLines}

## 3. Multi-Epoch Dual-Wrap KMS Zero-Downtime Rotation Plan
- **Vault Scale:** \`${kms.vaultedSecretsCount.toLocaleString()}\` secrets across \`${kms.hsmClusterNodes}\` HSM cluster nodes (\`${kms.targetKekProfile}\`)
- **Re-Encryption Throughput:** \`${kms.effectiveThroughputSecretsPerSec.toLocaleString()} secrets/sec\` (CPU Budget: ${kms.maxBackgroundCpuBudgetPct}%, Batch: ${kms.rewrapBatchSize})
- **Elapsed Cutover:** \`${kms.reencryptionDurationHours.toFixed(2)}h\` backfill + \`${kms.dualWrapSoakHours}h\` dual-wrap soak = \`${kms.totalCutoverHours.toFixed(2)}h\` total
- **Transient Storage Overhead:** \`+${kms.transientStorageOverheadGb.toFixed(2)} GB\` (\`${kms.dualWrapHeaderOverheadBytes} B\` / secret dual-epoch header)
- **Rollback Guarantee:** \`${kms.rollbackState}\` (Instant atomic RTO: \`${kms.instantRollbackRtoSeconds}s\`, Zero-Downtime: \`${kms.zeroDowntimeGuaranteed}\`)

| Phase | Epoch Stage | State | Read Epochs | Write Mode | Duration | Rollback |
| :---: | :--- | :--- | :---: | :--- | ---: | :---: |
${phaseLines}
`;
}

export function generateExecutiveDossierJson(input: ExecutiveDossierInput): string {
  const qubitInfo = classifyShorQubitScale(input.shorQubitCount);
  return JSON.stringify(
    {
      schema: 'aegis-pqc-vault/executive-migration-dossier/v2.0',
      generatedAtUtc: new Date().toISOString(),
      shorThreatProfile: qubitInfo,
      edgeTlsHandshake: input.handshake,
      moscaHndlAssessment: input.mosca,
      cnsa20Compliance: input.cnsa,
      kmsDualWrapRotation: input.kms
    },
    null,
    2
  );
}

export const QUIC_INITIAL_DATAGRAM_BYTES = 1200;
export const QUIC_ANTI_AMPLIFICATION_BUDGET_BYTES = 3600;
const TRANSPORT_INIT_CWND_PACKETS = 10;
const LOSS_SWEEP_POINTS = [0.0, 0.5, 1.0, 2.0, 3.0, 4.0, 5.0];

interface TransportBenchProfileSpec {
  profileId: TransportSuiteBenchResult['profileId'];
  displayName: string;
  isQuantumSafe: boolean;
  clientKeyShareBytes: number;
  serverKeyShareBytes: number;
  sigPublicKeyBytes: number;
  sigBytes: number;
  kemCpuMs: number;
  sigSignMs: number;
  sigVerifyMs: number;
}

function buildTransportBenchProfiles(): TransportBenchProfileSpec[] {
  const x25519 = NIST_FIPS_PRIMITIVES.X25519;
  const ecdsa = NIST_FIPS_PRIMITIVES['ECDSA-P256'];
  const kem768 = NIST_FIPS_PRIMITIVES['ML-KEM-768'];
  const kem1024 = NIST_FIPS_PRIMITIVES['ML-KEM-1024'];
  const dsa65 = NIST_FIPS_PRIMITIVES['ML-DSA-65'];

  const x25519Cpu = x25519.keyGenOrSignMs + x25519.encapsOrVerifyMs + x25519.decapsMs;
  const kem768Cpu = kem768.keyGenOrSignMs + kem768.encapsOrVerifyMs + kem768.decapsMs;
  const kem1024Cpu = kem1024.keyGenOrSignMs + kem1024.encapsOrVerifyMs + kem1024.decapsMs;

  return [
    {
      profileId: 'CLASSICAL_X25519_ECDSA',
      displayName: 'Classical X25519 + ECDSA-P256',
      isQuantumSafe: false,
      clientKeyShareBytes: x25519.publicKeyBytes,
      serverKeyShareBytes: x25519.ciphertextOrSignatureBytes,
      sigPublicKeyBytes: ecdsa.publicKeyBytes,
      sigBytes: ecdsa.ciphertextOrSignatureBytes,
      kemCpuMs: x25519Cpu,
      sigSignMs: ecdsa.keyGenOrSignMs,
      sigVerifyMs: ecdsa.encapsOrVerifyMs
    },
    {
      profileId: 'HYBRID_X25519_MLKEM768',
      displayName: 'Hybrid X25519+ML-KEM-768 + ECDSA',
      isQuantumSafe: true,
      clientKeyShareBytes: x25519.publicKeyBytes + kem768.publicKeyBytes,
      serverKeyShareBytes: x25519.ciphertextOrSignatureBytes + kem768.ciphertextOrSignatureBytes,
      sigPublicKeyBytes: ecdsa.publicKeyBytes,
      sigBytes: ecdsa.ciphertextOrSignatureBytes,
      kemCpuMs: x25519Cpu + kem768Cpu,
      sigSignMs: ecdsa.keyGenOrSignMs,
      sigVerifyMs: ecdsa.encapsOrVerifyMs
    },
    {
      profileId: 'PQC_MLKEM1024_MLDSA65',
      displayName: 'ML-KEM-1024 + ML-DSA-65 Cert Chain',
      isQuantumSafe: true,
      clientKeyShareBytes: kem1024.publicKeyBytes,
      serverKeyShareBytes: kem1024.ciphertextOrSignatureBytes,
      sigPublicKeyBytes: dsa65.publicKeyBytes,
      sigBytes: dsa65.ciphertextOrSignatureBytes,
      kemCpuMs: kem1024Cpu,
      sigSignMs: dsa65.keyGenOrSignMs,
      sigVerifyMs: dsa65.encapsOrVerifyMs
    }
  ];
}

const TRANSPORT_BENCH_PROFILES = buildTransportBenchProfiles();

function computeTransportQuantiles(
  baseMs: number,
  packetCount: number,
  lossProb: number,
  firstLossPenaltyMs: number,
  additionalLossPenaltyMs: number
): { meanMs: number; p50Ms: number; p95Ms: number; p99Ms: number } {
  if (lossProb <= 0 || packetCount <= 0) {
    const b = roundTo(baseMs, 2);
    return { meanMs: b, p50Ms: b, p95Ms: b, p99Ms: b };
  }

  const pmf: number[] = new Array(packetCount + 1).fill(0);
  pmf[0] = (1 - lossProb) ** packetCount;
  const ratio = lossProb / (1 - lossProb);
  for (let k = 0; k < packetCount; k += 1) {
    pmf[k + 1] = ((pmf[k] * (packetCount - k)) / (k + 1)) * ratio;
  }

  let mean = 0;
  let cdf = 0;
  let p50 = baseMs;
  let p95 = baseMs;
  let p99 = baseMs;
  let found50 = false;
  let found95 = false;
  let found99 = false;

  for (let k = 0; k <= packetCount; k += 1) {
    const penalty = k === 0 ? 0 : firstLossPenaltyMs + (k - 1) * additionalLossPenaltyMs;
    const latency = baseMs + penalty;
    mean += pmf[k] * latency;
    cdf += pmf[k];

    if (!found50 && cdf >= 0.5) {
      p50 = latency;
      found50 = true;
    }
    if (!found95 && cdf >= 0.95) {
      p95 = latency;
      found95 = true;
    }
    if (!found99 && cdf >= 0.99) {
      p99 = latency;
      found99 = true;
    }
  }

  return {
    meanMs: roundTo(mean, 2),
    p50Ms: roundTo(p50, 2),
    p95Ms: roundTo(p95, 2),
    p99Ms: roundTo(p99, 2)
  };
}

function evaluateTransportProfile(
  profile: TransportBenchProfileSpec,
  rttMs: number,
  lossPct: number,
  certChainLength: number,
  tcpMss: number,
  quicPayloadMss: number,
  quicAddressValidated: boolean,
  enableQuic0Rtt: boolean
): TransportSuiteBenchResult {
  const clientBytes = CLIENT_HELLO_BASE_BYTES + profile.clientKeyShareBytes;
  const serverHelloBytes = SERVER_HELLO_BASE_BYTES + profile.serverKeyShareBytes;
  const certFlightBytes =
    certChainLength *
      (X509_CERT_METADATA_OVERHEAD_BYTES + profile.sigPublicKeyBytes + profile.sigBytes) +
    profile.sigBytes;
  const serverFlightBytes = serverHelloBytes + certFlightBytes;
  const cryptoCpuMs = profile.kemCpuMs + profile.sigSignMs + certChainLength * profile.sigVerifyMs;

  const tcpClientPackets = Math.ceil(clientBytes / tcpMss);
  const tcpServerPackets = Math.ceil(serverFlightBytes / tcpMss);
  const exceedsTcpIw10 = tcpServerPackets > TRANSPORT_INIT_CWND_PACKETS;

  const quicClientPackets = Math.ceil(clientBytes / quicPayloadMss);
  const quicServerPackets = Math.ceil(serverFlightBytes / quicPayloadMss);

  const antiAmpRatio = roundTo(serverFlightBytes / QUIC_ANTI_AMPLIFICATION_BUDGET_BYTES, 2);
  const exceedsAntiAmp = !quicAddressValidated && serverFlightBytes > QUIC_ANTI_AMPLIFICATION_BUDGET_BYTES;

  const tcpBaseRtts = 2 + (exceedsTcpIw10 ? 1 : 0);
  const tcpBaseMs = tcpBaseRtts * rttMs + cryptoCpuMs;

  let quicBaseRtts: number;
  if (exceedsAntiAmp) {
    const remaining = serverFlightBytes - QUIC_ANTI_AMPLIFICATION_BUDGET_BYTES;
    const remainingPkts = Math.ceil(remaining / quicPayloadMss);
    quicBaseRtts = 2.0 + (remainingPkts > TRANSPORT_INIT_CWND_PACKETS ? 1.0 : 0.0);
  } else {
    const quicIw10Penalty = quicServerPackets > TRANSPORT_INIT_CWND_PACKETS ? 1.0 : 0.0;
    quicBaseRtts = enableQuic0Rtt && quicIw10Penalty === 0 ? 0.5 : 1.0 + quicIw10Penalty;
  }
  const quicBaseMs = quicBaseRtts * rttMs + cryptoCpuMs;

  const lossProb = lossPct / 100;
  const tcpTotalPkts = 2 + tcpClientPackets + tcpServerPackets;
  const quicTotalPkts = quicClientPackets + quicServerPackets;

  const tcpPtoMs = Math.max(rttMs * 1.5, 110);
  const quicPtoMs = Math.max(rttMs * 1.15, 45);

  const tcpQ = computeTransportQuantiles(tcpBaseMs, tcpTotalPkts, lossProb, tcpPtoMs, rttMs * 1.35);
  const quicQ = computeTransportQuantiles(
    quicBaseMs,
    quicTotalPkts,
    lossProb,
    quicPtoMs,
    rttMs * 1.1
  );

  const quicAdvantageP95Ms = roundTo(tcpQ.p95Ms - quicQ.p95Ms, 2);

  let bottleneckVerdict: string;
  if (exceedsAntiAmp) {
    bottleneckVerdict = `ANTI-AMP STALL (${antiAmpRatio.toFixed(2)}x 3.6KB CAP)`;
  } else if (exceedsTcpIw10) {
    bottleneckVerdict = 'TCP IW10 STALL // VALIDATED QUIC FASTER';
  } else if (enableQuic0Rtt) {
    bottleneckVerdict = 'QUIC 0-RTT OPTIMAL (SUB-1-RTT)';
  } else {
    bottleneckVerdict = 'SINGLE-FLIGHT CLEAN (QUIC -1 RTT)';
  }

  return {
    profileId: profile.profileId,
    displayName: profile.displayName,
    isQuantumSafe: profile.isQuantumSafe,
    clientInitialBytes: clientBytes,
    serverFlightBytes,
    tcpClientPackets,
    tcpServerPackets,
    quicClientPackets,
    quicServerPackets,
    exceedsTcpIw10,
    exceedsQuicAntiAmplification: exceedsAntiAmp,
    quicAntiAmplificationRatio: antiAmpRatio,
    tcpBaseRtts,
    quicBaseRtts,
    tcpMeanMs: tcpQ.meanMs,
    tcpP50Ms: tcpQ.p50Ms,
    tcpP95Ms: tcpQ.p95Ms,
    tcpP99Ms: tcpQ.p99Ms,
    quicMeanMs: quicQ.meanMs,
    quicP50Ms: quicQ.p50Ms,
    quicP95Ms: quicQ.p95Ms,
    quicP99Ms: quicQ.p99Ms,
    quicAdvantageP95Ms,
    bottleneckVerdict
  };
}

export function benchmarkQuicVsTcp(req: TransportBenchRequest = {}): TransportBenchResult {
  const rttMs = clamp(req.baseRttMs ?? 48, 10, 240);
  const lossPct = clamp(req.packetLossPct ?? 1.2, 0, 5);
  const certChainLength = clamp(Math.round(req.certChainLength ?? 2), 1, 4);
  const mtu = clamp(Math.round(req.mtuBytes ?? 1500), 1280, 1500);
  const quicAddressValidated = req.quicAddressValidated ?? false;
  const enableQuic0Rtt = req.enableQuic0Rtt ?? false;

  const tcpMss = Math.max(536, mtu - 40);
  const quicPayloadMss = Math.min(QUIC_INITIAL_DATAGRAM_BYTES, mtu - 48);

  const profiles = TRANSPORT_BENCH_PROFILES.map((p) =>
    evaluateTransportProfile(
      p,
      rttMs,
      lossPct,
      certChainLength,
      tcpMss,
      quicPayloadMss,
      quicAddressValidated,
      enableQuic0Rtt
    )
  );

  const heavyProfile = TRANSPORT_BENCH_PROFILES[2];
  const pqcLossCurve: TransportLossCurvePoint[] = LOSS_SWEEP_POINTS.map((sweepLoss) => {
    const pt = evaluateTransportProfile(
      heavyProfile,
      rttMs,
      sweepLoss,
      certChainLength,
      tcpMss,
      quicPayloadMss,
      quicAddressValidated,
      enableQuic0Rtt
    );
    return {
      packetLossPct: sweepLoss,
      tcpP50Ms: pt.tcpP50Ms,
      tcpP95Ms: pt.tcpP95Ms,
      tcpP99Ms: pt.tcpP99Ms,
      quicP50Ms: pt.quicP50Ms,
      quicP95Ms: pt.quicP95Ms,
      quicP99Ms: pt.quicP99Ms
    };
  });

  const hybrid = profiles[1];
  const heavy = profiles[2];

  let executiveRecommendation: string;
  if (heavy.exceedsQuicAntiAmplification) {
    executiveRecommendation = `QUIC 3x ANTI-AMPLIFICATION TRAP (${heavy.serverFlightBytes.toLocaleString()}B > 3,600B): ML-KEM-1024 + ML-DSA-65 triggers +${(heavy.quicBaseRtts - 1).toFixed(0)} RTT stall on unvalidated peers. Enable QUIC NEW_TOKEN address validation + RFC 8879 Brotli cert compression, or deploy Hybrid X25519+ML-KEM-768 (${hybrid.quicP95Ms.toFixed(1)}ms P95).`;
  } else if (enableQuic0Rtt) {
    const sign = hybrid.quicAdvantageP95Ms >= 0 ? '+' : '';
    executiveRecommendation = `QUIC 0-RTT + VALIDATED PEER OPTIMAL: Address validation lifts the 3,600B anti-amplification ceiling; Hybrid X25519+ML-KEM-768 achieves ${hybrid.quicP50Ms.toFixed(1)}ms P50 (${sign}${hybrid.quicAdvantageP95Ms.toFixed(1)}ms P95 delta vs TCP IW10).`;
  } else {
    executiveRecommendation = `VALIDATED QUIC 1-RTT ADVANTAGE: Eliminating TCP SYN/SYN-ACK saves ~${rttMs.toFixed(0)}ms baseline RTT; ML-KEM-1024 + ML-DSA-65 achieves ${heavy.quicP95Ms.toFixed(1)}ms P95 vs ${heavy.tcpP95Ms.toFixed(1)}ms on TCP IW10 at ${lossPct.toFixed(1)}% loss.`;
  }

  return {
    baseRttMs: roundTo(rttMs, 2),
    packetLossPct: roundTo(lossPct, 2),
    certChainLength,
    mtuBytes: mtu,
    tcpMssBytes: tcpMss,
    quicInitialDatagramBytes: QUIC_INITIAL_DATAGRAM_BYTES,
    quicAntiAmplificationBudgetBytes: QUIC_ANTI_AMPLIFICATION_BUDGET_BYTES,
    quicAddressValidated,
    enableQuic0Rtt,
    executiveRecommendation,
    profiles,
    pqcLossCurve
  };
}
