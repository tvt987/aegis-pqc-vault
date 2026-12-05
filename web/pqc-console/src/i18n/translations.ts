export type Lang = 'EN' | 'VI';

export interface UiCopy {
  brandSubtitle: string;
  statusBreach: string;
  statusClassical: string;
  tab01: string;
  tab02: string;
  tab03: string;
  tab04: string;
  footerLeft: string;
  footerRight: string;
  // Tab 01 Lattice & TLS
  scenarioPresets: string;
  presetHybridEdge: string;
  presetLegacyBreach: string;
  presetCnsaVault: string;
  presetVpnMtu: string;
  injectShor: string;
  stopShor: string;
  kpiQuantumPosture: string;
  kpiTotalWire: string;
  kpiClientHelloMss: string;
  kpiTlsLatency: string;
  kpiMoscaHndl: string;
  panelHandshakeParams: string;
  lblSuiteProfile: string;
  lblPathMtu: string;
  lblIpHeader: string;
  lblCertChain: string;
  lblBaseRtt: string;
  lblMoscaX: string;
  lblMoscaY: string;
  lblMoscaZ: string;
  // 3D Stage
  stageTitle: string;
  shorQubitScaleLabel: string;
  shorQubitLogical: string;
  shorTierNisq: string;
  shorTierFtqc: string;
  shorTierCrqc: string;
  dragHint: string;
  fragLabel: string;
  chartWireTitle: string;
  chartMoscaTitle: string;
  matrixTitle: string;
  matrixParityNote: string;
  // Tab 02 WebCrypto
  wcKpiEngine: string;
  wcKpiKdf: string;
  wcKpiAead: string;
  wcKpiIntegrity: string;
  wcInputTitle: string;
  wcOutputTitle: string;
  wcRotateSecrets: string;
  wcSealVerify: string;
  wcFlipBit: string;
  wcMutateAad: string;
  wcForgeHmac: string;
  // Tab 03 CBOM
  cbomKpiReadiness: string;
  cbomKpiFindings: string;
  cbomKpiEffort: string;
  cbomKpiCnsa: string;
  cbomActions: string;
  cbomAutoRemediate: string;
  cbomResetBaseline: string;
  cbomAddAsset: string;
  cbomTableTitle: string;
  cbomTableHint: string;
  copyArtifact: string;
  downloadFile: string;
  // Tab 04 CNSA 2.0 & KMS Rotation
  cnsaKpiGate: string;
  cnsaKpiReadiness: string;
  cnsaKpiThroughput: string;
  cnsaKpiStorageRto: string;
  cnsaPanelTitle: string;
  cnsaYearLabel: string;
  cnsaPreset2026: string;
  cnsaPreset2030Stress: string;
  cnsaPresetReady: string;
  cnsaTimelineTitle: string;
  kmsPanelTitle: string;
  kmsSecretsLabel: string;
  kmsNodesLabel: string;
  kmsProfileLabel: string;
  kmsBatchLabel: string;
  kmsCpuLabel: string;
  kmsSoakLabel: string;
  kmsInjectFault: string;
  kmsClearFault: string;
  kmsPhaseTableTitle: string;
  dossierTitle: string;
  dossierMdTab: string;
  dossierJsonTab: string;
  dossierCopy: string;
  dossierDownload: string;
  // v3.0 QUIC vs TCP Transport Benchmarker
  quicBenchTitle: string;
  quicBenchToggleOpen: string;
  quicBenchToggleClose: string;
  quicRttLabel: string;
  quicLossLabel: string;
  quicAddrValidOn: string;
  quicAddrValidOff: string;
  quicZeroRttOn: string;
  quicZeroRttOff: string;
  quicCurveTitle: string;
  quicMatrixTitle: string;
  loadingModule: string;
  shortcutTitle: string;
  shortcutTabs: string;
  shortcutPlayPause: string;
  shortcutResetCam: string;
  shortcutLang: string;
  shortcutLegend: string;
  shortcutClose: string;
}

export const UI_COPY: Record<Lang, UiCopy> = {
  EN: {
    brandSubtitle: 'POST-QUANTUM CRYPTOGRAPHY MIGRATION & ZERO-TRUST KMS WORKBENCH',
    statusBreach: 'SHOR CRQC BREACH ACTIVE',
    statusClassical: 'CLASSICAL HNDL EXPOSURE',
    tab01: '01 // 3D LATTICE FORTRESS & TLS 1.3',
    tab02: '02 // LIVE WEBCRYPTO AEAD SEAL LAB',
    tab03: '03 // ENTERPRISE CBOM & PLAYBOOK',
    tab04: '04 // CNSA 2.0 & KMS ZERO-DOWNTIME ROTATION',
    footerLeft:
      'AEGIS PQC VAULT v3.0 // DETERMINISTIC .NET 10 + TYPESCRIPT CRYPTO-AGILITY TWIN // STRICT CSP + LAZY CHUNKS',
    footerRight: 'ARCHITECT: TRUONG VAN TINH (github.com/tvt987/aegis-pqc-vault)',
    scenarioPresets: 'SCENARIO PRESETS:',
    presetHybridEdge: 'IETF HYBRID EDGE (2026)',
    presetLegacyBreach: 'LEGACY RSA-2048 HNDL BREACH',
    presetCnsaVault: 'CNSA 2.0 CAT-5 VAULT',
    presetVpnMtu: 'WIREGUARD IPv6 MTU 1420',
    injectShor: 'INJECT SHOR CRQC ATTACK',
    stopShor: 'STOP SHOR CRQC ATTACK',
    kpiQuantumPosture: 'QUANTUM POSTURE',
    kpiTotalWire: 'TOTAL HANDSHAKE WIRE',
    kpiClientHelloMss: 'CLIENT HELLO / MSS',
    kpiTlsLatency: 'ESTIMATED TLS LATENCY',
    kpiMoscaHndl: 'MOSCA HNDL EXPOSURE',
    panelHandshakeParams: 'HANDSHAKE & MOSCA PARAMETERS',
    lblSuiteProfile: 'TLS 1.3 CIPHER / KEM PROFILE',
    lblPathMtu: 'NETWORK PATH MTU',
    lblIpHeader: 'IP HEADER OVERHEAD',
    lblCertChain: 'X.509 CERT CHAIN DEPTH',
    lblBaseRtt: 'NETWORK BASE RTT',
    lblMoscaX: 'MOSCA X // DATA SHELF-LIFE',
    lblMoscaY: 'MOSCA Y // MIGRATION DURATION',
    lblMoscaZ: 'MOSCA Z // CRQC ARRIVAL HORIZON',
    stageTitle: '3D LATTICE KEY-EXCHANGE FORTRESS // SHOR CRQC QUANTUM STAGE',
    shorQubitScaleLabel: 'SHOR PHYSICAL QUBIT SCALE',
    shorQubitLogical: 'EST. LOGICAL QUBITS',
    shorTierNisq: 'NISQ ERA (BELOW CRQC THRESHOLD)',
    shorTierFtqc: 'EARLY FTQC (ECC-256 AT RISK)',
    shorTierCrqc: 'GIDNEY-EKERA CRQC (RSA-2048 BROKEN)',
    dragHint: 'DRAG VIEWPORT TO ORBIT // OUTER: CLASSICAL RING // INNER: FIPS 203 LATTICE',
    fragLabel: 'FRAGMENTATION:',
    chartWireTitle: 'TLS 1.3 WIRE BYTE BUDGET // CLICK BAR TO INSPECT SUITE',
    chartMoscaTitle: 'MOSCA INEQUALITY (X + Y > Z) // HNDL HORIZON',
    matrixTitle: 'NIST FIPS 203 (ML-KEM) & FIPS 204 (ML-DSA) PARAMETER MATRIX',
    matrixParityNote: 'DETERMINISTIC PARITY WITH .NET 10 PqcVault.Core',
    wcKpiEngine: 'LIVE ENGINE',
    wcKpiKdf: 'HYBRID KDF COMBINER',
    wcKpiAead: 'SYMMETRIC AEAD',
    wcKpiIntegrity: 'AEAD INTEGRITY STATUS',
    wcInputTitle: '01 // ZERO-TRUST ENVELOPE SEALING INPUT',
    wcOutputTitle: '02 // SEALED WIRE ENVELOPE & AEAD AUDIT TRACE',
    wcRotateSecrets: 'ROTATE 256-BIT KEM SECRETS',
    wcSealVerify: 'SEAL & VERIFY HYBRID ENVELOPE',
    wcFlipBit: 'FLIP 1 BIT IN CIPHERTEXT',
    wcMutateAad: 'MUTATE AAD TENANT',
    wcForgeHmac: 'FORGE KEY-COMMITMENT HMAC',
    cbomKpiReadiness: 'QUANTUM READINESS INDEX',
    cbomKpiFindings: 'CRITICAL / HIGH FINDINGS',
    cbomKpiEffort: 'ESTIMATED REMEDIATION',
    cbomKpiCnsa: 'NSA CNSA 2.0 GATE',
    cbomActions: 'PLAYBOOK ACTIONS:',
    cbomAutoRemediate: 'AUTO-REMEDIATE ALL TO NIST FIPS 203/204',
    cbomResetBaseline: 'RESET ENTERPRISE BASELINE',
    cbomAddAsset: '+ ADD ASSET',
    cbomTableTitle: 'ENTERPRISE CRYPTOGRAPHIC BILL OF MATERIALS (CBOM) INVENTORY',
    cbomTableHint: 'MUTATE ALGORITHM OR EXPOSURE TO RECOMPUTE LIVE RISK SCORE',
    copyArtifact: 'COPY ARTIFACT',
    downloadFile: 'DOWNLOAD FILE',
    cnsaKpiGate: 'NSA CNSA 2.0 GATE',
    cnsaKpiReadiness: 'MILESTONE READINESS',
    cnsaKpiThroughput: 'DUAL-WRAP THROUGHPUT',
    cnsaKpiStorageRto: 'STORAGE DELTA / ROLLBACK RTO',
    cnsaPanelTitle: 'NSA CNSA 2.0 (2025-2033) COMPLIANCE SCORER',
    cnsaYearLabel: 'EVALUATION TARGET YEAR',
    cnsaPreset2026: '2026 BASELINE',
    cnsaPreset2030Stress: '2030 MANDATE STRESS',
    cnsaPresetReady: 'CNSA 2.0 FULL READY',
    cnsaTimelineTitle: 'CNSA 2.0 MANDATE TIMELINE (PREFER -> EXCLUSIVE)',
    kmsPanelTitle: 'MULTI-EPOCH DUAL-WRAP KMS ROTATION SIMULATOR',
    kmsSecretsLabel: 'VAULTED SECRETS SCALE',
    kmsNodesLabel: 'HSM CLUSTER NODES',
    kmsProfileLabel: 'TARGET EPOCH N+1 KEK PROFILE',
    kmsBatchLabel: 'RE-WRAP PIPELINE BATCH SIZE',
    kmsCpuLabel: 'MAX BACKGROUND CPU BUDGET',
    kmsSoakLabel: 'DUAL-WRAP SOAK WINDOW',
    kmsInjectFault: 'INJECT CANARY EPOCH N+1 FAULT',
    kmsClearFault: 'CLEAR CANARY FAULT (RESUME CUTOVER)',
    kmsPhaseTableTitle: 'MULTI-EPOCH DUAL-WRAP STATE MACHINE (ZERO-DOWNTIME PROOF)',
    dossierTitle: 'EXECUTIVE PQC MIGRATION DOSSIER EXPORTER (1-CLICK)',
    dossierMdTab: 'MARKDOWN EXECUTIVE DOSSIER (.MD)',
    dossierJsonTab: 'MACHINE-READABLE AUDIT JSON (.JSON)',
    dossierCopy: 'COPY DOSSIER',
    dossierDownload: 'DOWNLOAD DOSSIER',
    quicBenchTitle: 'QUIC (RFC 9000) VS TCP IW10 PQC HANDSHAKE STRESS BENCHMARKER',
    quicBenchToggleOpen: 'EXPAND TRANSPORT BENCH',
    quicBenchToggleClose: 'COLLAPSE BENCH',
    quicRttLabel: 'WAN PATH BASE RTT',
    quicLossLabel: 'PACKET LOSS RATE',
    quicAddrValidOn: 'NEW_TOKEN VALIDATED (3.6KB CAP LIFTED)',
    quicAddrValidOff: 'UNVALIDATED PEER (3x 1,200B = 3,600B CAP)',
    quicZeroRttOn: 'QUIC 0-RTT RESUMPTION: ON',
    quicZeroRttOff: 'QUIC 1-RTT FULL HANDSHAKE',
    quicCurveTitle: 'P50 / P95 / P99 HANDSHAKE LATENCY VS PACKET LOSS (ML-KEM-1024 + ML-DSA-65)',
    quicMatrixTitle: 'TCP IW10 VS QUIC 3x ANTI-AMPLIFICATION COMPARISON MATRIX',
    loadingModule: 'HYDRATING LAZY CRYPTOGRAPHY WORKBENCH MODULE...',
    shortcutTitle: 'STUDIO KEYBOARD SHORTCUTS',
    shortcutTabs: 'Switch Tabs',
    shortcutPlayPause: 'Play / Pause 3D',
    shortcutResetCam: 'Reset Camera',
    shortcutLang: 'Toggle EN / VI',
    shortcutLegend: 'Shortcut Legend',
    shortcutClose: 'ESC'
  },
  VI: {
    brandSubtitle: 'NỀN TẢNG CHUYỂN ĐỔI MẬT MÃ HẬU LƯỢNG TỬ & KMS ZERO-TRUST',
    statusBreach: 'TẤN CÔNG SHOR CRQC ĐANG CHẠY',
    statusClassical: 'RỦI RO HNDL CỔ ĐIỂN',
    tab01: '01 // PHÁO ĐÀI MẠNG LATTICE 3D & TLS 1.3',
    tab02: '02 // PHÒNG LAB MÃ HÓA WEBCRYPTO AEAD',
    tab03: '03 // QUÉT CBOM DOANH NGHIỆP & PLAYBOOK',
    tab04: '04 // TUÂN THỦ CNSA 2.0 & XOAY KHÓA KMS 0-DOWNTIME',
    footerLeft:
      'AEGIS PQC VAULT // BẢN SAO ĐỒNG BỘ .NET 10 + TYPESCRIPT CRYPTO-AGILITY // STRICT CSP + LAZY CHUNKS',
    footerRight: 'KIẾN TRÚC SƯ: TRƯƠNG VĂN TÌNH (github.com/tvt987/aegis-pqc-vault)',
    scenarioPresets: 'KỊCH BẢN MẪU:',
    presetHybridEdge: 'IETF HYBRID EDGE (2026)',
    presetLegacyBreach: 'LỖ HỔNG RSA-2048 HNDL',
    presetCnsaVault: 'KHO VAULT CNSA 2.0 CẤP 5',
    presetVpnMtu: 'WIREGUARD IPv6 MTU 1420',
    injectShor: 'KÍCH HOẠT TẤN CÔNG SHOR CRQC',
    stopShor: 'DỪNG TẤN CÔNG SHOR CRQC',
    kpiQuantumPosture: 'TRẠNG THÁI HẬU LƯỢNG TỬ',
    kpiTotalWire: 'TỔNG LƯU LƯỢNG HANDSHAKE',
    kpiClientHelloMss: 'CLIENT HELLO / MSS',
    kpiTlsLatency: 'ĐỘ TRỄ TLS ƯỚC TÍNH',
    kpiMoscaHndl: 'RỦI RO HNDL MOSCA',
    panelHandshakeParams: 'THAM SỐ HANDSHAKE & MOSCA',
    lblSuiteProfile: 'BỘ MÃ HÓA / KEM TLS 1.3',
    lblPathMtu: 'KÍCH THƯỚC MTU ĐƯỜNG TRUYỀN',
    lblIpHeader: 'PHẦN ĐẦU GÓI IP',
    lblCertChain: 'ĐỘ SÂU CHUỖI CHỨNG CHỈ X.509',
    lblBaseRtt: 'ĐỘ TRỄ MẠNG CƠ SỞ (RTT)',
    lblMoscaX: 'MOSCA X // TUỔI THỌ BẢO MẬT',
    lblMoscaY: 'MOSCA Y // THỜI GIAN CHUYỂN ĐỔI',
    lblMoscaZ: 'MOSCA Z // MỐC XUẤT HIỆN CRQC',
    stageTitle: 'PHÁO ĐÀI TRAO ĐỔI KHÓA LATTICE 3D // MÔ PHỎNG SHOR CRQC',
    shorQubitScaleLabel: 'QUY MÔ QUBIT VẬT LÝ SHOR',
    shorQubitLogical: 'QUBIT LOGIC ƯỚC TÍNH',
    shorTierNisq: 'KỶ NGUYÊN NISQ (DƯỚI NGƯỠNG CRQC)',
    shorTierFtqc: 'FTQC SƠ KHAI (ECC-256 CÓ RỦI RO)',
    shorTierCrqc: 'CRQC GIDNEY-EKERÅ (PHÁ VỠ RSA-2048)',
    dragHint: 'KÉO ĐỂ XOAY GÓC NHÌN // VÒNG NGOÀI: CỔ ĐIỂN // LÕI TRONG: MẠNG FIPS 203',
    fragLabel: 'PHÂN MẢNH GÓI TIN:',
    chartWireTitle: 'NGÂN SÁCH BYTE TLS 1.3 // NHẤN THANH ĐỂ CHỌN BỘ MÃ HÓA',
    chartMoscaTitle: 'BẤT ĐẲNG THỨC MOSCA (X + Y > Z) // KHOẢNG RỦI RO HNDL',
    matrixTitle: 'MA TRẬN THAM SỐ NIST FIPS 203 (ML-KEM) & FIPS 204 (ML-DSA)',
    matrixParityNote: 'ĐỒNG BỘ TUYỆT ĐỐI VỚI .NET 10 PqcVault.Core',
    wcKpiEngine: 'ĐỘNG CƠ TRỰC TIẾP',
    wcKpiKdf: 'BỘ KẾT HỢP KDF LAI',
    wcKpiAead: 'MÃ HÓA ĐỐI XỨNG AEAD',
    wcKpiIntegrity: 'TOÀN VẸN XÁC THỰC AEAD',
    wcInputTitle: '01 // ĐẦU VÀO NIÊM PHONG PHONG BÌ ZERO-TRUST',
    wcOutputTitle: '02 // PHONG BÌ ĐÃ NIÊM PHONG & NHẬT KÝ KIỂM TOÁN AEAD',
    wcRotateSecrets: 'XOAY BÍ MẬT KEM 256-BIT',
    wcSealVerify: 'NIÊM PHONG & XÁC THỰC PHONG BÌ LAI',
    wcFlipBit: 'ĐẢO 1 BIT TRONG BẢN MÃ',
    wcMutateAad: 'GIẢ MẠO TENANT AAD',
    wcForgeHmac: 'GIẢ MẠO HMAC CAM KẾT KHÓA',
    cbomKpiReadiness: 'CHỈ SỐ SẴN SÀNG LƯỢNG TỬ',
    cbomKpiFindings: 'PHÁT HIỆN NGHIÊM TRỌNG / CAO',
    cbomKpiEffort: 'NỖ LỰC KHẮC PHỤC ƯỚC TÍNH',
    cbomKpiCnsa: 'CỔNG KIỂM DUYỆT NSA CNSA 2.0',
    cbomActions: 'HÀNH ĐỘNG PLAYBOOK:',
    cbomAutoRemediate: 'TỰ ĐỘNG CHUYỂN ĐỔI SANG NIST FIPS 203/204',
    cbomResetBaseline: 'KHÔI PHỤC HỆ THỐNG MẶC ĐỊNH',
    cbomAddAsset: '+ THÊM TÀI SẢN',
    cbomTableTitle: 'DANH MỤC HÓA ĐƠN MẬT MÃ DOANH NGHIỆP (CBOM)',
    cbomTableHint: 'THAY ĐỔI THUẬT TOÁN HOẶC MỨC ĐỘ PHÁT TÁN ĐỂ TÍNH LẠI RỦI RO',
    copyArtifact: 'SAO CHÉP CẤU HÌNH',
    downloadFile: 'TẢI TỆP XUỐNG',
    cnsaKpiGate: 'CỔNG KIỂM DUYỆT CNSA 2.0',
    cnsaKpiReadiness: 'MỨC ĐỘ ĐẠT MỐC LỘ TRÌNH',
    cnsaKpiThroughput: 'LƯU LƯỢNG BAO BỌC KÉP',
    cnsaKpiStorageRto: 'LƯU TRỮ TẠM / RTO KHÔI PHỤC',
    cnsaPanelTitle: 'CHẤM ĐIỂM TUÂN THỦ NSA CNSA 2.0 (2025-2033)',
    cnsaYearLabel: 'NĂM MỤC TIÊU ĐÁNH GIÁ',
    cnsaPreset2026: 'MẶC ĐỊNH 2026',
    cnsaPreset2030Stress: 'KIỂM TRA ÁP LỰC 2030',
    cnsaPresetReady: 'SẴN SÀNG CNSA 2.0 100%',
    cnsaTimelineTitle: 'LỘ TRÌNH BẮT BUỘC CNSA 2.0 (ƯU TIÊN -> ĐỘC QUYỀN)',
    kmsPanelTitle: 'MÔ PHỎNG XOAY KHÓA KMS BAO BỌC KÉP ĐA CHU KỲ (0-DOWNTIME)',
    kmsSecretsLabel: 'QUY MÔ BÍ MẬT TRONG VAULT',
    kmsNodesLabel: 'SỐ NODE CỤM HSM',
    kmsProfileLabel: 'HỒ SƠ KHÓA KEK EPOCH N+1 MỤC TIÊU',
    kmsBatchLabel: 'KÍCH THƯỚC LÔ RE-WRAP',
    kmsCpuLabel: 'NGÂN SÁCH CPU CHẠY NỀN TỐI ĐA',
    kmsSoakLabel: 'THỜI GIAN NGÂM KIỂM CHỨNG KÉP',
    kmsInjectFault: 'TIÊM LỖI CANARY EPOCH N+1',
    kmsClearFault: 'GỠ LỖI CANARY (TIẾP TỤC CHUYỂN ĐỔI)',
    kmsPhaseTableTitle: 'MÁY TRẠNG THÁI BAO BỌC KÉP ĐA CHU KỲ (CHỨNG MINH 0-DOWNTIME)',
    dossierTitle: 'XUẤT HỒ SƠ CHUYỂN ĐỔI ĐIỀU HÀNH (1-CLICK)',
    dossierMdTab: 'HỒ SƠ ĐIỀU HÀNH MARKDOWN (.MD)',
    dossierJsonTab: 'DỮ LIỆU KIỂM TOÁN JSON (.JSON)',
    dossierCopy: 'SAO CHÉP HỒ SƠ',
    dossierDownload: 'TẢI HỒ SƠ XUỐNG',
    quicBenchTitle: 'ĐO LƯỜNG QUIC (RFC 9000) VS TCP IW10 DƯỚI MẤT GÓI & CHỐNG KHUẾCH ĐẠI 3X',
    quicBenchToggleOpen: 'MỞ RỘNG BỘ ĐO QUIC/TCP',
    quicBenchToggleClose: 'THU GỌN BỘ ĐO',
    quicRttLabel: 'ĐỘ TRỄ CƠ SỞ WAN (RTT)',
    quicLossLabel: 'TỶ LỆ MẤT GÓI TIN',
    quicAddrValidOn: 'ĐÃ XÁC THỰC NEW_TOKEN (GỠ GIỚI HẠN 3.6KB)',
    quicAddrValidOff: 'CHƯA XÁC THỰC PEER (GIỚI HẠN 3x 1,200B = 3,600B)',
    quicZeroRttOn: 'QUIC 0-RTT TÁI KẾT NỐI: BẬT',
    quicZeroRttOff: 'QUIC 1-RTT BẮT TAY ĐẦY ĐỦ',
    quicCurveTitle: 'ĐƯỜNG CONG ĐỘ TRỄ P50 / P95 / P99 THEO MẤT GÓI (ML-KEM-1024 + ML-DSA-65)',
    quicMatrixTitle: 'BẢNG SO SÁNH TCP IW10 VS QUIC ANTI-AMPLIFICATION 3X',
    loadingModule: 'ĐANG TẢI MODULE MẬT MÃ LAZY-LOAD...',
    shortcutTitle: 'PHÍM TẮT STUDIO PRO',
    shortcutTabs: 'Chuyển Tab',
    shortcutPlayPause: 'Chạy / Dừng 3D',
    shortcutResetCam: 'Đặt lại Camera',
    shortcutLang: 'Đổi EN / VI',
    shortcutLegend: 'Bảng phím tắt',
    shortcutClose: 'ESC'
  }
};
