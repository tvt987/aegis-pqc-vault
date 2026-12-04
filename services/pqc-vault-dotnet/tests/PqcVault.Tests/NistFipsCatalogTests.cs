using PqcVault.Core.Catalog;
using Xunit;

namespace PqcVault.Tests;

public sealed class NistFipsCatalogTests
{
    [Theory]
    [InlineData("ML-KEM-512", 1, 800, 1632, 768, 32, 2, 3329)]
    [InlineData("ML-KEM-768", 3, 1184, 2400, 1088, 32, 3, 3329)]
    [InlineData("ML-KEM-1024", 5, 1568, 3168, 1568, 32, 4, 3329)]
    public void Fips203_MlKem_ByteConstants_MatchStandard(
        string id,
        int expectedCat,
        int expectedPk,
        int expectedSk,
        int expectedCt,
        int expectedSs,
        int expectedK,
        int expectedQ)
    {
        var spec = NistFipsCatalog.GetPrimitive(id);

        Assert.Equal("NIST FIPS 203", spec.Standard);
        Assert.Equal(expectedCat, spec.SecurityCategory);
        Assert.Equal(expectedPk, spec.PublicKeyBytes);
        Assert.Equal(expectedSk, spec.PrivateKeyBytes);
        Assert.Equal(expectedCt, spec.CiphertextOrSignatureBytes);
        Assert.Equal(expectedSs, spec.SharedSecretBytes);
        Assert.Equal(expectedK, spec.ModuleRankK);
        Assert.Equal(expectedQ, spec.ModulusQ);
        Assert.True(spec.IsQuantumSafe);
    }

    [Theory]
    [InlineData("ML-DSA-44", 2, 1312, 2560, 2420)]
    [InlineData("ML-DSA-65", 3, 1952, 4032, 3309)]
    [InlineData("ML-DSA-87", 5, 2592, 4896, 4627)]
    public void Fips204_MlDsa_ByteConstants_MatchStandard(
        string id,
        int expectedCat,
        int expectedPk,
        int expectedSk,
        int expectedSig)
    {
        var spec = NistFipsCatalog.GetPrimitive(id);

        Assert.Equal("NIST FIPS 204", spec.Standard);
        Assert.Equal(expectedCat, spec.SecurityCategory);
        Assert.Equal(expectedPk, spec.PublicKeyBytes);
        Assert.Equal(expectedSk, spec.PrivateKeyBytes);
        Assert.Equal(expectedSig, spec.CiphertextOrSignatureBytes);
        Assert.True(spec.IsQuantumSafe);
    }

    [Fact]
    public void HybridTlsSuite_X25519MlKem768_CombinesExactKeyShareBytes()
    {
        var suite = NistFipsCatalog.GetTlsSuite("TLS13_X25519MLKEM768_ECDSA");

        Assert.Equal(32 + 1184, suite.ClientKeyShareBytes);
        Assert.Equal(32 + 1088, suite.ServerKeyShareBytes);
        Assert.True(suite.IsHybrid);
        Assert.True(suite.IsQuantumSafe);
        Assert.Equal(3, suite.NistSecurityCategory);
        Assert.Contains("0x11EC", suite.IanaCodePoint);
    }

    [Fact]
    public void UnknownPrimitive_ThrowsArgumentException()
    {
        Assert.Throws<ArgumentException>(() => NistFipsCatalog.GetPrimitive("KYBER-LEGACY-INVALID"));
    }

    [Fact]
    public void UnknownTlsSuite_ThrowsArgumentException()
    {
        Assert.Throws<ArgumentException>(() => NistFipsCatalog.GetTlsSuite("TLS10_RC4_MD5"));
    }
}
