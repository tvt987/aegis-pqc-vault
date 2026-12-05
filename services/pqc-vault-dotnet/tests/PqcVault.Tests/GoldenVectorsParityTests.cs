using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using PqcVault.Core.Catalog;
using PqcVault.Core.Engines;
using PqcVault.Core.Models;
using Xunit;

namespace PqcVault.Tests;

public sealed class GoldenVectorsParityTests : IClassFixture<WebApplicationFactory<Program>>
{
    private static readonly JsonDocument GoldenDoc = LoadGoldenVectors();
    private readonly HttpClient _client;

    public GoldenVectorsParityTests(WebApplicationFactory<Program> factory)
    {
        _client = factory.CreateClient();
    }

    private static JsonDocument LoadGoldenVectors()
    {
        var dir = new DirectoryInfo(AppContext.BaseDirectory);
        while (dir is not null)
        {
            var candidate = Path.Combine(dir.FullName, "tests", "golden_vectors.json");
            if (File.Exists(candidate))
            {
                return JsonDocument.Parse(File.ReadAllText(candidate));
            }
            dir = dir.Parent;
        }

        throw new FileNotFoundException("Could not locate shared tests/golden_vectors.json from test output directory.");
    }

    [Fact]
    public void SharedGoldenVectors_Fips203And204ParameterSizes_MatchExactCatalog()
    {
        var items = GoldenDoc.RootElement.GetProperty("fipsParameters");
        Assert.Equal(6, items.GetArrayLength());

        foreach (var item in items.EnumerateArray())
        {
            var id = item.GetProperty("id").GetString()!;
            var paramSet = NistFipsCatalog.GetPrimitive(id);
            Assert.Equal(item.GetProperty("standard").GetString(), paramSet.Standard);
            Assert.Equal(item.GetProperty("securityCategory").GetInt32(), paramSet.SecurityCategory);
            Assert.Equal(item.GetProperty("publicKeyBytes").GetInt32(), paramSet.PublicKeyBytes);
            Assert.Equal(item.GetProperty("privateKeyBytes").GetInt32(), paramSet.PrivateKeyBytes);
            Assert.Equal(item.GetProperty("ciphertextOrSignatureBytes").GetInt32(), paramSet.CiphertextOrSignatureBytes);
            Assert.Equal(item.GetProperty("sharedSecretBytes").GetInt32(), paramSet.SharedSecretBytes);
            Assert.Equal(item.GetProperty("moduleRankK").GetInt32(), paramSet.ModuleRankK);
            Assert.Equal(item.GetProperty("modulusQ").GetInt32(), paramSet.ModulusQ);
            Assert.Equal(item.GetProperty("isQuantumSafe").GetBoolean(), paramSet.IsQuantumSafe);
        }
    }

    [Fact]
    public void SharedGoldenVectors_NttPolynomialMultiplyMod3329_MatchesSchoolbookAndGoldenVectors()
    {
        var vectors = GoldenDoc.RootElement.GetProperty("nttVectors");
        Assert.Equal(3, vectors.GetArrayLength());

        foreach (var vec in vectors.EnumerateArray())
        {
            var polyA = vec.GetProperty("polyA").EnumerateArray().Select(e => e.GetInt32()).ToArray();
            var polyB = vec.GetProperty("polyB").EnumerateArray().Select(e => e.GetInt32()).ToArray();
            var expectedFirst16 = vec.GetProperty("expectedFirst16").EnumerateArray().Select(e => e.GetInt32()).ToArray();
            var expectedNttFirst8 = vec.GetProperty("expectedNttProductFirst8").EnumerateArray().Select(e => e.GetInt32()).ToArray();
            var expectedChecksum = vec.GetProperty("expectedWeightedChecksumMod1e9Plus7").GetInt64();

            var res = NttLatticeEngine.MultiplyAndVerify(new NttMultiplyRequest(polyA, polyB));

            Assert.Equal(256, res.RingDimensionN);
            Assert.Equal(3329, res.ModulusQ);
            Assert.Equal(17, res.PrimitiveRootZeta);
            Assert.True(res.MatchesSchoolbookNegacyclic);
            Assert.Equal(expectedFirst16, res.First16Coefficients);
            Assert.Equal(expectedNttFirst8, res.NttProductFirst8);
            Assert.Equal(expectedChecksum, res.WeightedChecksumMod1e9Plus7);
        }
    }

    [Fact]
    public void NttEngine_ForwardInverseRoundTrip_RecoversExactPolynomialMod3329()
    {
        var poly = Enumerable.Range(0, 256).Select(i => (i * 97 + 13) % 3329).ToArray();
        var ntt = NttLatticeEngine.ForwardNtt(poly);
        var recovered = NttLatticeEngine.InverseNtt(ntt);
        Assert.Equal(poly, recovered);
    }

    [Fact]
    public void NttEngine_PrimitiveRootZeta17_SatisfiesNegacyclicOrder256()
    {
        Assert.Equal(3328, NttLatticeEngine.ModPow(17, 128)); // 17^128 === -1 (mod 3329)
        Assert.Equal(1, NttLatticeEngine.ModPow(17, 256));    // 17^256 === 1 (mod 3329)
        Assert.Equal(1, (128 * NttLatticeEngine.Inverse128ModQ) % 3329);
    }

    [Fact]
    public void NttEngine_RejectsPolynomialLongerThan256()
    {
        var oversized = new int[257];
        Assert.Throws<ArgumentException>(() => NttLatticeEngine.ForwardNtt(oversized));
    }

    [Fact]
    public void SharedGoldenVectors_LatticeSecurityBitStrength_MatchesCoreSvpGroverAndShor()
    {
        var items = GoldenDoc.RootElement.GetProperty("securityBitStrength");
        Assert.Equal(10, items.GetArrayLength());

        foreach (var item in items.EnumerateArray())
        {
            var algId = item.GetProperty("algorithmId").GetString()!;
            var profile = LatticeSecurityEngine.Evaluate(algId);

            Assert.Equal(item.GetProperty("nistCategory").GetInt32(), profile.NistCategory);
            Assert.Equal(item.GetProperty("classicalBits").GetInt32(), profile.ClassicalBits);
            Assert.Equal(item.GetProperty("quantumCoreSvpOrGroverBits").GetInt32(), profile.QuantumCoreSvpOrGroverBits);
            Assert.Equal(item.GetProperty("groverSymmetricEquivalentBits").GetInt32(), profile.GroverSymmetricEquivalentBits);
            Assert.Equal(item.GetProperty("shorBroken").GetBoolean(), profile.ShorBroken);

            var expectedQubitsEl = item.GetProperty("shorLogicalQubitsRequired");
            int? expectedQubits = expectedQubitsEl.ValueKind == JsonValueKind.Null ? null : expectedQubitsEl.GetInt32();
            Assert.Equal(expectedQubits, profile.ShorLogicalQubitsRequired);
        }

        Assert.Equal(64, LatticeSecurityEngine.EvaluateGroverPostQuantumBits(128));
        Assert.Equal(128, LatticeSecurityEngine.EvaluateGroverPostQuantumBits(256));
    }

    [Fact]
    public void SharedGoldenVectors_HybridHandshakeOverhead_MatchesExactWireBytesAndMss()
    {
        var vectors = GoldenDoc.RootElement.GetProperty("handshakeVectors");
        Assert.Equal(4, vectors.GetArrayLength());

        foreach (var vec in vectors.EnumerateArray())
        {
            var req = vec.GetProperty("request");
            var exp = vec.GetProperty("expected");

            var res = HandshakeAnalyzer.Analyze(new HandshakeAnalysisRequest(
                SuiteId: req.GetProperty("suiteId").GetString()!,
                MtuBytes: req.GetProperty("mtuBytes").GetInt32(),
                CertChainLength: req.GetProperty("certChainLength").GetInt32(),
                NetworkRttMs: req.GetProperty("networkRttMs").GetDouble(),
                InitCwndPackets: req.GetProperty("initCwndPackets").GetInt32(),
                IsIpv6: req.GetProperty("isIpv6").GetBoolean()));

            Assert.Equal(exp.GetProperty("mssBytes").GetInt32(), res.MssBytes);
            Assert.Equal(exp.GetProperty("clientHelloBytes").GetInt32(), res.ClientHelloBytes);
            Assert.Equal(exp.GetProperty("serverHelloBytes").GetInt32(), res.ServerHelloBytes);
            Assert.Equal(exp.GetProperty("certificateFlightBytes").GetInt32(), res.CertificateFlightBytes);
            Assert.Equal(exp.GetProperty("totalHandshakeBytes").GetInt32(), res.TotalHandshakeBytes);
            Assert.Equal(exp.GetProperty("wireOverheadVsClassicalBytes").GetInt32(), res.WireOverheadVsClassicalBytes);
            Assert.Equal(exp.GetProperty("clientHelloPackets").GetInt32(), res.ClientHelloPackets);
            Assert.Equal(exp.GetProperty("serverFlightPackets").GetInt32(), res.ServerFlightPackets);
            Assert.Equal(exp.GetProperty("exceedsClientHelloSingleMtu").GetBoolean(), res.ExceedsClientHelloSingleMtu);
            Assert.Equal(exp.GetProperty("exceedsServerInitCwnd").GetBoolean(), res.ExceedsServerInitCwnd);
            Assert.Equal(exp.GetProperty("fragmentationRisk").GetString(), res.FragmentationRisk);
        }
    }

    [Fact]
    public void SharedGoldenVectors_MoscaHndlBoundaries_MatchExactRiskLevels()
    {
        var vectors = GoldenDoc.RootElement.GetProperty("moscaVectors");
        Assert.Equal(4, vectors.GetArrayLength());

        foreach (var vec in vectors.EnumerateArray())
        {
            var req = vec.GetProperty("request");
            var exp = vec.GetProperty("expected");

            var res = MoscaRiskEngine.Evaluate(new MoscaRiskRequest(
                DataShelfLifeYears: req.GetProperty("dataShelfLifeYears").GetDouble(),
                MigrationDurationYears: req.GetProperty("migrationDurationYears").GetDouble(),
                QuantumCrqcHorizonYears: req.GetProperty("quantumCrqcHorizonYears").GetDouble(),
                IsQuantumSafeSuite: req.GetProperty("isQuantumSafeSuite").GetBoolean(),
                BaseYear: req.GetProperty("baseYear").GetInt32()));

            Assert.Equal(exp.GetProperty("totalProtectionHorizonYears").GetDouble(), res.TotalProtectionHorizonYears);
            Assert.Equal(exp.GetProperty("exposureWindowYears").GetDouble(), res.ExposureWindowYears);
            Assert.Equal(exp.GetProperty("hndlActiveNow").GetBoolean(), res.HndlActiveNow);
            Assert.Equal(exp.GetProperty("riskLevel").GetString(), res.RiskLevel);
            Assert.Equal(exp.GetProperty("recommendedMigrationDeadlineYear").GetInt32(), res.RecommendedMigrationDeadlineYear);
        }
    }

    [Fact]
    public void SharedGoldenVectors_DeterministicHkdfAes256GcmHmacSeal_MatchesBitForBitAndRejects1BitTamper()
    {
        var vec = GoldenDoc.RootElement.GetProperty("hybridEnvelopeVector");
        var sealedEnv = EnvelopeCryptoEngine.Seal(new EnvelopeSealRequest(
            KeyId: vec.GetProperty("keyId").GetString()!,
            TenantId: vec.GetProperty("tenantId").GetString()!,
            SuiteId: vec.GetProperty("suiteId").GetString()!,
            Plaintext: vec.GetProperty("plaintext").GetString()!,
            ClassicalSharedSecretHex: vec.GetProperty("classicalSharedSecretHex").GetString()!,
            PqcSharedSecretHex: vec.GetProperty("pqcSharedSecretHex").GetString()!,
            SaltBase64: vec.GetProperty("saltBase64").GetString()!,
            NonceBase64: vec.GetProperty("nonceBase64").GetString()!));

        Assert.Equal(vec.GetProperty("expectedAssociatedData").GetString(), sealedEnv.AssociatedData);
        Assert.Equal(vec.GetProperty("expectedCiphertextBase64").GetString(), sealedEnv.CiphertextBase64);
        Assert.Equal(vec.GetProperty("expectedAuthTagBase64").GetString(), sealedEnv.AuthTagBase64);
        Assert.Equal(vec.GetProperty("expectedKeyCommitmentHmacHex").GetString(), sealedEnv.KeyCommitmentHmacHex);
        Assert.Equal(vec.GetProperty("expectedPlaintextSha256Hex").GetString(), sealedEnv.PlaintextSha256Hex);

        // Unseal valid envelope
        var ok = EnvelopeCryptoEngine.VerifyAndUnseal(new EnvelopeVerifyRequest(
            sealedEnv.KeyId, sealedEnv.TenantId, sealedEnv.SuiteId, sealedEnv.AssociatedData,
            sealedEnv.SaltBase64, sealedEnv.NonceBase64, sealedEnv.CiphertextBase64, sealedEnv.AuthTagBase64,
            sealedEnv.KeyCommitmentHmacHex, sealedEnv.ClassicalSharedSecretHex, sealedEnv.PqcSharedSecretHex));
        Assert.True(ok.Verified);
        Assert.True(ok.KeyCommitmentValid);
        Assert.Equal(vec.GetProperty("plaintext").GetString(), ok.RecoveredPlaintext);

        // 1-bit ciphertext tamper must reject with zero plaintext leakage
        var rawCt = Convert.FromBase64String(sealedEnv.CiphertextBase64);
        rawCt[0] ^= 0x01;
        var tampered = EnvelopeCryptoEngine.VerifyAndUnseal(new EnvelopeVerifyRequest(
            sealedEnv.KeyId, sealedEnv.TenantId, sealedEnv.SuiteId, sealedEnv.AssociatedData,
            sealedEnv.SaltBase64, sealedEnv.NonceBase64, Convert.ToBase64String(rawCt), sealedEnv.AuthTagBase64,
            sealedEnv.KeyCommitmentHmacHex, sealedEnv.ClassicalSharedSecretHex, sealedEnv.PqcSharedSecretHex));
        Assert.False(tampered.Verified);
        Assert.Null(tampered.RecoveredPlaintext);
    }

    [Fact]
    public void SharedGoldenVectors_KmsRotationAuditLedger_MatchesSha256HashChainAndDetectsTamper()
    {
        var vectors = GoldenDoc.RootElement.GetProperty("kmsAuditLedgerVectors");
        Assert.Equal(2, vectors.GetArrayLength());

        foreach (var vec in vectors.EnumerateArray())
        {
            var req = vec.GetProperty("request");
            var exp = vec.GetProperty("expected");

            var ledger = KmsRotationEngine.BuildAuditLedger(new KmsRotationRequest(
                VaultedSecretsCount: req.GetProperty("vaultedSecretsCount").GetInt64(),
                HsmClusterNodes: req.GetProperty("hsmClusterNodes").GetInt32(),
                TargetKekProfile: req.GetProperty("targetKekProfile").GetString()!,
                RewrapBatchSize: req.GetProperty("rewrapBatchSize").GetInt32(),
                MaxBackgroundCpuBudgetPct: req.GetProperty("maxBackgroundCpuBudgetPct").GetDouble(),
                DualWrapSoakHours: req.GetProperty("dualWrapSoakHours").GetInt32(),
                SimulateCanaryFault: req.GetProperty("simulateCanaryFault").GetBoolean()));

            Assert.True(ledger.ChainValid);
            Assert.Equal(exp.GetProperty("genesisHashHex").GetString(), ledger.GenesisHashHex);
            Assert.Equal(exp.GetProperty("rootHashHex").GetString(), ledger.RootHashHex);
            var expectedHashes = exp.GetProperty("entryHashes").EnumerateArray().Select(e => e.GetString()!).ToArray();
            Assert.Equal(expectedHashes, ledger.Entries.Select(e => e.EntryHashHex).ToArray());

            // Tampering entry #3 state must immediately break the SHA-256 chain at sequence 3
            var mutated = ledger.Entries.ToList();
            mutated[2] = mutated[2] with { State = "FORGED_BYPASS_STATE" };
            var check = KmsRotationEngine.VerifyAuditLedger(
                mutated,
                ledger.TargetKekProfile,
                ledger.VaultedSecretsCount,
                ledger.HsmClusterNodes);
            Assert.False(check.Valid);
            Assert.Equal(3, check.BrokenAtSequence);
        }
    }

    [Fact]
    public async Task Api_NewWave11Endpoints_NttSecurityAndAuditLedger_Return200WithExactData()
    {
        var nttResp = await _client.PostAsJsonAsync(
            "/api/v1/pqc/ntt-multiply",
            new NttMultiplyRequest([1, 2, 3, 5], [19, 23, 29, 31]));
        Assert.Equal(HttpStatusCode.OK, nttResp.StatusCode);
        var nttBody = await nttResp.Content.ReadFromJsonAsync<NttMultiplyResult>();
        Assert.NotNull(nttBody);
        Assert.True(nttBody.MatchesSchoolbookNegacyclic);
        Assert.Equal(19, nttBody.First16Coefficients[0]);

        var secResp = await _client.GetAsync("/api/v1/pqc/security-profiles");
        Assert.Equal(HttpStatusCode.OK, secResp.StatusCode);

        var ledgerResp = await _client.PostAsJsonAsync(
            "/api/v1/pqc/kms-audit-ledger",
            new KmsRotationRequest(VaultedSecretsCount: 10_000_000, HsmClusterNodes: 8));
        Assert.Equal(HttpStatusCode.OK, ledgerResp.StatusCode);
        var ledgerBody = await ledgerResp.Content.ReadFromJsonAsync<KmsAuditLedgerResult>();
        Assert.NotNull(ledgerBody);
        Assert.True(ledgerBody.ChainValid);
        Assert.Equal(5, ledgerBody.Entries.Count);
    }
}
