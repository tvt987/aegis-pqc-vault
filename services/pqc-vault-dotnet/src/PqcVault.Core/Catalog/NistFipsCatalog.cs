using PqcVault.Core.Models;

namespace PqcVault.Core.Catalog;

/// <summary>
/// Authoritative NIST FIPS 203 (ML-KEM), FIPS 204 (ML-DSA), and Classical baseline
/// parameter sets and TLS 1.3 hybrid handshake profiles.
/// </summary>
public static class NistFipsCatalog
{
    public static readonly IReadOnlyDictionary<string, AlgorithmParameterSet> Primitives =
        new Dictionary<string, AlgorithmParameterSet>(StringComparer.OrdinalIgnoreCase)
        {
            ["ML-KEM-512"] = new(
                Id: "ML-KEM-512",
                Standard: "NIST FIPS 203",
                Kind: PqcPrimitiveKind.Kem,
                SecurityCategory: 1,
                PublicKeyBytes: 800,
                PrivateKeyBytes: 1632,
                CiphertextOrSignatureBytes: 768,
                SharedSecretBytes: 32,
                ModuleRankK: 2,
                ModulusQ: 3329,
                IsQuantumSafe: true,
                KeyGenOrSignMs: 0.015,
                EncapsOrVerifyMs: 0.018,
                DecapsMs: 0.021),

            ["ML-KEM-768"] = new(
                Id: "ML-KEM-768",
                Standard: "NIST FIPS 203",
                Kind: PqcPrimitiveKind.Kem,
                SecurityCategory: 3,
                PublicKeyBytes: 1184,
                PrivateKeyBytes: 2400,
                CiphertextOrSignatureBytes: 1088,
                SharedSecretBytes: 32,
                ModuleRankK: 3,
                ModulusQ: 3329,
                IsQuantumSafe: true,
                KeyGenOrSignMs: 0.024,
                EncapsOrVerifyMs: 0.028,
                DecapsMs: 0.032),

            ["ML-KEM-1024"] = new(
                Id: "ML-KEM-1024",
                Standard: "NIST FIPS 203",
                Kind: PqcPrimitiveKind.Kem,
                SecurityCategory: 5,
                PublicKeyBytes: 1568,
                PrivateKeyBytes: 3168,
                CiphertextOrSignatureBytes: 1568,
                SharedSecretBytes: 32,
                ModuleRankK: 4,
                ModulusQ: 3329,
                IsQuantumSafe: true,
                KeyGenOrSignMs: 0.035,
                EncapsOrVerifyMs: 0.041,
                DecapsMs: 0.046),

            ["ML-DSA-44"] = new(
                Id: "ML-DSA-44",
                Standard: "NIST FIPS 204",
                Kind: PqcPrimitiveKind.DigitalSignature,
                SecurityCategory: 2,
                PublicKeyBytes: 1312,
                PrivateKeyBytes: 2560,
                CiphertextOrSignatureBytes: 2420,
                SharedSecretBytes: 0,
                ModuleRankK: 4,
                ModulusQ: 8380417,
                IsQuantumSafe: true,
                KeyGenOrSignMs: 0.110,
                EncapsOrVerifyMs: 0.038,
                DecapsMs: 0.0),

            ["ML-DSA-65"] = new(
                Id: "ML-DSA-65",
                Standard: "NIST FIPS 204",
                Kind: PqcPrimitiveKind.DigitalSignature,
                SecurityCategory: 3,
                PublicKeyBytes: 1952,
                PrivateKeyBytes: 4032,
                CiphertextOrSignatureBytes: 3309,
                SharedSecretBytes: 0,
                ModuleRankK: 6,
                ModulusQ: 8380417,
                IsQuantumSafe: true,
                KeyGenOrSignMs: 0.165,
                EncapsOrVerifyMs: 0.054,
                DecapsMs: 0.0),

            ["ML-DSA-87"] = new(
                Id: "ML-DSA-87",
                Standard: "NIST FIPS 204",
                Kind: PqcPrimitiveKind.DigitalSignature,
                SecurityCategory: 5,
                PublicKeyBytes: 2592,
                PrivateKeyBytes: 4896,
                CiphertextOrSignatureBytes: 4627,
                SharedSecretBytes: 0,
                ModuleRankK: 8,
                ModulusQ: 8380417,
                IsQuantumSafe: true,
                KeyGenOrSignMs: 0.215,
                EncapsOrVerifyMs: 0.082,
                DecapsMs: 0.0),

            ["X25519"] = new(
                Id: "X25519",
                Standard: "RFC 7748",
                Kind: PqcPrimitiveKind.ClassicalKeyExchange,
                SecurityCategory: 0,
                PublicKeyBytes: 32,
                PrivateKeyBytes: 32,
                CiphertextOrSignatureBytes: 32,
                SharedSecretBytes: 32,
                ModuleRankK: 0,
                ModulusQ: 0,
                IsQuantumSafe: false,
                KeyGenOrSignMs: 0.018,
                EncapsOrVerifyMs: 0.024,
                DecapsMs: 0.024),

            ["ECDSA-P256"] = new(
                Id: "ECDSA-P256",
                Standard: "FIPS 186-5",
                Kind: PqcPrimitiveKind.ClassicalSignature,
                SecurityCategory: 0,
                PublicKeyBytes: 65,
                PrivateKeyBytes: 32,
                CiphertextOrSignatureBytes: 72,
                SharedSecretBytes: 0,
                ModuleRankK: 0,
                ModulusQ: 0,
                IsQuantumSafe: false,
                KeyGenOrSignMs: 0.068,
                EncapsOrVerifyMs: 0.145,
                DecapsMs: 0.0),

            ["RSA-2048"] = new(
                Id: "RSA-2048",
                Standard: "PKCS #1 v2.2",
                Kind: PqcPrimitiveKind.ClassicalSignature,
                SecurityCategory: 0,
                PublicKeyBytes: 294,
                PrivateKeyBytes: 1192,
                CiphertextOrSignatureBytes: 256,
                SharedSecretBytes: 0,
                ModuleRankK: 0,
                ModulusQ: 0,
                IsQuantumSafe: false,
                KeyGenOrSignMs: 1.120,
                EncapsOrVerifyMs: 0.048,
                DecapsMs: 0.0)
        };

    public static readonly IReadOnlyDictionary<string, TlsSuiteProfile> TlsSuites = BuildSuites();

    private static IReadOnlyDictionary<string, TlsSuiteProfile> BuildSuites()
    {
        var x25519 = Primitives["X25519"];
        var ecdsa = Primitives["ECDSA-P256"];
        var rsa = Primitives["RSA-2048"];
        var kem768 = Primitives["ML-KEM-768"];
        var kem1024 = Primitives["ML-KEM-1024"];
        var dsa65 = Primitives["ML-DSA-65"];
        var dsa87 = Primitives["ML-DSA-87"];

        var suites = new TlsSuiteProfile[]
        {
            new(
                SuiteId: "TLS13_RSA2048_LEGACY",
                DisplayName: "Legacy RSA-2048 + X25519 (Shor Vulnerable)",
                IanaCodePoint: "0x001D / RSA-PSS",
                KeyExchangeAlgorithm: "X25519",
                SignatureAlgorithm: "RSA-2048",
                ClientKeyShareBytes: x25519.PublicKeyBytes,
                ServerKeyShareBytes: x25519.CiphertextOrSignatureBytes,
                SigPublicKeyBytes: rsa.PublicKeyBytes,
                SigBytes: rsa.CiphertextOrSignatureBytes,
                KemCpuMs: x25519.KeyGenOrSignMs + x25519.EncapsOrVerifyMs + x25519.DecapsMs,
                SigSignMs: rsa.KeyGenOrSignMs,
                SigVerifyMs: rsa.EncapsOrVerifyMs,
                IsHybrid: false,
                IsQuantumSafe: false,
                NistSecurityCategory: 0),

            new(
                SuiteId: "TLS13_X25519_ECDSA_P256",
                DisplayName: "Classical X25519 + ECDSA-P256 (Baseline)",
                IanaCodePoint: "0x001D / 0x0403",
                KeyExchangeAlgorithm: "X25519",
                SignatureAlgorithm: "ECDSA-P256",
                ClientKeyShareBytes: x25519.PublicKeyBytes,
                ServerKeyShareBytes: x25519.CiphertextOrSignatureBytes,
                SigPublicKeyBytes: ecdsa.PublicKeyBytes,
                SigBytes: ecdsa.CiphertextOrSignatureBytes,
                KemCpuMs: x25519.KeyGenOrSignMs + x25519.EncapsOrVerifyMs + x25519.DecapsMs,
                SigSignMs: ecdsa.KeyGenOrSignMs,
                SigVerifyMs: ecdsa.EncapsOrVerifyMs,
                IsHybrid: false,
                IsQuantumSafe: false,
                NistSecurityCategory: 0),

            new(
                SuiteId: "TLS13_X25519MLKEM768_ECDSA",
                DisplayName: "Hybrid X25519MLKEM768 + ECDSA-P256 (IETF 2026)",
                IanaCodePoint: "0x11EC / 0x0403",
                KeyExchangeAlgorithm: "X25519MLKEM768",
                SignatureAlgorithm: "ECDSA-P256",
                ClientKeyShareBytes: x25519.PublicKeyBytes + kem768.PublicKeyBytes,
                ServerKeyShareBytes: x25519.CiphertextOrSignatureBytes + kem768.CiphertextOrSignatureBytes,
                SigPublicKeyBytes: ecdsa.PublicKeyBytes,
                SigBytes: ecdsa.CiphertextOrSignatureBytes,
                KemCpuMs: (x25519.KeyGenOrSignMs + x25519.EncapsOrVerifyMs + x25519.DecapsMs) +
                          (kem768.KeyGenOrSignMs + kem768.EncapsOrVerifyMs + kem768.DecapsMs),
                SigSignMs: ecdsa.KeyGenOrSignMs,
                SigVerifyMs: ecdsa.EncapsOrVerifyMs,
                IsHybrid: true,
                IsQuantumSafe: true,
                NistSecurityCategory: 3),

            new(
                SuiteId: "TLS13_X25519MLKEM768_MLDSA65",
                DisplayName: "Hybrid X25519MLKEM768 + ML-DSA-65 Cert Chain",
                IanaCodePoint: "0x11EC / 0x0905",
                KeyExchangeAlgorithm: "X25519MLKEM768",
                SignatureAlgorithm: "ML-DSA-65",
                ClientKeyShareBytes: x25519.PublicKeyBytes + kem768.PublicKeyBytes,
                ServerKeyShareBytes: x25519.CiphertextOrSignatureBytes + kem768.CiphertextOrSignatureBytes,
                SigPublicKeyBytes: dsa65.PublicKeyBytes,
                SigBytes: dsa65.CiphertextOrSignatureBytes,
                KemCpuMs: (x25519.KeyGenOrSignMs + x25519.EncapsOrVerifyMs + x25519.DecapsMs) +
                          (kem768.KeyGenOrSignMs + kem768.EncapsOrVerifyMs + kem768.DecapsMs),
                SigSignMs: dsa65.KeyGenOrSignMs,
                SigVerifyMs: dsa65.EncapsOrVerifyMs,
                IsHybrid: true,
                IsQuantumSafe: true,
                NistSecurityCategory: 3),

            new(
                SuiteId: "TLS13_MLKEM1024_MLDSA87",
                DisplayName: "CNSA 2.0 Pure ML-KEM-1024 + ML-DSA-87 (Cat 5)",
                IanaCodePoint: "0x0202 / 0x0906",
                KeyExchangeAlgorithm: "ML-KEM-1024",
                SignatureAlgorithm: "ML-DSA-87",
                ClientKeyShareBytes: kem1024.PublicKeyBytes,
                ServerKeyShareBytes: kem1024.CiphertextOrSignatureBytes,
                SigPublicKeyBytes: dsa87.PublicKeyBytes,
                SigBytes: dsa87.CiphertextOrSignatureBytes,
                KemCpuMs: kem1024.KeyGenOrSignMs + kem1024.EncapsOrVerifyMs + kem1024.DecapsMs,
                SigSignMs: dsa87.KeyGenOrSignMs,
                SigVerifyMs: dsa87.EncapsOrVerifyMs,
                IsHybrid: false,
                IsQuantumSafe: true,
                NistSecurityCategory: 5)
        };

        return suites.ToDictionary(s => s.SuiteId, StringComparer.OrdinalIgnoreCase);
    }

    public static AlgorithmParameterSet GetPrimitive(string id)
    {
        if (!Primitives.TryGetValue(id, out var paramSet))
        {
            throw new ArgumentException($"Unknown cryptographic primitive '{id}'.", nameof(id));
        }

        return paramSet;
    }

    public static TlsSuiteProfile GetTlsSuite(string suiteId)
    {
        if (!TlsSuites.TryGetValue(suiteId, out var suite))
        {
            throw new ArgumentException($"Unknown TLS suite '{suiteId}'.", nameof(suiteId));
        }

        return suite;
    }
}
