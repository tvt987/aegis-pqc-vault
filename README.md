# Aegis PQC Vault (v2.0) — NIST FIPS 203 & 204 Migration, CNSA 2.0 & Zero-Trust KMS Workbench

[![CI & Deploy GitHub Pages](https://github.com/tvt987/aegis-pqc-vault/actions/workflows/ci-and-deploy.yml/badge.svg)](https://github.com/tvt987/aegis-pqc-vault/actions/workflows/ci-and-deploy.yml)
[![Live Workbench](https://img.shields.io/badge/LIVE_DEMO-GitHub_Pages-1D4ED8?style=flat-square)](https://tvt987.github.io/aegis-pqc-vault/)
[![Backend](https://img.shields.io/badge/.NET_10-47_xUnit_Tests-047857?style=flat-square)](services/pqc-vault-dotnet/PqcVault.sln)
[![Frontend](https://img.shields.io/badge/Vitest-33_Tests-1D4ED8?style=flat-square)](web/pqc-console/src/engines/pqcEngine.test.ts)
[![Standards](https://img.shields.io/badge/NIST-FIPS_203_%7C_FIPS_204_%7C_CNSA_2.0-0F172A?style=flat-square)](docs/ADR-002-Dual-Wrap-KMS-Rotation-And-CNSA2.md)

**Live Interactive Workbench:** [https://tvt987.github.io/aegis-pqc-vault/](https://tvt987.github.io/aegis-pqc-vault/)

Aegis PQC Vault v2.0 is a full-stack enterprise post-quantum cryptography (PQC) migration engineering platform, NSA CNSA 2.0 compliance engine, and zero-trust dual-wrap KMS workbench. It pairs a compiled `.NET 10` cryptographic analysis & AEAD sealing service (`services/pqc-vault-dotnet`) with an exact deterministic TypeScript + Three.js + WebCrypto browser twin (`web/pqc-console`), complete with an instant **EN / VI bilingual toggle**.

---

## Core Engineering Capabilities (v2.0)

1. **Interactive 3D Lattice Fortress & Dynamic Shor Qubit Scale Stage (Three.js)**
   - Visualizes NIST FIPS 203 `ML-KEM-768` / `ML-KEM-1024` modular lattice geometry ($q = 3329$) shielding the central key vault alongside a classical RSA / X25519 perimeter ring.
   - Interactive **Shor Physical Qubit Scale slider** (`2,000 -> 20,000,000` physical qubits, spanning NISQ, Early FTQC, and Gidney-Ekera 8-hour RSA-2048 CRQC) dynamically scales quantum attack beam intensity, classical shard fracture velocity, and the emerald lattice resilience aura.
   - Supports interactive pointer orbit and smooth camera presets (`ISOMETRIC`, `LATTICE CORE`, `TOP`).

2. **TLS 1.3 Wire-Budget, MSS Fragmentation & Mosca HNDL Risk Engine**
   - Exact NIST FIPS 203 (`ML-KEM-512 / 768 / 1024`) and FIPS 204 (`ML-DSA-44 / 65 / 87`) wire sizes.
   - Captures real-world `X25519MLKEM768` (`0x11EC`) TCP segmentation edge cases: `1,456 B` ClientHello fits in 1 IPv4 MSS (`1,460 B` @ MTU 1500) yet splits into 2 TCP packets on IPv6 (`1,440 B` MSS) or WireGuard VPN (`1,380 B` MSS), and flags `+1 RTT` RFC 6928 `IW10` stalls on deep ML-DSA certificate chains.
   - Evaluates **Mosca's Inequality** ($X + Y > Z$) with interactive SVG timeline visualization of HNDL breach exposure windows.

3. **Live Hardware-Accelerated Hybrid Envelope Seal Lab (`AES-256-GCM` + `HKDF-SHA256`)**
   - Executes real `.NET System.Security.Cryptography` (backend) and native browser `window.crypto.subtle` (frontend) hybrid key derivation (`IKM = X25519 || ML-KEM`), 256-bit AES-GCM AEAD encryption, and `HMAC-SHA256` key-commitment verification.
   - Includes 1-click **1-Bit Ciphertext Flip**, **Cross-Tenant AAD Mutation**, and **Forged Key-Commitment HMAC** fault injection tests to verify strict tamper rejection.

4. **Enterprise CBOM Auditor & Infrastructure-as-Code Playbook Exporter**
   - Scores enterprise cryptographic assets (`RSA-2048`, `ECDSA-P256`, `SHA-1`, `3DES`, `AES-128-CBC`, `X25519MLKEM768`, `ML-KEM-1024`, `ML-DSA-87`) for Quantum Readiness and NSA CNSA 2.0 compliance.
   - Generates 1-click downloadable **CycloneDX 1.6 CBOM JSON**, **Nginx 1.27+ / OpenSSL 3.5 Hybrid PQC**, and **Envoy Proxy 1.32+ BoringSSL PQC YAML**.

5. **NSA CNSA 2.0 (2025-2033) Compliance Scorer & Multi-Epoch Dual-Wrap KMS Zero-Downtime Rotation (New in v2.0)**
   - Interactive **NSA CNSA 2.0 (2025 -> 2033)** readiness scorer across all five mandatory tracks (Software/Firmware Signing, Edge TLS, Networking/VPN, OS/KMS, Apps/DB TDE) with live SVG mandate timeline and certification gate evaluation.
   - **Multi-Epoch Dual-Wrap KMS Rotation Simulator** across `1M -> 100M` vaulted secrets and `1 -> 64` HSM cluster nodes: models effective ML-KEM re-wrap throughput, transient dual-wrap storage delta, soak windows, and **Canary Fault Circuit-Breaker** rollback (`<= 4s` atomic Epoch `N` RTO with zero secret loss).
   - **1-Click Executive Migration Dossier Exporter**: downloads complete Markdown (`.md`) or machine-readable JSON (`.json`) board-ready dossiers.

---

## NIST FIPS 203 & FIPS 204 Parameter Matrix

| Primitive | Standard | NIST Cat | Public Key | Private Key | Ciphertext / Sig | Shared Secret |
| :--- | :--- | :---: | ---: | ---: | ---: | ---: |
| `ML-KEM-512` | NIST FIPS 203 | 1 | 800 B | 1,632 B | 768 B | 32 B |
| `ML-KEM-768` | NIST FIPS 203 | 3 | 1,184 B | 2,400 B | 1,088 B | 32 B |
| `ML-KEM-1024` | NIST FIPS 203 | 5 | 1,568 B | 3,168 B | 1,568 B | 32 B |
| `ML-DSA-44` | NIST FIPS 204 | 2 | 1,312 B | 2,560 B | 2,420 B | -- |
| `ML-DSA-65` | NIST FIPS 204 | 3 | 1,952 B | 4,032 B | 3,309 B | -- |
| `ML-DSA-87` | NIST FIPS 204 | 5 | 2,592 B | 4,896 B | 4,627 B | -- |

---

## Repository Structure

```text
aegis-pqc-vault/
├── .github/workflows/ci-and-deploy.yml                    # .NET 10 + Vitest + Vite + GitHub Pages CD (80 CI tests)
├── docs/
│   ├── ADR-001-Post-Quantum-Crypto-Agility.md             # Hybrid X25519MLKEM768 + Key-Committed AEAD ADR
│   └── ADR-002-Dual-Wrap-KMS-Rotation-And-CNSA2.md        # Multi-Epoch Dual-Wrap KMS & CNSA 2.0 Enforcement ADR
├── openapi/openapi.yaml                                   # OpenAPI 3.1.0 API specification (v2.0.0)
├── docker-compose.yml
├── services/pqc-vault-dotnet/                             # .NET 10 Backend (<TreatWarningsAsErrors>true)
│   ├── Dockerfile
│   ├── PqcVault.sln
│   ├── src/PqcVault.Core/                                 # FIPS catalog, Handshake, Mosca, CBOM, CNSA 2.0, KMS Rotation, AEAD
│   ├── src/PqcVault.Api/                                  # Minimal API endpoints (/health, /api/v1/pqc/*)
│   └── tests/PqcVault.Tests/                              # 47 xUnit unit & WebApplicationFactory integration tests
└── web/pqc-console/                                       # React 18 + TypeScript + Three.js + Vitest Workbench
    ├── vite.config.ts                                     # base: '/aegis-pqc-vault/', vendor-three chunk split
    └── src/
        ├── i18n/                                          # Bilingual EN / VI dictionary
        ├── engines/                                       # Exact TS twin + native WebCrypto lab + 33 Vitest tests
        └── components/                                    # 3D Lattice Stage, SVG Charts, 4 Workbench Tabs
```

---

## Quick Start

### 1. Run .NET 10 Backend & 47 xUnit Tests
```bash
cd services/pqc-vault-dotnet
dotnet test PqcVault.sln -c Release
dotnet run --project src/PqcVault.Api/PqcVault.Api.csproj
```

### 2. Run Frontend Console & 33 Vitest Tests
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
