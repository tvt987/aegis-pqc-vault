using PqcVault.Core.Models;

namespace PqcVault.Core.Engines;

/// <summary>
/// Evaluates Mosca's Inequality (X + Y > Z) for Harvest-Now-Decrypt-Later (HNDL) exposure.
/// X = Data secrecy shelf-life, Y = Enterprise migration duration, Z = Quantum CRQC horizon.
/// </summary>
public static class MoscaRiskEngine
{
    public static MoscaRiskResult Evaluate(MoscaRiskRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        var x = Math.Clamp(request.DataShelfLifeYears, 0.5, 50.0);
        var y = Math.Clamp(request.MigrationDurationYears, 0.25, 15.0);
        var z = Math.Clamp(request.QuantumCrqcHorizonYears, 1.0, 30.0);
        var baseYear = Math.Clamp(request.BaseYear, 2024, 2040);

        var totalHorizon = Math.Round(x + y, 2);
        var exposureWindow = Math.Round(totalHorizon - z, 2);
        var urgencyRatio = Math.Round(totalHorizon / z, 3);

        if (request.IsQuantumSafeSuite)
        {
            return new MoscaRiskResult(
                DataShelfLifeYears: x,
                MigrationDurationYears: y,
                QuantumCrqcHorizonYears: z,
                TotalProtectionHorizonYears: totalHorizon,
                ExposureWindowYears: Math.Round(Math.Min(0.0, exposureWindow), 2),
                UrgencyRatio: urgencyRatio,
                HndlActiveNow: false,
                RiskLevel: "MITIGATED",
                BreachProbabilityIndex: 0.04,
                RecommendedMigrationDeadlineYear: baseYear,
                AssessmentSummary: "NIST FIPS 203 lattice key-encapsulation neutralizes Harvest-Now-Decrypt-Later decryption across the full confidentiality horizon.");
        }

        var hndlActiveNow = exposureWindow > 0;
        var rawDeadlineOffset = Math.Floor(z - x);
        var deadlineYear = baseYear + (int)Math.Max(0, rawDeadlineOffset);

        string riskLevel;
        double breachProbability;
        string summary;

        if (exposureWindow >= 5.0)
        {
            riskLevel = "CRITICAL";
            breachProbability = Math.Round(Math.Min(0.99, 0.80 + (exposureWindow - 5.0) * 0.025), 3);
            summary = $"IMMEDIATE HNDL BREACH WINDOW ({exposureWindow:F1}y deficit): Ciphertext intercepted today will be decrypted by CRQC before confidentiality expires.";
        }
        else if (exposureWindow > 0.0)
        {
            riskLevel = "HIGH";
            breachProbability = Math.Round(0.55 + (exposureWindow / 5.0) * 0.25, 3);
            summary = $"ACTIVE HNDL EXPOSURE ({exposureWindow:F1}y deficit): X + Y exceeds CRQC horizon Z. Begin hybrid X25519MLKEM768 cutover immediately.";
        }
        else if (exposureWindow >= -2.0)
        {
            riskLevel = "ELEVATED";
            breachProbability = Math.Round(0.32 + ((exposureWindow + 2.0) / 2.0) * 0.20, 3);
            summary = $"NARROW MIGRATION MARGIN ({Math.Abs(exposureWindow):F1}y buffer): Initiate CBOM discovery and crypto-agile KMS rollout before {deadlineYear}.";
        }
        else
        {
            riskLevel = "MODERATE";
            breachProbability = Math.Round(Math.Max(0.10, 0.30 + exposureWindow * 0.03), 3);
            summary = $"CONTROLLED PLANNING WINDOW ({Math.Abs(exposureWindow):F1}y buffer): Schedule staged FIPS 203/204 transition ahead of {deadlineYear}.";
        }

        return new MoscaRiskResult(
            DataShelfLifeYears: x,
            MigrationDurationYears: y,
            QuantumCrqcHorizonYears: z,
            TotalProtectionHorizonYears: totalHorizon,
            ExposureWindowYears: exposureWindow,
            UrgencyRatio: urgencyRatio,
            HndlActiveNow: hndlActiveNow,
            RiskLevel: riskLevel,
            BreachProbabilityIndex: breachProbability,
            RecommendedMigrationDeadlineYear: deadlineYear,
            AssessmentSummary: summary);
    }
}
