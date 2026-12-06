# 03. Công Nghệ Bên Trong / Tech Stack & Architecture — Aegis PQC Vault

> **System Architecture & Performance Specification (VI / EN)** — Grounded directly in `web/pqc-console/package.json`, `services/pqc-vault-dotnet/`, `vite.config.ts`, `studioStageRuntime.ts`, and `index.html`.

---

## 1. Ma Trận Công Nghệ Thực Tế / Exact Versioned Technology Stack

### Frontend Console (`web/pqc-console`, `aegis-pqc-console@3.0.0`)
| Lớp / Layer | Công Nghệ & Phiên Bản Chính Xác / Exact Package & Version | Vai Trò / Role |
| :--- | :--- | :--- |
| **UI Runtime** | `react ^18.3.1`, `react-dom ^18.3.1` | Kiến trúc thành phần chia chunk lười (`React.lazy` + `Suspense`), 0 `setState` trong vòng `rAF`. |
| **3D Graphics Engine** | `three ^0.172.0` (`@types/three ^0.172.0`) | Dựng cảnh WebGL2 PBR Geneva HSM Atelier, 5 custom GLSL shaders, 28 procedural PBR textures, `InstancedMesh` actors. |
| **Language & Type Safety** | `typescript ^5.7.3` (`ES2022`, `strict: true`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`) | Kiểm tra kiểu nghiêm ngặt 0 lỗi biên dịch (`tsc --noEmit`). |
| **Build & Bundler** | `vite ^6.0.7`, `@vitejs/plugin-react ^4.3.4` | Tách bundle tối ưu (`base: './'`, Windows-safe `manualChunks`, `sourcemap: false`), nhập tài liệu Markdown bằng `?raw`. |
| **Test Framework** | `vitest ^2.1.8` (environment: `node`) | Kiểm thử tất định động cơ mật mã, parity vector vàng, smoothness guards và bảo mật SAST/CSP. |
| **Browser Crypto** | Native `window.crypto.subtle` + `src/engines/pureCryptoPrimitives.ts` | Thực thi `HKDF-SHA256`, `AES-256-GCM`, `HMAC-SHA256`, `SHA-256` có fallback thuần TS cho ngữ cảnh non-HTTPS. |

### Backend Service (`services/pqc-vault-dotnet`, `PqcVault.sln`)
| Lớp / Layer | Công Nghệ & Phiên Bản Chính Xác / Exact Target & Package | Vai Trò / Role |
| :--- | :--- | :--- |
| **Runtime & SDK** | `.NET 10.0` (`net10.0`, `LangVersion: latest`, `Nullable: enable`, `TreatWarningsAsErrors: true`) | Dịch vụ Minimal API hiệu năng cao, không cảnh báo biên dịch. |
| **Cryptographic Primitives** | `System.Security.Cryptography` (`AesGcm`, `HKDF`, `HMACSHA256`, `SHA256`, `CryptographicOperations`) | Niêm phong AEAD thực, so sánh hằng thời gian `FixedTimeEquals` và xóa bộ nhớ nhạy cảm `ZeroMemory`. |
| **API Contract** | OpenAPI `3.1.0` (`openapi/openapi.yaml`, `12` REST endpoints) | Hợp đồng API chuẩn hóa cho tích hợp doanh nghiệp và kiểm thử tích hợp. |
| **Testing** | `xUnit 2.9.3`, `Microsoft.NET.Test.Sdk 17.13.0`, `Microsoft.AspNetCore.Mvc.Testing 10.0.0` | `76` kiểm thử đơn vị & tích hợp API (`WebApplicationFactory<Program>`). |
| **Container & CI/CD** | Multi-stage Docker (`sdk:10.0` -> `aspnet:10.0`, non-root `$APP_UID`), `docker-compose.yml`, GitHub Actions (`Node 22` + `.NET 10.0.x`) | Tự động chạy `.NET test` -> `Vitest` -> `Vite build` -> triển khai GitHub Pages. |

---

## 2. Kiến Trúc Phân Lớp Mô-Đun / Modular Architecture Breakdown

```text
+---------------------------------------------------------------------------------+
|                         PRESENTATION & INTERACTIVE SHELL                        |
|  web/pqc-console/src/App.tsx (Masthead, Vault Control Deck, Keyboard Shortcuts) |
|  |-- Lazy: VaultOrreryStage3D.tsx        (3D Stage HUD + Ceremony Director Bar) |
|  |-- Deferred (220ms): WorkbenchDeepSuite.tsx  (6 Deep Cryptographic Labs)      |
|  +-- Lazy (on-demand): ProjectDocsDrawer.tsx   (4-Tab Pure-JSX Docs Reader)     |
+----------------------------------------+----------------------------------------+
                                         |
          +------------------------------+------------------------------+
          v                                                             v
+--------------------------------------+      +-----------------------------------+
|      3D WEBGL2 ATELIER PIPELINE      |      |    DETERMINISTIC CRYPTO ENGINES   |
|  src/graphics/                       |      |  src/engines/ (Browser Twin)      |
|  - studioStageRuntime.ts (60FPS core)|      |  - pqcEngine.ts (TLS/QUIC/CBOM/   |
|  - vaultOrreryScene.ts (Orrery/HSM)  |      |    Mosca/CNSA/KMS/Audit Ledger)   |
|  - livingVaultActors.ts (7 3D actors)|      |  - nttLatticeEngine.ts (q=3329)   |
|  - pqcShaders.ts (5 GLSL shaders)    |      |  - webCryptoLab.ts + pureCrypto   |
|  - proceduralPbrFoundry.ts (28 maps) |      |  - vaultActivityDirector.ts       |
|  - proceduralPmrem.ts (Day/Dusk IBL) |      |  - heroSummary.ts                 |
+--------------------------------------+      +-----------------+-----------------+
                                                                |
                                              Locked Bit-for-Bit Parity via
                                                tests/golden_vectors.json
                                                                |
                                                                v
                                              +-----------------------------------+
                                              |   .NET 10 PRODUCTION SERVICE      |
                                              |  services/pqc-vault-dotnet/src/   |
                                              |  - PqcVault.Api/Program.cs (12 EP)|
                                              |  - PqcVault.Core/Catalog/         |
                                              |    NistFipsCatalog.cs             |
                                              |  - PqcVault.Core/Engines/ (9 CS): |
                                              |    HandshakeAnalyzer, MoscaRisk,  |
                                              |    QuicHandshake, NttLattice,     |
                                              |    LatticeSecurity, CbomAudit,    |
                                              |    CnsaCompliance, KmsRotation,   |
                                              |    EnvelopeCryptoEngine           |
                                              +-----------------------------------+
```

### Danh Sách 12 REST Endpoints (`.NET 10` Minimal API — `Program.cs`)
| Method | Route | Engine Xử Lý / Core Engine |
| :--- | :--- | :--- |
| `GET` | `/health` | Kiểm tra sức khỏe dịch vụ và danh sách chuẩn NIST/IETF đang hỗ trợ. |
| `GET` | `/api/v1/pqc/catalog` | `NistFipsCatalog` — trả về 9 primitive và 5 TLS 1.3 suites. |
| `GET` | `/api/v1/pqc/security-profiles` | `LatticeSecurityEngine` — bảng độ bền bit Core-SVP cổ điển & lượng tử. |
| `POST` | `/api/v1/pqc/handshake` | `HandshakeAnalyzer` — tính tải trọng dây, MSS IPv4/IPv6 và phân mảnh. |
| `POST` | `/api/v1/pqc/mosca-risk` | `MoscaRiskEngine` — đánh giá bất đẳng thức Mosca (`X + Y > Z`). |
| `POST` | `/api/v1/pqc/transport-bench` | `QuicHandshakeEngine` — mô phỏng phân phối nhị thức QUIC vs TCP IW10. |
| `POST` | `/api/v1/pqc/ntt-multiply` | `NttLatticeEngine` — nhân đa thức NTT `N=256, q=3329, zeta=17` + kiểm chứng schoolbook. |
| `POST` | `/api/v1/pqc/envelope-seal` | `EnvelopeCryptoEngine` — niêm phong `HKDF-SHA256 + AES-256-GCM + HMAC-SHA256`. |
| `POST` | `/api/v1/pqc/envelope-verify` | `EnvelopeCryptoEngine` — xác thực hằng thời gian & giải mã AEAD. |
| `POST` | `/api/v1/pqc/cbom-audit` | `CbomAuditEngine` — chấm điểm rủi ro tài sản mật mã CBOM. |
| `POST` | `/api/v1/pqc/cnsa-compliance` | `CnsaComplianceEngine` — đánh giá tuân thủ 5 hạng mục NSA CNSA 2.0. |
| `POST` | `/api/v1/pqc/kms-rotation` & `/kms-audit-ledger` | `KmsRotationEngine` — mô phỏng Dual-Wrap 5 pha và sinh sổ cái băm SHA-256. |

---

## 3. Động Cơ Đồ Họa 3D, Shaders & Chiến Lược 60 FPS Chống Giật / Rendering & Anti-Lag Strategy

### 5 Custom GLSL Shaders (`src/graphics/pqcShaders.ts`)
1. **`LatticeCrystalRefractGLSL`**: Tán sắc sắc độ Fresnel Schlick 3 kênh R/G/B, mặt phẳng giao thoa Module-LWE (`q = 3329`) bên trong tinh thể và sóng phản xạ ánh tím/ngọc khi bị tia Shor tấn công.
2. **`SectionCutawayGLSL`**: Cắt lớp vỏ Faraday titan hoàn toàn trong fragment shader (tạo mặt cắt kiến trúc + viền vàng champagne) mà **không dùng `renderer.clippingPlanes`**, loại bỏ chi phí biên dịch lại shader trên mọi vật thể.
3. **`ShorQuantumBeamGLSL`**: Tia nhiễu biến đổi Fourier lượng tử (QFT) biên độ theo thang logarit physical qubits (`2K -> 20M`).
4. **`VolumetricFieldGLSL:streamline-ribbon`**: Dòng chảy quang học encapsulation khóa giữa vỏ HSM và tinh thể trung tâm.
5. **`GenevaVaultDomeGLSL`**: Mái vòm không gian kiến trúc chuyển màu mượt giữa `Daylight` và `Vault Dusk`.

### 28 Procedural PBR Textures (`src/graphics/proceduralPbrFoundry.ts`) & Dual PMREM (`proceduralPmrem.ts`)
- Toàn bộ chất liệu bề mặt (Geneva Limestone, Alpine Vault Stone, Brushed Titanium, Champagne Gold, Prussian Steel, Fluted Bronze 16 rãnh, HSM Copper PCB, và Contact Shadow) được sinh hoàn toàn bằng thuật toán trên Canvas2D (`map`, `normalMap`, `roughnessMap`, `metalnessMap`) với `0` file ảnh tải ngoài CDN.
- `GenevaVaultPMREM` tiền xử lý trước bản đồ phản xạ môi trường IBL cho cả chế độ ngày và tối, giúp kim loại và đá đạt chiều sâu vật lý ngay cả khi dùng tối thiểu nguồn sáng.

### Chiến Lược 60 FPS SwiftShader & Real-GPU Adaptive Smoothness (`StudioStageRuntime` — `src/graphics/studioStageRuntime.ts`)
| Kỹ Thuật Tối Ưu / Optimization Guard | Thực Thi Trong Mã Nguồn / Codebase Implementation |
| :--- | :--- |
| **0 `PointLight`s & 0 `clippingPlanes`** | Chỉ dùng `1 HemisphereLight` + `2 DirectionalLight`s (duy nhất `keyLight` đổ bóng) + PMREM IBL; được khóa bởi unit test `wave9Smoothness.test.ts`. |
| **Phân Tầng Tự Động (`high-gpu` vs `balanced-swiftshader`)** | Nhận diện SwiftShader / llvmpipe / software rasterizer qua `WEBGL_debug_renderer_info`; tự hạ `maxDpr = 1.0`, `shadowMapSize = 512`, `shadowMap.autoUpdate = false` và đổi `PCFShadowMap`. |
| **WebGL2 `fenceSync` Pacing** | Trên software WebGL2, chèn `gl2.fenceSync(SYNC_GPU_COMMANDS_COMPLETE, 0)` + `gl2.flush()` và chờ tín hiệu `SIGNALED` kèm `minFrameIntervalMs = 140ms` để trình duyệt không bao giờ nghẽn command queue. |
| **Adaptive Hardware DPR Step-Down** | Trên GPU tích hợp (`Intel UHD/Iris`, `Radeon Vega`, `Mali`), giới hạn DPR tối đa `1.25` và tự động giảm bậc `hwDprScale` (`1.0 -> 0.85 -> 0.72`) nếu phát hiện 6 khung hình liên tiếp vượt `24ms`. |
| **Zero Allocation trong `rAF` & Zero `setState` HUD** | Toàn bộ vector/quaternion/matrix dùng lại qua `StageScratchPool` và biến scratch tiền cấp phát trong `livingVaultActors.ts`. Chỉ số FPS cập nhật trực tiếp qua `fpsRef.current.textContent` (bỏ qua 3 khung biên dịch shader đầu tiên). |
| **Tạm Dừng Tự Động 0% GPU** | Lắng nghe `visibilitychange`, `IntersectionObserver({ threshold: 0.05 })`, nhường luồng `220ms` khi cuộn trang (`handleScrollBurst`), và tạm dừng hoàn toàn khi nhận sự kiện `tvt:pause-bg-webgl` (khi mở hộp thoại Docs Reader). |
| **Compositor & Anti-Scroll-Trap CSS** | Tuyệt đối `0` `backdrop-filter: blur` trong `theme.css`, `overflow-x: clip`, không chặn cuộn tự nhiên trên canvas trừ khi giữ `Ctrl/Meta/Alt`, và hỗ trợ `@media (prefers-reduced-motion: reduce)`. |

---

## 4. Tách Gói Bundle & Bảo Mật OWASP Strict CSP / Bundling & Security Hardening

- **Chiến Lược Tách Chunk (`vite.config.ts`)**: Chuẩn hóa dấu phân cách đường dẫn Windows (`id.split('\\').join('/')`) trong `manualChunks` để tách chính xác 4 chunk chính (`index`, `vendor-react`, `vendor-three`, `graphics-aaa`) tại `T=0`, trì hoãn toàn bộ `workbench-deep` sau `220ms` và chỉ tải `ProjectDocsDrawer` khi người dùng mở tài liệu.
- **OWASP Strict CSP (`Content-Security-Policy` trong `web/pqc-console/index.html`)**:
  ```text
  default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline';
  font-src 'self' data:; img-src 'self' data: blob:; connect-src 'self';
  worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self';
  ```
- **Zero-XSS & Zero-SAST Invariants**: Kiểm thử tự động trong `pqcEngine.test.ts` quét toàn bộ các file `.tsx` trong `src/components/` đảm bảo không tồn tại bất kỳ sink chèn HTML thô hay thực thi mã động nào; trình đọc Markdown nội bộ kết xuất 100% cây React JSX thuần túy.
- **Kỷ Luật Mật Mã Bộ Nhớ (`.NET 10`)**: Khóa dẫn xuất `cek` và `commitmentKey` được xóa sạch khỏi RAM ngay sau khi mã hóa/giải mã bằng `CryptographicOperations.ZeroMemory`, và thẻ cam kết khóa HMAC được đối chiếu hằng thời gian qua `CryptographicOperations.FixedTimeEquals`.
