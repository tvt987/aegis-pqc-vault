namespace PqcVault.Core.Models;

public enum PqcPrimitiveKind
{
    Kem,
    DigitalSignature,
    ClassicalKeyExchange,
    ClassicalSignature
}

public sealed record AlgorithmParameterSet(
    string Id,
    string Standard,
    PqcPrimitiveKind Kind,
    int SecurityCategory,
    int PublicKeyBytes,
    int PrivateKeyBytes,
    int CiphertextOrSignatureBytes,
    int SharedSecretBytes,
    int ModuleRankK,
    int ModulusQ,
    bool IsQuantumSafe,
    double KeyGenOrSignMs,
    double EncapsOrVerifyMs,
    double DecapsMs);

public sealed record TlsSuiteProfile(
    string SuiteId,
    string DisplayName,
    string IanaCodePoint,
    string KeyExchangeAlgorithm,
    string SignatureAlgorithm,
    int ClientKeyShareBytes,
    int ServerKeyShareBytes,
    int SigPublicKeyBytes,
    int SigBytes,
    double KemCpuMs,
    double SigSignMs,
    double SigVerifyMs,
    bool IsHybrid,
    bool IsQuantumSafe,
    int NistSecurityCategory);

public sealed record HandshakeAnalysisRequest(
    string SuiteId,
    int MtuBytes = 1500,
    int CertChainLength = 2,
    double NetworkRttMs = 24.0,
    int InitCwndPackets = 10,
    bool IsIpv6 = false);

public sealed record HandshakeAnalysisResult(
    string SuiteId,
    string DisplayName,
    string IanaCodePoint,
    bool IsQuantumSafe,
    bool IsHybrid,
    int NistSecurityCategory,
    int MtuBytes,
    int MssBytes,
    int ClientHelloBytes,
    int ServerHelloBytes,
    int CertificateFlightBytes,
    int TotalHandshakeBytes,
    int WireOverheadVsClassicalBytes,
    double WireOverheadRatio,
    int ClientHelloPackets,
    int ServerFlightPackets,
    bool ExceedsClientHelloSingleMtu,
    bool ExceedsServerInitCwnd,
    string FragmentationRisk,
    double CryptoCpuMs,
    double NetworkLatencyMs,
    double TotalHandshakeLatencyMs,
    string Recommendation);

public sealed record MoscaRiskRequest(
    double DataShelfLifeYears,
    double MigrationDurationYears,
    double QuantumCrqcHorizonYears,
    bool IsQuantumSafeSuite = false,
    int BaseYear = 2026);

public sealed record MoscaRiskResult(
    double DataShelfLifeYears,
    double MigrationDurationYears,
    double QuantumCrqcHorizonYears,
    double TotalProtectionHorizonYears,
    double ExposureWindowYears,
    double UrgencyRatio,
    bool HndlActiveNow,
    string RiskLevel,
    double BreachProbabilityIndex,
    int RecommendedMigrationDeadlineYear,
    string AssessmentSummary);

public sealed record CbomAssetInput(
    string AssetId,
    string ServiceName,
    string Layer,
    string Algorithm,
    int KeySizeBits,
    double DataShelfLifeYears,
    int RequestsPerSecond,
    bool InternetExposed);

public sealed record CbomAssetFinding(
    string AssetId,
    string ServiceName,
    string Layer,
    string CurrentAlgorithm,
    bool IsQuantumSafe,
    int RiskScore,
    string Severity,
    string TargetFipsRemediation,
    int EstimatedEffortDays,
    string Rationale);

public sealed record CbomAuditRequest(
    IReadOnlyList<CbomAssetInput> Assets,
    double QuantumCrqcHorizonYears = 9.0);

public sealed record CbomAuditResult(
    int TotalAssets,
    int CriticalCount,
    int HighCount,
    int ModerateCount,
    int CompliantCount,
    double QuantumReadinessScore,
    int TotalMigrationEffortDays,
    bool Cnsa20Compliant,
    IReadOnlyList<CbomAssetFinding> Findings);

public sealed record EnvelopeSealRequest(
    string KeyId,
    string TenantId,
    string SuiteId,
    string Plaintext,
    string? ClassicalSharedSecretHex = null,
    string? PqcSharedSecretHex = null,
    string? SaltBase64 = null,
    string? NonceBase64 = null);

public sealed record EnvelopeSealResult(
    string KeyId,
    string TenantId,
    string SuiteId,
    string KdfAlgorithm,
    string AeadAlgorithm,
    string AssociatedData,
    string SaltBase64,
    string NonceBase64,
    string CiphertextBase64,
    string AuthTagBase64,
    string KeyCommitmentHmacHex,
    string PlaintextSha256Hex,
    string ClassicalSharedSecretHex,
    string PqcSharedSecretHex,
    DateTimeOffset SealedAtUtc);

public sealed record EnvelopeVerifyRequest(
    string KeyId,
    string TenantId,
    string SuiteId,
    string AssociatedData,
    string SaltBase64,
    string NonceBase64,
    string CiphertextBase64,
    string AuthTagBase64,
    string KeyCommitmentHmacHex,
    string ClassicalSharedSecretHex,
    string PqcSharedSecretHex);

public sealed record EnvelopeVerifyResult(
    bool Verified,
    string? RecoveredPlaintext,
    bool KeyCommitmentValid,
    string StatusMessage);

public sealed record CnsaComplianceRequest(
    int EvaluationYear = 2026,
    double SoftwareSigningCoveragePct = 45.0,
    double EdgeTlsPqcCoveragePct = 60.0,
    double NetworkingVpnPqcCoveragePct = 30.0,
    double OsKmsPqcCoveragePct = 40.0,
    double SymmetricAes256CoveragePct = 85.0);

public sealed record CnsaTrackAssessment(
    string TrackId,
    string TrackName,
    string TargetStandard,
    int PreferYear,
    int ExclusiveYear,
    double Weight,
    double CoveragePct,
    double RequiredPctAtYear,
    double GapPct,
    double AttainmentScore,
    string Status);

public sealed record CnsaComplianceResult(
    int EvaluationYear,
    double WeightedCoveragePct,
    double MilestoneReadinessScore,
    int BlockingTracksCount,
    int CompliantTracksCount,
    int NextMandatoryDeadlineYear,
    string CertificationGate,
    string ExecutiveSummary,
    IReadOnlyList<CnsaTrackAssessment> Tracks);

public sealed record KmsRotationRequest(
    long VaultedSecretsCount = 10_000_000,
    int HsmClusterNodes = 8,
    string TargetKekProfile = "HYBRID_X25519_MLKEM1024",
    int RewrapBatchSize = 1000,
    double MaxBackgroundCpuBudgetPct = 35.0,
    int DualWrapSoakHours = 24,
    bool SimulateCanaryFault = false);

public sealed record KmsRotationPhase(
    string PhaseId,
    string EpochLabel,
    string State,
    string ActiveReadEpochs,
    string WriteMode,
    double DurationHours,
    bool RollbackSafe);

public sealed record KmsRotationResult(
    long VaultedSecretsCount,
    int HsmClusterNodes,
    string TargetKekProfile,
    int RewrapBatchSize,
    double MaxBackgroundCpuBudgetPct,
    int DualWrapSoakHours,
    bool SimulateCanaryFault,
    double EffectiveThroughputSecretsPerSec,
    double ReencryptionDurationHours,
    double TotalCutoverHours,
    int DualWrapHeaderOverheadBytes,
    double TransientStorageOverheadGb,
    bool ZeroDowntimeGuaranteed,
    int InstantRollbackRtoSeconds,
    string RollbackState,
    string Recommendation,
    IReadOnlyList<KmsRotationPhase> Phases);

public sealed record TransportBenchRequest(
    double BaseRttMs = 48.0,
    double PacketLossPct = 1.2,
    int CertChainLength = 2,
    int MtuBytes = 1500,
    bool QuicAddressValidated = false,
    bool EnableQuic0Rtt = false);

public sealed record TransportLossCurvePoint(
    double PacketLossPct,
    double TcpP50Ms,
    double TcpP95Ms,
    double TcpP99Ms,
    double QuicP50Ms,
    double QuicP95Ms,
    double QuicP99Ms);

public sealed record TransportSuiteBenchResult(
    string ProfileId,
    string DisplayName,
    bool IsQuantumSafe,
    int ClientInitialBytes,
    int ServerFlightBytes,
    int TcpClientPackets,
    int TcpServerPackets,
    int QuicClientPackets,
    int QuicServerPackets,
    bool ExceedsTcpIw10,
    bool ExceedsQuicAntiAmplification,
    double QuicAntiAmplificationRatio,
    int TcpBaseRtts,
    double QuicBaseRtts,
    double TcpMeanMs,
    double TcpP50Ms,
    double TcpP95Ms,
    double TcpP99Ms,
    double QuicMeanMs,
    double QuicP50Ms,
    double QuicP95Ms,
    double QuicP99Ms,
    double QuicAdvantageP95Ms,
    string BottleneckVerdict);

public sealed record TransportBenchResult(
    double BaseRttMs,
    double PacketLossPct,
    int CertChainLength,
    int MtuBytes,
    int TcpMssBytes,
    int QuicInitialDatagramBytes,
    int QuicAntiAmplificationBudgetBytes,
    bool QuicAddressValidated,
    bool EnableQuic0Rtt,
    string ExecutiveRecommendation,
    IReadOnlyList<TransportSuiteBenchResult> Profiles,
    IReadOnlyList<TransportLossCurvePoint> PqcLossCurve);

public sealed record NttMultiplyRequest(
    IReadOnlyList<int> PolyA,
    IReadOnlyList<int> PolyB);

public sealed record NttMultiplyResult(
    int RingDimensionN,
    int ModulusQ,
    int PrimitiveRootZeta,
    IReadOnlyList<int> ProductCoefficients,
    IReadOnlyList<int> First16Coefficients,
    IReadOnlyList<int> NttProductFirst8,
    bool MatchesSchoolbookNegacyclic,
    long WeightedChecksumMod1e9Plus7);

public sealed record SecurityBitStrengthProfile(
    string AlgorithmId,
    string Standard,
    int NistCategory,
    int ClassicalBits,
    int QuantumCoreSvpOrGroverBits,
    int GroverSymmetricEquivalentBits,
    bool ShorBroken,
    int? ShorLogicalQubitsRequired,
    int LatticeDimensionN,
    int ModulusQ,
    string HardnessAssumption);

public sealed record KmsAuditLedgerEntry(
    int Sequence,
    string PhaseId,
    string EpochLabel,
    string State,
    string ActiveReadEpochs,
    string WriteMode,
    double DurationHours,
    bool RollbackSafe,
    string PrevHashHex,
    string EntryHashHex);

public sealed record KmsAuditLedgerResult(
    string TargetKekProfile,
    long VaultedSecretsCount,
    int HsmClusterNodes,
    bool SimulateCanaryFault,
    string GenesisHashHex,
    string RootHashHex,
    bool ChainValid,
    IReadOnlyList<KmsAuditLedgerEntry> Entries);

public sealed record KmsAuditVerifyResult(
    bool Valid,
    int? BrokenAtSequence,
    string ExpectedRootHashHex);
