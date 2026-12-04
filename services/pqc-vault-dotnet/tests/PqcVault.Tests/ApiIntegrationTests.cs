using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using PqcVault.Core.Models;
using Xunit;

namespace PqcVault.Tests;

public sealed class ApiIntegrationTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly HttpClient _client;

    public ApiIntegrationTests(WebApplicationFactory<Program> factory)
    {
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task HealthEndpoint_ReturnsHealthyStatus()
    {
        var response = await _client.GetAsync("/health");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadAsStringAsync();
        Assert.Contains("aegis-pqc-vault-api", body);
        Assert.Contains("NIST FIPS 203", body);
    }

    [Fact]
    public async Task HandshakeEndpoint_ReturnsExactHybridTelemetry()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/pqc/handshake", new HandshakeAnalysisRequest(
            SuiteId: "TLS13_X25519MLKEM768_MLDSA65",
            MtuBytes: 1500,
            CertChainLength: 2,
            NetworkRttMs: 22.0));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var result = await response.Content.ReadFromJsonAsync<HandshakeAnalysisResult>();
        Assert.NotNull(result);
        Assert.True(result.IsQuantumSafe);
        Assert.Equal(1456, result.ClientHelloBytes);
        Assert.True(result.TotalHandshakeBytes > 10000);
    }

    [Fact]
    public async Task MoscaRiskEndpoint_EvaluatesHndlWindow()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/pqc/mosca-risk", new MoscaRiskRequest(
            DataShelfLifeYears: 15,
            MigrationDurationYears: 3,
            QuantumCrqcHorizonYears: 10,
            IsQuantumSafeSuite: false));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var result = await response.Content.ReadFromJsonAsync<MoscaRiskResult>();
        Assert.NotNull(result);
        Assert.True(result.HndlActiveNow);
        Assert.Equal("CRITICAL", result.RiskLevel);
    }

    [Fact]
    public async Task CbomAuditEndpoint_ScoresMixedEnterpriseInventory()
    {
        var req = new CbomAuditRequest(new[]
        {
            new CbomAssetInput("S-1", "API Edge", "Edge TLS", "RSA-2048", 2048, 12, 3000, true),
            new CbomAssetInput("S-2", "PQC Vault", "KMS / Envelope", "ML-KEM-768", 768, 15, 500, false)
        });

        var response = await _client.PostAsJsonAsync("/api/v1/pqc/cbom-audit", req);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var result = await response.Content.ReadFromJsonAsync<CbomAuditResult>();
        Assert.NotNull(result);
        Assert.Equal(2, result.TotalAssets);
        Assert.Equal(1, result.CompliantCount);
        Assert.False(result.Cnsa20Compliant);
    }

    [Fact]
    public async Task EnvelopeSealAndVerifyEndpoints_ExecuteFullAeadLifecycle()
    {
        var sealResp = await _client.PostAsJsonAsync("/api/v1/pqc/envelope-seal", new EnvelopeSealRequest(
            KeyId: "vault-key-2026",
            TenantId: "clearinghouse-eu",
            SuiteId: "X25519MLKEM768",
            Plaintext: "AEGIS-PQC-INTEGRATION-PAYLOAD"));

        Assert.Equal(HttpStatusCode.OK, sealResp.StatusCode);
        var sealedEnv = await sealResp.Content.ReadFromJsonAsync<EnvelopeSealResult>();
        Assert.NotNull(sealedEnv);

        var verifyResp = await _client.PostAsJsonAsync("/api/v1/pqc/envelope-verify", new EnvelopeVerifyRequest(
            sealedEnv.KeyId,
            sealedEnv.TenantId,
            sealedEnv.SuiteId,
            sealedEnv.AssociatedData,
            sealedEnv.SaltBase64,
            sealedEnv.NonceBase64,
            sealedEnv.CiphertextBase64,
            sealedEnv.AuthTagBase64,
            sealedEnv.KeyCommitmentHmacHex,
            sealedEnv.ClassicalSharedSecretHex,
            sealedEnv.PqcSharedSecretHex));

        Assert.Equal(HttpStatusCode.OK, verifyResp.StatusCode);
        var verified = await verifyResp.Content.ReadFromJsonAsync<EnvelopeVerifyResult>();
        Assert.NotNull(verified);
        Assert.True(verified.Verified);
        Assert.Equal("AEGIS-PQC-INTEGRATION-PAYLOAD", verified.RecoveredPlaintext);
    }

    [Fact]
    public async Task CatalogEndpoint_ReturnsAllNistPrimitivesAndTlsSuites()
    {
        var response = await _client.GetAsync("/api/v1/pqc/catalog");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadAsStringAsync();
        Assert.Contains("ML-KEM-1024", body);
        Assert.Contains("ML-DSA-87", body);
        Assert.Contains("TLS13_X25519MLKEM768_ECDSA", body);
    }

    [Fact]
    public async Task CnsaComplianceEndpoint_EvaluatesFiveTracksAndGate()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/pqc/cnsa-compliance", new CnsaComplianceRequest(
            EvaluationYear: 2028,
            SoftwareSigningCoveragePct: 90,
            EdgeTlsPqcCoveragePct: 85,
            NetworkingVpnPqcCoveragePct: 80,
            OsKmsPqcCoveragePct: 75,
            SymmetricAes256CoveragePct: 95));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var result = await response.Content.ReadFromJsonAsync<CnsaComplianceResult>();
        Assert.NotNull(result);
        Assert.Equal(2028, result.EvaluationYear);
        Assert.Equal(5, result.Tracks.Count);
        Assert.Equal("CNSA_2_0_READY", result.CertificationGate);
    }

    [Fact]
    public async Task KmsRotationEndpoint_SimulatesDualWrapAndCanaryRollback()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/pqc/kms-rotation", new KmsRotationRequest(
            VaultedSecretsCount: 25_000_000,
            HsmClusterNodes: 12,
            TargetKekProfile: "HYBRID_X25519_MLKEM1024",
            SimulateCanaryFault: true));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var result = await response.Content.ReadFromJsonAsync<KmsRotationResult>();
        Assert.NotNull(result);
        Assert.True(result.ZeroDowntimeGuaranteed);
        Assert.Equal("CANARY_FAULT_ROLLED_BACK_ZERO_LOSS", result.RollbackState);
        Assert.Equal(5, result.Phases.Count);
    }

    [Fact]
    public async Task KmsRotationEndpoint_UnknownProfile_ReturnsBadRequest()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/pqc/kms-rotation", new KmsRotationRequest(
            TargetKekProfile: "INVALID_KEK_PROFILE"));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task TransportBenchEndpoint_ReturnsQuicAntiAmplificationAndLossCurve()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/pqc/transport-bench", new TransportBenchRequest(
            BaseRttMs: 52.0,
            PacketLossPct: 1.5,
            CertChainLength: 2,
            MtuBytes: 1500,
            QuicAddressValidated: false,
            EnableQuic0Rtt: false));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var result = await response.Content.ReadFromJsonAsync<TransportBenchResult>();
        Assert.NotNull(result);
        Assert.Equal(3600, result.QuicAntiAmplificationBudgetBytes);
        Assert.Equal(3, result.Profiles.Count);
        Assert.Equal(7, result.PqcLossCurve.Count);
        Assert.True(result.Profiles[2].ExceedsQuicAntiAmplification);
    }

    [Fact]
    public async Task TransportBenchEndpoint_ValidatedQuic0Rtt_ReturnsImprovedHybridP50()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/pqc/transport-bench", new TransportBenchRequest(
            BaseRttMs: 64.0,
            PacketLossPct: 0.0,
            CertChainLength: 2,
            QuicAddressValidated: true,
            EnableQuic0Rtt: true));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var result = await response.Content.ReadFromJsonAsync<TransportBenchResult>();
        Assert.NotNull(result);
        Assert.False(result.Profiles[2].ExceedsQuicAntiAmplification);
        Assert.Equal(0.5, result.Profiles[1].QuicBaseRtts);
    }

    [Fact]
    public async Task HandshakeEndpoint_UnknownSuite_ReturnsBadRequest()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/pqc/handshake", new HandshakeAnalysisRequest(
            SuiteId: "NON_EXISTENT_TLS_SUITE"));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }
}
