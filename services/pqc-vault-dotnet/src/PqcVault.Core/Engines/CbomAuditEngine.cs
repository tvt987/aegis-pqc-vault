using PqcVault.Core.Models;

namespace PqcVault.Core.Engines;

/// <summary>
/// Enterprise Cryptographic Bill of Materials (CBOM) risk scorer and NIST FIPS 203/204 remediation planner.
/// </summary>
public static class CbomAuditEngine
{
    public static CbomAuditResult Audit(CbomAuditRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        if (request.Assets.Count == 0)
        {
            return new CbomAuditResult(
                TotalAssets: 0,
                CriticalCount: 0,
                HighCount: 0,
                ModerateCount: 0,
                CompliantCount: 0,
                QuantumReadinessScore: 100.0,
                TotalMigrationEffortDays: 0,
                Cnsa20Compliant: true,
                Findings: Array.Empty<CbomAssetFinding>());
        }

        var findings = new List<CbomAssetFinding>(request.Assets.Count);

        foreach (var asset in request.Assets)
        {
            findings.Add(ScoreAsset(asset, request.QuantumCrqcHorizonYears));
        }

        var criticalCount = findings.Count(f => f.Severity == "CRITICAL");
        var highCount = findings.Count(f => f.Severity == "HIGH");
        var moderateCount = findings.Count(f => f.Severity == "MODERATE");
        var compliantCount = findings.Count(f => f.Severity == "COMPLIANT");

        var avgRisk = findings.Average(f => f.RiskScore);
        var readiness = Math.Round(Math.Clamp(100.0 - avgRisk, 0.0, 100.0), 1);
        var totalEffortDays = findings.Sum(f => f.EstimatedEffortDays);
        var cnsaCompliant = findings.All(f => f.IsQuantumSafe);

        var orderedFindings = findings
            .OrderByDescending(f => f.RiskScore)
            .ThenBy(f => f.AssetId, StringComparer.Ordinal)
            .ToList();

        return new CbomAuditResult(
            TotalAssets: findings.Count,
            CriticalCount: criticalCount,
            HighCount: highCount,
            ModerateCount: moderateCount,
            CompliantCount: compliantCount,
            QuantumReadinessScore: readiness,
            TotalMigrationEffortDays: totalEffortDays,
            Cnsa20Compliant: cnsaCompliant,
            Findings: orderedFindings);
    }

    private static CbomAssetFinding ScoreAsset(CbomAssetInput asset, double crqcHorizonYears)
    {
        var normalized = asset.Algorithm.Trim().ToUpperInvariant();

        var (baseRisk, isQuantumSafe, targetRemediation, baseEffortDays, rationale) = normalized switch
        {
            "SHA-1" or "SHA1" => (
                96,
                false,
                "SHA-256 / SHA-3-256 (FIPS 180-4 / FIPS 202)",
                5,
                "Classically broken collision resistance (SHAttered); immediate compliance violation."),
            "3DES" or "TDES" or "DES" => (
                95,
                false,
                "AES-256-GCM (NIST SP 800-38D)",
                8,
                "Deprecated 64-bit block cipher vulnerable to Sweet32 and Grover's algorithm."),
            "RSA-2048" => (
                82,
                false,
                SelectAsymmetricTarget(asset.Layer, highAssurance: asset.DataShelfLifeYears >= 15),
                12,
                "Integer factorization broken in polynomial time by Shor's algorithm on CRQC; active HNDL target."),
            "RSA-4096" => (
                76,
                false,
                SelectAsymmetricTarget(asset.Layer, highAssurance: true),
                12,
                "Shor's algorithm breaks RSA regardless of modulus length; migrate to lattice KEM/DSA."),
            "ECDSA-P256" or "ECDSA-P384" => (
                74,
                false,
                SelectAsymmetricTarget(asset.Layer, highAssurance: asset.DataShelfLifeYears >= 15),
                9,
                "Elliptic-curve discrete logarithm solved by Shor's algorithm; transition signatures to ML-DSA."),
            "X25519" or "ECDHE-P256" => (
                74,
                false,
                "Hybrid X25519MLKEM768 (NIST FIPS 203 / 0x11EC)",
                7,
                "Classical ephemeral ECDHE offers zero protection against Harvest-Now-Decrypt-Later collection."),
            "AES-128-CBC" or "AES-128-GCM" => (
                48,
                false,
                "AES-256-GCM (CNSA 2.0 128-bit Post-Grover)",
                6,
                "Grover's quadratic speedup reduces AES-128 effective strength to 64 bits; upgrade to 256-bit AEAD."),
            "AES-256-GCM" or "CHACHA20-POLY1305" => (
                10,
                true,
                "Retain AES-256-GCM + Enforce HKDF-SHA256 PQC Key Wrapping",
                0,
                "Provides 128-bit post-quantum symmetric security under Grover's bound; compliant with CNSA 2.0."),
            "X25519MLKEM768" => (
                8,
                true,
                "Compliant (Monitor IETF Finalize + Add ML-DSA-65 Certs)",
                0,
                "Hybrid classical + NIST FIPS 203 Category 3 key encapsulation active."),
            "ML-KEM-768" or "ML-DSA-65" => (
                6,
                true,
                "Compliant (NIST FIPS 203/204 Category 3)",
                0,
                "Post-quantum lattice primitive verified compliant with NIST FIPS 203/204."),
            "ML-KEM-1024" or "ML-DSA-87" => (
                4,
                true,
                "Compliant (CNSA 2.0 Category 5 Vault Profile)",
                0,
                "Highest NIST Category 5 lattice security level active."),
            _ => (
                65,
                false,
                "Audit & Migrate to NIST FIPS 203 ML-KEM-768 / FIPS 204 ML-DSA-65",
                10,
                $"Unclassified cryptographic primitive '{asset.Algorithm}' requires crypto-agility review.")
        };

        var risk = baseRisk;
        var effort = baseEffortDays;

        if (!isQuantumSafe)
        {
            if (asset.InternetExposed)
            {
                risk += 10;
                effort += 2;
            }

            if (asset.DataShelfLifeYears >= crqcHorizonYears)
            {
                risk += 8;
            }

            if (asset.RequestsPerSecond >= 1000)
            {
                risk += 5;
                effort += 3;
            }
        }

        risk = Math.Clamp(risk, 0, 100);

        var severity = isQuantumSafe
            ? "COMPLIANT"
            : risk >= 85
                ? "CRITICAL"
                : risk >= 65
                    ? "HIGH"
                    : "MODERATE";

        return new CbomAssetFinding(
            AssetId: asset.AssetId,
            ServiceName: asset.ServiceName,
            Layer: asset.Layer,
            CurrentAlgorithm: asset.Algorithm,
            IsQuantumSafe: isQuantumSafe,
            RiskScore: risk,
            Severity: severity,
            TargetFipsRemediation: targetRemediation,
            EstimatedEffortDays: effort,
            Rationale: rationale);
    }

    private static string SelectAsymmetricTarget(string layer, bool highAssurance)
    {
        var l = layer.Trim().ToUpperInvariant();
        if (l.Contains("SIGN") || l.Contains("JWT") || l.Contains("OAUTH") || l.Contains("PKI"))
        {
            return highAssurance
                ? "ML-DSA-87 (NIST FIPS 204 Cat 5)"
                : "ML-DSA-65 (NIST FIPS 204 Cat 3)";
        }

        if (l.Contains("KMS") || l.Contains("ENVELOPE") || l.Contains("VAULT"))
        {
            return highAssurance
                ? "ML-KEM-1024 + AES-256-GCM Hybrid Envelope"
                : "ML-KEM-768 + AES-256-GCM Hybrid Envelope";
        }

        return highAssurance
            ? "X25519MLKEM1024 + ML-DSA-87 (CNSA 2.0 TLS 1.3)"
            : "X25519MLKEM768 + ML-DSA-65 (NIST FIPS 203/204 TLS 1.3)";
    }
}
