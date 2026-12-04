# ADR-003: QUIC (RFC 9000) 3x Anti-Amplification Limits, TCP IW10 & Post-Quantum Certificate Chains

- **Status**: Accepted
- **Date**: 2026-12-04
- **Author**: Truong Van Tinh (Principal Systems Architect)
- **Extends**: [ADR-001](ADR-001-Post-Quantum-Crypto-Agility.md), [ADR-002](ADR-002-Dual-Wrap-KMS-Rotation-And-CNSA2.md)
- **Standards Referenced**: RFC 9000 (QUIC v1 §8.1 & §14.1), RFC 9002 (QUIC Loss Detection / PTO), RFC 6928 (TCP Initial Congestion Window IW10), RFC 8879 (TLS Certificate Compression), NIST FIPS 203 (`ML-KEM-768` / `ML-KEM-1024`), NIST FIPS 204 (`ML-DSA-65`)

## 1. Context & Transport Physics Bottleneck

Migrating from classical `X25519 + ECDSA-P256` to full post-quantum key encapsulation and lattice certificate chains (`ML-KEM-1024 + ML-DSA-65`) expands the TLS 1.3 Server Flight from `1,366 B` to **`16,387 B`** (at 2-certificate chain depth), creating two distinct transport-layer latency traps across WAN paths (`10ms -> 240ms` RTT) under realistic `0% -> 5%` packet loss:

1. **TCP IW10 Congestion Stall (RFC 6928)**:
   - TCP incurs a mandatory `1 RTT` SYN/SYN-ACK handshake before TLS 1.3 `ClientHello`, plus `1 RTT` for TLS key exchange (`2 RTT` baseline).
   - At standard IPv4 `MTU = 1500 B` (`MSS = 1460 B`), RFC 6928 `IW10` permits at most `14,600 B` in the server's initial flight. Because `ML-KEM-1024 + ML-DSA-65` transmits `16,387 B` (`12` TCP segments), TCP stalls for an extra **`+1 RTT`** (`3 RTT` baseline) waiting for client ACKs.
   - Under `1%–5%` packet loss, `16` handshake packets elevate the probability of at least one lost segment (`1 - (1 - p)^16`), pushing `P95` and `P99` tail latency steeply upward via TCP TLP / SYN RTO penalties.
2. **QUIC 3x Anti-Amplification Trap (RFC 9000 §8.1 & §14.1)**:
   - QUIC collapses transport + TLS 1.3 into a single `1 RTT` handshake (or `0.5 RTT` early-data start with `0-RTT` session resumption) and recovers packet losses faster via RFC 9002 Probe Timeout (PTO).
   - However, to prevent UDP reflection DDoS amplification attacks, **RFC 9000 §8.1 strictly prohibits a QUIC server from sending more than `3x` the bytes received from an unvalidated client address**. Because a standard QUIC Initial UDP datagram is padded to `1,200 B` (§14.1), the unvalidated server budget is **`3 * 1,200 B = 3,600 B`**.
   - While **Hybrid `X25519 + ML-KEM-768 + ECDSA`** (`2,454 B` server flight) fits cleanly inside the `3,600 B` anti-amplification budget and preserves QUIC's full `-1 RTT` advantage over TCP, **`ML-KEM-1024 + ML-DSA-65`** (`16,387 B` = **`4.55x`** the `3,600 B` ceiling!) stalls unvalidated QUIC servers for `+1` to `+2` extra RTTs—completely erasing QUIC's 1-RTT speedup!

## 2. Architectural Decisions

### Decision 1: Deterministic Binomial Tail-Latency & Anti-Amplification Benchmarker
We implemented `QuicHandshakeEngine.cs` (`.NET 10`, exposed at `POST /api/v1/pqc/transport-bench`) and its bit-exact TypeScript twin (`benchmarkQuicVsTcp` in `pqcEngine.ts`) to compare:
- `CLASSICAL_X25519_ECDSA` (`X25519 + ECDSA-P256`)
- `HYBRID_X25519_MLKEM768` (`X25519 + ML-KEM-768 + ECDSA`)
- `PQC_MLKEM1024_MLDSA65` (`ML-KEM-1024 + ML-DSA-65` Cert Chain)

Using exact discrete Binomial PMF/CDF quantiles (`K ~ Binomial(N, p)`) across `0% -> 5%` packet loss, the engine outputs deterministic `Mean`, `P50`, `P95`, and `P99` latencies for both TCP IW10 and QUIC, surfacing the exact inflection point where `NEW_TOKEN` address validation recovers QUIC's advantage.

### Decision 2: Production Edge Rollout Sequence for QUIC + PQC
1. **Immediate Edge Default**: Deploy **Hybrid `X25519 + ML-KEM-768`** (`0x11EC`) paired with compact `ECDSA-P256` leaf certificates (`2,454 B <= 3,600 B`) so QUIC HTTP/3 edge gateways preserve zero anti-amplification stalls and sub-1-RTT `0-RTT` resumption.
2. **Pre-Condition for `ML-DSA-65` / `ML-DSA-87` Certificates over QUIC**: Mandate RFC 9000 `NEW_TOKEN` address validation cookies for returning clients, RFC 8879 Brotli TLS certificate compression, and shallow 2-cert PKI chains (eliminating redundant intermediates) before enabling post-quantum certificate chains globally.

### Decision 3: Strict CSP & Architectural Lazy Code-Splitting (v3.0 Frontend Hardening)
To minimize Time-to-Interactive (TTI) and enforce defense-in-depth browser security on static GitHub Pages deployments:
- Enforced Strict Content-Security-Policy (`script-src 'self'`, `object-src 'none'`, zero `'unsafe-eval'`) via `<meta http-equiv="Content-Security-Policy">` in `index.html`.
- Converted `LatticeFortress3D`, `QuicTransportBenchPanel`, and Workbench Tabs `02`, `03`, and `04` to `React.lazy` + `Suspense` with Swiss architectural skeleton loaders, cutting initial entry JS size dramatically while deferring `vendor-three` (WebGL) off the critical startup path.
