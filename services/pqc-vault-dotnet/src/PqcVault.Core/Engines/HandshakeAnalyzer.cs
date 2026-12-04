using PqcVault.Core.Catalog;
using PqcVault.Core.Models;

namespace PqcVault.Core.Engines;

/// <summary>
/// Deterministic TLS 1.3 handshake wire-budget, TCP MSS fragmentation, InitCwnd,
/// and latency analyzer across classical and NIST FIPS 203/204 hybrid suites.
/// </summary>
public static class HandshakeAnalyzer
{
    public const int ClientHelloBaseBytes = 240;
    public const int ServerHelloBaseBytes = 148;
    public const int X509CertMetadataOverheadBytes = 420;

    public static HandshakeAnalysisResult Analyze(HandshakeAnalysisRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        var suite = NistFipsCatalog.GetTlsSuite(request.SuiteId);
        var classicalBaseline = NistFipsCatalog.GetTlsSuite("TLS13_X25519_ECDSA_P256");

        var mtu = Math.Clamp(request.MtuBytes, 576, 9000);
        var certChainLength = Math.Clamp(request.CertChainLength, 1, 6);
        var rttMs = Math.Clamp(request.NetworkRttMs, 0.5, 1000.0);
        var initCwndPackets = Math.Clamp(request.InitCwndPackets, 2, 32);

        var ipTcpHeaderBytes = request.IsIpv6 ? 60 : 40;
        var mssBytes = Math.Max(536, mtu - ipTcpHeaderBytes);

        var clientHelloBytes = ClientHelloBaseBytes + suite.ClientKeyShareBytes;
        var serverHelloBytes = ServerHelloBaseBytes + suite.ServerKeyShareBytes;
        var certificateFlightBytes =
            certChainLength * (X509CertMetadataOverheadBytes + suite.SigPublicKeyBytes + suite.SigBytes)
            + suite.SigBytes; // CertificateVerify handshake signature
        var totalHandshakeBytes = clientHelloBytes + serverHelloBytes + certificateFlightBytes;

        var baselineClientHello = ClientHelloBaseBytes + classicalBaseline.ClientKeyShareBytes;
        var baselineServerHello = ServerHelloBaseBytes + classicalBaseline.ServerKeyShareBytes;
        var baselineCertFlight =
            certChainLength * (X509CertMetadataOverheadBytes + classicalBaseline.SigPublicKeyBytes + classicalBaseline.SigBytes)
            + classicalBaseline.SigBytes;
        var baselineTotalBytes = baselineClientHello + baselineServerHello + baselineCertFlight;

        var wireOverheadBytes = totalHandshakeBytes - baselineTotalBytes;
        var wireOverheadRatio = Math.Round((double)totalHandshakeBytes / baselineTotalBytes, 3);

        var clientHelloPackets = (int)Math.Ceiling((double)clientHelloBytes / mssBytes);
        var serverFlightBytes = serverHelloBytes + certificateFlightBytes;
        var serverFlightPackets = (int)Math.Ceiling((double)serverFlightBytes / mssBytes);

        var exceedsClientHelloSingleMtu = clientHelloBytes > mssBytes;
        var exceedsServerInitCwnd = serverFlightPackets > initCwndPackets;

        string fragmentationRisk;
        if (!exceedsClientHelloSingleMtu && !exceedsServerInitCwnd)
        {
            fragmentationRisk = "NONE";
        }
        else if (clientHelloPackets == 2 && !exceedsServerInitCwnd)
        {
            fragmentationRisk = "MODERATE";
        }
        else
        {
            fragmentationRisk = "HIGH";
        }

        var cryptoCpuMs = Math.Round(
            suite.KemCpuMs + suite.SigSignMs + (certChainLength * suite.SigVerifyMs),
            3);

        var networkRtts = 1 + (exceedsServerInitCwnd ? 1 : 0);
        var networkLatencyMs = Math.Round(rttMs * networkRtts, 3);
        var totalLatencyMs = Math.Round(networkLatencyMs + cryptoCpuMs, 3);

        var recommendation = BuildRecommendation(suite, exceedsClientHelloSingleMtu, exceedsServerInitCwnd, mssBytes);

        return new HandshakeAnalysisResult(
            SuiteId: suite.SuiteId,
            DisplayName: suite.DisplayName,
            IanaCodePoint: suite.IanaCodePoint,
            IsQuantumSafe: suite.IsQuantumSafe,
            IsHybrid: suite.IsHybrid,
            NistSecurityCategory: suite.NistSecurityCategory,
            MtuBytes: mtu,
            MssBytes: mssBytes,
            ClientHelloBytes: clientHelloBytes,
            ServerHelloBytes: serverHelloBytes,
            CertificateFlightBytes: certificateFlightBytes,
            TotalHandshakeBytes: totalHandshakeBytes,
            WireOverheadVsClassicalBytes: wireOverheadBytes,
            WireOverheadRatio: wireOverheadRatio,
            ClientHelloPackets: clientHelloPackets,
            ServerFlightPackets: serverFlightPackets,
            ExceedsClientHelloSingleMtu: exceedsClientHelloSingleMtu,
            ExceedsServerInitCwnd: exceedsServerInitCwnd,
            FragmentationRisk: fragmentationRisk,
            CryptoCpuMs: cryptoCpuMs,
            NetworkLatencyMs: networkLatencyMs,
            TotalHandshakeLatencyMs: totalLatencyMs,
            Recommendation: recommendation);
    }

    private static string BuildRecommendation(
        TlsSuiteProfile suite,
        bool exceedsClientHelloSingleMtu,
        bool exceedsServerInitCwnd,
        int mssBytes)
    {
        if (!suite.IsQuantumSafe)
        {
            return "CRITICAL: Key exchange is vulnerable to Harvest-Now-Decrypt-Later (Shor CRQC). Migrate edge TLS immediately to X25519MLKEM768 (0x11EC).";
        }

        if (exceedsServerInitCwnd)
        {
            return $"QUANTUM-SAFE WITH IW10 PENALTY: Server flight exceeds initial congestion window at MSS {mssBytes}B (+1 RTT). Enable TLS certificate compression (RFC 8879 Brotli) or increase InitCwnd.";
        }

        if (exceedsClientHelloSingleMtu)
        {
            return $"QUANTUM-SAFE WITH MIDDLEBOX WATCH: ClientHello spans 2 TCP segments at MSS {mssBytes}B. Validate enterprise DPI/load-balancer TLS reassembly before global rollout.";
        }

        return $"OPTIMAL PRODUCTION PROFILE: Quantum-safe NIST Cat {suite.NistSecurityCategory} handshake fits cleanly inside single-MSS ClientHello ({mssBytes}B) and RFC 6928 IW10.";
    }
}
