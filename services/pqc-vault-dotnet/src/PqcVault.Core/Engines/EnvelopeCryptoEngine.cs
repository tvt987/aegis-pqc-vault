using System.Security.Cryptography;
using System.Text;
using PqcVault.Core.Models;

namespace PqcVault.Core.Engines;

/// <summary>
/// Real .NET System.Security.Cryptography Zero-Trust Hybrid Envelope Sealer.
/// Combines classical (X25519) + post-quantum (ML-KEM) shared secrets via HKDF-SHA256
/// (RFC 5869 / NIST SP 800-56C hybrid KDF combiner), seals payloads with AES-256-GCM AEAD,
/// and binds an HMAC-SHA256 key-commitment digest.
/// </summary>
public static class EnvelopeCryptoEngine
{
    private const int KeyBytes = 32;
    private const int NonceBytes = 12;
    private const int TagBytes = 16;
    private const int SaltBytes = 32;

    public static EnvelopeSealResult Seal(EnvelopeSealRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        if (string.IsNullOrWhiteSpace(request.KeyId))
        {
            throw new ArgumentException("KeyId is required.", nameof(request));
        }

        if (string.IsNullOrWhiteSpace(request.TenantId))
        {
            throw new ArgumentException("TenantId is required.", nameof(request));
        }

        var suiteId = string.IsNullOrWhiteSpace(request.SuiteId)
            ? "X25519MLKEM768"
            : request.SuiteId.Trim();

        var classicalSecret = ParseOrGenerateSecret(request.ClassicalSharedSecretHex);
        var pqcSecret = ParseOrGenerateSecret(request.PqcSharedSecretHex);

        var salt = ParseOrGenerateBase64(request.SaltBase64, SaltBytes, nameof(request.SaltBase64));
        var nonce = ParseOrGenerateBase64(request.NonceBase64, NonceBytes, nameof(request.NonceBase64));

        var associatedData = $"{request.KeyId.Trim()}|{suiteId}|{request.TenantId.Trim()}";
        var aadBytes = Encoding.UTF8.GetBytes(associatedData);
        var plaintextBytes = Encoding.UTF8.GetBytes(request.Plaintext ?? string.Empty);

        var (cek, commitmentKey) = DeriveHybridKeys(classicalSecret, pqcSecret, salt, aadBytes);

        var ciphertext = new byte[plaintextBytes.Length];
        var tag = new byte[TagBytes];

        using (var aesGcm = new AesGcm(cek, TagBytes))
        {
            aesGcm.Encrypt(nonce, plaintextBytes, ciphertext, tag, aadBytes);
        }

        var keyCommitment = ComputeKeyCommitment(commitmentKey, nonce, aadBytes, ciphertext, tag);
        var plaintextDigest = SHA256.HashData(plaintextBytes);

        CryptographicOperations.ZeroMemory(cek);
        CryptographicOperations.ZeroMemory(commitmentKey);

        return new EnvelopeSealResult(
            KeyId: request.KeyId.Trim(),
            TenantId: request.TenantId.Trim(),
            SuiteId: suiteId,
            KdfAlgorithm: "HKDF-SHA256 (Hybrid X25519 || ML-KEM Combiner)",
            AeadAlgorithm: "AES-256-GCM (96-bit Nonce, 128-bit Tag)",
            AssociatedData: associatedData,
            SaltBase64: Convert.ToBase64String(salt),
            NonceBase64: Convert.ToBase64String(nonce),
            CiphertextBase64: Convert.ToBase64String(ciphertext),
            AuthTagBase64: Convert.ToBase64String(tag),
            KeyCommitmentHmacHex: Convert.ToHexString(keyCommitment).ToLowerInvariant(),
            PlaintextSha256Hex: Convert.ToHexString(plaintextDigest).ToLowerInvariant(),
            ClassicalSharedSecretHex: Convert.ToHexString(classicalSecret).ToLowerInvariant(),
            PqcSharedSecretHex: Convert.ToHexString(pqcSecret).ToLowerInvariant(),
            SealedAtUtc: DateTimeOffset.UtcNow);
    }

    public static EnvelopeVerifyResult VerifyAndUnseal(EnvelopeVerifyRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        try
        {
            var classicalSecret = Convert.FromHexString(request.ClassicalSharedSecretHex);
            var pqcSecret = Convert.FromHexString(request.PqcSharedSecretHex);
            var salt = Convert.FromBase64String(request.SaltBase64);
            var nonce = Convert.FromBase64String(request.NonceBase64);
            var ciphertext = Convert.FromBase64String(request.CiphertextBase64);
            var tag = Convert.FromBase64String(request.AuthTagBase64);
            var suppliedCommitment = Convert.FromHexString(request.KeyCommitmentHmacHex);

            if (nonce.Length != NonceBytes || tag.Length != TagBytes)
            {
                return new EnvelopeVerifyResult(false, null, false, "Invalid AES-256-GCM nonce or authentication tag length.");
            }

            var aadBytes = Encoding.UTF8.GetBytes(request.AssociatedData);
            var (cek, commitmentKey) = DeriveHybridKeys(classicalSecret, pqcSecret, salt, aadBytes);

            try
            {
                var expectedCommitment = ComputeKeyCommitment(commitmentKey, nonce, aadBytes, ciphertext, tag);
                var commitmentValid = CryptographicOperations.FixedTimeEquals(expectedCommitment, suppliedCommitment);

                var plaintext = new byte[ciphertext.Length];
                using (var aesGcm = new AesGcm(cek, TagBytes))
                {
                    aesGcm.Decrypt(nonce, ciphertext, tag, plaintext, aadBytes);
                }

                if (!commitmentValid)
                {
                    return new EnvelopeVerifyResult(
                        Verified: false,
                        RecoveredPlaintext: null,
                        KeyCommitmentValid: false,
                        StatusMessage: "HMAC-SHA256 key-commitment mismatch detected.");
                }

                return new EnvelopeVerifyResult(
                    Verified: true,
                    RecoveredPlaintext: Encoding.UTF8.GetString(plaintext),
                    KeyCommitmentValid: true,
                    StatusMessage: "AES-256-GCM tag and HMAC-SHA256 key-commitment verified.");
            }
            catch (AuthenticationTagMismatchException)
            {
                return new EnvelopeVerifyResult(
                    Verified: false,
                    RecoveredPlaintext: null,
                    KeyCommitmentValid: false,
                    StatusMessage: "TAMPER DETECTED: AES-256-GCM authentication tag verification failed.");
            }
            finally
            {
                CryptographicOperations.ZeroMemory(cek);
                CryptographicOperations.ZeroMemory(commitmentKey);
            }
        }
        catch (FormatException ex)
        {
            return new EnvelopeVerifyResult(false, null, false, $"Malformed envelope encoding: {ex.Message}");
        }
    }

    private static byte[] ParseOrGenerateSecret(string? hex)
    {
        if (string.IsNullOrWhiteSpace(hex))
        {
            return RandomNumberGenerator.GetBytes(KeyBytes);
        }

        var decoded = Convert.FromHexString(hex.Trim());
        if (decoded.Length != KeyBytes)
        {
            throw new ArgumentException($"Shared secret must be exactly {KeyBytes} bytes ({KeyBytes * 2} hex chars).", nameof(hex));
        }

        return decoded;
    }

    private static byte[] ParseOrGenerateBase64(string? base64, int expectedLength, string paramName)
    {
        if (string.IsNullOrWhiteSpace(base64))
        {
            return RandomNumberGenerator.GetBytes(expectedLength);
        }

        var decoded = Convert.FromBase64String(base64.Trim());
        if (decoded.Length != expectedLength)
        {
            throw new ArgumentException($"Parameter '{paramName}' must decode to exactly {expectedLength} bytes.", paramName);
        }

        return decoded;
    }

    private static (byte[] Cek, byte[] CommitmentKey) DeriveHybridKeys(
        byte[] classicalSecret,
        byte[] pqcSecret,
        byte[] salt,
        byte[] aadBytes)
    {
        // Hybrid combiner: IKM = classicalSecret || pqcSecret
        var ikm = new byte[classicalSecret.Length + pqcSecret.Length];
        Buffer.BlockCopy(classicalSecret, 0, ikm, 0, classicalSecret.Length);
        Buffer.BlockCopy(pqcSecret, 0, ikm, classicalSecret.Length, pqcSecret.Length);

        var infoPrefix = Encoding.UTF8.GetBytes("aegis-pqc-vault:v1:hybrid-envelope:");
        var info = new byte[infoPrefix.Length + aadBytes.Length];
        Buffer.BlockCopy(infoPrefix, 0, info, 0, infoPrefix.Length);
        Buffer.BlockCopy(aadBytes, 0, info, infoPrefix.Length, aadBytes.Length);

        var prkMaterial = HKDF.DeriveKey(HashAlgorithmName.SHA256, ikm, KeyBytes * 2, salt, info);
        CryptographicOperations.ZeroMemory(ikm);

        var cek = new byte[KeyBytes];
        var commitmentKey = new byte[KeyBytes];
        Buffer.BlockCopy(prkMaterial, 0, cek, 0, KeyBytes);
        Buffer.BlockCopy(prkMaterial, KeyBytes, commitmentKey, 0, KeyBytes);
        CryptographicOperations.ZeroMemory(prkMaterial);

        return (cek, commitmentKey);
    }

    private static byte[] ComputeKeyCommitment(
        byte[] commitmentKey,
        byte[] nonce,
        byte[] aadBytes,
        byte[] ciphertext,
        byte[] tag)
    {
        using var hmac = new HMACSHA256(commitmentKey);
        var buffer = new byte[nonce.Length + aadBytes.Length + ciphertext.Length + tag.Length];
        var offset = 0;
        Buffer.BlockCopy(nonce, 0, buffer, offset, nonce.Length);
        offset += nonce.Length;
        Buffer.BlockCopy(aadBytes, 0, buffer, offset, aadBytes.Length);
        offset += aadBytes.Length;
        Buffer.BlockCopy(ciphertext, 0, buffer, offset, ciphertext.Length);
        offset += ciphertext.Length;
        Buffer.BlockCopy(tag, 0, buffer, offset, tag.Length);

        return hmac.ComputeHash(buffer);
    }
}
