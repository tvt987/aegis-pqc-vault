# 01. Tổng Quan Dự Án / Project Overview — Aegis PQC Vault

> **Bilingual Engineering Dossier (VI / EN)** — Author: **Truong Van Tinh** | Repository: `aegis-pqc-vault` | Standards: **NIST FIPS 203 (ML-KEM)**, **NIST FIPS 204 (ML-DSA)**, **NSA CNSA 2.0 (2025-2033)**, **RFC 9000 (QUIC v1)**, **RFC 8446 (TLS 1.3)**

---

## 1. Bài Toán Thực Tế / Real-World Domain Problem

### Tiếng Việt
Hạ tầng bảo mật doanh nghiệp hiện nay (Edge TLS 1.3, VPN, hệ thống quản lý khóa KMS, chữ ký số OAuth/JWT và mã hóa cơ sở dữ liệu TDE) vẫn phụ thuộc chủ yếu vào mật mã bất đối xứng cổ điển (`RSA-2048`, `ECDSA-P256`, `X25519`). Dù an toàn trước máy tính cổ điển, toàn bộ các thuật toán dựa trên bài toán phân tích thừa số nguyên tố và logarit rời rạc sẽ bị phá vỡ trong thời gian đa thức bởi **thuật toán Shor** khi máy tính lượng tử đủ khả năng mật mã (**CRQC — Cryptographically Relevant Quantum Computer**) xuất hiện.

Rủi ro cấp bách nhất không phải ở tương lai xa mà đang diễn ra ngay hôm nay dưới hình thức tấn công **Thu Thập Trước, Giải Mã Sau (HNDL — Harvest-Now-Decrypt-Later)**, được lượng hóa bởi **Bất Đẳng Thức Mosca**:

```text
X + Y > Z
```

- **X (Data Shelf-Life)**: Thời gian dữ liệu bị đánh cắp hôm nay cần duy trì tính bảo mật (10-25 năm đối với dữ liệu ngân hàng, y tế, thanh toán liên ngân hàng, chính phủ).
- **Y (Migration Horizon)**: Thời gian doanh nghiệp hoàn tất kiểm kê mật mã (CBOM), nâng cấp firmware HSM, xoay vòng khóa KMS và chuyển đổi toàn bộ biên mạng (2-5 năm).
- **Z (CRQC Horizon)**: Khoảng thời gian đến khi xuất hiện CRQC có khả năng chạy Shor trên quy mô thực tế (ước tính Gidney-Ekera ~20 triệu physical qubits / ~20,000 logical qubits để phá RSA-2048 trong ~8 giờ).

Bên cạnh mối đe dọa lượng tử, việc chuyển sang mật mã hậu lượng tử (PQC) theo chuẩn **NIST FIPS 203 (ML-KEM)** và **NIST FIPS 204 (ML-DSA)** kéo theo thách thức kỹ thuật hạ tầng cực lớn:
1. **Phân mảnh gói tin ở biên mạng (TCP MSS / MTU)**: `X25519MLKEM768` đẩy kích thước `ClientHello` lên `1,456 B` — vừa khít 1 phân đoạn TCP IPv4 (`MSS 1,460 B`), nhưng sẽ bị tách thành 2 gói trên IPv6 (`MSS 1,440 B`) hoặc hầm WireGuard VPN (`MTU 1,420 B`, `MSS 1,380 B`).
2. **Nghẽn cổ chai TCP IW10 & QUIC Anti-Amplification**: Chuỗi chứng chỉ hậu lượng tử `ML-KEM-1024 + ML-DSA-65` làm Server Flight phình từ `1,366 B` lên `16,387 B`, vượt ngưỡng `IW10` (`14,600 B`, RFC 6928) và vượt gấp `4.55x` ngân sách chống khuếch đại `3,600 B` của QUIC (`3 x 1,200 B`, RFC 9000 §8.1).
3. **Rủi ro gián đoạn khi xoay vòng khóa KMS**: Chuyển đổi 1 triệu đến 100 triệu bản ghi bí mật sang KEK hậu lượng tử mà không có cơ chế Dual-Wrap sẽ gây sự cố giải mã diện rộng.

### English
Enterprise security planes (TLS 1.3 edge gateways, VPNs, KMS envelope pipelines, JWT/OIDC signers, and database TDE) still rely heavily on classical asymmetric cryptography (`RSA-2048`, `ECDSA-P256`, `X25519`). A fault-tolerant Cryptographically Relevant Quantum Computer (CRQC) executing **Shor's period-finding algorithm** breaks integer factorization and elliptic-curve discrete logarithms in polynomial time, while **Grover's search** halves symmetric effective security (`AES-128` drops to 64-bit post-quantum security).

Under **Mosca's Inequality (`X + Y > Z`)**, **Harvest-Now-Decrypt-Later (HNDL)** adversaries capturing encrypted traffic today can retroactively decrypt sensitive payloads once a CRQC arrives. Simultaneously, migrating to **NIST FIPS 203 (ML-KEM)** and **NIST FIPS 204 (ML-DSA)** introduces concrete wire-level and operational hazards: MTU fragmentation boundaries across IPv6/WireGuard paths, RFC 6928 TCP `IW10` handshake stalls, RFC 9000 `3,600 B` QUIC anti-amplification traps, and zero-downtime multi-epoch KMS key rotation constraints under **NSA CNSA 2.0 (2025-2033)** mandates.

---

## 2. Mục Tiêu Hệ Thống / System Goals & Deterministic Twin Architecture

**Aegis PQC Vault** là một **Full-Stack Enterprise Post-Quantum Cryptography Migration Atelier** kết hợp hai runtime đồng bộ bit-for-bit:

| Thành Phần / Runtime | Vị Trí Mã Nguồn / Location | Vai Trò Kỹ Thuật / Technical Role | Kiểm Chứng / Verification |
| :--- | :--- | :--- | :--- |
| **.NET 10 Cryptographic API** | `services/pqc-vault-dotnet/` | Dịch vụ ASP.NET Core Minimal API biên dịch thực (`12` endpoints), tính toán NTT `q=3329`, mô phỏng TLS/QUIC, kiểm toán CBOM/CNSA 2.0, niêm phong AEAD thực với `System.Security.Cryptography`. | `76` xUnit tests (`TreatWarningsAsErrors`) |
| **TypeScript + WebGL2 + WebCrypto Twin** | `web/pqc-console/` | Bản sao tất định chạy không cần máy chủ trên trình duyệt (0ms cold-start trên GitHub Pages), tích hợp sân khấu 3D Geneva HSM Atelier và 6 phòng lab kỹ thuật chuyên sâu. | `110+` Vitest tests + Playwright QA |
| **Cross-Runtime Parity Contract** | `tests/golden_vectors.json` | Khóa cứng các hằng số FIPS 203/204, phép nhân đa thức NTT `R_3329`, ma trận tải trọng TLS/QUIC, niêm phong HKDF+AES-256-GCM+HMAC và chuỗi băm SHA-256 KMS giữa C# và TypeScript. | `100%` bit-for-bit parity |

---

## 3. Các Năng Lực Cốt Lõi / Flagship Capabilities

1. **Sân Khấu 3D Geneva MLWE (`q = 3329`) Lattice Orrery & Titanium Faraday HSM Vault**
   - Thiết kế theo mỹ học **Geneva Limestone-Ivory & Prussian-Blue / Horological Gold** với hai chế độ ánh sáng IBL PMREM dựng sẵn (`Geneva Atelier Daylight` & `Alpine Vault Dusk`), **5 custom GLSL shaders**, và **28 procedural PBR textures**.
   - **Mô phỏng Tấn công Shor CRQC (`2K -> 20M` physical qubits)**: Bắn tia nhiễu lượng tử QFT phá vỡ vòng `RSA-2048` cổ điển trong khi bật ngược hoàn toàn trước tinh thể ngọc lục bảo `ML-KEM`.
   - **Mặt cắt HSM Cutaway (`SectionCutawayGLSL`)**: Cắt mượt lớp vỏ Faraday titan để lộ bảng mạch tăng tốc phần cứng **NTT `q = 3329` Copper PCB** và lõi khóa Dual-Wrap KEK mà không dùng `renderer.clippingPlanes`.

2. **Hệ Máy Móc Tương Tác Hậu Lượng Tử & Đạo Diễn Nghi Thức Vault (Context-Authentic HSM Vault Robotics — Wave 21C)**
   - Triển khai qua `src/graphics/livingVaultActors.ts` và máy trạng thái `src/engines/vaultActivityDirector.ts` với cụm máy móc horological Thụy Sĩ tương tác trực tiếp cùng lõi ML-KEM ở 60 FPS:
     - **Articulated Titanium HSM Key-Insertion Robotic Arm**: Cánh tay robot khớp đa đoạn bằng titan chải xước và vàng champagne gắn cạnh trạm HSM-L4, dùng động học ngược 2 bậc (`2-Link Analytical IK`) để trượt mượt **lõi hạt giống mật mã bằng titan (Titanium Cryptographic Seed Cartridge)** vào khe nhận HSM, kèm mâm xoay dự trữ 3 lõi hạt giống và đầu quét quang học kiểm toán băm `ML-DSA-87`.
     - **HSM-L4 Quantum Vault Terminal**: Trạm HSM biên độ cao hiển thị canvas telemetry `ML-KEM-1024 (q=3329 // 232b Q-SVP)` & `ML-DSA-87 (CAT 5 // SIG VERIFIED)`, khe nạp cartridge phát sáng và máy chiếu hologram đỉnh trạm.
     - **Encrypted Ciphertext Key-Exchange Arcs & Cyan-Gold Encapsulation Pulse Rings**: 2 tuyến ống cong Catmull-Rom dẫn 24 gói bát diện (`InstancedMesh`) cùng 6 vòng bao gói khóa lam-vàng giãn nở phóng trực tiếp từ trạm HSM vào lõi mạng lattice.
     - **Dual Shor-Attack Optical Deflector Prism Turrets & Orbiting ML-KEM Key Capsules**: Cặp tháp lăng kính quang học 2 trục gắn đối xứng trên vành đá vôi Geneva tự động xoay góc phóng tia đối kháng xanh ngọc triệt tiêu tia tấn công Shor ở pha `02 Quantum Attack` và chốt vòng niêm phong ngọc lục bảo `FIPS-204` ở pha `04 Vault Sealed`, kết hợp 4 khoang khóa quỹ đạo `ML-KEM Key Capsules` đổi đội hình theo từng pha.
     - **7-Cell Honeycomb Hexagonal Emerald Lattice Shield & Rotating Golden FIPS 203/204 Lock Rings**: Khiên lưới lục giác tổ ong tự định hướng chặn tia tấn công Shor cùng 2 vòng khóa đồng tâm mạ vàng có 12 chốt khóa.
     - **Quantum-Threat Shor Probe**: Đầu dò lượng tử cánh ổn định 3 tia, phóng tia đỏ crimson kèm 6 tia xung và 8 tia lửa nảy xanh ngọc (`ricochet sparks`) khi bị chặn bởi thuật toán hậu lượng tử.
     - **Cyan ML-DSA-87 Verification Rings & Golden-Emerald Zero-Breach Confirmation Halo**: 3 vòng xác thực chữ ký xanh lam + 12 chevron và vầng hào quang vàng-ngọc niêm phong không rò rỉ.

3. **6 Phòng Lab Mật Mã Chuyên Sâu (Deferred Engineering Workbench)**
   - **Lab 1 — TLS 1.3 Wire-Budget & Mosca HNDL**: Phân tích MSS IPv4/IPv6, phân mảnh gói, rủi ro IW10 và ma trận thông số đầy đủ của 9 primitive chuẩn NIST FIPS 203/204 & cổ điển.
   - **Lab 2 — QUIC (RFC 9000) vs TCP IW10 Stress Benchmarker**: Mô phỏng phân phối nhị thức rời rạc (`Mean / P50 / P95 / P99`) qua dải mất gói `0% -> 5%`, chứng minh tác động của `NEW_TOKEN` và `0-RTT`.
   - **Lab 3 — Exact FIPS 203 NTT (`mod q = 3329`) & Core-SVP Security**: Thực thi thuật toán 9-12 FIPS 203 (`N = 256`, `zeta = 17`), đối chiếu trực tiếp với phép nhân negacyclic schoolbook và so sánh độ bền bit Core-SVP cổ điển vs lượng tử.
   - **Lab 4 — Hybrid Envelope AEAD Seal Lab**: Kết hợp khóa lai `IKM = X25519 || ML-KEM` qua `HKDF-SHA256`, niêm phong `AES-256-GCM` và ràng buộc cam kết khóa `HMAC-SHA256` (có kiểm thử lật 1 bit chống giả mạo và cơ chế dự phòng Pure-TS SP 800-38D).
   - **Lab 5 — Enterprise CBOM Auditor & IaC Generator**: Đánh giá danh mục tài sản mật mã, xuất chuẩn **CycloneDX 1.6 CBOM JSON**, cấu hình biên mạng **Nginx 1.27+** và **Envoy 1.32+ YAML**.
   - **Lab 6 — NSA CNSA 2.0 (2025-2033) Scorer & Multi-Epoch Dual-Wrap KMS Rotation**: Chấm điểm 5 hạng mục hạ tầng theo trọng số, mô phỏng xoay vòng `1M-100M` bí mật qua 5 pha với **Canary Circuit-Breaker (`<= 4s` RTO)**, sổ cái kiểm toán chuỗi băm **SHA-256 Hash-Chained Ledger**, và xuất hồ sơ **Executive Migration Dossier (Markdown / JSON / Print A4 PDF)**.

---

## 4. Giá Trị Kinh Doanh & Hiệu Quả Kỹ Thuật / Business & Engineering ROI

| Khía Cạnh / Dimension | Tác Động Đo Lường Được / Quantified Impact |
| :--- | :--- |
| **Giảm Rủi Ro Sự Cố Biên Mạng** | Phát hiện sớm ngưỡng phân mảnh MTU `1,456 B` (IPv6 / WireGuard) và ngưỡng QUIC `3,600 B` trước khi triển khai production, tránh suy giảm độ trễ `P95/P99` ở quy mô toàn cầu. |
| **Xoay Vòng KMS Không Gián Đoạn** | Mô hình Dual-Wrap 5 pha bảo toàn bản sao Epoch `N`, cho phép rollback tức thì trong `<= 4s` RTO với `0` lần đọc lỗi và `0` mất dữ liệu khi canary gặp bất thường. |
| **Tuân Thủ Kiểm Toán & Ban Lãnh Đạo** | Tự động hóa sinh CycloneDX 1.6 CBOM, lộ trình NSA CNSA 2.0 (2025-2033), sổ cái băm SHA-256 phát hiện sửa đổi và báo cáo CISO chỉ với 1 lần nhấn. |
| **Kiểm Chứng Chéo Không Sai Lệch** | Cặp runtime `.NET 10` + `TypeScript` dùng chung bộ vector vàng `tests/golden_vectors.json`, triệt tiêu rủi ro lệch công thức giữa công cụ mô phỏng kiến trúc và dịch vụ backend thực tế. |
