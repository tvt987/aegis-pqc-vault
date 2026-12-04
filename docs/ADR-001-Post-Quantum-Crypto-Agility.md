# ADR-001: Hybrid Post-Quantum Crypto-Agility & Zero-Trust Envelope Architecture

- **Status**: Accepted
- **Date**: 2026-12-04
- **Author**: Truong Van Tinh (Principal Systems Architect)
- **Standards Referenced**: NIST FIPS 203 (ML-KEM), NIST FIPS 204 (ML-DSA), NIST SP 800-56C Rev. 2, NIST SP 800-38D, NSA CNSA 2.0, RFC 8446 (TLS 1.3), RFC 6928 (TCP IW10), IETF `draft-ietf-tls-ecdhe-mlkem` (`X25519MLKEM768` / `0x11EC`)

## 1. Context & Threat Model

Enterprise TLS 1.3 edge gateways, KMS envelope encryption pipelines, and OAuth/JWT token signers still predominantly rely on classical asymmetric primitives (`RSA-2048`, `ECDSA-P256`, `X25519`). While these schemes resist classical attacks, a future Cryptographically Relevant Quantum Computer (CRQC) running Shor's period-finding algorithm solves integer factorization and elliptic-curve discrete logarithm problems in polynomial time.

The immediate operational risk is **Harvest-Now-Decrypt-Later (HNDL)**, governed by **Mosca's Inequality**:

$$X + Y > Z$$

where $X$ is the confidentiality shelf-life of intercepted ciphertext (10–25 years in banking, healthcare, and clearing infrastructure), $Y$ is the enterprise migration window across CBOM discovery, HSM firmware upgrades, and edge rollout (2–5 years), and $Z$ is the arrival horizon of a fault-tolerant CRQC. Whenever $X + Y > Z$, traffic captured today suffers retroactive decryption before its confidentiality window closes.

## 2. Architectural Decisions

### Decision 1: Hybrid `X25519MLKEM768` Key Exchange First, Staged `ML-DSA-65` Signatures Second
We mandate immediate deployment of hybrid `X25519MLKEM768` (IANA `0x11EC`) for key encapsulation rather than waiting for full PKI certificate migration:
- **Defense-in-Depth**: Combining a 32-byte X25519 ECDHE shared secret with a 32-byte NIST FIPS 203 `ML-KEM-768` shared secret guarantees confidentiality as long as *either* classical elliptic-curve hardness or Module Learning With Errors (MLWE, $q = 3329, k = 3$) remains unbroken.
- **Wire-Size Discipline**: An `X25519MLKEM768` ClientHello adds `1,184 B` (total ~`1,456 B`), fitting cleanly inside a single IPv4 TCP MSS (`1,460 B` at MTU `1500`). However, IPv6 (MSS `1,440 B`), PPPoE (MTU `1492`), or WireGuard VPN paths (MTU `1420`, MSS `1,380 B`) force ClientHello across 2 TCP segments. Our `HandshakeAnalyzer` explicitly surfaces this middlebox reassembly boundary before cutover.
- **Certificate Chain IW10 Guard**: Full post-quantum `ML-DSA-65` (`pk=1952B`, `sig=3309B`) and `ML-DSA-87` (`pk=2592B`, `sig=4627B`) chains can exceed RFC 6928 TCP Initial Congestion Window (`IW10`, ~`14.6 KB`), introducing a `+1 RTT` handshake stall unless paired with TLS certificate compression (RFC 8879 Brotli) or compact root trust stores.

### Decision 2: Hybrid KDF Key-Commitment Envelope (`HKDF-SHA256` + `AES-256-GCM` + `HMAC-SHA256`)
All KMS envelope sealing (`EnvelopeCryptoEngine.cs` and browser twin `webCryptoLab.ts`) adheres to:
1. **Concatenated Hybrid IKM**: `IKM = ClassicalSharedSecret(32B) || PqcSharedSecret(32B)` fed into `HKDF-SHA256` with a fresh 256-bit random salt and domain-separated `info` binding `KeyId | SuiteId | TenantId`.
2. **Post-Grover Symmetric Margin**: `AES-256-GCM` with 96-bit random nonces and 128-bit authentication tags maintains 128-bit post-quantum security against Grover's quadratic search speedup (whereas `AES-128` drops to 64-bit effective strength).
3. **Explicit Key Commitment**: Because raw AES-GCM is not key-committing under multi-key collision adversaries, HKDF derives an independent 256-bit commitment subkey used to compute `HMAC-SHA256(nonce || AAD || ciphertext || tag)`, verified in constant time via `CryptographicOperations.FixedTimeEquals`.

### Decision 3: Deterministic Backend + Browser Twin Parity
To deliver zero cold-start interactive architecture simulation on GitHub Pages while maintaining a production-compilable `.NET 10` API service, all NIST FIPS 203/204 byte constants, TLS fragmentation equations, Mosca HNDL thresholds, and CBOM risk weights are implemented with bit-for-bit parity across:
- `services/pqc-vault-dotnet/src/PqcVault.Core` (`.NET 10`, `<TreatWarningsAsErrors>true</TreatWarningsAsErrors>`, 30 xUnit tests)
- `web/pqc-console/src/engines/pqcEngine.ts` + `webCryptoLab.ts` (`TypeScript 5.7`, native `crypto.subtle`, 21 Vitest tests)

## 3. Consequences & Trade-Offs

- **Positive**: Organizations gain deterministic wire-budget telemetry, real AEAD tamper verification, CycloneDX 1.6 CBOM exports, and ready-to-deploy Nginx 1.27+ / Envoy 1.32+ hybrid PQC configurations in one unified workbench.
- **Trade-Off**: Browser WebCrypto `SubtleCrypto` does not yet expose native ML-KEM key generation primitives across all engines; therefore Tab 02 simulates the 32-byte ML-KEM shared secret input while executing genuine hardware-accelerated `HKDF-SHA256`, `AES-256-GCM`, and `HMAC-SHA256` operations natively. When W3C WebCrypto PQC extensions reach baseline browser availability, only the KEM encapsulator adapter requires swapping.
