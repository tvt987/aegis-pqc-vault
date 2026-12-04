using PqcVault.Core.Models;

namespace PqcVault.Core.Engines;

/// <summary>
/// Deterministic NSA CNSA 2.0 (2025-2033) compliance readiness scorer across five infrastructure tracks.
/// Mirrors web/pqc-console/src/engines/pqcEngine.ts bit-for-bit.
/// </summary>
public static class CnsaComplianceEngine
{
    private sealed record TrackDefinition(
        string TrackId,
        string TrackName,
        string TargetStandard,
        int PreferYear,
        int ExclusiveYear,
        double Weight);

    private static readonly TrackDefinition[] TrackDefinitions =
    {
        new("CNSA-SW-SIGN", "Software & Firmware Signing", "ML-DSA-87 / LMS / XMSS", 2025, 2030, 0.22),
        new("CNSA-EDGE-TLS", "Web Browsers, Edge TLS & Cloud Gateways", "X25519MLKEM768 -> ML-KEM-1024 + ML-DSA-87", 2025, 2033, 0.24),
        new("CNSA-NET-VPN", "Traditional Networking & IPSec / Mesh", "ML-KEM-1024 / IKEv2 PQC", 2026, 2030, 0.18),
        new("CNSA-OS-KMS", "Operating Systems & Core Vault KMS", "NIST FIPS 203 ML-KEM-1024 + FIPS 204", 2027, 2033, 0.20),
        new("CNSA-APP-SYM", "Enterprise Apps & Database TDE", "AES-256-GCM + SHA-384 / SHA-512", 2026, 2033, 0.16)
    };

    public static CnsaComplianceResult Evaluate(CnsaComplianceRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        var year = Math.Clamp(request.EvaluationYear, 2025, 2035);
        var coverages = new[]
        {
            Math.Clamp(request.SoftwareSigningCoveragePct, 0.0, 100.0),
            Math.Clamp(request.EdgeTlsPqcCoveragePct, 0.0, 100.0),
            Math.Clamp(request.NetworkingVpnPqcCoveragePct, 0.0, 100.0),
            Math.Clamp(request.OsKmsPqcCoveragePct, 0.0, 100.0),
            Math.Clamp(request.SymmetricAes256CoveragePct, 0.0, 100.0)
        };

        var assessments = new List<CnsaTrackAssessment>(TrackDefinitions.Length);
        var weightedCoverage = 0.0;
        var weightedAttainment = 0.0;

        for (var i = 0; i < TrackDefinitions.Length; i++)
        {
            var def = TrackDefinitions[i];
            var cov = Math.Round(coverages[i], 1);
            var reqPct = ComputeRequiredCoveragePct(year, def.PreferYear, def.ExclusiveYear);
            var gap = Math.Round(Math.Max(0.0, reqPct - cov), 1);
            var attainment = Math.Round(Math.Min(100.0, (cov / Math.Max(1.0, reqPct)) * 100.0), 1);

            var status = cov >= reqPct
                ? "COMPLIANT"
                : gap <= 25.0
                    ? "AT_RISK"
                    : "NON_COMPLIANT";

            weightedCoverage += cov * def.Weight;
            weightedAttainment += attainment * def.Weight;

            assessments.Add(new CnsaTrackAssessment(
                TrackId: def.TrackId,
                TrackName: def.TrackName,
                TargetStandard: def.TargetStandard,
                PreferYear: def.PreferYear,
                ExclusiveYear: def.ExclusiveYear,
                Weight: def.Weight,
                CoveragePct: cov,
                RequiredPctAtYear: reqPct,
                GapPct: gap,
                AttainmentScore: attainment,
                Status: status));
        }

        var roundedCoverage = Math.Round(weightedCoverage, 1);
        var readiness = Math.Round(weightedAttainment, 1);
        var blocking = assessments.Count(a => a.Status == "NON_COMPLIANT");
        var compliant = assessments.Count(a => a.Status == "COMPLIANT");

        var incompleteDeadlines = assessments
            .Where(a => a.CoveragePct < 100.0)
            .Select(a => a.ExclusiveYear)
            .ToList();
        var nextDeadline = incompleteDeadlines.Count > 0 ? incompleteDeadlines.Min() : 2033;

        string gate;
        string summary;

        if (blocking == 0 && readiness >= 90.0)
        {
            gate = "CNSA_2_0_READY";
            summary = $"PASS ({year}): All five NSA CNSA 2.0 tracks satisfy milestone velocity ({readiness:F1}/100). Maintain dual-wrap KMS hygiene through {nextDeadline}.";
        }
        else if (blocking == 0 && readiness >= 70.0)
        {
            gate = "TRANSITION_ON_TRACK";
            summary = $"ON TRACK ({year}): Zero blocking tracks, {compliant}/5 tracks compliant. Close minor coverage deltas ahead of {nextDeadline} exclusive cutoff.";
        }
        else if (blocking <= 2)
        {
            gate = "REMEDIATION_REQUIRED";
            summary = $"ACTION REQUIRED ({year}): {blocking} track(s) trail mandatory CNSA 2.0 ramp by >25%. Prioritize remediation before {nextDeadline} exclusive mandate.";
        }
        else
        {
            gate = "AUDIT_BLOCKED";
            summary = $"AUDIT BLOCKED ({year}): {blocking}/5 CNSA 2.0 tracks severely non-compliant ({readiness:F1}/100). Immediate executive PQC migration program required.";
        }

        return new CnsaComplianceResult(
            EvaluationYear: year,
            WeightedCoveragePct: roundedCoverage,
            MilestoneReadinessScore: readiness,
            BlockingTracksCount: blocking,
            CompliantTracksCount: compliant,
            NextMandatoryDeadlineYear: nextDeadline,
            CertificationGate: gate,
            ExecutiveSummary: summary,
            Tracks: assessments);
    }

    private static double ComputeRequiredCoveragePct(int year, int preferYear, int exclusiveYear)
    {
        if (year < preferYear)
        {
            return 25.0;
        }

        if (year >= exclusiveYear)
        {
            return 100.0;
        }

        var progress = (double)(year - preferYear) / (exclusiveYear - preferYear);
        return Math.Round(40.0 + 60.0 * progress, 1);
    }
}
