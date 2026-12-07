# 02. Hướng Dẫn Sử Dụng / User Guide — Aegis PQC Vault

> **Interactive Walkthrough (VI / EN)** — Hướng dẫn vận hành từng bước sân khấu 3D Geneva HSM Atelier, đạo diễn nghi thức Living Ceremony, bộ điều khiển mật mã và 6 phòng lab kỹ thuật.

---

## 1. Bắt Đầu Nhanh & Thanh Tiêu Đề / Masthead & Workspace Overview

Khi mở ứng dụng, giao diện chia làm 3 tầng trực quan:
1. **Thanh Tiêu Đề (Masthead)**:
   - **Nhãn trạng thái mật mã**: Tự động đổi màu theo trạng thái hiện hành — xanh ngọc (`CAT 3 · 0x11EC / 0x0403` hoặc `CAT 5`), hổ phách (`HNDL EXPOSED` cho hồ sơ cổ điển), hoặc đỏ (`SHOR CRQC BREACH` khi bị tấn công Shor trên suite cổ điển).
   - **Nút `Docs & Tech` (`Tài Liệu`)**: Mở trình đọc tài liệu kỹ thuật tích hợp ngay trong ứng dụng (tự động tạm dừng WebGL nền để tiết kiệm 100% GPU khi đọc).
   - **Bộ chuyển ngôn ngữ `EN / VI`**: Chuyển đổi tức thì toàn bộ giao diện, nhãn 3D HUD, nghi thức ceremony và 6 phòng lab giữa Tiếng Anh và Tiếng Việt (phím tắt `L`).
   - **Nút `?`**: Mở bảng tra cứu phím tắt nhanh Studio Shortcuts.
2. **Sân Khấu 3D Geneva HSM Atelier + Bảng Điều Khiển Vault Control Deck**: Chiếm trọn phần trên màn hình (`>= 70%` chiều rộng cho khung 3D WebGL2 + thanh điều khiển `368px` bên phải).
3. **Khu Vực Phòng Lab Chuyên Sâu (Cryptographic Engineering Workbench)**: Được nạp trì hoãn (`deferred chunk`) ngay phía dưới để tối ưu tốc độ khung hình đầu tiên.

---

## 2. Điều Khiển Sân Khấu 3D & Góc Nhìn / 3D Stage Controls & Camera Presets

### Thao Tác Tương Tác Trực Tiếp (Direct 3D Interaction)
- **Xoay quỹ đạo (Orbit)**: Nhấn giữ chuột trái và kéo trên khung 3D để quan sát toàn bộ lõi mạng lattice `q = 3329`, **Titanium HSM Key-Insertion Robotic Arm**, cặp **Optical Deflector Prism Turrets** và trạm HSM-L4.
- **Phóng to / Thu nhỏ (Anti-Scroll-Trap Rule 12)**: Cuộn chuột thông thường sẽ cuộn trang web mượt mà không bị kẹt. Để phóng to/thu nhỏ khung 3D, giữ **`Ctrl / Meta / Alt + Cuộn chuột`** hoặc nhấn nút **`+` / `-`** ở góc dưới trái sân khấu.
- **Chọn Trực Tiếp Vật Thể 3D (3D Raycast Picking)**: Di chuột lên các bộ phận trong cảnh 3D để hiện thẻ callout thông số động và nhấp chuột để kích hoạt hành động:
  - **`ML-KEM Crystal` / `Deflector Prisms` / `Key Capsules`**: Chuyển đổi nhanh giữa `Hybrid X25519MLKEM768` (CAT 3) và `CNSA 2.0 ML-KEM-1024 + ML-DSA-87` (CAT 5).
  - **`RSA-2048 Ring` / `Shor Probe`**: Kích hoạt kịch bản phá vỡ `TLS13_RSA2048_LEGACY` với `20M` physical qubits, hoặc nhấn lại để khôi phục phòng thủ `X25519MLKEM768`.
  - **`Titanium Faraday HSM` / `HSM Console` / `Titanium HSM Robotic Arm`**: Bật/tắt chế độ mặt cắt `HSM Cutaway` để quan sát bo mạch đồng `NTT q = 3329` bên trong.
  - **`Celestial Gimbal` (Vòng xoay thiên văn)**: Chuyển tuần tự qua 4 góc máy quay đặt sẵn.

### 4 Góc Máy Quay & Chế Độ Ánh Sáng (Top-Right Stage HUD)
| Nút Điều Khiển / Control | Chức Năng / Behavior |
| :--- | :--- |
| **`Orrery Hero`** (`Toàn Cảnh`) | Góc nhìn 3/4 toàn cảnh thấy rõ lõi tinh thể MLWE, cánh tay robot HSM titan, trạm HSM-L4, cặp tháp lăng kính chặn Shor và đầu dò Shor. |
| **`Lattice Macro`** (`Lõi Lattice`) | Cận cảnh lõi tinh thể `ML-KEM` khúc xạ Fresnel, các mặt phẳng giao thoa Module-LWE (`q = 3329`) và 4 khoang khóa quỹ đạo. |
| **`HSM Cutaway`** (`Mặt Cắt HSM`) | Tự động mở lớp cắt `SectionCutawayGLSL` trên vỏ Faraday titan, soi thẳng vào bo mạch phần cứng NTT. |
| **`Top Gimbal`** (`Góc Đỉnh`) | Nhìn từ trên cao xuống hệ vòng đồng tâm FIPS 203/204 và quỹ đạo các gói trao đổi khóa. |
| **`Daylight` / `Vault Dusk`** | Đổi tức thì môi trường PMREM IBL giữa xưởng sáng đá vôi Geneva và chế độ hầm tối Alpine (phím tắt `D`). |
| **`60 FPS · ms \| SW/GPU`** | Nhấn trực tiếp (hoặc bấm `Space`) để tạm dừng/chạy tiếp vòng lặp mô phỏng 3D. |

---

## 3. Đạo Diễn Nghi Thức Sống / Living Ceremony Choreography (`vaultActivityDirector.ts`)

Ở góc dưới bên trái sân khấu 3D là thanh **`LIVING CEREMONY` (`NGHI THỨC VAULT`)** cho phép chọn trực tiếp từng pha hoặc bật **`Auto-Cycle`** (tự động chuyển mỗi `7.5` giây/pha):

| Pha / Phase | Mã Telemetry | Diễn Hoạt 3D & Ý Nghĩa Mật Mã / 3D Choreography & Cryptographic Meaning |
| :--- | :--- | :--- |
| **01. HSM Keygen** (`Khởi Tạo Khóa ML-KEM`) | `FIPS-203 // ML-KEM-1024 KEYGEN` | **Titanium HSM Key-Insertion Robotic Arm** trượt mượt **lõi hạt giống mật mã bằng titan** vào khe sáng trên trạm HSM-L4. Hai cung cong dẫn `24` hạt giống mạng lattice cùng 6 vòng bao gói lam-vàng giãn nở chảy vào lõi vault orrery trong khi 4 **Orbiting ML-KEM Key Capsules** tuần tra quỹ đạo. |
| **02. Quantum Attack** (`Chặn Tấn Công Shor`) | `SHOR-QFT // PRISM DEFLECTORS ACTIVE` | **Đầu dò Shor (Shor Probe)** lao vào vị trí công kích và phóng tia giải mã QFT đỏ crimson. Cánh tay robot khóa cứng chốt cartridge (`lockdown`), cặp **Dual Shor-Attack Optical Deflector Prism Turrets** trên vành hầm xoay góc bắn tia đối kháng xanh ngọc vào tâm khiên lưới lục giác tổ ong 7 ô (`SHOR DEFLECTED`). Nếu đang chọn `RSA-2048` hoặc `X25519` thuần, vòng khóa cổ điển bị xuyên thủng (`SHOR CRQC BREACH`). |
| **03. ML-DSA Sign** (`Ký Số Hậu Lượng Tử`) | `FIPS-204 // ML-DSA-87 VERIFY` | Cánh tay robot nâng cổ tay kích hoạt **Optical Laser Hash-Audit Scanner** chiếu quạt tia xanh lam quét kiểm toán màn hình HSM (`scan`), trong khi 3 vòng xác thực `ML-DSA-87` và 4 khoang khóa quỹ đạo khóa đội hình kim cương đồng phẳng quanh lõi vault. |
| **04. Vault Sealed** (`Niêm Phong FIPS 203`) | `ZERO-BREACH // FIPS 203/204 SEALED` | Hai vòng khóa vàng đồng tâm FIPS 203/204 khóa thẳng hàng (`fipsRingLockAlign = 1.0`), cặp tháp lăng kính quang học chốt **vòng niêm phong lục giác FIPS-204 ngọc lục bảo**, và vầng hào quang xác nhận không rò rỉ vàng-ngọc tỏa sáng phía trên lõi vault và trạm HSM. |

---

## 4. Bảng Điều Khiển Vault Control Deck (Thanh Phải)

1. **Chọn Hồ Sơ TLS 1.3 KEM / SIG (`TLS 1.3 KEM / SIG PROFILE`)**:
   - `Hybrid X25519MLKEM768 + ECDSA-P256` (`0x11EC / 0x0403`, NIST CAT 3, 166b Q-SVP — khuyến nghị mặc định IETF 2026).
   - `Hybrid X25519MLKEM768 + ML-DSA-65` (`0x11EC / 0x0905`, NIST CAT 3, chuỗi chứng chỉ hậu lượng tử).
   - `CNSA 2.0 ML-KEM-1024 + ML-DSA-87` (`0x0202 / 0x0906`, NIST CAT 5, 232b Q-SVP).
   - `Classical X25519 + ECDSA-P256` (`0x001D / 0x0403`, dễ bị Shor phá).
   - `Legacy RSA-2048 + X25519` (`0x001D / RSA-PSS`, dễ bị Shor phá).
2. **4 Kịch Bản Nhanh (One-Click Presets)**:
   - **`Hybrid 768`**: Thiết lập biên mạng chuẩn IPv4 MTU `1500 B`, `4M` qubits, pha `HSM Keygen`.
   - **`RSA Breach`**: Chuyển sang `RSA-2048`, nâng quy mô lên `20M` physical qubits (mốc Gidney-Ekera) và kích hoạt tấn công Shor ngay lập tức.
   - **`CNSA Cat 5`**: Kiểm tra sức chịu tải `ML-KEM-1024 + ML-DSA-87` (chuỗi 3 chứng chỉ) trực diện trước `20M` qubits.
   - **`VPN MTU 1420`**: Chuyển sang `IPv6 + WireGuard MTU 1420` cùng `ML-DSA-65` để quan sát cảnh báo phân mảnh `FRAGMENTED` và pha `ML-DSA Sign`.
3. **Thanh Trượt Quy Mô Qubit Vật Lý (`SHOR PHYSICAL QUBITS`)**:
   - Thang đo logarit từ `2,000` (kỷ nguyên NISQ) đến `20,000,000` physical qubits (`~20,000L` logical qubits), cập nhật tức thì cường độ tia Shor và 4 ô KPI (`POSTURE`, `CLIENT HELLO`, `MOSCA HNDL`, `CORE-SVP`) cùng thanh tiến trình `FIPS WIRE PAYLOAD` (`1-PKT FIT` vs `FRAGMENTED`).
4. **Nút Chuyển Nhanh Phòng Lab (`DEEP ENGINEERING LABS`)**: Cuộn mượt trực tiếp tới từng mô-đun bên dưới.

---

## 5. Quy Trình Thực Hành 6 Phòng Lab Chuyên Sâu / Deep Engineering Lab Workflows

### Lab 1 — `TLS 1.3 & Mosca` (Phím tắt `1`)
- Điều chỉnh **Path MTU (`1280 - 1500 B`)**, **IPv4 (`40 B`) / IPv6 (`60 B`)**, **Certificate Chain Depth (`1 - 4`)**, và **Base RTT (`4 - 120 ms`)** để xem chính xác số phân đoạn TCP của ClientHello và Server Flight.
- Kéo 3 thanh trượt **Bất Đẳng Thức Mosca (`X + Y > Z`)**:
  - `X` — Data Shelf-Life (`1 - 25 năm`).
  - `Y` — Migration Duration (`0.5 - 8 năm`).
  - `Z` — CRQC Horizon (`4 - 20 năm`, tự tính năm mục tiêu `2026 + Z`).
- Kiểm tra bảng ma trận 9 thuật toán FIPS 203/204 & cổ điển (kích thước Public Key, Private Key, Ciphertext/Signature, Shared Secret và Modulus `q`).

### Lab 2 — `QUIC vs TCP Bench` (Phím tắt `2`)
- So sánh trực tiếp 3 cấu hình (`Classical X25519+ECDSA`, `Hybrid X25519+ML-KEM-768`, `Full PQC ML-KEM-1024+ML-DSA-65`) theo dải mất gói `0% -> 5%`.
- Bật/tắt **`NEW_TOKEN` Address Validation** và **`QUIC 0-RTT`** để thấy rõ cách tháo gỡ nút thắt chống khuếch đại `3,600 B` (RFC 9000 §8.1) và đạt độ trễ `0.5 RTT` trên Hybrid 768.

### Lab 3 — `NTT q=3329 & SVP` (Phím tắt `3`)
- Nhập hoặc chọn mẫu đa thức bậc `256` trên vành `R_3329 = Z_3329[X] / (X^256 + 1)` để chạy phép biến đổi **Forward NTT -> BaseCaseMultiply -> Inverse NTT** (FIPS 203 Algorithms 9-12) và xác minh khớp tuyệt đối 100% với phép nhân schoolbook negacyclic.
- So sánh độ bền bit Core-SVP (Classical vs Quantum) giữa các mức `ML-KEM-512/768/1024`, `ML-DSA-44/65/87`, `AES-128/256-GCM` và thuật toán cổ điển.

### Lab 4 — `AEAD Seal Lab` (Phím tắt `4`)
- Nhập `KeyId`, `TenantId`, `Plaintext` và chạy **Seal Hybrid Envelope**: hệ thống kết hợp bí mật chia sẻ `X25519 || ML-KEM` qua `HKDF-SHA256`, mã hóa `AES-256-GCM` (nonce 96-bit, tag 128-bit) và tạo chữ ký cam kết khóa `HMAC-SHA256`.
- Thử nút **Tamper 1-Bit** để kiểm chứng cơ chế từ chối ngay lập tức khi ciphertext hoặc AAD bị thay đổi dù chỉ 1 bit, và xác minh tính nhất quán giữa `WebCrypto SubtleCrypto` với bản dự phòng `Pure-TS SP 800-38D`.

### Lab 5 — `CBOM & IaC` (Phím tắt `5`)
- Kiểm toán danh mục tài sản mật mã (API Gateway, KMS Vault, Core Banking TDE, VPN Edge, OAuth Signer) để nhận điểm rủi ro (`CRITICAL / HIGH / MODERATE / COMPLIANT`) và ước tính ngày công chuyển đổi.
- Xuất và sao chép trực tiếp file **CycloneDX 1.6 CBOM JSON**, cấu hình **Nginx 1.27+** (`ssl_ecdh_curve X25519MLKEM768:X25519;`) và **Envoy 1.32+ YAML**.

### Lab 6 — `CNSA 2.0 & KMS` (Phím tắt `6`)
- Điều chỉnh tỷ lệ phủ PQC cho 5 hạng mục **NSA CNSA 2.0 (2025-2033)** để kiểm tra cổng chứng nhận (`CNSA_2_0_READY`, `TRANSITION_ON_TRACK`, `REMEDIATION_REQUIRED`, `AUDIT_BLOCKED`).
- Cấu hình bài toán xoay vòng **Dual-Wrap KMS (`1M - 100M` secrets, `1 - 64` HSM nodes, CPU budget `10% - 80%`, soak `1 - 168h`)**, bật thử **`Simulate Canary Fault`** để quan sát Circuit-Breaker dừng pha P3-P5 và rollback về Epoch `N` trong `<= 4s`.
- Kiểm tra tính toàn vẹn chuỗi băm **SHA-256 Hash-Chained Audit Ledger** (có nút kiểm thử giả mạo pha 4) và xuất **Executive Migration Dossier** (Markdown / JSON / in PDF A4).

---

## 6. Bảng Phím Tắt Nhanh / Studio Keyboard Shortcuts

| Phím / Key | Tác Dụng / Action |
| :--- | :--- |
| `1` - `6` | Chuyển nhanh giữa 6 phòng lab (`TLS_WIRE`, `QUIC_BENCH`, `NTT_SECURITY`, `WEBCRYPTO`, `CBOM`, `CNSA_KMS`). |
| `Space` | Tạm dừng hoặc tiếp tục chuyển động sân khấu 3D (`Play / Pause`). |
| `C` | Bật/tắt chế độ mặt cắt vỏ titan `HSM Cutaway`. |
| `D` | Chuyển đổi ánh sáng `Geneva Atelier Daylight` <-> `Alpine Vault Dusk`. |
| `R` | Đặt lại góc máy về `Orrery Hero` mặc định. |
| `L` | Chuyển đổi ngôn ngữ `EN` <-> `VI`. |
| `?` | Mở/đóng bảng phím tắt Studio Shortcuts. |
| `Esc` | Đóng bảng phím tắt hoặc hộp thoại `Docs & Tech`. |
