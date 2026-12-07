# 04. Kỹ Năng Kỹ Thuật Đã Dùng / Engineering Skills Matrix — Aegis PQC Vault

> **Solution Architect & Principal Engineering Competencies (VI / EN)** — Bản tổng hợp các năng lực kỹ thuật thực chiến được chứng minh trực tiếp bằng mã nguồn, thuật toán và bộ kiểm thử trong dự án `aegis-pqc-vault`.

---

## 1. Kiến Trúc Giải Pháp & Quản Trị Hệ Thống Doanh Nghiệp / Enterprise Solution Architecture

### Tiếng Việt
- **Thiết kế hướng quyết định kiến trúc (ADR-Driven Architecture)**: Chuẩn hóa đầy đủ 3 bản ghi quyết định kiến trúc có đối chiếu tiêu chuẩn quốc tế tại `docs/ADR-001-Post-Quantum-Crypto-Agility.md`, `ADR-002-Dual-Wrap-KMS-Rotation-And-CNSA2.md`, và `ADR-003-QUIC-Anti-Amplification-And-PQC-Certs.md`, phân tích rõ đánh đổi giữa độ an toàn, dung lượng lưu trữ (`+18.56 GB` cho `10M` secrets Dual-Wrap) và ngân sách CPU nền.
- **Mô hình hóa máy trạng thái xoay vòng khóa Zero-Downtime**: Thiết kế chuỗi chuyển đổi 5 pha (`Epoch N -> Canary 1% Dual-Wrap -> Backfill Sweep -> Soak & DR -> FIPS 140-3 Zeroization`) tích hợp cơ chế **Canary Circuit-Breaker** đảm bảo mục tiêu khôi phục `RTO <= 4s` và `0` mất dữ liệu bí mật (`KmsRotationEngine.cs` & `pqcEngine.ts`).
- **Kiến trúc bản sao đồng bộ đa nền tảng (Cross-Runtime Deterministic Twin)**: Thiết kế hợp đồng tính toán thống nhất giữa `.NET 10` và `TypeScript`, bảo vệ bằng tập vector vàng `tests/golden_vectors.json` để bản trình diễn tĩnh trên trình duyệt đạt độ chính xác bằng đúng dịch vụ sản xuất.
- **Tự động hóa tuân thủ & Infrastructure-as-Code**: Xây dựng bộ chấm điểm lộ trình **NSA CNSA 2.0 (2025-2033)** có trọng số 5 miền (`0.22 / 0.24 / 0.18 / 0.20 / 0.16`), bộ xuất **CycloneDX 1.6 CBOM JSON**, cấu hình biên mạng **Nginx 1.27+ / Envoy 1.32+**, và sổ cái kiểm toán chuỗi băm **SHA-256** phát hiện sửa đổi từng pha.

### English
- **ADR-Driven Architecture & Trade-Off Governance**: Authored three formal Architecture Decision Records (`ADR-001` through `ADR-003`) balancing cryptographic agility, transient KMS storage overhead, foreground tail-latency budgets, and regulatory deadlines.
- **Zero-Downtime State-Machine & Fault-Tolerant Rollback Engineering**: Formalized a 5-phase dual-wrap KMS re-encryption state machine with canary circuit-breaking (`<= 4s` RTO, zero secret loss) and tamper-evident SHA-256 hash-chained audit ledgers.
- **Dual-Runtime Parity Architecture**: Engineered bit-exact parity across compiled `.NET 10` Minimal APIs and browser TypeScript twins locked by shared `tests/golden_vectors.json`.

---

## 2. Mật Mã Hậu Lượng Tử, Toán Học Rời Rạc & Vật Lý Giao Thức Mạng / PQC Math & Network Transport Physics

- **Đại số vành đa thức & Biến đổi NTT chuẩn NIST FIPS 203**:
  - Cài đặt chính xác thuật toán 9-12 FIPS 203 trên vành `R_q = Z_q[X] / (X^256 + 1)` với `q = 3329`, căn nguyên thủy bậc 256 `zeta = 17`, đảo bit 7-bit (`BitRev7`), hệ số chuẩn hóa nghịch đảo `128^-1 mod 3329 = 3303`, và phép nhân cơ sở `BaseCaseMultiply` (`NttLatticeEngine.cs` & `nttLatticeEngine.ts`), kiểm chứng 100% với phép nhân tích chập negacyclic schoolbook.
- **Kỹ thuật mật mã ứng dụng & Chống tấn công kênh phụ**:
  - Xây dựng bộ kết hợp khóa lai **NIST SP 800-56C (`HKDF-SHA256` trên `IKM = X25519 || ML-KEM`)**, niêm phong **NIST SP 800-38D (`AES-256-GCM`)** kèm ràng buộc cam kết khóa **HMAC-SHA256** chống tấn công đa khóa (multi-key collision).
  - Tự cài đặt bản dự phòng thuần TypeScript (`pureCryptoPrimitives.ts`: GF(2^128) GHASH, AES-256 key schedule, CTR, HKDF, HMAC, SHA-256, `constantTimeEqual`) khớp từng bit với `System.Security.Cryptography.AesGcm` trên `.NET 10` và `WebCrypto SubtleCrypto`.
- **Mô hình hóa xác suất & Vật lý truyền tải (RFC 8446 / RFC 6928 / RFC 9000 / RFC 9002)**:
  - Tính toán phân phối nhị thức rời rạc (`K ~ Binomial(N, p)`) để xuất phân vị độ trễ đuôi chính xác (`Mean / P50 / P95 / P99`) cho TCP `IW10` (`14,600 B`) so với QUIC Anti-Amplification (`3 x 1,200 B = 3,600 B`), định lượng rõ tác động của `NEW_TOKEN` và `0-RTT` ở các mức mất gói `0% - 5%`.

---

## 3. Đồ Họa 3D Thời Gian Thực, GLSL Shaders & Tối Ưu Hiệu Năng / 3D Graphics & Performance Engineering

- **Lập trình GLSL & Dựng vật liệu PBR bằng thuật toán**:
  - Tự viết **5 shader GLSL chuyên biệt** (`LatticeCrystalRefractGLSL`, `SectionCutawayGLSL`, `ShorQuantumBeamGLSL`, `VolumetricFieldGLSL`, `GenevaVaultDomeGLSL`) và bộ sinh **28 texture PBR** (`proceduralPbrFoundry.ts`) cùng ánh sáng môi trường IBL tiền xử lý (`proceduralPmrem.ts`) hoàn toàn không phụ thuộc tài nguyên ảnh ngoài.
- **Hoạt ảnh cơ khí 3D & Đạo diễn nghi thức không cấp phát rác (Zero-GC Robotics Animation)**:
  - Thiết kế hệ thống thực thể cơ khí & quang học hậu lượng tử (`livingVaultActors.ts`: cánh tay robot nạp lõi HSM titan giải IK 2 bậc, cặp tháp lăng kính quang học chặn Shor 2 trục, 4 khoang khóa quỹ đạo ML-KEM) điều phối bằng bộ tách trạng thái thuần túy (`vaultActivityDirector.ts`), sử dụng nội suy hàm mũ bất biến theo tốc độ khung hình (`1 - e^(-k * dt)`), gom vẽ bằng `InstancedMesh`, và kiểm tra tầm nhìn chính bằng 5 tia raycast (`checkHeroLineOfSight`).
- **Kỹ thuật hiệu năng trình duyệt & Chống giật trên GPU phần mềm**:
  - Thiết kế `StudioStageRuntime` tích hợp WebGL2 `fenceSync`, phân tầng `high-gpu` / `balanced-swiftshader`, hạ độ phân giải thích ứng (`hwDprScale`), tạm dừng GPU 0% qua `IntersectionObserver` + `visibilitychange` + sự kiện `tvt:pause-bg-webgl`, và kiểm soát ranh giới tách bundle Rollup trên cả Windows và Linux.

---

## 4. Kiểm Thử Tự Động, Bảo Mật Ứng Dụng & CI/CD / Testing, AppSec & DevOps Rigor

- **Kiểm chứng đa tầng (Multi-Layer Verification)**:
  - **Backend**: `76` xUnit tests trải rộng 8 bộ kiểm thử (Catalog, Handshake/Mosca, QUIC Bench, CBOM, CNSA/KMS, Envelope Crypto, Golden Vectors Parity, API Integration qua `WebApplicationFactory`).
  - **Frontend**: `110+` Vitest tests bao phủ parity vector vàng, biên fuzz 4 góc RTT/Loss/MTU, máy trạng thái nghi thức 3D, bảo mật SAST/CSP/Zero-Emoji, luật chống giật Wave 11 (`wave9Smoothness.test.ts`), và xác thực tài liệu nội bộ (`projectDocs.test.ts`).
  - **Visual & Responsive E2E QA**: Kiểm chứng tự động qua Playwright Chromium (`1440x900` desktop & `390x844` mobile) xác nhận `0px` tràn ngang và `0` lỗi console/pageerror.
- **Bảo mật theo thiết kế (Secure-by-Design)**:
  - Chính sách **OWASP Strict CSP** không `'unsafe-eval'`, không CDN ngoài; trình đọc tài liệu Markdown kết xuất 100% JSX thuần không dùng chèn chuỗi HTML thô; container Docker đa tầng chạy quyền non-root `$APP_UID` kèm `healthcheck`.
- **Pipeline CI/CD tự động hóa (`.github/workflows/ci-and-deploy.yml`)**:
  - Chuỗi kiểm định tuần tự `backend-dotnet-test` -> `frontend-test-and-build` -> `deploy-pages` với khóa đồng thời (`concurrency: pages`) và quyền tối thiểu (`permissions: contents: read, pages: write, id-token: write`).

---

## 5. Bảng Tổng Hợp Ma Trận Kỹ Năng / Concrete Engineering Skills Matrix

| Miền Năng Lực / Domain | Kỹ Năng Cụ Thể / Concrete Skill | Bằng Chứng Thực Tế Trong Repo / Repo Evidence | Mức Độ / Level |
| :--- | :--- | :--- | :--- |
| **Applied Cryptography** | NIST FIPS 203 NTT (`q=3329`), HKDF-SHA256, AES-256-GCM, HMAC Key Commitment | `NttLatticeEngine.cs`, `EnvelopeCryptoEngine.cs`, `pureCryptoPrimitives.ts`, `webCryptoLab.ts` | Principal / Master |
| **Backend Systems (.NET 10)** | ASP.NET Core Minimal APIs, OpenAPI 3.1, Constant-Time Ops, Memory Zeroization | `services/pqc-vault-dotnet/src/PqcVault.Api/Program.cs`, `openapi/openapi.yaml` | Principal / Master |
| **Solution Architecture** | ADRs, CNSA 2.0 Governance, 5-Phase Dual-Wrap KMS Rotation, Hash-Chained Ledger | `docs/ADR-001..003.md`, `CnsaComplianceEngine.cs`, `KmsRotationEngine.cs` | Principal / Master |
| **Network Transport Physics** | TLS 1.3 MSS Framing, TCP IW10, RFC 9000 QUIC Anti-Amplification, Binomial Quantiles | `HandshakeAnalyzer.cs`, `QuicHandshakeEngine.cs`, `pqcEngine.ts` | Senior / Principal |
| **3D Graphics & GLSL** | Three.js WebGL2, 5 Custom GLSL Shaders, 28 Procedural PBR Maps, PMREM IBL, Instancing | `pqcShaders.ts`, `proceduralPbrFoundry.ts`, `vaultOrreryScene.ts`, `livingVaultActors.ts` | Senior / Principal |
| **Frontend Performance** | WebGL2 `fenceSync`, Adaptive DPR, Lazy Code-Splitting, Anti-Scroll-Trap, 0-GC Loop | `studioStageRuntime.ts`, `vite.config.ts`, `App.tsx`, `theme.css` | Principal / Master |
| **Security & UI Architecture** | OWASP Strict CSP, Pure-JSX Markdown AST Renderer, Bilingual EN/VI, Accessible Modal | `index.html`, `ProjectDocsDrawer.tsx`, `translations.ts`, `pqcEngine.test.ts` | Senior / Principal |
| **QA, Testing & DevOps** | Cross-Runtime Golden Vectors (`186+` FE+BE tests), Playwright QA, Docker, GitHub Actions | `tests/golden_vectors.json`, `PqcVault.Tests/`, `Dockerfile`, `ci-and-deploy.yml` | Principal / Master |
