using PqcVault.Core.Engines;
using PqcVault.Core.Models;
using Xunit;

namespace PqcVault.Tests;

public sealed class EnvelopeCryptoTests
{
    [Fact]
    public void SealAndVerify_ValidHybridEnvelope_RecoversExactPlaintext()
    {
        const string payload = "{\"wireTransferId\":\"TX-2026-9941\",\"amountUsd\":4850000,\"currency\":\"USD\"}";

        var sealedEnv = EnvelopeCryptoEngine.Seal(new EnvelopeSealRequest(
            KeyId: "kms-mlkem768-prod-01",
            TenantId: "swiss-clearing-core",
            SuiteId: "X25519MLKEM768",
            Plaintext: payload));

        Assert.Equal("kms-mlkem768-prod-01|X25519MLKEM768|swiss-clearing-core", sealedEnv.AssociatedData);
        Assert.Equal(64, sealedEnv.KeyCommitmentHmacHex.Length);
        Assert.Equal(64, sealedEnv.PlaintextSha256Hex.Length);

        var verified = EnvelopeCryptoEngine.VerifyAndUnseal(new EnvelopeVerifyRequest(
            KeyId: sealedEnv.KeyId,
            TenantId: sealedEnv.TenantId,
            SuiteId: sealedEnv.SuiteId,
            AssociatedData: sealedEnv.AssociatedData,
            SaltBase64: sealedEnv.SaltBase64,
            NonceBase64: sealedEnv.NonceBase64,
            CiphertextBase64: sealedEnv.CiphertextBase64,
            AuthTagBase64: sealedEnv.AuthTagBase64,
            KeyCommitmentHmacHex: sealedEnv.KeyCommitmentHmacHex,
            ClassicalSharedSecretHex: sealedEnv.ClassicalSharedSecretHex,
            PqcSharedSecretHex: sealedEnv.PqcSharedSecretHex));

        Assert.True(verified.Verified);
        Assert.True(verified.KeyCommitmentValid);
        Assert.Equal(payload, verified.RecoveredPlaintext);
    }

    [Fact]
    public void VerifyAndUnseal_SingleBitCiphertextFlip_TriggersAesGcmTamperDetection()
    {
        var sealedEnv = EnvelopeCryptoEngine.Seal(new EnvelopeSealRequest(
            KeyId: "kms-prod-02",
            TenantId: "tenant-alpha",
            SuiteId: "X25519MLKEM768",
            Plaintext: "TOP-SECRET-SETTLEMENT-PAYLOAD-2026"));

        var rawCt = Convert.FromBase64String(sealedEnv.CiphertextBase64);
        rawCt[0] ^= 0x01; // Flip single least-significant bit
        var tamperedCt = Convert.ToBase64String(rawCt);

        var verified = EnvelopeCryptoEngine.VerifyAndUnseal(new EnvelopeVerifyRequest(
            sealedEnv.KeyId,
            sealedEnv.TenantId,
            sealedEnv.SuiteId,
            sealedEnv.AssociatedData,
            sealedEnv.SaltBase64,
            sealedEnv.NonceBase64,
            tamperedCt,
            sealedEnv.AuthTagBase64,
            sealedEnv.KeyCommitmentHmacHex,
            sealedEnv.ClassicalSharedSecretHex,
            sealedEnv.PqcSharedSecretHex));

        Assert.False(verified.Verified);
        Assert.Null(verified.RecoveredPlaintext);
        Assert.Contains("TAMPER DETECTED", verified.StatusMessage);
    }

    [Fact]
    public void VerifyAndUnseal_MutatedAssociatedData_FailsAuthentication()
    {
        var sealedEnv = EnvelopeCryptoEngine.Seal(new EnvelopeSealRequest(
            KeyId: "kms-prod-03",
            TenantId: "tenant-origin",
            SuiteId: "ML-KEM-1024",
            Plaintext: "ZERO-TRUST-RECORD"));

        var verified = EnvelopeCryptoEngine.VerifyAndUnseal(new EnvelopeVerifyRequest(
            sealedEnv.KeyId,
            sealedEnv.TenantId,
            sealedEnv.SuiteId,
            "kms-prod-03|ML-KEM-1024|tenant-attacker",
            sealedEnv.SaltBase64,
            sealedEnv.NonceBase64,
            sealedEnv.CiphertextBase64,
            sealedEnv.AuthTagBase64,
            sealedEnv.KeyCommitmentHmacHex,
            sealedEnv.ClassicalSharedSecretHex,
            sealedEnv.PqcSharedSecretHex));

        Assert.False(verified.Verified);
        Assert.Null(verified.RecoveredPlaintext);
    }

    [Fact]
    public void VerifyAndUnseal_TamperedKeyCommitmentHmac_IsRejected()
    {
        var sealedEnv = EnvelopeCryptoEngine.Seal(new EnvelopeSealRequest(
            KeyId: "kms-prod-04",
            TenantId: "tenant-gamma",
            SuiteId: "X25519MLKEM768",
            Plaintext: "KEY-COMMITMENT-CHECK"));

        var mutatedCommitment = (sealedEnv.KeyCommitmentHmacHex[0] == 'a' ? "b" : "a")
            + sealedEnv.KeyCommitmentHmacHex[1..];

        var verified = EnvelopeCryptoEngine.VerifyAndUnseal(new EnvelopeVerifyRequest(
            sealedEnv.KeyId,
            sealedEnv.TenantId,
            sealedEnv.SuiteId,
            sealedEnv.AssociatedData,
            sealedEnv.SaltBase64,
            sealedEnv.NonceBase64,
            sealedEnv.CiphertextBase64,
            sealedEnv.AuthTagBase64,
            mutatedCommitment,
            sealedEnv.ClassicalSharedSecretHex,
            sealedEnv.PqcSharedSecretHex));

        Assert.False(verified.Verified);
        Assert.False(verified.KeyCommitmentValid);
        Assert.Null(verified.RecoveredPlaintext);
    }

    [Fact]
    public void Seal_InvalidSharedSecretLength_ThrowsArgumentException()
    {
        Assert.Throws<ArgumentException>(() => EnvelopeCryptoEngine.Seal(new EnvelopeSealRequest(
            KeyId: "kms-05",
            TenantId: "tenant-err",
            SuiteId: "X25519MLKEM768",
            Plaintext: "test",
            ClassicalSharedSecretHex: "deadbeef")));
    }
}
