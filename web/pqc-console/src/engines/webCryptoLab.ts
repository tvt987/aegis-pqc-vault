export interface HybridEnvelopeRecord {
  keyId: string;
  tenantId: string;
  suiteId: string;
  kdfAlgorithm: string;
  aeadAlgorithm: string;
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
  statusMessage: string;
}

function getWebCrypto(): Crypto {
  if (typeof globalThis.crypto === 'undefined' || !globalThis.crypto.subtle) {
    throw new Error('WebCrypto SubtleCrypto API is unavailable in this environment.');
  }
  return globalThis.crypto;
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
  const cryptoApi = getWebCrypto();
  const buf = new Uint8Array(byteLength);
  cryptoApi.getRandomValues(buf);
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

async function deriveHybridKeys(
  classicalSecret: Uint8Array,
  pqcSecret: Uint8Array,
  salt: Uint8Array,
  aadBytes: Uint8Array
): Promise<{ cek: CryptoKey; commitmentKey: CryptoKey }> {
  const subtle = getWebCrypto().subtle;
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

export async function sealHybridEnvelope(params: {
  keyId: string;
  tenantId: string;
  suiteId: string;
  plaintext: string;
  classicalSharedSecretHex?: string;
  pqcSharedSecretHex?: string;
}): Promise<HybridEnvelopeRecord> {
  const cryptoApi = getWebCrypto();
  const subtle = cryptoApi.subtle;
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

  const salt = new Uint8Array(32);
  const nonce = new Uint8Array(12);
  cryptoApi.getRandomValues(salt);
  cryptoApi.getRandomValues(nonce);

  const associatedData = `${keyId}|${suiteId}|${tenantId}`;
  const aadBytes = encoder.encode(associatedData);
  const plaintextBytes = encoder.encode(params.plaintext);

  const { cek, commitmentKey } = await deriveHybridKeys(classicalSecret, pqcSecret, salt, aadBytes);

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
  const plaintextHash = new Uint8Array(await subtle.digest('SHA-256', toArrayBuffer(plaintextBytes)));

  return {
    keyId,
    tenantId,
    suiteId,
    kdfAlgorithm: 'HKDF-SHA256 (Hybrid X25519 || ML-KEM Combiner)',
    aeadAlgorithm: 'AES-256-GCM (96-bit Nonce, 128-bit Tag)',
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
  envelope: HybridEnvelopeRecord
): Promise<HybridEnvelopeVerifyResult> {
  try {
    const subtle = getWebCrypto().subtle;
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
        statusMessage: 'Invalid AES-256-GCM nonce or authentication tag length.'
      };
    }

    const aadBytes = encoder.encode(envelope.associatedData);
    const { cek, commitmentKey } = await deriveHybridKeys(classicalSecret, pqcSecret, salt, aadBytes);

    const commitmentInput = concatBytes(nonce, aadBytes, ciphertext, authTag);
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
        statusMessage: 'TAMPER DETECTED: HMAC-SHA256 key-commitment digest mismatch.'
      };
    }

    return {
      verified: true,
      recoveredPlaintext: decoder.decode(decryptedBuffer),
      keyCommitmentValid: true,
      statusMessage: 'VERIFIED: AES-256-GCM 128-bit auth tag and HKDF-SHA256 key commitment intact.'
    };
  } catch {
    return {
      verified: false,
      recoveredPlaintext: null,
      keyCommitmentValid: false,
      statusMessage: 'TAMPER DETECTED: AES-256-GCM authentication tag verification rejected ciphertext or AAD.'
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
