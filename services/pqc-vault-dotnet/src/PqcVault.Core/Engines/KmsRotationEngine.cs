using PqcVault.Core.Models;

namespace PqcVault.Core.Engines;

/// <summary>
/// Multi-epoch dual-wrap KMS zero-downtime key rotation simulator for 100K-100M vaulted secrets.
/// Models FIPS 203 ML-KEM KEK re-wrapping throughput, transient storage overhead, and circuit-breaker rollback.
/// </summary>
public static class KmsRotationEngine
{
    public static KmsRotationResult Simulate(KmsRotationRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        var secrets = Math.Clamp(request.VaultedSecretsCount, 100_000L, 100_000_000L);
        var nodes = Math.Clamp(request.HsmClusterNodes, 1, 64);
        var batchSize = Math.Clamp(request.RewrapBatchSize, 100, 10_000);
        var cpuBudget = Math.Clamp(request.MaxBackgroundCpuBudgetPct, 10.0, 80.0);
        var soakHours = Math.Clamp(request.DualWrapSoakHours, 1, 168);

        var normalizedProfile = string.IsNullOrWhiteSpace(request.TargetKekProfile)
            ? "HYBRID_X25519_MLKEM1024"
            : request.TargetKekProfile.Trim().ToUpperInvariant();

        var (baseOpsPerNode, overheadBytes) = normalizedProfile switch
        {
            "HYBRID_X25519_MLKEM768" => (11_500.0, 1_376),
            "HYBRID_X25519_MLKEM1024" => (8_800.0, 1_856),
            "PURE_MLKEM1024_CNSA" => (9_400.0, 1_824),
            _ => throw new ArgumentException(
                $"Unknown KMS KEK profile '{request.TargetKekProfile}'. Supported profiles: HYBRID_X25519_MLKEM768, HYBRID_X25519_MLKEM1024, PURE_MLKEM1024_CNSA.",
                nameof(request))
        };

        var batchFactor = Math.Min(1.18, 0.85 + Math.Log10(batchSize) * 0.09);
        var effectiveThroughput = Math.Round(baseOpsPerNode * nodes * (cpuBudget / 100.0) * batchFactor, 1);
        var reencryptionHours = Math.Round(secrets / (effectiveThroughput * 3600.0), 2);
        var totalCutoverHours = Math.Round(reencryptionHours + soakHours, 2);
        var storageGb = Math.Round((secrets * (double)overheadBytes) / 1_000_000_000.0, 2);

        var canaryDuration = Math.Round(Math.Max(0.25, reencryptionHours * 0.05), 2);
        var fault = request.SimulateCanaryFault;

        var phases = new List<KmsRotationPhase>
        {
            new(
                PhaseId: "P1",
                EpochLabel: "Epoch N (Classical Baseline)",
                State: "ACTIVE_ORIGIN",
                ActiveReadEpochs: "N",
                WriteMode: "SINGLE_WRAP_N",
                DurationHours: 0.0,
                RollbackSafe: true),
            new(
                PhaseId: "P2",
                EpochLabel: "Epoch N -> N+1 Canary (1% Dual-Wrap)",
                State: fault ? "FAULT_ABORTED_SAFE" : "VERIFIED",
                ActiveReadEpochs: "N, N+1",
                WriteMode: "DUAL_WRAP_N_AND_N1",
                DurationHours: canaryDuration,
                RollbackSafe: true),
            new(
                PhaseId: "P3",
                EpochLabel: "Epoch N+1 Backfill Sweep (100% Secrets)",
                State: fault ? "HALTED_BY_CIRCUIT_BREAKER" : "COMPLETED",
                ActiveReadEpochs: "N, N+1",
                WriteMode: "DUAL_WRAP_N_AND_N1",
                DurationHours: fault ? 0.0 : reencryptionHours,
                RollbackSafe: true),
            new(
                PhaseId: "P4",
                EpochLabel: "Dual-Wrap Soak & DR Read Verification",
                State: fault ? "SKIPPED_ROLLBACK_ACTIVE" : "SOAK_PASSED",
                ActiveReadEpochs: "N+1 (Fallback N)",
                WriteMode: "DUAL_WRAP_N_AND_N1",
                DurationHours: fault ? 0.0 : soakHours,
                RollbackSafe: true),
            new(
                PhaseId: "P5",
                EpochLabel: "Epoch N Retirement & FIPS 140-3 Zeroization",
                State: fault ? "PROTECTED_EPOCH_N_RETAINED" : "SHREDDED_FIPS_140_3",
                ActiveReadEpochs: fault ? "N ONLY" : "N+1 ONLY",
                WriteMode: fault ? "SINGLE_WRAP_N" : "SINGLE_WRAP_N1_PQC",
                DurationHours: fault ? 0.0 : 0.5,
                RollbackSafe: fault)
        };

        var rtoSeconds = fault ? 4 : 3;
        var rollbackState = fault
            ? "CANARY_FAULT_ROLLED_BACK_ZERO_LOSS"
            : "DUAL_WRAP_ACTIVE_CUTOVER_SAFE";

        var recommendation = fault
            ? $"CIRCUIT BREAKER ENGAGED: Canary mismatch detected on {normalizedProfile}. Atomic read-pointer reverted to Epoch N in {rtoSeconds}s with 0 failed reads and 0 secret loss."
            : $"ZERO-DOWNTIME CUTOVER PLAN: {nodes} HSM nodes re-wrap {secrets:N0} secrets at {effectiveThroughput:N1} ops/s ({reencryptionHours:F2}h backfill + {soakHours}h soak, +{storageGb:F2} GB transient dual-wrap overhead).";

        return new KmsRotationResult(
            VaultedSecretsCount: secrets,
            HsmClusterNodes: nodes,
            TargetKekProfile: normalizedProfile,
            RewrapBatchSize: batchSize,
            MaxBackgroundCpuBudgetPct: cpuBudget,
            DualWrapSoakHours: soakHours,
            SimulateCanaryFault: fault,
            EffectiveThroughputSecretsPerSec: effectiveThroughput,
            ReencryptionDurationHours: reencryptionHours,
            TotalCutoverHours: totalCutoverHours,
            DualWrapHeaderOverheadBytes: overheadBytes,
            TransientStorageOverheadGb: storageGb,
            ZeroDowntimeGuaranteed: true,
            InstantRollbackRtoSeconds: rtoSeconds,
            RollbackState: rollbackState,
            Recommendation: recommendation,
            Phases: phases);
    }
}
