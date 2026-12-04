using PqcVault.Core.Engines;
using PqcVault.Core.Models;
using Xunit;

namespace PqcVault.Tests;

public sealed class HandshakeAndMoscaTests
{
    [Fact]
    public void Handshake_ClassicalBaseline_HasZeroOverheadAndNoFragmentation()
    {
        var result = HandshakeAnalyzer.Analyze(new HandshakeAnalysisRequest(
            SuiteId: "TLS13_X25519_ECDSA_P256",
            MtuBytes: 1500,
            CertChainLength: 2,
            NetworkRttMs: 20.0));

        Assert.False(result.IsQuantumSafe);
        Assert.Equal(0, result.WireOverheadVsClassicalBytes);
        Assert.Equal(1.0, result.WireOverheadRatio);
        Assert.Equal(272, result.ClientHelloBytes);
        Assert.Equal(1, result.ClientHelloPackets);
        Assert.Equal("NONE", result.FragmentationRisk);
        Assert.False(result.ExceedsServerInitCwnd);
    }

    [Fact]
    public void Handshake_HybridX25519MlKem768_FitsSingleMssOnIpv4_FragmentsOnIpv6OrVpn()
    {
        var ipv4Result = HandshakeAnalyzer.Analyze(new HandshakeAnalysisRequest(
            SuiteId: "TLS13_X25519MLKEM768_ECDSA",
            MtuBytes: 1500,
            IsIpv6: false));

        var ipv6Result = HandshakeAnalyzer.Analyze(new HandshakeAnalysisRequest(
            SuiteId: "TLS13_X25519MLKEM768_ECDSA",
            MtuBytes: 1500,
            IsIpv6: true));

        // 240 base + 1216 share = 1456B <= 1460B IPv4 MSS, but > 1440B IPv6 MSS
        Assert.Equal(1456, ipv4Result.ClientHelloBytes);
        Assert.False(ipv4Result.ExceedsClientHelloSingleMtu);
        Assert.Equal(1, ipv4Result.ClientHelloPackets);
        Assert.Equal("NONE", ipv4Result.FragmentationRisk);

        Assert.True(ipv6Result.ExceedsClientHelloSingleMtu);
        Assert.Equal(2, ipv6Result.ClientHelloPackets);
        Assert.Equal("MODERATE", ipv6Result.FragmentationRisk);
    }

    [Fact]
    public void Handshake_PureMlKem1024MlDsa87_DeepCertChain_TriggersInitCwndExtraRtt()
    {
        var result = HandshakeAnalyzer.Analyze(new HandshakeAnalysisRequest(
            SuiteId: "TLS13_MLKEM1024_MLDSA87",
            MtuBytes: 1500,
            CertChainLength: 3,
            NetworkRttMs: 30.0,
            InitCwndPackets: 10));

        Assert.True(result.IsQuantumSafe);
        Assert.True(result.ExceedsClientHelloSingleMtu);
        Assert.True(result.ExceedsServerInitCwnd);
        Assert.Equal("HIGH", result.FragmentationRisk);
        // 1 base RTT + 1 IW10 stall RTT = 60ms network latency
        Assert.Equal(60.0, result.NetworkLatencyMs);
        Assert.True(result.TotalHandshakeLatencyMs > 60.0);
    }

    [Fact]
    public void MoscaRisk_CriticalExposure_WhenXPlusYExceedsZByFiveYears()
    {
        var result = MoscaRiskEngine.Evaluate(new MoscaRiskRequest(
            DataShelfLifeYears: 12,
            MigrationDurationYears: 3,
            QuantumCrqcHorizonYears: 9,
            IsQuantumSafeSuite: false,
            BaseYear: 2026));

        Assert.True(result.HndlActiveNow);
        Assert.Equal(15.0, result.TotalProtectionHorizonYears);
        Assert.Equal(6.0, result.ExposureWindowYears);
        Assert.Equal("CRITICAL", result.RiskLevel);
        Assert.Equal(2026, result.RecommendedMigrationDeadlineYear);
        Assert.True(result.BreachProbabilityIndex >= 0.80);
    }

    [Fact]
    public void MoscaRisk_HighExposure_WhenPositiveDeficitUnderFiveYears()
    {
        var result = MoscaRiskEngine.Evaluate(new MoscaRiskRequest(
            DataShelfLifeYears: 7,
            MigrationDurationYears: 3,
            QuantumCrqcHorizonYears: 8,
            IsQuantumSafeSuite: false,
            BaseYear: 2026));

        Assert.True(result.HndlActiveNow);
        Assert.Equal(2.0, result.ExposureWindowYears);
        Assert.Equal("HIGH", result.RiskLevel);
        Assert.Equal(2027, result.RecommendedMigrationDeadlineYear);
    }

    [Fact]
    public void MoscaRisk_ElevatedAndModerateBands_RespectNegativeExposureBuffer()
    {
        var elevated = MoscaRiskEngine.Evaluate(new MoscaRiskRequest(5, 3, 9, false, 2026));
        var moderate = MoscaRiskEngine.Evaluate(new MoscaRiskRequest(3, 2, 10, false, 2026));

        Assert.False(elevated.HndlActiveNow);
        Assert.Equal(-1.0, elevated.ExposureWindowYears);
        Assert.Equal("ELEVATED", elevated.RiskLevel);

        Assert.False(moderate.HndlActiveNow);
        Assert.Equal(-5.0, moderate.ExposureWindowYears);
        Assert.Equal("MODERATE", moderate.RiskLevel);
    }

    [Fact]
    public void MoscaRisk_Mitigated_WhenQuantumSafeSuiteDeployed()
    {
        var result = MoscaRiskEngine.Evaluate(new MoscaRiskRequest(
            DataShelfLifeYears: 25,
            MigrationDurationYears: 4,
            QuantumCrqcHorizonYears: 8,
            IsQuantumSafeSuite: true));

        Assert.False(result.HndlActiveNow);
        Assert.Equal("MITIGATED", result.RiskLevel);
        Assert.Equal(0.04, result.BreachProbabilityIndex);
    }
}
