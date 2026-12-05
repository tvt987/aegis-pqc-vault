import {
  aes256GcmDecryptPure,
  aes256GcmEncryptPure,
  constantTimeEqual,
  hkdfSha256,
  hmacSha256,
  sha256Bytes
} from './pureCryptoPrimitives';

export interface HybridEnvelopeRecord {
  keyId: string;
  tenantId: string;
  suiteId: string;
  kdfAlgorithm: string;
  aeadAlgorithm: string;
  engineProvider: 'WEBCRYPTO_SUBTLE' | 'DETERMINISTIC_PURE_TS';
  associatedData: string;
  saltBase64: string;
  nonceBase64: string;
  ciphertextBase64: string;
  authTagBase64: string;
  keyCommitmentHmacHex: string;
  plaintextSha256Hex: string;
  classicalSharedSecretHex: string;
  pqcSharedSecretHex: string;
  sealedAtIso: string;
}

export interface HybridEnvelopeVerifyResult {
  verified: boolean;
  recoveredPlaintext: string | null;
  keyCommitmentValid: boolean;
  engineProvider: 'WEBCRYPTO_SUBTLE' | 'DETERMINISTIC_PURE_TS';
  statusMessage: string;
}

export interface SealHybridEnvelopeParams {
  keyId: string;
  tenantId: string;
  suiteId: string;
  plaintext: string;
  classicalSharedSecretHex?: string;
  pqcSharedSecretHex?: string;
  saltBase64?: string;
  nonceBase64?: string;
  forcePureFallback?: boolean;
}

function hasSubtleCrypto(): boolean {
  return typeof globalThis.crypto !== 'undefined' && Boolean(globalThis.crypto.subtle);
}

let fallbackPrngState = 0x5f3759df;
function fillRandomBytes(target: Uint8Array): Uint8Array {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(target);
    return target;
  }
  // Deterministic SplitMix32 fallback only if crypto.getRandomValues is absent
  for (let i = 0; i < target.length; i += 1) {
    fallbackPrngState = (fallbackPrngState + 0x9e3779b9) >>> 0;
    let z = fallbackPrngState;
    z = Math.imul(z ^ (z >>> 16), 0x85ebca6b) >>> 0;
    z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35) >>> 0;
    target[i] = ((z ^ (z >>> 16)) >>> 0) & 0xff;
  }
  return target;
}

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim().replace(/^0x/i, '');
  if (clean.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(clean)) {
    throw new Error('Invalid hexadecimal secret encoding.');
  }
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function bytesToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function base64ToBytes(b64: string): Uint8Array {
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(b64, 'base64'));
  }
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function generateRandomSecretHex(byteLength = 32): string {
  const buf = fillRandomBytes(new Uint8Array(byteLength));
  return bytesToHex(buf);
}

function concatBytes(...arrays: Uint8Array[]): Uint8Array {
  const total = arrays.reduce((sum, a) => sum + a.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const a of arrays) {
    out.set(a, offset);
    offset += a.length;
  }
  return out;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

async function deriveHybridKeysWebCrypto(
  classicalSecret: Uint8Array,
  pqcSecret: Uint8Array,
  salt: Uint8Array,
  aadBytes: Uint8Array
): Promise<{ cek: CryptoKey; commitmentKey: CryptoKey }> {
  const subtle = globalThis.crypto.subtle;
  const encoder = new TextEncoder();
  const ikm = concatBytes(classicalSecret, pqcSecret);
  const infoPrefix = encoder.encode('aegis-pqc-vault:v1:hybrid-envelope:');
  const info = concatBytes(infoPrefix, aadBytes);

  const hkdfBaseKey = await subtle.importKey('raw', toArrayBuffer(ikm), 'HKDF', false, [
    'deriveBits'
  ]);
  const derivedBits = await subtle.deriveBits(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: toArrayBuffer(salt),
      info: toArrayBuffer(info)
    },
    hkdfBaseKey,
    512
  );

  const derivedBytes = new Uint8Array(derivedBits);
  const cekBytes = derivedBytes.slice(0, 32);
  const hmacKeyBytes = derivedBytes.slice(32, 64);

  const cek = await subtle.importKey('raw', toArrayBuffer(cekBytes), { name: 'AES-GCM' }, false, [
    'encrypt',
    'decrypt'
  ]);
  const commitmentKey = await subtle.importKey(
    'raw',
    toArrayBuffer(hmacKeyBytes),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );

  return { cek, commitmentKey };
}

function deriveHybridKeysPure(
  classicalSecret: Uint8Array,
  pqcSecret: Uint8Array,
  salt: Uint8Array,
  aadBytes: Uint8Array
): { cekBytes: Uint8Array; hmacKeyBytes: Uint8Array } {
  const encoder = new TextEncoder();
  const ikm = concatBytes(classicalSecret, pqcSecret);
  const info = concatBytes(encoder.encode('aegis-pqc-vault:v1:hybrid-envelope:'), aadBytes);
  const derived = hkdfSha256(ikm, salt, info, 64);
  return {
    cekBytes: derived.slice(0, 32),
    hmacKeyBytes: derived.slice(32, 64)
  };
}

export async function sealHybridEnvelope(
  params: SealHybridEnvelopeParams
): Promise<HybridEnvelopeRecord> {
  const encoder = new TextEncoder();
  const keyId = params.keyId.trim();
  const tenantId = params.tenantId.trim();
  const suiteId = params.suiteId.trim() || 'X25519MLKEM768';
  if (!keyId || !tenantId) {
    throw new Error('KeyId and TenantId are required.');
  }

  const classicalHex = params.classicalSharedSecretHex?.trim() || generateRandomSecretHex(32);
  const pqcHex = params.pqcSharedSecretHex?.trim() || generateRandomSecretHex(32);

  const classicalSecret = hexToBytes(classicalHex);
  const pqcSecret = hexToBytes(pqcHex);
  if (classicalSecret.length !== 32 || pqcSecret.length !== 32) {
    throw new Error('Hybrid KEM shared secrets must be 32 bytes (64 hex characters) each.');
  }

  const salt = params.saltBase64
    ? base64ToBytes(params.saltBase64)
    : fillRandomBytes(new Uint8Array(32));
  const nonce = params.nonceBase64
    ? base64ToBytes(params.nonceBase64)
    : fillRandomBytes(new Uint8Array(12));

  if (salt.length !== 32) {
    throw new Error('HKDF salt must be exactly 32 bytes.');
  }
  if (nonce.length !== 12) {
    throw new Error('AES-256-GCM nonce must be exactly 12 bytes.');
  }

  const associatedData = `${keyId}|${suiteId}|${tenantId}`;
  const aadBytes = encoder.encode(associatedData);
  const plaintextBytes = encoder.encode(params.plaintext);

  const useWebCrypto = !params.forcePureFallback && hasSubtleCrypto();

  if (useWebCrypto) {
    const subtle = globalThis.crypto.subtle;
    const { cek, commitmentKey } = await deriveHybridKeysWebCrypto(
      classicalSecret,
      pqcSecret,
      salt,
      aadBytes
    );

    const sealedBuffer = await subtle.encrypt(
      {
        name: 'AES-GCM',
        iv: toArrayBuffer(nonce),
        additionalData: toArrayBuffer(aadBytes),
        tagLength: 128
      },
      cek,
      toArrayBuffer(plaintextBytes)
    );

    const sealedBytes = new Uint8Array(sealedBuffer);
    const ciphertext = sealedBytes.slice(0, sealedBytes.length - 16);
    const authTag = sealedBytes.slice(sealedBytes.length - 16);

    const commitmentInput = concatBytes(nonce, aadBytes, ciphertext, authTag);
    const commitmentMac = new Uint8Array(
      await subtle.sign('HMAC', commitmentKey, toArrayBuffer(commitmentInput))
    );
    const plaintextHash = new Uint8Array(
      await subtle.digest('SHA-256', toArrayBuffer(plaintextBytes))
    );

    return {
      keyId,
      tenantId,
      suiteId,
      kdfAlgorithm: 'HKDF-SHA256 (Hybrid X25519 || ML-KEM Combiner)',
      aeadAlgorithm: 'AES-256-GCM (96-bit Nonce, 128-bit Tag)',
      engineProvider: 'WEBCRYPTO_SUBTLE',
      associatedData,
      saltBase64: bytesToBase64(salt),
      nonceBase64: bytesToBase64(nonce),
      ciphertextBase64: bytesToBase64(ciphertext),
      authTagBase64: bytesToBase64(authTag),
      keyCommitmentHmacHex: bytesToHex(commitmentMac),
      plaintextSha256Hex: bytesToHex(plaintextHash),
      classicalSharedSecretHex: classicalHex.toLowerCase(),
      pqcSharedSecretHex: pqcHex.toLowerCase(),
      sealedAtIso: new Date().toISOString()
    };
  }

  // Graceful non-HTTPS deterministic pure-TS RFC 5869 + SP 800-38D AES-256-GCM fallback
  const { cekBytes, hmacKeyBytes } = deriveHybridKeysPure(classicalSecret, pqcSecret, salt, aadBytes);
  const { ciphertext, authTag } = aes256GcmEncryptPure(cekBytes, nonce, plaintextBytes, aadBytes);
  const commitmentInput = concatBytes(nonce, aadBytes, ciphertext, authTag);
  const commitmentMac = hmacSha256(hmacKeyBytes, commitmentInput);
  const plaintextHash = sha256Bytes(plaintextBytes);

  return {
    keyId,
    tenantId,
    suiteId,
    kdfAlgorithm: 'HKDF-SHA256 (Hybrid X25519 || ML-KEM Combiner)',
    aeadAlgorithm: 'AES-256-GCM (96-bit Nonce, 128-bit Tag)',
    engineProvider: 'DETERMINISTIC_PURE_TS',
    associatedData,
    saltBase64: bytesToBase64(salt),
    nonceBase64: bytesToBase64(nonce),
    ciphertextBase64: bytesToBase64(ciphertext),
    authTagBase64: bytesToBase64(authTag),
    keyCommitmentHmacHex: bytesToHex(commitmentMac),
    plaintextSha256Hex: bytesToHex(plaintextHash),
    classicalSharedSecretHex: classicalHex.toLowerCase(),
    pqcSharedSecretHex: pqcHex.toLowerCase(),
    sealedAtIso: new Date().toISOString()
  };
}

export async function verifyAndUnsealHybridEnvelope(
  envelope: HybridEnvelopeRecord,
  options: { forcePureFallback?: boolean } = {}
): Promise<HybridEnvelopeVerifyResult> {
  const useWebCrypto = !options.forcePureFallback && hasSubtleCrypto();
  const provider: HybridEnvelopeVerifyResult['engineProvider'] = useWebCrypto
    ? 'WEBCRYPTO_SUBTLE'
    : 'DETERMINISTIC_PURE_TS';

  try {
    const encoder = new TextEncoder();
    const decoder = new TextDecoder();

    const classicalSecret = hexToBytes(envelope.classicalSharedSecretHex);
    const pqcSecret = hexToBytes(envelope.pqcSharedSecretHex);
    const salt = base64ToBytes(envelope.saltBase64);
    const nonce = base64ToBytes(envelope.nonceBase64);
    const ciphertext = base64ToBytes(envelope.ciphertextBase64);
    const authTag = base64ToBytes(envelope.authTagBase64);
    const suppliedCommitment = hexToBytes(envelope.keyCommitmentHmacHex);

    if (nonce.length !== 12 || authTag.length !== 16) {
      return {
        verified: false,
        recoveredPlaintext: null,
        keyCommitmentValid: false,
        engineProvider: provider,
        statusMessage: 'Invalid AES-256-GCM nonce or authentication tag length.'
      };
    }

    const aadBytes = encoder.encode(envelope.associatedData);
    const commitmentInput = concatBytes(nonce, aadBytes, ciphertext, authTag);

    if (useWebCrypto) {
      const subtle = globalThis.crypto.subtle;
      const { cek, commitmentKey } = await deriveHybridKeysWebCrypto(
        classicalSecret,
        pqcSecret,
        salt,
        aadBytes
      );

      const keyCommitmentValid = await subtle.verify(
        'HMAC',
        commitmentKey,
        toArrayBuffer(suppliedCommitment),
        toArrayBuffer(commitmentInput)
      );

      const combinedCtTag = concatBytes(ciphertext, authTag);
      const decryptedBuffer = await subtle.decrypt(
        {
          name: 'AES-GCM',
          iv: toArrayBuffer(nonce),
          additionalData: toArrayBuffer(aadBytes),
          tagLength: 128
        },
        cek,
        toArrayBuffer(combinedCtTag)
      );

      if (!keyCommitmentValid) {
        return {
          verified: false,
          recoveredPlaintext: null,
          keyCommitmentValid: false,
          engineProvider: 'WEBCRYPTO_SUBTLE',
          statusMessage: 'TAMPER DETECTED: HMAC-SHA256 key-commitment digest mismatch.'
        };
      }

      return {
        verified: true,
        recoveredPlaintext: decoder.decode(decryptedBuffer),
        keyCommitmentValid: true,
        engineProvider: 'WEBCRYPTO_SUBTLE',
        statusMessage:
          'VERIFIED: AES-256-GCM 128-bit auth tag and HKDF-SHA256 key commitment intact.'
      };
    }

    const { cekBytes, hmacKeyBytes } = deriveHybridKeysPure(
      classicalSecret,
      pqcSecret,
      salt,
      aadBytes
    );
    const expectedCommitment = hmacSha256(hmacKeyBytes, commitmentInput);
    const keyCommitmentValid = constantTimeEqual(expectedCommitment, suppliedCommitment);
    const decrypted = aes256GcmDecryptPure(cekBytes, nonce, ciphertext, authTag, aadBytes);

    if (!decrypted) {
      return {
        verified: false,
        recoveredPlaintext: null,
        keyCommitmentValid: false,
        engineProvider: 'DETERMINISTIC_PURE_TS',
        statusMessage:
          'TAMPER DETECTED: AES-256-GCM authentication tag verification rejected ciphertext or AAD.'
      };
    }

    if (!keyCommitmentValid) {
      return {
        verified: false,
        recoveredPlaintext: null,
        keyCommitmentValid: false,
        engineProvider: 'DETERMINISTIC_PURE_TS',
        statusMessage: 'TAMPER DETECTED: HMAC-SHA256 key-commitment digest mismatch.'
      };
    }

    return {
      verified: true,
      recoveredPlaintext: decoder.decode(decrypted),
      keyCommitmentValid: true,
      engineProvider: 'DETERMINISTIC_PURE_TS',
      statusMessage:
        'VERIFIED: AES-256-GCM 128-bit auth tag and HKDF-SHA256 key commitment intact (Pure-TS Fallback).'
    };
  } catch {
    return {
      verified: false,
      recoveredPlaintext: null,
      keyCommitmentValid: false,
      engineProvider: provider,
      statusMessage:
        'TAMPER DETECTED: AES-256-GCM authentication tag verification rejected ciphertext or AAD.'
    };
  }
}

export function flipFirstBitOfBase64(b64: string): string {
  const raw = base64ToBytes(b64);
  if (raw.length === 0) {
    return b64;
  }
  const mutated = new Uint8Array(raw);
  mutated[0] ^= 0x01;
  return bytesToBase64(mutated);
}
