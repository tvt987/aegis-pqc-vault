# ADR-002: Multi-Epoch Dual-Wrap KMS Zero-Downtime Rotation & NSA CNSA 2.0 Enforcement

- **Status**: Accepted
- **Date**: 2026-12-04
- **Author**: Truong Van Tinh (Principal Systems Architect)
- **Supersedes / Extends**: [ADR-001](ADR-001-Post-Quantum-Crypto-Agility.md)
- **Standards Referenced**: NSA CNSA 2.0 (2025–2033 Mandate Schedule), NIST FIPS 203 (`ML-KEM-768` / `ML-KEM-1024`), NIST FIPS 204 (`ML-DSA-87`), NIST SP 800-57 Part 1 Rev. 5, NIST FIPS 140-3 Zeroization, NIST SP 800-38D (`AES-256-GCM`)

## 1. Context & Operational Challenge

Migrating an enterprise Key Management Service (KMS) holding `1,000,000` to `100,000,000+` vaulted secrets from classical RSA/ECDH Key Encryption Keys (KEKs) to post-quantum `ML-KEM-1024` or hybrid `X25519 + ML-KEM-1024` KEKs cannot be executed as an offline maintenance window:
1. **Zero-Downtime Constraint**: Payment clearing, OIDC token signing, and core banking TDE pods issue thousands of unwrap calls per second across multi-region clusters. Any atomic single-wrap cutover risks catastrophic decryption outages if a single regional HSM firmware patch or client library fails to unseal the new Epoch `N+1` envelope format.
2. **Regulatory Velocity (NSA CNSA 2.0, 2025–2033)**: CNSA 2.0 imposes staggered "Prefer & Support" vs. "Exclusively Required" cutoff dates across five heterogeneous infrastructure tracks—most acutely **2030** for Software/Firmware Signing (`ML-DSA-87` / LMS / XMSS) and Traditional Networking/VPN equipment, and **2033** for Edge TLS/Browsers, Operating Systems/KMS, and Enterprise Applications/Database TDE.

## 2. Architectural Decisions

### Decision 1: 5-Phase Multi-Epoch Dual-Wrap Envelope Re-Encryption
To guarantee strict zero-downtime migration and sub-5-second rollback Recovery Time Objective (RTO), `KmsRotationEngine` (`.NET 10`) and its browser twin (`pqcEngine.ts`) formalize a 5-phase state machine:
- **Phase P1 (`EPOCH N — CLASSICAL BASELINE`)**: All pods read/write single-wrapped Epoch `N` envelopes (`DEK` wrapped under classical KEK).
- **Phase P2 (`EPOCH N -> N+1 CANARY 1% DUAL-WRAP`)**: All readers accept both Epoch `N` and Epoch `N+1` headers. Writes attach **both** the legacy Epoch `N` wrapping and the post-quantum Epoch `N+1` wrapping (`+1,376 B` for Hybrid `X25519+ML-KEM-768`, `+1,856 B` for Hybrid `X25519+ML-KEM-1024`, `+1,824 B` for Pure `ML-KEM-1024`) in a single transactional envelope record.
- **Phase P3 (`EPOCH N+1 BACKFILL SWEEP`)**: Background worker pool throttled to `MaxBackgroundCpuBudgetPct` (`10–80%`) across `HsmClusterNodes` (`1–64`) sweeps `1M–100M` secrets in configurable pipeline batches (`100–10,000`), preserving foreground SLO latency.
- **Phase P4 (`DUAL-WRAP SOAK & DR VERIFICATION`)**: Readers switch preference to Epoch `N+1` while maintaining hot Epoch `N` fallback across a `1–168h` soak window (default `24h`) to validate disaster-recovery replicas and cross-region HSM failover.
- **Phase P5 (`EPOCH N RETIREMENT & FIPS 140-3 ZEROIZATION`)**: Only after zero verification anomalies across the full soak window are legacy Epoch `N` wrappings stripped and Epoch `N` KEK material cryptographically shredded per FIPS 140-3.

### Decision 2: Canary Circuit-Breaker & Atomic Read-Pointer Rollback
If Epoch `N+1` key-commitment HMAC or ML-KEM decapsulation telemetry triggers a mismatch during Phase P2 Canary (`SimulateCanaryFault = true`):
- Backfill Sweep (P3), Soak (P4), and Zeroization (P5) immediately halt via circuit breaker.
- A distributed feature-flag flip reverts active read preference to Epoch `N` in `<= 4s` RTO with **zero failed reads** and **zero secret loss**, because every canary record retained its valid Epoch `N` dual-wrap copy.

### Decision 3: Weighted NSA CNSA 2.0 Timeline Readiness Gate (`2025 -> 2033`)
`CnsaComplianceEngine` scores enterprise progress against linearly ramping milestone expectations from each track's `PreferYear` (`40%`) to `ExclusiveYear` (`100%`), weighted across five tracks (`0.22` SW Signing, `0.24` Edge TLS, `0.18` Networking/VPN, `0.20` OS/KMS, `0.16` Apps/TDE; sum = `1.00`).
- Any track lagging its year-specific milestone requirement by `> 25%` is flagged `NON_COMPLIANT` (blocking).
- Certification gates deterministically classify posture into `CNSA_2_0_READY`, `TRANSITION_ON_TRACK`, `REMEDIATION_REQUIRED`, or `AUDIT_BLOCKED` and export a 1-click **Executive Migration Dossier** (Markdown & JSON) for CISO/board sign-off.

## 3. Consequences & Trade-Offs

- **Storage Delta**: Retaining dual-wrap headers across `10,000,000` secrets temporarily consumes `+18.56 GB` (`Hybrid X25519+ML-KEM-1024`) or `+13.76 GB` (`Hybrid X25519+ML-KEM-768`), scaling to `+185.6 GB` at `100M` secrets—a negligible operational cost compared to preventing a multi-hour global decryption outage.
- **CPU Headroom Protection**: Enforcing an explicit background CPU budget ceiling (`<= 35%` default) extends backfill duration modestly while guaranteeing zero tail-latency degradation (`p99`) on customer-facing APIs.
- **Parity Guarantee**: Both engines share identical math, clamping invariants, and test vectors across `.NET 10` (`CnsaComplianceEngine.cs`, `KmsRotationEngine.cs`, OpenAPI 3.1.0 endpoints `/api/v1/pqc/cnsa-compliance` & `/api/v1/pqc/kms-rotation`) and TypeScript (`pqcEngine.ts`).
