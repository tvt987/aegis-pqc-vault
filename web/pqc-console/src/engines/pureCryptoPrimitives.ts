/**
 * Pure TypeScript FIPS 180-4 SHA-256, RFC 2104 HMAC-SHA256, RFC 5869 HKDF-SHA256,
 * and NIST FIPS 197 + SP 800-38D AES-256-GCM primitives.
 *
 * Used for:
 * 1. Synchronous deterministic SHA-256 hash-chained KMS rotation audit ledger.
 * 2. Graceful non-HTTPS fallback when window.crypto.subtle is unavailable on plain HTTP preview,
 *    producing bit-for-bit identical ciphertext, 128-bit GCM auth tags, and HMAC commitments to
 *    native WebCrypto SubtleCrypto and .NET 10 System.Security.Cryptography.
 */

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
]);

function rotr32(x: number, n: number): number {
  return (x >>> n) | (x << (32 - n));
}

export function sha256Bytes(data: Uint8Array): Uint8Array {
  const bitLenHi = Math.floor((data.length * 8) / 0x100000000);
  const bitLenLo = (data.length * 8) >>> 0;
  const paddedLen = Math.ceil((data.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(data);
  padded[data.length] = 0x80;
  const dv = new DataView(padded.buffer);
  dv.setUint32(paddedLen - 8, bitLenHi, false);
  dv.setUint32(paddedLen - 4, bitLenLo, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = dv.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr32(w[i - 15], 7) ^ rotr32(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr32(w[i - 2], 17) ^ rotr32(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i += 1) {
      const S1 = rotr32(e, 6) ^ rotr32(e, 11) ^ rotr32(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rotr32(a, 2) ^ rotr32(a, 13) ^ rotr32(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  const out = new Uint8Array(32);
  const outDv = new DataView(out.buffer);
  outDv.setUint32(0, h0, false);
  outDv.setUint32(4, h1, false);
  outDv.setUint32(8, h2, false);
  outDv.setUint32(12, h3, false);
  outDv.setUint32(16, h4, false);
  outDv.setUint32(20, h5, false);
  outDv.setUint32(24, h6, false);
  outDv.setUint32(28, h7, false);
  return out;
}

export function sha256HexUtf8(text: string): string {
  const digest = sha256Bytes(new TextEncoder().encode(text));
  return Array.from(digest, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function hmacSha256(key: Uint8Array, message: Uint8Array): Uint8Array {
  const blockSize = 64;
  let k = key.length > blockSize ? sha256Bytes(key) : key;
  const kPad = new Uint8Array(blockSize);
  kPad.set(k);

  const oPad = new Uint8Array(blockSize + 32);
  const iPad = new Uint8Array(blockSize + message.length);
  for (let i = 0; i < blockSize; i += 1) {
    oPad[i] = kPad[i] ^ 0x5c;
    iPad[i] = kPad[i] ^ 0x36;
  }
  iPad.set(message, blockSize);
  const innerHash = sha256Bytes(iPad);
  oPad.set(innerHash, blockSize);
  return sha256Bytes(oPad);
}

export function hkdfSha256(
  ikm: Uint8Array,
  salt: Uint8Array,
  info: Uint8Array,
  outputLen: number
): Uint8Array {
  const effectiveSalt = salt.length > 0 ? salt : new Uint8Array(32);
  const prk = hmacSha256(effectiveSalt, ikm);
  const n = Math.ceil(outputLen / 32);
  const okm = new Uint8Array(n * 32);
  let prev: Uint8Array = new Uint8Array(0);
  for (let i = 1; i <= n; i += 1) {
    const input = new Uint8Array(prev.length + info.length + 1);
    input.set(prev, 0);
    input.set(info, prev.length);
    input[prev.length + info.length] = i;
    prev = hmacSha256(prk, input);
    okm.set(prev, (i - 1) * 32);
  }
  return okm.slice(0, outputLen);
}

export function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

// ---------------------------------------------------------------------------
// NIST FIPS 197 AES-256 Block Cipher + SP 800-38D GCM (GHASH over GF(2^128))
// ---------------------------------------------------------------------------

const AES_SBOX = new Uint8Array([
  0x63, 0x7c, 0x77, 0x7b, 0xf2, 0x6b, 0x6f, 0xc5, 0x30, 0x01, 0x67, 0x2b, 0xfe, 0xd7, 0xab, 0x76,
  0xca, 0x82, 0xc9, 0x7d, 0xfa, 0x59, 0x47, 0xf0, 0xad, 0xd4, 0xa2, 0xaf, 0x9c, 0xa4, 0x72, 0xc0,
  0xb7, 0xfd, 0x93, 0x26, 0x36, 0x3f, 0xf7, 0xcc, 0x34, 0xa5, 0xe5, 0xf1, 0x71, 0xd8, 0x31, 0x15,
  0x04, 0xc7, 0x23, 0xc3, 0x18, 0x96, 0x05, 0x9a, 0x07, 0x12, 0x80, 0xe2, 0xeb, 0x27, 0xb2, 0x75,
  0x09, 0x83, 0x2c, 0x1a, 0x1b, 0x6e, 0x5a, 0xa0, 0x52, 0x3b, 0xd6, 0xb3, 0x29, 0xe3, 0x2f, 0x84,
  0x53, 0xd1, 0x00, 0xed, 0x20, 0xfc, 0xb1, 0x5b, 0x6a, 0xcb, 0xbe, 0x39, 0x4a, 0x4c, 0x58, 0xcf,
  0xd0, 0xef, 0xaa, 0xfb, 0x43, 0x4d, 0x33, 0x85, 0x45, 0xf9, 0x02, 0x7f, 0x50, 0x3c, 0x9f, 0xa8,
  0x51, 0xa3, 0x40, 0x8f, 0x92, 0x9d, 0x38, 0xf5, 0xbc, 0xb6, 0xda, 0x21, 0x10, 0xff, 0xf3, 0xd2,
  0xcd, 0x0c, 0x13, 0xec, 0x5f, 0x97, 0x44, 0x17, 0xc4, 0xa7, 0x7e, 0x3d, 0x64, 0x5d, 0x19, 0x73,
  0x60, 0x81, 0x4f, 0xdc, 0x22, 0x2a, 0x90, 0x88, 0x46, 0xee, 0xb8, 0x14, 0xde, 0x5e, 0x0b, 0xdb,
  0xe0, 0x32, 0x3a, 0x0a, 0x49, 0x06, 0x24, 0x5c, 0xc2, 0xd3, 0xac, 0x62, 0x91, 0x95, 0xe4, 0x79,
  0xe7, 0xc8, 0x37, 0x6d, 0x8d, 0xd5, 0x4e, 0xa9, 0x6c, 0x56, 0xf4, 0xea, 0x65, 0x7a, 0xae, 0x08,
  0xba, 0x78, 0x25, 0x2e, 0x1c, 0xa6, 0xb4, 0xc6, 0xe8, 0xdd, 0x74, 0x1f, 0x4b, 0xbd, 0x8b, 0x8a,
  0x70, 0x3e, 0xb5, 0x66, 0x48, 0x03, 0xf6, 0x0e, 0x61, 0x35, 0x57, 0xb9, 0x86, 0xc1, 0x1d, 0x9e,
  0xe1, 0xf8, 0x98, 0x11, 0x69, 0xd9, 0x8e, 0x94, 0x9b, 0x1e, 0x87, 0xe9, 0xce, 0x55, 0x28, 0xdf,
  0x8c, 0xa1, 0x89, 0x0d, 0xbf, 0xe6, 0x42, 0x68, 0x41, 0x99, 0x2d, 0x0f, 0xb0, 0x54, 0xbb, 0x16
]);

const AES_RCON = new Uint8Array([0x01, 0x02, 0x04, 0x08, 0x10, 0x20, 0x40]);

function xtime(a: number): number {
  return ((a << 1) ^ ((a & 0x80) ? 0x1b : 0)) & 0xff;
}

function aes256ExpandKey(key: Uint8Array): Uint8Array {
  if (key.length !== 32) {
    throw new Error('AES-256 requires a 32-byte key.');
  }
  const rk = new Uint8Array(240); // 15 round keys * 16 bytes
  rk.set(key, 0);
  let rconIdx = 0;
  for (let i = 32; i < 240; i += 4) {
    let t0 = rk[i - 4];
    let t1 = rk[i - 3];
    let t2 = rk[i - 2];
    let t3 = rk[i - 1];
    if (i % 32 === 0) {
      const tmp = t0;
      t0 = AES_SBOX[t1] ^ AES_RCON[rconIdx++];
      t1 = AES_SBOX[t2];
      t2 = AES_SBOX[t3];
      t3 = AES_SBOX[tmp];
    } else if (i % 32 === 16) {
      t0 = AES_SBOX[t0];
      t1 = AES_SBOX[t1];
      t2 = AES_SBOX[t2];
      t3 = AES_SBOX[t3];
    }
    rk[i] = rk[i - 32] ^ t0;
    rk[i + 1] = rk[i - 31] ^ t1;
    rk[i + 2] = rk[i - 30] ^ t2;
    rk[i + 3] = rk[i - 29] ^ t3;
  }
  return rk;
}

function aes256EncryptBlock(block: Uint8Array, rk: Uint8Array): Uint8Array {
  const s = new Uint8Array(16);
  for (let i = 0; i < 16; i += 1) {
    s[i] = block[i] ^ rk[i];
  }

  for (let round = 1; round <= 14; round += 1) {
    // SubBytes
    for (let i = 0; i < 16; i += 1) {
      s[i] = AES_SBOX[s[i]];
    }
    // ShiftRows
    let t = s[1];
    s[1] = s[5];
    s[5] = s[9];
    s[9] = s[13];
    s[13] = t;

    t = s[2];
    s[2] = s[10];
    s[10] = t;
    t = s[6];
    s[6] = s[14];
    s[14] = t;

    t = s[15];
    s[15] = s[11];
    s[11] = s[7];
    s[7] = s[3];
    s[3] = t;

    // MixColumns (rounds 1..13)
    if (round < 14) {
      for (let c = 0; c < 4; c += 1) {
        const idx = c * 4;
        const a0 = s[idx];
        const a1 = s[idx + 1];
        const a2 = s[idx + 2];
        const a3 = s[idx + 3];
        const u = a0 ^ a1 ^ a2 ^ a3;
        s[idx] ^= u ^ xtime(a0 ^ a1);
        s[idx + 1] ^= u ^ xtime(a1 ^ a2);
        s[idx + 2] ^= u ^ xtime(a2 ^ a3);
        s[idx + 3] ^= u ^ xtime(a3 ^ a0);
      }
    }

    // AddRoundKey
    const base = round * 16;
    for (let i = 0; i < 16; i += 1) {
      s[i] ^= rk[base + i];
    }
  }
  return s;
}

function gf128Mul(x: Uint8Array, y: Uint8Array): Uint8Array {
  const z = new Uint8Array(16);
  const v = new Uint8Array(y);
  for (let i = 0; i < 128; i += 1) {
    const bit = (x[i >> 3] >>> (7 - (i & 7))) & 1;
    if (bit) {
      for (let j = 0; j < 16; j += 1) {
        z[j] ^= v[j];
      }
    }
    const lsb = v[15] & 1;
    for (let j = 15; j > 0; j -= 1) {
      v[j] = ((v[j] >>> 1) | ((v[j - 1] & 1) << 7)) & 0xff;
    }
    v[0] = (v[0] >>> 1) & 0xff;
    if (lsb) {
      v[0] ^= 0xe1;
    }
  }
  return z;
}

function ghash(h: Uint8Array, aad: Uint8Array, ciphertext: Uint8Array): Uint8Array {
  const y = new Uint8Array(16);
  const processBlocks = (buf: Uint8Array) => {
    for (let off = 0; off < buf.length; off += 16) {
      const len = Math.min(16, buf.length - off);
      for (let j = 0; j < len; j += 1) {
        y[j] ^= buf[off + j];
      }
      const next = gf128Mul(y, h);
      y.set(next);
    }
  };
  processBlocks(aad);
  processBlocks(ciphertext);

  const lenBlock = new Uint8Array(16);
  const dv = new DataView(lenBlock.buffer);
  const aadBits = aad.length * 8;
  const ctBits = ciphertext.length * 8;
  dv.setUint32(0, Math.floor(aadBits / 0x100000000), false);
  dv.setUint32(4, aadBits >>> 0, false);
  dv.setUint32(8, Math.floor(ctBits / 0x100000000), false);
  dv.setUint32(12, ctBits >>> 0, false);
  for (let j = 0; j < 16; j += 1) {
    y[j] ^= lenBlock[j];
  }
  return gf128Mul(y, h);
}

function inc32(counter: Uint8Array): void {
  const dv = new DataView(counter.buffer, counter.byteOffset, counter.byteLength);
  const next = (dv.getUint32(12, false) + 1) >>> 0;
  dv.setUint32(12, next, false);
}

function gctr(rk: Uint8Array, icb: Uint8Array, input: Uint8Array): Uint8Array {
  const out = new Uint8Array(input.length);
  const cb = new Uint8Array(icb);
  for (let off = 0; off < input.length; off += 16) {
    const keystream = aes256EncryptBlock(cb, rk);
    const len = Math.min(16, input.length - off);
    for (let j = 0; j < len; j += 1) {
      out[off + j] = input[off + j] ^ keystream[j];
    }
    inc32(cb);
  }
  return out;
}

export function aes256GcmEncryptPure(
  key: Uint8Array,
  nonce: Uint8Array,
  plaintext: Uint8Array,
  aad: Uint8Array
): { ciphertext: Uint8Array; authTag: Uint8Array } {
  if (nonce.length !== 12) {
    throw new Error('AES-256-GCM requires a 12-byte (96-bit) nonce.');
  }
  const rk = aes256ExpandKey(key);
  const h = aes256EncryptBlock(new Uint8Array(16), rk);

  const j0 = new Uint8Array(16);
  j0.set(nonce, 0);
  j0[15] = 1;

  const icb = new Uint8Array(j0);
  inc32(icb);
  const ciphertext = gctr(rk, icb, plaintext);

  const s = ghash(h, aad, ciphertext);
  const eJ0 = aes256EncryptBlock(j0, rk);
  const authTag = new Uint8Array(16);
  for (let i = 0; i < 16; i += 1) {
    authTag[i] = s[i] ^ eJ0[i];
  }
  return { ciphertext, authTag };
}

export function aes256GcmDecryptPure(
  key: Uint8Array,
  nonce: Uint8Array,
  ciphertext: Uint8Array,
  authTag: Uint8Array,
  aad: Uint8Array
): Uint8Array | null {
  if (nonce.length !== 12 || authTag.length !== 16) {
    return null;
  }
  const rk = aes256ExpandKey(key);
  const h = aes256EncryptBlock(new Uint8Array(16), rk);

  const j0 = new Uint8Array(16);
  j0.set(nonce, 0);
  j0[15] = 1;

  const s = ghash(h, aad, ciphertext);
  const eJ0 = aes256EncryptBlock(j0, rk);
  const expectedTag = new Uint8Array(16);
  for (let i = 0; i < 16; i += 1) {
    expectedTag[i] = s[i] ^ eJ0[i];
  }
  if (!constantTimeEqual(expectedTag, authTag)) {
    return null;
  }

  const icb = new Uint8Array(j0);
  inc32(icb);
  return gctr(rk, icb, ciphertext);
}
