using PqcVault.Core.Engines;
using PqcVault.Core.Models;
using Xunit;

namespace PqcVault.Tests;

public sealed class CnsaAndKmsRotationTests
{
    [Fact]
    public void CnsaCompliance_Full100PercentEstate_PassesCnsa20ReadyAcrossAllYears()
    {
        var result = CnsaComplianceEngine.Evaluate(new CnsaComplianceRequest(
            EvaluationYear: 2033,
            SoftwareSigningCoveragePct: 100,
            EdgeTlsPqcCoveragePct: 100,
            NetworkingVpnPqcCoveragePct: 100,
            OsKmsPqcCoveragePct: 100,
            SymmetricAes256CoveragePct: 100));

        Assert.Equal(2033, result.EvaluationYear);
        Assert.Equal(100.0, result.WeightedCoveragePct);
        Assert.Equal(100.0, result.MilestoneReadinessScore);
        Assert.Equal(0, result.BlockingTracksCount);
        Assert.Equal(5, result.CompliantTracksCount);
        Assert.Equal("CNSA_2_0_READY", result.CertificationGate);
        Assert.All(result.Tracks, t => Assert.Equal("COMPLIANT", t.Status));
    }

    [Fact]
    public void CnsaCompliance_ZeroCoverageIn2030_TriggersAuditBlocked()
    {
        var result = CnsaComplianceEngine.Evaluate(new CnsaComplianceRequest(
            EvaluationYear: 2030,
            SoftwareSigningCoveragePct: 0,
            EdgeTlsPqcCoveragePct: 0,
            NetworkingVpnPqcCoveragePct: 0,
            OsKmsPqcCoveragePct: 0,
            SymmetricAes256CoveragePct: 0));

        Assert.Equal(0.0, result.WeightedCoveragePct);
        Assert.Equal(0.0, result.MilestoneReadinessScore);
        Assert.Equal(5, result.BlockingTracksCount);
        Assert.Equal("AUDIT_BLOCKED", result.CertificationGate);
        Assert.Equal(2030, result.NextMandatoryDeadlineYear);
    }

    [Fact]
    public void CnsaCompliance_2026BaselineRamp_TightensMonotonicallyBy2033()
    {
        var req2026 = new CnsaComplianceRequest(2026, 55, 65, 45, 35, 85);
        var req2030 = req2026 with { EvaluationYear = 2030 };
        var req2033 = req2026 with { EvaluationYear = 2033 };

        var res2026 = CnsaComplianceEngine.Evaluate(req2026);
        var res2030 = CnsaComplianceEngine.Evaluate(req2030);
        var res2033 = CnsaComplianceEngine.Evaluate(req2033);

        Assert.True(res2026.MilestoneReadinessScore > res2030.MilestoneReadinessScore);
        Assert.True(res2030.MilestoneReadinessScore > res2033.MilestoneReadinessScore);
        Assert.Equal(res2026.WeightedCoveragePct, res2033.WeightedCoveragePct);
    }

    [Fact]
    public void CnsaCompliance_ClampsOutOfRangeYearsAndPercentages()
    {
        var result = CnsaComplianceEngine.Evaluate(new CnsaComplianceRequest(
            EvaluationYear: 2045,
            SoftwareSigningCoveragePct: 150,
            EdgeTlsPqcCoveragePct: -20,
            NetworkingVpnPqcCoveragePct: 50,
            OsKmsPqcCoveragePct: 50,
            SymmetricAes256CoveragePct: 50));

        Assert.Equal(2035, result.EvaluationYear);
        Assert.Equal(100.0, result.Tracks[0].CoveragePct);
        Assert.Equal(0.0, result.Tracks[1].CoveragePct);
    }

    [Fact]
    public void CnsaCompliance_TrackWeightsSumToUnityAndNextDeadlineTracksIncomplete2030Tracks()
    {
        var result = CnsaComplianceEngine.Evaluate(new CnsaComplianceRequest(
            EvaluationYear: 2027,
            SoftwareSigningCoveragePct: 100,
            EdgeTlsPqcCoveragePct: 80,
            NetworkingVpnPqcCoveragePct: 100,
            OsKmsPqcCoveragePct: 70,
            SymmetricAes256CoveragePct: 90));

        var weightSum = result.Tracks.Sum(t => t.Weight);
        Assert.Equal(1.0, weightSum, precision: 6);
        // Both 2030 exclusive tracks (SW signing & VPN) are 100%, so next deadline shifts to 2033
        Assert.Equal(2033, result.NextMandatoryDeadlineYear);
    }

    [Fact]
    public void CnsaCompliance_TransitionOnTrackGate_WhenZeroBlockingAndScoreBetween70And90()
    {
        var result = CnsaComplianceEngine.Evaluate(new CnsaComplianceRequest(
            EvaluationYear: 2030,
            SoftwareSigningCoveragePct: 80,
            EdgeTlsPqcCoveragePct: 62,
            NetworkingVpnPqcCoveragePct: 80,
            OsKmsPqcCoveragePct: 56,
            SymmetricAes256CoveragePct: 62));

        Assert.Equal(0, result.BlockingTracksCount);
        Assert.InRange(result.MilestoneReadinessScore, 70.0, 89.9);
        Assert.Equal("TRANSITION_ON_TRACK", result.CertificationGate);
    }

    [Fact]
    public void CnsaCompliance_RemediationRequiredGate_WhenOneOrTwoTracksNonCompliant()
    {
        var result = CnsaComplianceEngine.Evaluate(new CnsaComplianceRequest(
            EvaluationYear: 2030,
            SoftwareSigningCoveragePct: 40,
            EdgeTlsPqcCoveragePct: 85,
            NetworkingVpnPqcCoveragePct: 50,
            OsKmsPqcCoveragePct: 75,
            SymmetricAes256CoveragePct: 90));

        Assert.Equal(2, result.BlockingTracksCount);
        Assert.Equal("REMEDIATION_REQUIRED", result.CertificationGate);
    }

    [Fact]
    public void KmsRotation_Nominal10MSecrets_CompletesAllFiveDualWrapPhasesZeroDowntime()
    {
        var result = KmsRotationEngine.Simulate(new KmsRotationRequest(
            VaultedSecretsCount: 10_000_000,
            HsmClusterNodes: 8,
            TargetKekProfile: "HYBRID_X25519_MLKEM1024",
            RewrapBatchSize: 1000,
            MaxBackgroundCpuBudgetPct: 35,
            DualWrapSoakHours: 24,
            SimulateCanaryFault: false));

        Assert.True(result.ZeroDowntimeGuaranteed);
        Assert.Equal("DUAL_WRAP_ACTIVE_CUTOVER_SAFE", result.RollbackState);
        Assert.Equal(5, result.Phases.Count);
        Assert.Equal("COMPLETED", result.Phases[2].State);
        Assert.Equal("SHREDDED_FIPS_140_3", result.Phases[4].State);
        Assert.Equal(1856, result.DualWrapHeaderOverheadBytes);
        Assert.Equal(18.56, result.TransientStorageOverheadGb);
        Assert.True(result.EffectiveThroughputSecretsPerSec > 20_000);
        Assert.Equal(Math.Round(result.ReencryptionDurationHours + 24.0, 2), result.TotalCutoverHours);
    }

    [Fact]
    public void KmsRotation_CanaryFaultInjection_HaltsSweepAndPreservesEpochNZeroLoss()
    {
        var result = KmsRotationEngine.Simulate(new KmsRotationRequest(
            VaultedSecretsCount: 50_000_000,
            HsmClusterNodes: 16,
            TargetKekProfile: "PURE_MLKEM1024_CNSA",
            SimulateCanaryFault: true));

        Assert.True(result.ZeroDowntimeGuaranteed);
        Assert.Equal("CANARY_FAULT_ROLLED_BACK_ZERO_LOSS", result.RollbackState);
        Assert.Equal(4, result.InstantRollbackRtoSeconds);
        Assert.Equal("FAULT_ABORTED_SAFE", result.Phases[1].State);
        Assert.Equal("HALTED_BY_CIRCUIT_BREAKER", result.Phases[2].State);
        Assert.Equal("PROTECTED_EPOCH_N_RETAINED", result.Phases[4].State);
        Assert.All(result.Phases, p => Assert.True(p.RollbackSafe));
    }

    [Fact]
    public void KmsRotation_ThroughputScalesLinearlyWithHsmClusterNodes()
    {
        var small = KmsRotationEngine.Simulate(new KmsRotationRequest(
            VaultedSecretsCount: 20_000_000,
            HsmClusterNodes: 4,
            TargetKekProfile: "HYBRID_X25519_MLKEM768",
            MaxBackgroundCpuBudgetPct: 40));

        var large = KmsRotationEngine.Simulate(new KmsRotationRequest(
            VaultedSecretsCount: 20_000_000,
            HsmClusterNodes: 16,
            TargetKekProfile: "HYBRID_X25519_MLKEM768",
            MaxBackgroundCpuBudgetPct: 40));

        Assert.True(large.EffectiveThroughputSecretsPerSec > small.EffectiveThroughputSecretsPerSec * 3.9);
        Assert.True(large.ReencryptionDurationHours < small.ReencryptionDurationHours);
    }

    [Fact]
    public void KmsRotation_MlKem768HasLowerStorageOverheadThanMlKem1024()
    {
        var kem768 = KmsRotationEngine.Simulate(new KmsRotationRequest(
            VaultedSecretsCount: 100_000_000,
            TargetKekProfile: "HYBRID_X25519_MLKEM768"));

        var kem1024 = KmsRotationEngine.Simulate(new KmsRotationRequest(
            VaultedSecretsCount: 100_000_000,
            TargetKekProfile: "HYBRID_X25519_MLKEM1024"));

        Assert.True(kem768.TransientStorageOverheadGb < kem1024.TransientStorageOverheadGb);
        Assert.True(kem768.EffectiveThroughputSecretsPerSec > kem1024.EffectiveThroughputSecretsPerSec);
    }

    [Fact]
    public void KmsRotation_UnknownProfile_ThrowsArgumentException()
    {
        Assert.Throws<ArgumentException>(() => KmsRotationEngine.Simulate(new KmsRotationRequest(
            TargetKekProfile: "RSA1024_OBSOLETE")));
    }

    [Fact]
    public void KmsRotation_ClampsExtremeSecretsNodesAndCpuBounds()
    {
        var result = KmsRotationEngine.Simulate(new KmsRotationRequest(
            VaultedSecretsCount: 999_999_999_999,
            HsmClusterNodes: 500,
            TargetKekProfile: "HYBRID_X25519_MLKEM1024",
            RewrapBatchSize: 500_000,
            MaxBackgroundCpuBudgetPct: 99,
            DualWrapSoakHours: 500));

        Assert.Equal(100_000_000L, result.VaultedSecretsCount);
        Assert.Equal(64, result.HsmClusterNodes);
        Assert.Equal(10_000, result.RewrapBatchSize);
        Assert.Equal(80.0, result.MaxBackgroundCpuBudgetPct);
        Assert.Equal(168, result.DualWrapSoakHours);
    }
}
