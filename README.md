# Aegis PQC Vault (v3.0) — NIST FIPS 203 & 204 Migration, CNSA 2.0, QUIC/TCP Bench & Zero-Trust KMS Workbench

[![CI & Deploy GitHub Pages](https://github.com/tvt987/aegis-pqc-vault/actions/workflows/ci-and-deploy.yml/badge.svg)](https://github.com/tvt987/aegis-pqc-vault/actions/workflows/ci-and-deploy.yml)
[![Live Workbench](https://img.shields.io/badge/LIVE_DEMO-GitHub_Pages-1D4ED8?style=flat-square)](https://tvt987.github.io/aegis-pqc-vault/)
[![Backend](https://img.shields.io/badge/.NET_10-65_xUnit_Tests-047857?style=flat-square)](services/pqc-vault-dotnet/PqcVault.sln)
[![Frontend](https://img.shields.io/badge/Vitest-46_Tests-1D4ED8?style=flat-square)](web/pqc-console/src/engines/pqcEngine.test.ts)
[![Standards](https://img.shields.io/badge/NIST-FIPS_203_%7C_FIPS_204_%7C_CNSA_2.0_%7C_RFC_9000-0F172A?style=flat-square)](docs/ADR-003-QUIC-Anti-Amplification-And-PQC-Certs.md)

**Live Interactive Workbench:** [https://tvt987.github.io/aegis-pqc-vault/](https://tvt987.github.io/aegis-pqc-vault/)

Aegis PQC Vault v3.0 is a full-stack enterprise post-quantum cryptography (PQC) migration engineering platform, RFC 9000 QUIC vs TCP IW10 transport stress benchmarker, NSA CNSA 2.0 compliance engine, and zero-trust dual-wrap KMS workbench. It pairs a compiled `.NET 10` cryptographic analysis & AEAD sealing service (`services/pqc-vault-dotnet`) with an exact deterministic TypeScript + Three.js + WebCrypto browser twin (`web/pqc-console`), hardened with a **Strict CSP** (`unsafe-eval` forbidden), **`React.lazy` architectural code-splitting**, and an instant **EN / VI bilingual toggle**.

---

## Core Engineering Capabilities (v3.0)

1. **Interactive 3D Lattice Fortress & Dynamic Shor Qubit Scale Stage (Three.js, Lazy-Loaded)**
   - Visualizes NIST FIPS 203 `ML-KEM-768` / `ML-KEM-1024` modular lattice geometry ($q = 3329$) shielding the central key vault alongside a classical RSA / X25519 perimeter ring.
   - Interactive **Shor Physical Qubit Scale slider** (`2,000 -> 20,000,000` physical qubits, spanning NISQ, Early FTQC, and Gidney-Ekera 8-hour RSA-2048 CRQC) dynamically scales quantum attack beam intensity, classical shard fracture velocity, and the emerald lattice resilience aura.

2. **QUIC (RFC 9000) vs TCP IW10 PQC Handshake Packet-Loss & Anti-Amplification Benchmarker (New in v3.0)**
   - Exact deterministic Binomial tail-latency engine (`QuicHandshakeEngine.cs` + `benchmarkQuicVsTcp` + `POST /api/v1/pqc/transport-bench`) comparing **Classical `X25519 + ECDSA-P256`**, **Hybrid `X25519 + ML-KEM-768 + ECDSA`**, and **`ML-KEM-1024 + ML-DSA-65` Cert Chain** across WAN RTT (`10ms -> 240ms`) and Packet Loss (`0% -> 5%`).
   - Explicitly models RFC 9000 §8.1 **3x Anti-Amplification Limit** (`3 * 1,200 B = 3,600 B` initial UDP budget), `NEW_TOKEN` address validation recovery, QUIC `0-RTT` sub-1-RTT resumption, and interactive SVG `P50 / P95 / P99` latency curves.

3. **TLS 1.3 Wire-Budget, MSS Fragmentation & Mosca HNDL Risk Engine**
   - Exact NIST FIPS 203 (`ML-KEM-512 / 768 / 1024`) and FIPS 204 (`ML-DSA-44 / 65 / 87`) wire sizes, capturing `X25519MLKEM768` (`0x11EC`) IPv4 (`1,460 B` MSS) vs IPv6 (`1,440 B` MSS) / WireGuard VPN (`1,380 B` MSS) segmentation and Mosca's Inequality ($X + Y > Z$).

4. **Live Hardware-Accelerated Hybrid Envelope Seal Lab (`AES-256-GCM` + `HKDF-SHA256`)**
   - Real `.NET System.Security.Cryptography` and native browser `window.crypto.subtle` hybrid KDF combiner (`IKM = X25519 || ML-KEM`), AES-256-GCM AEAD encryption, `HMAC-SHA256` key-commitment verification, and 1-click tamper fault injection tests.

5. **Enterprise CBOM Auditor & Infrastructure-as-Code Playbook Exporter**
   - Scores enterprise cryptographic assets for Quantum Readiness and NSA CNSA 2.0 compliance; exports downloadable **CycloneDX 1.6 CBOM JSON**, **Nginx 1.27+ Hybrid PQC**, and **Envoy Proxy 1.32+ PQC YAML**.

6. **NSA CNSA 2.0 (2025-2033) Compliance Scorer & Multi-Epoch Dual-Wrap KMS Zero-Downtime Rotation**
   - Interactive **NSA CNSA 2.0 (2025 -> 2033)** readiness scorer across all five mandatory tracks with live SVG mandate timeline and certification gate evaluation.
   - **Multi-Epoch Dual-Wrap KMS Rotation Simulator** across `1M -> 100M` vaulted secrets and `1 -> 64` HSM nodes with **Canary Fault Circuit-Breaker** rollback (`<= 4s` atomic Epoch `N` RTO) and **1-Click Markdown/JSON Executive Migration Dossier Export**.

---

## Security & Performance Hardening (v3.0)

- **Strict Content-Security-Policy (`index.html`)**: `default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'` — zero `'unsafe-eval'`, verified automatically in Vitest CI.
- **`React.lazy` + `Suspense` Code-Splitting**: Defers `LatticeFortress3D` (and `vendor-three` WebGL), `QuicTransportBenchPanel`, and Tabs 02, 03, 04 behind architectural skeleton loaders, trimming entry JS to `67.83 kB` (`22.33 kB` gzip).
- **Zero-SAST Invariant**: `0` `innerHTML` (uses `replaceChildren()`), `0` `dangerouslySetInnerHTML`, `0` `eval`, `0` UI emojis, enforced on every CI run.

---

## Repository Structure

```text
aegis-pqc-vault/
├── .github/workflows/ci-and-deploy.yml                      # .NET 10 + Vitest + Vite + GitHub Pages CD (111 CI tests)
├── docs/
│   ├── ADR-001-Post-Quantum-Crypto-Agility.md               # Hybrid X25519MLKEM768 + Key-Committed AEAD ADR
│   ├── ADR-002-Dual-Wrap-KMS-Rotation-And-CNSA2.md          # Multi-Epoch Dual-Wrap KMS & CNSA 2.0 Enforcement ADR
│   └── ADR-003-QUIC-Anti-Amplification-And-PQC-Certs.md     # RFC 9000 3x Anti-Amplification, TCP IW10 & Strict CSP ADR
├── openapi/openapi.yaml                                     # OpenAPI 3.1.0 API specification (v3.0.0)
├── docker-compose.yml
├── services/pqc-vault-dotnet/                               # .NET 10 Backend (<TreatWarningsAsErrors>true)
│   ├── Dockerfile
│   ├── PqcVault.sln
│   ├── src/PqcVault.Core/                                   # FIPS, Handshake, Mosca, CBOM, CNSA 2.0, KMS, QUIC/TCP, AEAD
│   ├── src/PqcVault.Api/                                    # Minimal API endpoints (/health, /api/v1/pqc/*)
│   └── tests/PqcVault.Tests/                                # 65 xUnit unit, fuzz & WebApplicationFactory integration tests
└── web/pqc-console/                                         # React 18 + TypeScript + Three.js + Vitest Workbench
    ├── index.html                                           # Strict CSP meta policy (zero unsafe-eval)
    ├── vite.config.ts                                       # base: '/aegis-pqc-vault/', vendor-three & lazy tab chunks
    └── src/
        ├── i18n/                                            # Bilingual EN / VI dictionary
        ├── engines/                                         # Exact TS twin + native WebCrypto lab + 46 Vitest tests
        └── components/                                      # Lazy 3D Lattice, QUIC/TCP Bench, SVG Charts, 4 Tabs
```

---

## Quick Start

### 1. Run .NET 10 Backend & 65 xUnit Tests
```bash
cd services/pqc-vault-dotnet
dotnet test PqcVault.sln -c Release
dotnet run --project src/PqcVault.Api/PqcVault.Api.csproj
```

### 2. Run Frontend Console & 46 Vitest Tests
```bash
cd web/pqc-console
npm ci
npm test
npm run dev
```

### 3. Run via Docker Compose
```bash
docker compose up --build
curl http://localhost:8080/health
```

---

## Author

**Truong Van Tinh** — Full-Stack Systems & Cloud Architect  
GitHub: [@tvt987](https://github.com/tvt987)
