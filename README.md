# Aegis PQC Vault (Wave 11 AAA) — Post-Quantum HSM, Lattice Cryptography & Zero-Trust KMS Atelier

[![CI & Deploy GitHub Pages](https://github.com/tvt987/aegis-pqc-vault/actions/workflows/ci-and-deploy.yml/badge.svg)](https://github.com/tvt987/aegis-pqc-vault/actions/workflows/ci-and-deploy.yml)
[![Live Workbench](https://img.shields.io/badge/LIVE_DEMO-GitHub_Pages-163D70?style=flat-square)](https://tvt987.github.io/aegis-pqc-vault/)
[![Backend](https://img.shields.io/badge/.NET_10-76_xUnit_Tests-046C4E?style=flat-square)](services/pqc-vault-dotnet/PqcVault.sln)
[![Frontend](https://img.shields.io/badge/Vitest-105_Tests-163D70?style=flat-square)](web/pqc-console/src/engines/goldenVectorsParity.test.ts)
[![Standards](https://img.shields.io/badge/NIST-FIPS_203_%7C_FIPS_204_%7C_CNSA_2.0_%7C_RFC_9000-0D1C33?style=flat-square)](tests/golden_vectors.json)

**Live Interactive Atelier:** [https://tvt987.github.io/aegis-pqc-vault/](https://tvt987.github.io/aegis-pqc-vault/)

Aegis PQC Vault is a full-stack enterprise post-quantum cryptography (PQC) migration engineering atelier pairing a compiled `.NET 10` cryptographic analysis & AEAD sealing service (`services/pqc-vault-dotnet`) with an exact deterministic TypeScript + Three.js WebGL2 + WebCrypto browser twin (`web/pqc-console`), locked by shared cross-runtime `tests/golden_vectors.json` parity (`181` passing FE + BE tests).

---

## Core Engineering Capabilities (Wave 11)

1. **Geneva Limestone-Ivory & Prussian-Blue / Horological Gold 3D MLWE (`q = 3329`) Lattice Orrery & Titanium Faraday HSM Vault**
   - Dual pre-baked PMREM IBL studio lighting (`Geneva Atelier Daylight` & `Alpine Vault Dusk`), **5 custom GLSL shaders** (`LatticeCrystalRefractGLSL`, `SectionCutawayGLSL`, `ShorQuantumBeamGLSL`, `VolumetricFieldGLSL:streamline-ribbon`, `GenevaVaultDomeGLSL`), and **28 procedural PBR textures**.
   - Interactive **Shor CRQC Attack (`2K -> 20M` physical qubits)** fires a violet Quantum Fourier Transform interference beam that shatters the outer classical `RSA-2048` band while ricocheting harmlessly off the emerald NIST FIPS 203 `ML-KEM` crystal.
   - Interactive **HSM Cutaway (`SectionCutawayGLSL`)** slices the brushed-titanium Faraday shielding to reveal the emerald-copper **NTT `q=3329` Hardware Accelerator PCB** and dual-wrap KEK core.
   - Direct 3D raycast picking (`ML-KEM Crystal`, `RSA-2048 Ring`, `Titanium Faraday HSM`, `Celestial Gimbal`) with dynamic hover-only callout pins.

2. **Exact NIST FIPS 203 NTT Polynomial Multiplication (`mod q = 3329`) & Lattice Security Bit-Strength**
   - Full `N = 256`, `q = 3329`, primitive 256th root `zeta = 17` forward/inverse NTT and base-case multiplication (`NttLatticeEngine.cs` + `nttLatticeEngine.ts` + `POST /api/v1/pqc/ntt-multiply`), verified against exact negacyclic schoolbook convolution in `tests/golden_vectors.json`.
   - Core-SVP classical & quantum bit-strength comparator across `ML-KEM-512/768/1024`, `ML-DSA-44/65/87`, `RSA-2048`, `X25519`, `ECDSA-P256`, `AES-128-GCM`, and `AES-256-GCM` (`GET /api/v1/pqc/security-profiles`).

3. **TLS 1.3 Wire-Budget, MSS Segmentation, Mosca HNDL & QUIC (RFC 9000) vs TCP IW10 Stress Benchmarker**
   - Models `X25519MLKEM768` (`0x11EC`) IPv4 (`1,460 B` MSS, 1-segment ClientHello `1,456 B`) vs IPv6 (`1,440 B` MSS) & WireGuard (`1,420 B` MTU -> 2 segments), RFC 6928 IW10 stalls, Mosca's Inequality (`X + Y > Z`), and RFC 9000 3x Anti-Amplification (`3,600 B`) tail-latency curves (`P50 / P95 / P99`).

4. **Bit-for-Bit Hybrid Envelope AEAD Seal Lab (`HKDF-SHA256` + `AES-256-GCM` + `HMAC-SHA256`)**
   - Native `.NET 10 System.Security.Cryptography` and browser `window.crypto.subtle` hybrid KDF combiner (`IKM = X25519 || ML-KEM`) with automatic pure-TS SP 800-38D non-HTTPS deterministic fallback, 1-bit tamper rejection, and locked golden vector parity.

5. **Enterprise CBOM Auditor, NSA CNSA 2.0 (2025-2033) Scorer & SHA-256 Hash-Chained KMS Audit Ledger**
   - Exports **CycloneDX 1.6 CBOM JSON**, **Nginx 1.27+**, **Envoy 1.32+ YAML**, **Executive Markdown/JSON Dossiers**, and print-ready **A4 CNSA 2.0 Playbook PDF**.
   - Multi-Epoch Dual-Wrap KMS rotation simulator with deterministic **SHA-256 hash-chained audit ledger** (`POST /api/v1/pqc/kms-audit-ledger`) and tamper verification.

---

## Wave 11 Field-Hardening & Performance Architecture

- **Bundle Splitting & TCP-Burst Guard:** `base: './'`, Windows-normalized `manualChunks`, `<= 4` T=0 eager JS chunks (`index`, `vendor-react`, `graphics-aaa`, `vendor-three`), and deferred single `workbench-deep` chunk after initial hero paint.
- **SwiftShader 60 FPS & Compositor Safety:** `preserveDrawingBuffer: false`, `shadowMap.autoUpdate = false` on software WebGL, WebGL2 `fenceSync` pacing, warmup-skipped clamped HUD FPS readout (`0` React `setState` in `rAF`), `0` `backdrop-filter: blur`, `0` `PointLight`s, `0` `clippingPlanes`.
- **Anti-Scroll-Trap (Rule 12) & OWASP Security:** Bare mouse wheel over 3D canvas scrolls page natively (`Ctrl/Meta/Alt+Wheel` + `+ / -` zoom), `overflow-x: clip`, strict OWASP CSP (`0` `unsafe-eval`, `0` external CDN URLs, `0` SAST hits, `0` UI emojis), full EN / VI bilingual parity.

---

## Quick Start

```bash
# 1. Run .NET 10 Backend & 76 xUnit Parity Tests
cd services/pqc-vault-dotnet
dotnet test PqcVault.sln -c Release

# 2. Run Frontend Vitest (105 Tests) & Production Build
cd web/pqc-console
npm ci
npm test
npm run build
```

---

## Author

**Truong Van Tinh** — Full-Stack Systems & Cloud Architect  
GitHub: [@tvt987](https://github.com/tvt987)
