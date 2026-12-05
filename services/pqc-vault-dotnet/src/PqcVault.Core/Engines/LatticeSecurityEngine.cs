using PqcVault.Core.Models;

namespace PqcVault.Core.Engines;

/// <summary>
/// Deterministic post-quantum security bit-strength evaluator comparing
/// NIST FIPS 203/204 BKZ Core-SVP classical &amp; quantum hardness against
/// Grover symmetric quadratic search and Shor's algorithm CRQC logical-qubit requirements.
/// </summary>
public static class LatticeSecurityEngine
{
    public static readonly IReadOnlyDictionary<string, SecurityBitStrengthProfile> Profiles =
        new Dictionary<string, SecurityBitStrengthProfile>(StringComparer.OrdinalIgnoreCase)
        {
            ["ML-KEM-512"] = new(
                AlgorithmId: "ML-KEM-512",
                Standard: "NIST FIPS 203",
                NistCategory: 1,
                ClassicalBits: 118,
                QuantumCoreSvpOrGroverBits: 107,
                GroverSymmetricEquivalentBits: 128,
                ShorBroken: false,
                ShorLogicalQubitsRequired: null,
                LatticeDimensionN: 512,
                ModulusQ: 3329,
                HardnessAssumption: "Module-LWE (k=2, n=256, q=3329)"),
            ["ML-KEM-768"] = new(
                AlgorithmId: "ML-KEM-768",
                Standard: "NIST FIPS 203",
                NistCategory: 3,
                ClassicalBits: 183,
                QuantumCoreSvpOrGroverBits: 166,
                GroverSymmetricEquivalentBits: 192,
                ShorBroken: false,
                ShorLogicalQubitsRequired: null,
                LatticeDimensionN: 768,
                ModulusQ: 3329,
                HardnessAssumption: "Module-LWE (k=3, n=256, q=3329)"),
            ["ML-KEM-1024"] = new(
                AlgorithmId: "ML-KEM-1024",
                Standard: "NIST FIPS 203",
                NistCategory: 5,
                ClassicalBits: 256,
                QuantumCoreSvpOrGroverBits: 232,
                GroverSymmetricEquivalentBits: 256,
                ShorBroken: false,
                ShorLogicalQubitsRequired: null,
                LatticeDimensionN: 1024,
                ModulusQ: 3329,
                HardnessAssumption: "Module-LWE (k=4, n=256, q=3329)"),
            ["ML-DSA-44"] = new(
                AlgorithmId: "ML-DSA-44",
                Standard: "NIST FIPS 204",
                NistCategory: 2,
                ClassicalBits: 128,
                QuantumCoreSvpOrGroverBits: 116,
                GroverSymmetricEquivalentBits: 128,
                ShorBroken: false,
                ShorLogicalQubitsRequired: null,
                LatticeDimensionN: 1024,
                ModulusQ: 8380417,
                HardnessAssumption: "Module-LWE / Module-SIS (k=4, l=4, q=8380417)"),
            ["ML-DSA-65"] = new(
                AlgorithmId: "ML-DSA-65",
                Standard: "NIST FIPS 204",
                NistCategory: 3,
                ClassicalBits: 192,
                QuantumCoreSvpOrGroverBits: 174,
                GroverSymmetricEquivalentBits: 192,
                ShorBroken: false,
                ShorLogicalQubitsRequired: null,
                LatticeDimensionN: 1536,
                ModulusQ: 8380417,
                HardnessAssumption: "Module-LWE / Module-SIS (k=6, l=5, q=8380417)"),
            ["ML-DSA-87"] = new(
                AlgorithmId: "ML-DSA-87",
                Standard: "NIST FIPS 204",
                NistCategory: 5,
                ClassicalBits: 255,
                QuantumCoreSvpOrGroverBits: 231,
                GroverSymmetricEquivalentBits: 256,
                ShorBroken: false,
                ShorLogicalQubitsRequired: null,
                LatticeDimensionN: 2048,
                ModulusQ: 8380417,
                HardnessAssumption: "Module-LWE / Module-SIS (k=8, l=7, q=8380417)"),
            ["X25519"] = new(
                AlgorithmId: "X25519",
                Standard: "RFC 7748",
                NistCategory: 0,
                ClassicalBits: 128,
                QuantumCoreSvpOrGroverBits: 0,
                GroverSymmetricEquivalentBits: 0,
                ShorBroken: true,
                ShorLogicalQubitsRequired: 2330,
                LatticeDimensionN: 0,
                ModulusQ: 0,
                HardnessAssumption: "Curve25519 ECDLP (Broken by Shor)"),
            ["ECDSA-P256"] = new(
                AlgorithmId: "ECDSA-P256",
                Standard: "FIPS 186-5",
                NistCategory: 0,
                ClassicalBits: 128,
                QuantumCoreSvpOrGroverBits: 0,
                GroverSymmetricEquivalentBits: 0,
                ShorBroken: true,
                ShorLogicalQubitsRequired: 2330,
                LatticeDimensionN: 0,
                ModulusQ: 0,
                HardnessAssumption: "NIST P-256 ECDLP (Broken by Shor)"),
            ["RSA-2048"] = new(
                AlgorithmId: "RSA-2048",
                Standard: "PKCS #1 v2.2",
                NistCategory: 0,
                ClassicalBits: 112,
                QuantumCoreSvpOrGroverBits: 0,
                GroverSymmetricEquivalentBits: 0,
                ShorBroken: true,
                ShorLogicalQubitsRequired: 4098,
                LatticeDimensionN: 0,
                ModulusQ: 0,
                HardnessAssumption: "Integer Factorization IFP (Broken by Shor)"),
            ["AES-128-GCM"] = new(
                AlgorithmId: "AES-128-GCM",
                Standard: "NIST SP 800-38D",
                NistCategory: 0,
                ClassicalBits: 128,
                QuantumCoreSvpOrGroverBits: 64,
                GroverSymmetricEquivalentBits: 64,
                ShorBroken: false,
                ShorLogicalQubitsRequired: null,
                LatticeDimensionN: 0,
                ModulusQ: 0,
                HardnessAssumption: "Grover Quadratic Search (2^64)"),
            ["AES-256-GCM"] = new(
                AlgorithmId: "AES-256-GCM",
                Standard: "NIST SP 800-38D",
                NistCategory: 5,
                ClassicalBits: 256,
                QuantumCoreSvpOrGroverBits: 128,
                GroverSymmetricEquivalentBits: 128,
                ShorBroken: false,
                ShorLogicalQubitsRequired: null,
                LatticeDimensionN: 0,
                ModulusQ: 0,
                HardnessAssumption: "Grover Quadratic Search (2^128, CNSA 2.0)")
        };

    public static SecurityBitStrengthProfile Evaluate(string algorithmId)
    {
        if (!Profiles.TryGetValue(algorithmId.Trim(), out var profile))
        {
            throw new ArgumentException($"Unknown cryptographic algorithm '{algorithmId}'.", nameof(algorithmId));
        }

        return profile;
    }

    public static int EvaluateGroverPostQuantumBits(int symmetricKeyBits)
    {
        var clamped = Math.Clamp(symmetricKeyBits, 64, 512);
        return clamped / 2;
    }
}
