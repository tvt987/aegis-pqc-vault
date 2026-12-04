using PqcVault.Core.Catalog;
using PqcVault.Core.Models;

namespace PqcVault.Core.Engines;

/// <summary>
/// Deterministic TCP IW10 (RFC 6928) vs QUIC 0-RTT/1-RTT (RFC 9000 / RFC 9002) PQC handshake
/// packet-loss, anti-amplification (3x 1,200B = 3,600B), and P50/P95/P99 latency simulator.
/// Mirrors web/pqc-console/src/engines/pqcEngine.ts bit-for-bit.
/// </summary>
public static class QuicHandshakeEngine
{
    public const int QuicInitialDatagramBytes = 1200;
    public const int QuicAntiAmplificationMultiplier = 3;
    public const int QuicAntiAmplificationBudgetBytes = QuicInitialDatagramBytes * QuicAntiAmplificationMultiplier; // 3,600 B
    public const int InitCwndPackets = 10;

    private static readonly double[] LossSweepPoints = { 0.0, 0.5, 1.0, 2.0, 3.0, 4.0, 5.0 };

    private sealed record BenchProfileSpec(
        string ProfileId,
        string DisplayName,
        bool IsQuantumSafe,
        int ClientKeyShareBytes,
        int ServerKeyShareBytes,
        int SigPublicKeyBytes,
        int SigBytes,
        double KemCpuMs,
        double SigSignMs,
        double SigVerifyMs);

    private static readonly BenchProfileSpec[] BenchProfiles = BuildBenchProfiles();

    private static BenchProfileSpec[] BuildBenchProfiles()
    {
        var x25519 = NistFipsCatalog.GetPrimitive("X25519");
        var ecdsa = NistFipsCatalog.GetPrimitive("ECDSA-P256");
        var kem768 = NistFipsCatalog.GetPrimitive("ML-KEM-768");
        var kem1024 = NistFipsCatalog.GetPrimitive("ML-KEM-1024");
        var dsa65 = NistFipsCatalog.GetPrimitive("ML-DSA-65");

        var x25519Cpu = x25519.KeyGenOrSignMs + x25519.EncapsOrVerifyMs + x25519.DecapsMs;
        var kem768Cpu = kem768.KeyGenOrSignMs + kem768.EncapsOrVerifyMs + kem768.DecapsMs;
        var kem1024Cpu = kem1024.KeyGenOrSignMs + kem1024.EncapsOrVerifyMs + kem1024.DecapsMs;

        return new[]
        {
            new BenchProfileSpec(
                ProfileId: "CLASSICAL_X25519_ECDSA",
                DisplayName: "Classical X25519 + ECDSA-P256",
                IsQuantumSafe: false,
                ClientKeyShareBytes: x25519.PublicKeyBytes,
                ServerKeyShareBytes: x25519.CiphertextOrSignatureBytes,
                SigPublicKeyBytes: ecdsa.PublicKeyBytes,
                SigBytes: ecdsa.CiphertextOrSignatureBytes,
                KemCpuMs: x25519Cpu,
                SigSignMs: ecdsa.KeyGenOrSignMs,
                SigVerifyMs: ecdsa.EncapsOrVerifyMs),
            new BenchProfileSpec(
                ProfileId: "HYBRID_X25519_MLKEM768",
                DisplayName: "Hybrid X25519+ML-KEM-768 + ECDSA",
                IsQuantumSafe: true,
                ClientKeyShareBytes: x25519.PublicKeyBytes + kem768.PublicKeyBytes,
                ServerKeyShareBytes: x25519.CiphertextOrSignatureBytes + kem768.CiphertextOrSignatureBytes,
                SigPublicKeyBytes: ecdsa.PublicKeyBytes,
                SigBytes: ecdsa.CiphertextOrSignatureBytes,
                KemCpuMs: x25519Cpu + kem768Cpu,
                SigSignMs: ecdsa.KeyGenOrSignMs,
                SigVerifyMs: ecdsa.EncapsOrVerifyMs),
            new BenchProfileSpec(
                ProfileId: "PQC_MLKEM1024_MLDSA65",
                DisplayName: "ML-KEM-1024 + ML-DSA-65 Cert Chain",
                IsQuantumSafe: true,
                ClientKeyShareBytes: kem1024.PublicKeyBytes,
                ServerKeyShareBytes: kem1024.CiphertextOrSignatureBytes,
                SigPublicKeyBytes: dsa65.PublicKeyBytes,
                SigBytes: dsa65.CiphertextOrSignatureBytes,
                KemCpuMs: kem1024Cpu,
                SigSignMs: dsa65.KeyGenOrSignMs,
                SigVerifyMs: dsa65.EncapsOrVerifyMs)
        };
    }

    public static TransportBenchResult Benchmark(TransportBenchRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        var rttMs = Math.Clamp(request.BaseRttMs, 10.0, 240.0);
        var lossPct = Math.Clamp(request.PacketLossPct, 0.0, 5.0);
        var certChainLength = Math.Clamp(request.CertChainLength, 1, 4);
        var mtu = Math.Clamp(request.MtuBytes, 1280, 1500);
        var tcpMss = Math.Max(536, mtu - 40);
        var quicPayloadMss = Math.Min(QuicInitialDatagramBytes, mtu - 48);

        var results = new List<TransportSuiteBenchResult>(BenchProfiles.Length);
        foreach (var profile in BenchProfiles)
        {
            results.Add(EvaluateProfile(
                profile,
                rttMs,
                lossPct,
                certChainLength,
                tcpMss,
                quicPayloadMss,
                request.QuicAddressValidated,
                request.EnableQuic0Rtt));
        }

        // Sweep 0% -> 5% packet loss on the heavy ML-KEM-1024 + ML-DSA-65 PQC profile for P50/P95/P99 chart
        var heavyProfile = BenchProfiles[2];
        var curve = new List<TransportLossCurvePoint>(LossSweepPoints.Length);
        foreach (var sweepLoss in LossSweepPoints)
        {
            var point = EvaluateProfile(
                heavyProfile,
                rttMs,
                sweepLoss,
                certChainLength,
                tcpMss,
                quicPayloadMss,
                request.QuicAddressValidated,
                request.EnableQuic0Rtt);

            curve.Add(new TransportLossCurvePoint(
                PacketLossPct: sweepLoss,
                TcpP50Ms: point.TcpP50Ms,
                TcpP95Ms: point.TcpP95Ms,
                TcpP99Ms: point.TcpP99Ms,
                QuicP50Ms: point.QuicP50Ms,
                QuicP95Ms: point.QuicP95Ms,
                QuicP99Ms: point.QuicP99Ms));
        }

        var hybrid = results[1];
        var heavy = results[2];

        string recommendation;
        if (heavy.ExceedsQuicAntiAmplification)
        {
            recommendation =
                $"QUIC 3x ANTI-AMPLIFICATION TRAP ({heavy.ServerFlightBytes:N0}B > {QuicAntiAmplificationBudgetBytes:N0}B): " +
                $"ML-KEM-1024 + ML-DSA-65 triggers +{heavy.QuicBaseRtts - 1.0:F0} RTT stall on unvalidated peers. " +
                $"Enable QUIC NEW_TOKEN address validation + RFC 8879 Brotli cert compression, or deploy Hybrid X25519+ML-KEM-768 ({hybrid.QuicP95Ms:F1}ms P95).";
        }
        else if (request.EnableQuic0Rtt)
        {
            recommendation =
                $"QUIC 0-RTT + VALIDATED PEER OPTIMAL: Address validation lifts the 3,600B anti-amplification ceiling; " +
                $"Hybrid X25519+ML-KEM-768 achieves {hybrid.QuicP50Ms:F1}ms P50 ({hybrid.QuicAdvantageP95Ms:+0.0;-0.0}ms P95 delta vs TCP IW10).";
        }
        else
        {
            recommendation =
                $"VALIDATED QUIC 1-RTT ADVANTAGE: Eliminating TCP SYN/SYN-ACK saves ~{rttMs:F0}ms baseline RTT; " +
                $"ML-KEM-1024 + ML-DSA-65 achieves {heavy.QuicP95Ms:F1}ms P95 vs {heavy.TcpP95Ms:F1}ms on TCP IW10 at {lossPct:F1}% loss.";
        }

        return new TransportBenchResult(
            BaseRttMs: Math.Round(rttMs, 2),
            PacketLossPct: Math.Round(lossPct, 2),
            CertChainLength: certChainLength,
            MtuBytes: mtu,
            TcpMssBytes: tcpMss,
            QuicInitialDatagramBytes: QuicInitialDatagramBytes,
            QuicAntiAmplificationBudgetBytes: QuicAntiAmplificationBudgetBytes,
            QuicAddressValidated: request.QuicAddressValidated,
            EnableQuic0Rtt: request.EnableQuic0Rtt,
            ExecutiveRecommendation: recommendation,
            Profiles: results,
            PqcLossCurve: curve);
    }

    private static TransportSuiteBenchResult EvaluateProfile(
        BenchProfileSpec profile,
        double rttMs,
        double lossPct,
        int certChainLength,
        int tcpMss,
        int quicPayloadMss,
        bool quicAddressValidated,
        bool enableQuic0Rtt)
    {
        var clientBytes = HandshakeAnalyzer.ClientHelloBaseBytes + profile.ClientKeyShareBytes;
        var serverHelloBytes = HandshakeAnalyzer.ServerHelloBaseBytes + profile.ServerKeyShareBytes;
        var certFlightBytes =
            certChainLength * (HandshakeAnalyzer.X509CertMetadataOverheadBytes + profile.SigPublicKeyBytes + profile.SigBytes)
            + profile.SigBytes;
        var serverFlightBytes = serverHelloBytes + certFlightBytes;

        var cryptoCpuMs = profile.KemCpuMs + profile.SigSignMs + certChainLength * profile.SigVerifyMs;

        var tcpClientPkts = (int)Math.Ceiling((double)clientBytes / tcpMss);
        var tcpServerPkts = (int)Math.Ceiling((double)serverFlightBytes / tcpMss);
        var exceedsTcpIw10 = tcpServerPkts > InitCwndPackets;

        var quicClientPkts = (int)Math.Ceiling((double)clientBytes / quicPayloadMss);
        var quicServerPkts = (int)Math.Ceiling((double)serverFlightBytes / quicPayloadMss);

        var antiAmpRatio = Math.Round((double)serverFlightBytes / QuicAntiAmplificationBudgetBytes, 2);
        var exceedsAntiAmp = !quicAddressValidated && serverFlightBytes > QuicAntiAmplificationBudgetBytes;

        // TCP base RTTs: 1 RTT TCP SYN/SYN-ACK + 1 RTT TLS 1.3 + 1 RTT if Server Flight exceeds IW10
        var tcpBaseRtts = 2 + (exceedsTcpIw10 ? 1 : 0);
        var tcpBaseMs = tcpBaseRtts * rttMs + cryptoCpuMs;

        // QUIC base RTTs: 1 RTT combined transport+TLS (or 0.5 RTT early-data start when 0-RTT enabled & unblocked)
        // Unvalidated server exceeding 3,600B anti-amplification stalls +1 RTT for client ACK, plus +1 RTT if remaining bytes exceed QUIC IW10
        double quicBaseRtts;
        if (exceedsAntiAmp)
        {
            var remainingAfterAntiAmp = serverFlightBytes - QuicAntiAmplificationBudgetBytes;
            var remainingPkts = (int)Math.Ceiling((double)remainingAfterAntiAmp / quicPayloadMss);
            quicBaseRtts = 1.0 + 1.0 + (remainingPkts > InitCwndPackets ? 1.0 : 0.0);
        }
        else
        {
            var quicIw10Penalty = quicServerPkts > InitCwndPackets ? 1.0 : 0.0;
            quicBaseRtts = enableQuic0Rtt && quicIw10Penalty == 0.0
                ? 0.5
                : 1.0 + quicIw10Penalty;
        }
        var quicBaseMs = quicBaseRtts * rttMs + cryptoCpuMs;

        var lossProb = lossPct / 100.0;
        var tcpTotalPkts = 2 + tcpClientPkts + tcpServerPkts; // SYN + SYN-ACK + ClientHello + ServerFlight
        var quicTotalPkts = quicClientPkts + quicServerPkts;

        var tcpPtoMs = Math.Max(rttMs * 1.5, 110.0);
        var quicPtoMs = Math.Max(rttMs * 1.15, 45.0);

        var (tcpMean, tcpP50, tcpP95, tcpP99) = ComputeQuantiles(
            tcpBaseMs, tcpTotalPkts, lossProb, tcpPtoMs, rttMs * 1.35);
        var (quicMean, quicP50, quicP95, quicP99) = ComputeQuantiles(
            quicBaseMs, quicTotalPkts, lossProb, quicPtoMs, rttMs * 1.1);

        var quicAdvantageP95 = Math.Round(tcpP95 - quicP95, 2);

        string verdict;
        if (exceedsAntiAmp)
        {
            verdict = $"ANTI-AMP STALL ({antiAmpRatio:F2}x 3.6KB CAP)";
        }
        else if (exceedsTcpIw10)
        {
            verdict = "TCP IW10 STALL // VALIDATED QUIC FASTER";
        }
        else if (enableQuic0Rtt)
        {
            verdict = "QUIC 0-RTT OPTIMAL (SUB-1-RTT)";
        }
        else
        {
            verdict = "SINGLE-FLIGHT CLEAN (QUIC -1 RTT)";
        }

        return new TransportSuiteBenchResult(
            ProfileId: profile.ProfileId,
            DisplayName: profile.DisplayName,
            IsQuantumSafe: profile.IsQuantumSafe,
            ClientInitialBytes: clientBytes,
            ServerFlightBytes: serverFlightBytes,
            TcpClientPackets: tcpClientPkts,
            TcpServerPackets: tcpServerPkts,
            QuicClientPackets: quicClientPkts,
            QuicServerPackets: quicServerPkts,
            ExceedsTcpIw10: exceedsTcpIw10,
            ExceedsQuicAntiAmplification: exceedsAntiAmp,
            QuicAntiAmplificationRatio: antiAmpRatio,
            TcpBaseRtts: tcpBaseRtts,
            QuicBaseRtts: quicBaseRtts,
            TcpMeanMs: tcpMean,
            TcpP50Ms: tcpP50,
            TcpP95Ms: tcpP95,
            TcpP99Ms: tcpP99,
            QuicMeanMs: quicMean,
            QuicP50Ms: quicP50,
            QuicP95Ms: quicP95,
            QuicP99Ms: quicP99,
            QuicAdvantageP95Ms: quicAdvantageP95,
            BottleneckVerdict: verdict);
    }

    private static (double MeanMs, double P50Ms, double P95Ms, double P99Ms) ComputeQuantiles(
        double baseMs,
        int packetCount,
        double lossProb,
        double firstLossPenaltyMs,
        double additionalLossPenaltyMs)
    {
        if (lossProb <= 0.0 || packetCount <= 0)
        {
            var b = Math.Round(baseMs, 2);
            return (b, b, b, b);
        }

        var pmf = new double[packetCount + 1];
        pmf[0] = Math.Pow(1.0 - lossProb, packetCount);
        var ratio = lossProb / (1.0 - lossProb);

        for (var k = 0; k < packetCount; k++)
        {
            pmf[k + 1] = pmf[k] * (packetCount - k) / (k + 1) * ratio;
        }

        var mean = 0.0;
        var cdf = 0.0;
        var p50 = baseMs;
        var p95 = baseMs;
        var p99 = baseMs;
        var found50 = false;
        var found95 = false;
        var found99 = false;

        for (var k = 0; k <= packetCount; k++)
        {
            var penalty = k == 0 ? 0.0 : firstLossPenaltyMs + (k - 1) * additionalLossPenaltyMs;
            var latency = baseMs + penalty;
            mean += pmf[k] * latency;
            cdf += pmf[k];

            if (!found50 && cdf >= 0.50)
            {
                p50 = latency;
                found50 = true;
            }
            if (!found95 && cdf >= 0.95)
            {
                p95 = latency;
                found95 = true;
            }
            if (!found99 && cdf >= 0.99)
            {
                p99 = latency;
                found99 = true;
            }
        }

        return (
            Math.Round(mean, 2),
            Math.Round(p50, 2),
            Math.Round(p95, 2),
            Math.Round(p99, 2));
    }
}
