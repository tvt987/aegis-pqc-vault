using PqcVault.Core.Engines;
using PqcVault.Core.Models;
using Xunit;

namespace PqcVault.Tests;

public sealed class QuicTransportBenchTests
{
    [Fact]
    public void TransportBench_DefaultProfile_Enforces3600ByteQuicAntiAmplificationCap()
    {
        var result = QuicHandshakeEngine.Benchmark(new TransportBenchRequest(
            BaseRttMs: 48.0,
            PacketLossPct: 1.2,
            CertChainLength: 2,
            MtuBytes: 1500,
            QuicAddressValidated: false,
            EnableQuic0Rtt: false));

        Assert.Equal(1200, result.QuicInitialDatagramBytes);
        Assert.Equal(3600, result.QuicAntiAmplificationBudgetBytes);
        Assert.Equal(3, result.Profiles.Count);
        Assert.Equal(7, result.PqcLossCurve.Count);

        var classical = result.Profiles[0];
        var hybrid = result.Profiles[1];
        var heavyPqc = result.Profiles[2];

        Assert.False(classical.ExceedsQuicAntiAmplification);
        Assert.False(hybrid.ExceedsQuicAntiAmplification);
        Assert.True(heavyPqc.ExceedsQuicAntiAmplification);
        Assert.True(heavyPqc.ServerFlightBytes > 16_000);
        Assert.True(heavyPqc.QuicAntiAmplificationRatio > 4.0);
        Assert.True(heavyPqc.ExceedsTcpIw10);
        Assert.Contains("ANTI-AMPLIFICATION", result.ExecutiveRecommendation);
    }

    [Fact]
    public void TransportBench_ZeroPacketLoss_ProducesIdenticalMeanP50P95P99()
    {
        var result = QuicHandshakeEngine.Benchmark(new TransportBenchRequest(
            BaseRttMs: 50.0,
            PacketLossPct: 0.0,
            CertChainLength: 2,
            QuicAddressValidated: true));

        foreach (var profile in result.Profiles)
        {
            Assert.Equal(profile.TcpMeanMs, profile.TcpP50Ms);
            Assert.Equal(profile.TcpP50Ms, profile.TcpP95Ms);
            Assert.Equal(profile.TcpP95Ms, profile.TcpP99Ms);

            Assert.Equal(profile.QuicMeanMs, profile.QuicP50Ms);
            Assert.Equal(profile.QuicP50Ms, profile.QuicP95Ms);
            Assert.Equal(profile.QuicP95Ms, profile.QuicP99Ms);
        }
    }

    [Fact]
    public void TransportBench_QuantileOrderingInvariant_HoldsAcrossAllLossRates()
    {
        var result = QuicHandshakeEngine.Benchmark(new TransportBenchRequest(
            BaseRttMs: 80.0,
            PacketLossPct: 3.5,
            CertChainLength: 3,
            QuicAddressValidated: false));

        foreach (var p in result.Profiles)
        {
            Assert.True(p.TcpP50Ms <= p.TcpP95Ms);
            Assert.True(p.TcpP95Ms <= p.TcpP99Ms);
            Assert.True(p.QuicP50Ms <= p.QuicP95Ms);
            Assert.True(p.QuicP95Ms <= p.QuicP99Ms);
        }

        for (var i = 1; i < result.PqcLossCurve.Count; i++)
        {
            Assert.True(result.PqcLossCurve[i].TcpP95Ms >= result.PqcLossCurve[i - 1].TcpP95Ms);
            Assert.True(result.PqcLossCurve[i].QuicP95Ms >= result.PqcLossCurve[i - 1].QuicP95Ms);
        }
    }

    [Fact]
    public void TransportBench_QuicAddressValidation_LiftsAntiAmplificationStallAndReducesLatency()
    {
        var unvalidated = QuicHandshakeEngine.Benchmark(new TransportBenchRequest(
            BaseRttMs: 60.0,
            PacketLossPct: 0.0,
            CertChainLength: 2,
            QuicAddressValidated: false));

        var validated = QuicHandshakeEngine.Benchmark(new TransportBenchRequest(
            BaseRttMs: 60.0,
            PacketLossPct: 0.0,
            CertChainLength: 2,
            QuicAddressValidated: true));

        var heavyUnval = unvalidated.Profiles[2];
        var heavyVal = validated.Profiles[2];

        Assert.True(heavyUnval.ExceedsQuicAntiAmplification);
        Assert.False(heavyVal.ExceedsQuicAntiAmplification);
        Assert.True(heavyVal.QuicBaseRtts < heavyUnval.QuicBaseRtts);
        Assert.True(heavyVal.QuicP50Ms < heavyUnval.QuicP50Ms);
    }

    [Fact]
    public void TransportBench_EnableQuic0Rtt_ReducesHybridSubOneRttLatency()
    {
        var oneRtt = QuicHandshakeEngine.Benchmark(new TransportBenchRequest(
            BaseRttMs: 60.0,
            PacketLossPct: 0.0,
            CertChainLength: 2,
            QuicAddressValidated: true,
            EnableQuic0Rtt: false));

        var zeroRtt = QuicHandshakeEngine.Benchmark(new TransportBenchRequest(
            BaseRttMs: 60.0,
            PacketLossPct: 0.0,
            CertChainLength: 2,
            QuicAddressValidated: true,
            EnableQuic0Rtt: true));

        Assert.Equal(1.0, oneRtt.Profiles[1].QuicBaseRtts);
        Assert.Equal(0.5, zeroRtt.Profiles[1].QuicBaseRtts);
        Assert.True(zeroRtt.Profiles[1].QuicP50Ms < oneRtt.Profiles[1].QuicP50Ms);
        Assert.Contains("0-RTT", zeroRtt.Profiles[1].BottleneckVerdict);
    }

    [Fact]
    public void TransportBench_HybridX25519MlKem768_FitsQuic3600ByteLimitAtDepthTwo()
    {
        var result = QuicHandshakeEngine.Benchmark(new TransportBenchRequest(
            BaseRttMs: 40.0,
            PacketLossPct: 0.5,
            CertChainLength: 2,
            QuicAddressValidated: false));

        var hybrid = result.Profiles[1];
        Assert.Equal(1456, hybrid.ClientInitialBytes);
        Assert.Equal(2454, hybrid.ServerFlightBytes);
        Assert.False(hybrid.ExceedsQuicAntiAmplification);
        Assert.False(hybrid.ExceedsTcpIw10);
        Assert.True(hybrid.QuicAdvantageP95Ms > 0);
    }

    [Fact]
    public void TransportBench_HighPacketLoss5Pct_AmplifiesHeavyPqcTailLatencyOverClassical()
    {
        var result = QuicHandshakeEngine.Benchmark(new TransportBenchRequest(
            BaseRttMs: 50.0,
            PacketLossPct: 5.0,
            CertChainLength: 2,
            QuicAddressValidated: true));

        var classical = result.Profiles[0];
        var heavy = result.Profiles[2];

        Assert.True(heavy.TcpP99Ms > classical.TcpP99Ms);
        Assert.True(heavy.QuicP99Ms > classical.QuicP99Ms);
        Assert.True(heavy.TcpMeanMs > classical.TcpMeanMs);
    }

    [Fact]
    public void TransportBench_DeepCertChainFourCerts_PushesHybridNearAntiAmplificationBoundary()
    {
        var shallow = QuicHandshakeEngine.Benchmark(new TransportBenchRequest(CertChainLength: 1));
        var deep = QuicHandshakeEngine.Benchmark(new TransportBenchRequest(CertChainLength: 4));

        Assert.True(deep.Profiles[1].ServerFlightBytes > shallow.Profiles[1].ServerFlightBytes);
        Assert.True(deep.Profiles[2].ServerFlightBytes > 25_000);
        Assert.True(deep.Profiles[2].TcpServerPackets > shallow.Profiles[2].TcpServerPackets);
    }

    [Fact]
    public void TransportBench_ClampsOutOfRangeRttLossCertDepthAndMtu()
    {
        var result = QuicHandshakeEngine.Benchmark(new TransportBenchRequest(
            BaseRttMs: 999.0,
            PacketLossPct: 42.0,
            CertChainLength: 99,
            MtuBytes: 500));

        Assert.Equal(240.0, result.BaseRttMs);
        Assert.Equal(5.0, result.PacketLossPct);
        Assert.Equal(4, result.CertChainLength);
        Assert.Equal(1280, result.MtuBytes);
        Assert.Equal(1240, result.TcpMssBytes);
    }

    [Theory]
    [InlineData(10.0, 0.0, 1, 1500)]
    [InlineData(45.0, 1.0, 2, 1420)]
    [InlineData(120.0, 2.5, 3, 1280)]
    [InlineData(240.0, 5.0, 4, 1500)]
    public void TransportBench_FuzzGrid_MaintainsFinitePositiveLatenciesAndValidPacketCounts(
        double rttMs,
        double lossPct,
        int certDepth,
        int mtu)
    {
        var result = QuicHandshakeEngine.Benchmark(new TransportBenchRequest(
            BaseRttMs: rttMs,
            PacketLossPct: lossPct,
            CertChainLength: certDepth,
            MtuBytes: mtu));

        Assert.Equal(3, result.Profiles.Count);
        foreach (var p in result.Profiles)
        {
            Assert.True(double.IsFinite(p.TcpMeanMs) && p.TcpMeanMs > 0);
            Assert.True(double.IsFinite(p.QuicMeanMs) && p.QuicMeanMs > 0);
            Assert.True(p.TcpClientPackets >= 1 && p.TcpServerPackets >= 1);
            Assert.True(p.QuicClientPackets >= 1 && p.QuicServerPackets >= 1);
            Assert.True(p.TcpP50Ms <= p.TcpP95Ms && p.TcpP95Ms <= p.TcpP99Ms);
            Assert.True(p.QuicP50Ms <= p.QuicP95Ms && p.QuicP95Ms <= p.QuicP99Ms);
        }
    }

    [Fact]
    public void TransportBench_MonotonicRttScaling_IncreasesBaselineLatenciesAcrossAllProfiles()
    {
        var lowRtt = QuicHandshakeEngine.Benchmark(new TransportBenchRequest(BaseRttMs: 20.0, PacketLossPct: 1.0));
        var highRtt = QuicHandshakeEngine.Benchmark(new TransportBenchRequest(BaseRttMs: 180.0, PacketLossPct: 1.0));

        for (var i = 0; i < lowRtt.Profiles.Count; i++)
        {
            Assert.True(highRtt.Profiles[i].TcpP50Ms > lowRtt.Profiles[i].TcpP50Ms);
            Assert.True(highRtt.Profiles[i].QuicP50Ms > lowRtt.Profiles[i].QuicP50Ms);
            Assert.True(highRtt.Profiles[i].TcpP99Ms > lowRtt.Profiles[i].TcpP99Ms);
        }
    }

    [Fact]
    public void TransportBench_LowerMtu1280_IncreasesTcpServerPacketCount()
    {
        var mtu1500 = QuicHandshakeEngine.Benchmark(new TransportBenchRequest(MtuBytes: 1500, CertChainLength: 2));
        var mtu1280 = QuicHandshakeEngine.Benchmark(new TransportBenchRequest(MtuBytes: 1280, CertChainLength: 2));

        Assert.True(mtu1280.Profiles[2].TcpServerPackets > mtu1500.Profiles[2].TcpServerPackets);
    }
}
