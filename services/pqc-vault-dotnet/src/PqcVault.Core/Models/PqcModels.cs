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
    string? PqcSharedSecretHex = null);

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
