using PqcVault.Core.Engines;
using PqcVault.Core.Models;
using Xunit;

namespace PqcVault.Tests;

public sealed class CbomAuditTests
{
    [Fact]
    public void CbomAudit_EmptyInventory_ReturnsPerfectReadiness()
    {
        var result = CbomAuditEngine.Audit(new CbomAuditRequest(Array.Empty<CbomAssetInput>()));

        Assert.Equal(0, result.TotalAssets);
        Assert.Equal(100.0, result.QuantumReadinessScore);
        Assert.True(result.Cnsa20Compliant);
        Assert.Equal(0, result.TotalMigrationEffortDays);
    }

    [Fact]
    public void CbomAudit_FlagsLegacyAndQuantumVulnerablePrimitives_WithAccurateSorting()
    {
        var assets = new[]
        {
            new CbomAssetInput("A-01", "Legacy Payment Gateway", "Edge TLS", "RSA-2048", 2048, 12, 4200, true),
            new CbomAssetInput("A-02", "Archive Signer", "Code Signing", "SHA-1", 160, 15, 20, false),
            new CbomAssetInput("A-03", "Settlement Batch", "Database TDE", "3DES", 168, 10, 150, false),
            new CbomAssetInput("A-04", "OAuth Token Issuer", "JWT / OAuth", "ECDSA-P256", 256, 5, 3500, true),
            new CbomAssetInput("A-05", "Zero-Trust Ingress", "Edge TLS", "X25519MLKEM768", 768, 15, 8000, true)
        };

        var result = CbomAuditEngine.Audit(new CbomAuditRequest(assets, QuantumCrqcHorizonYears: 9.0));

        Assert.Equal(5, result.TotalAssets);
        Assert.False(result.Cnsa20Compliant);
        Assert.Equal(1, result.CompliantCount);
        Assert.True(result.CriticalCount >= 3);
        Assert.True(result.TotalMigrationEffortDays > 0);
        Assert.True(result.Findings[0].RiskScore >= result.Findings[^1].RiskScore);

        var oauthFinding = result.Findings.Single(f => f.AssetId == "A-04");
        Assert.Contains("ML-DSA-65", oauthFinding.TargetFipsRemediation);

        var ingressFinding = result.Findings.Single(f => f.AssetId == "A-05");
        Assert.True(ingressFinding.IsQuantumSafe);
        Assert.Equal("COMPLIANT", ingressFinding.Severity);
    }

    [Fact]
    public void CbomAudit_FullyQuantumSafeEstate_PassesCnsa20Compliance()
    {
        var assets = new[]
        {
            new CbomAssetInput("Q-01", "Core Vault KMS", "KMS / Envelope", "ML-KEM-1024", 1024, 25, 1200, false),
            new CbomAssetInput("Q-02", "Artifact Signer", "Code Signing", "ML-DSA-87", 87, 20, 40, false),
            new CbomAssetInput("Q-03", "Ledger Encryption", "Database TDE", "AES-256-GCM", 256, 20, 9000, false)
        };

        var result = CbomAuditEngine.Audit(new CbomAuditRequest(assets));

        Assert.True(result.Cnsa20Compliant);
        Assert.Equal(3, result.CompliantCount);
        Assert.Equal(0, result.CriticalCount);
        Assert.Equal(0, result.TotalMigrationEffortDays);
        Assert.True(result.QuantumReadinessScore >= 90.0);
    }

    [Fact]
    public void CbomAudit_HighAssuranceKmsAsset_RecommendsMlKem1024Envelope()
    {
        var assets = new[]
        {
            new CbomAssetInput("K-01", "Treasury Master Wrap", "KMS / Envelope", "RSA-2048", 2048, 20, 200, false)
        };

        var result = CbomAuditEngine.Audit(new CbomAuditRequest(assets));
        var finding = Assert.Single(result.Findings);

        Assert.Contains("ML-KEM-1024", finding.TargetFipsRemediation);
        Assert.Equal("CRITICAL", finding.Severity);
    }
}
