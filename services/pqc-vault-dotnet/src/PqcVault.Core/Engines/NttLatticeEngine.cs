using PqcVault.Core.Models;

namespace PqcVault.Core.Engines;

/// <summary>
/// Exact NIST FIPS 203 (ML-KEM) Number Theoretic Transform (NTT) polynomial ring arithmetic
/// over R_q = Z_q[X] / (X^256 + 1) with q = 3329 and primitive 256th root zeta = 17.
/// Verified against exact negacyclic schoolbook convolution in shared golden_vectors.json.
/// </summary>
public static class NttLatticeEngine
{
    public const int RingDimensionN = 256;
    public const int ModulusQ = 3329;
    public const int PrimitiveRootZeta = 17;
    public const int Inverse128ModQ = 3303; // 128 * 3303 = 422784 = 127 * 3329 + 1

    public static int BitRev7(int value)
    {
        var v = value & 0x7F;
        var reversed = 0;
        for (var bit = 0; bit < 7; bit++)
        {
            reversed = (reversed << 1) | ((v >> bit) & 1);
        }
        return reversed;
    }

    public static int ModQ(int value)
    {
        var r = value % ModulusQ;
        return r < 0 ? r + ModulusQ : r;
    }

    public static int ModPow(int baseVal, int exponent)
    {
        long result = 1;
        long b = ModQ(baseVal);
        var e = exponent;
        while (e > 0)
        {
            if ((e & 1) == 1)
            {
                result = (result * b) % ModulusQ;
            }
            b = (b * b) % ModulusQ;
            e >>= 1;
        }
        return (int)result;
    }

    public static int[] NormalizePolynomial(IReadOnlyList<int> coeffs)
    {
        ArgumentNullException.ThrowIfNull(coeffs);
        if (coeffs.Count > RingDimensionN)
        {
            throw new ArgumentException($"Polynomial length must not exceed {RingDimensionN}.", nameof(coeffs));
        }

        var normalized = new int[RingDimensionN];
        for (var i = 0; i < coeffs.Count; i++)
        {
            normalized[i] = ModQ(coeffs[i]);
        }
        return normalized;
    }

    /// <summary>FIPS 203 Algorithm 9: Forward NTT in R_3329.</summary>
    public static int[] ForwardNtt(IReadOnlyList<int> polynomial)
    {
        var f = NormalizePolynomial(polynomial);
        var i = 1;
        for (var len = 128; len >= 2; len >>= 1)
        {
            for (var start = 0; start < RingDimensionN; start += 2 * len)
            {
                var zeta = ModPow(PrimitiveRootZeta, BitRev7(i));
                i++;
                for (var j = start; j < start + len; j++)
                {
                    var t = (zeta * f[j + len]) % ModulusQ;
                    f[j + len] = ModQ(f[j] - t);
                    f[j] = (f[j] + t) % ModulusQ;
                }
            }
        }
        return f;
    }

    /// <summary>FIPS 203 Algorithm 10: Inverse NTT in R_3329.</summary>
    public static int[] InverseNtt(IReadOnlyList<int> nttForm)
    {
        var f = NormalizePolynomial(nttForm);
        var i = 127;
        for (var len = 2; len <= 128; len <<= 1)
        {
            for (var start = 0; start < RingDimensionN; start += 2 * len)
            {
                var zeta = ModPow(PrimitiveRootZeta, BitRev7(i));
                i--;
                for (var j = start; j < start + len; j++)
                {
                    var t = f[j];
                    f[j] = (t + f[j + len]) % ModulusQ;
                    f[j + len] = (zeta * ModQ(f[j + len] - t)) % ModulusQ;
                }
            }
        }
        for (var j = 0; j < RingDimensionN; j++)
        {
            f[j] = (f[j] * Inverse128ModQ) % ModulusQ;
        }
        return f;
    }

    /// <summary>FIPS 203 Algorithms 11 & 12: BaseCaseMultiply in NTT domain.</summary>
    public static int[] MultiplyNttDomain(IReadOnlyList<int> fHat, IReadOnlyList<int> gHat)
    {
        var a = NormalizePolynomial(fHat);
        var b = NormalizePolynomial(gHat);
        var h = new int[RingDimensionN];

        for (var i = 0; i < 128; i++)
        {
            var gamma = ModPow(PrimitiveRootZeta, 2 * BitRev7(i) + 1);
            var a0 = a[2 * i];
            var a1 = a[2 * i + 1];
            var b0 = b[2 * i];
            var b1 = b[2 * i + 1];

            var a1b1 = (a1 * b1) % ModulusQ;
            h[2 * i] = (a0 * b0 + a1b1 * gamma) % ModulusQ;
            h[2 * i + 1] = (a0 * b1 + a1 * b0) % ModulusQ;
        }
        return h;
    }

    /// <summary>Reference O(N^2) negacyclic schoolbook multiplication mod (X^256 + 1, 3329).</summary>
    public static int[] SchoolbookNegacyclicMultiply(IReadOnlyList<int> polyA, IReadOnlyList<int> polyB)
    {
        var a = NormalizePolynomial(polyA);
        var b = NormalizePolynomial(polyB);
        var res = new int[RingDimensionN];

        for (var i = 0; i < RingDimensionN; i++)
        {
            if (a[i] == 0) continue;
            for (var j = 0; j < RingDimensionN; j++)
            {
                if (b[j] == 0) continue;
                var prod = (a[i] * b[j]) % ModulusQ;
                var idx = i + j;
                if (idx < RingDimensionN)
                {
                    res[idx] = (res[idx] + prod) % ModulusQ;
                }
                else
                {
                    res[idx - RingDimensionN] = ModQ(res[idx - RingDimensionN] - prod);
                }
            }
        }
        return res;
    }

    public static NttMultiplyResult MultiplyAndVerify(NttMultiplyRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);
        var a = NormalizePolynomial(request.PolyA);
        var b = NormalizePolynomial(request.PolyB);

        var nttA = ForwardNtt(a);
        var nttB = ForwardNtt(b);
        var nttProd = MultiplyNttDomain(nttA, nttB);
        var nttResult = InverseNtt(nttProd);
        var schoolbookResult = SchoolbookNegacyclicMultiply(a, b);

        var exactMatch = true;
        var checksum = 0L;
        for (var i = 0; i < RingDimensionN; i++)
        {
            if (nttResult[i] != schoolbookResult[i])
            {
                exactMatch = false;
            }
            checksum = (checksum + (long)(i + 1) * nttResult[i]) % 1_000_000_007L;
        }

        return new NttMultiplyResult(
            RingDimensionN: RingDimensionN,
            ModulusQ: ModulusQ,
            PrimitiveRootZeta: PrimitiveRootZeta,
            ProductCoefficients: nttResult,
            First16Coefficients: nttResult[..16],
            NttProductFirst8: nttProd[..8],
            MatchesSchoolbookNegacyclic: exactMatch,
            WeightedChecksumMod1e9Plus7: checksum);
    }
}
