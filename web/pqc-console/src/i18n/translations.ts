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
    brandSubtitle: 'NEN TANG CHUYEN DOI MAT MA HAU LUONG TU & KMS ZERO-TRUST',
    statusBreach: 'TAN CONG SHOR CRQC DANG CHAY',
    statusClassical: 'RUI RO HNDL CO DIEN',
    tab01: '01 // PHAO DAI MANG LATTICE 3D & TLS 1.3',
    tab02: '02 // PHONG LAB MA HOA WEBCRYPTO AEAD',
    tab03: '03 // QUET CBOM DOANH NGHIEP & PLAYBOOK',
    tab04: '04 // TUAN THU CNSA 2.0 & XOAY KHOA KMS 0-DOWNTIME',
    footerLeft:
      'AEGIS PQC VAULT v3.0 // BAN SAO DONG BO .NET 10 + TYPESCRIPT CRYPTO-AGILITY // STRICT CSP + LAZY CHUNKS',
    footerRight: 'KIEN TRUC SU: TRUONG VAN TINH (github.com/tvt987/aegis-pqc-vault)',
    scenarioPresets: 'KICH BAN MAU:',
    presetHybridEdge: 'IETF HYBRID EDGE (2026)',
    presetLegacyBreach: 'LO HONG RSA-2048 HNDL',
    presetCnsaVault: 'KHO VAULT CNSA 2.0 CAT-5',
    presetVpnMtu: 'WIREGUARD IPv6 MTU 1420',
    injectShor: 'KICH HOAT TAN CONG SHOR CRQC',
    stopShor: 'DUNG TAN CONG SHOR CRQC',
    kpiQuantumPosture: 'TRANG THAI HAU LUONG TU',
    kpiTotalWire: 'TONG LUU LUONG HANDSHAKE',
    kpiClientHelloMss: 'CLIENT HELLO / MSS',
    kpiTlsLatency: 'DO TRE TLS UOC TINH',
    kpiMoscaHndl: 'RUI RO HNDL MOSCA',
    panelHandshakeParams: 'THAM SO HANDSHAKE & MOSCA',
    lblSuiteProfile: 'BO MA HOA / KEM TLS 1.3',
    lblPathMtu: 'KICH THUOC MTU DUONG TRUYEN',
    lblIpHeader: 'PHAN DAU GOI IP',
    lblCertChain: 'DO SAU CHUOI CHUNG CHI X.509',
    lblBaseRtt: 'DO TRE MANG CO SO (RTT)',
    lblMoscaX: 'MOSCA X // TUOI THO BAO MAT',
    lblMoscaY: 'MOSCA Y // THOI GIAN CHUYEN DOI',
    lblMoscaZ: 'MOSCA Z // MOC XUAT HIEN CRQC',
    stageTitle: 'PHAO DAI TRAO DOI KHOA LATTICE 3D // MO PHONG SHOR CRQC',
    shorQubitScaleLabel: 'QUY MO QUBIT VAT LY SHOR',
    shorQubitLogical: 'QUBIT LOGIC UOC TINH',
    shorTierNisq: 'KY NGUYEN NISQ (DUOI NGUONG CRQC)',
    shorTierFtqc: 'FTQC SO KHAI (ECC-256 CO RUI RO)',
    shorTierCrqc: 'CRQC GIDNEY-EKERA (PHA VO RSA-2048)',
    dragHint: 'KEO DE XOAY GOC NHIN // VONG NGOAI: CO DIEN // LOI TRONG: MANG FIPS 203',
    fragLabel: 'PHAN MANH GOI TIN:',
    chartWireTitle: 'NGAN SACH BYTE TLS 1.3 // NHAN THANH DE CHON BO MA HOA',
    chartMoscaTitle: 'BAT DANG THUC MOSCA (X + Y > Z) // KHOANG RUI RO HNDL',
    matrixTitle: 'MA TRAN THAM SO NIST FIPS 203 (ML-KEM) & FIPS 204 (ML-DSA)',
    matrixParityNote: 'DONG BO TUYET DOI VOI .NET 10 PqcVault.Core',
    wcKpiEngine: 'DONG CO TRUC TIEP',
    wcKpiKdf: 'BO KET HOP KDF LAI',
    wcKpiAead: 'MA HOA DOI XUNG AEAD',
    wcKpiIntegrity: 'TOAN VEN XAC THUC AEAD',
    wcInputTitle: '01 // DAU VAO NIEM PHONG PHONG BI ZERO-TRUST',
    wcOutputTitle: '02 // PHONG BI DA NIEM PHONG & NHAT KY KIEM TOAN AEAD',
    wcRotateSecrets: 'XOAY BI MAT KEM 256-BIT',
    wcSealVerify: 'NIEM PHONG & XAC THUC PHONG BI LAI',
    wcFlipBit: 'DAO 1 BIT TRONG BAN MA',
    wcMutateAad: 'GIA MAO TENANT AAD',
    wcForgeHmac: 'GIA MAO HMAC CAM KET KHOA',
    cbomKpiReadiness: 'CHI SO SAN SANG LUONG TU',
    cbomKpiFindings: 'PHAT HIEN NGHIEM TRONG / CAO',
    cbomKpiEffort: 'NO LUC KHAC PHUC UOC TINH',
    cbomKpiCnsa: 'CONG KIEM DUYET NSA CNSA 2.0',
    cbomActions: 'HANH DONG PLAYBOOK:',
    cbomAutoRemediate: 'TU DONG CHUYEN DOI SANG NIST FIPS 203/204',
    cbomResetBaseline: 'KHOI PHUC HE THONG MAC DINH',
    cbomAddAsset: '+ THEM TAI SAN',
    cbomTableTitle: 'DANH MUC HOA DON MAT MA DOANH NGHIEP (CBOM)',
    cbomTableHint: 'THAY DOI THUAT TOAN HOAC MUC DO PHAT TAN DE TINH LAI RUI RO',
    copyArtifact: 'SAO CHEP CAU HINH',
    downloadFile: 'TAI TEP XUONG',
    cnsaKpiGate: 'CONG KIEM DUYET CNSA 2.0',
    cnsaKpiReadiness: 'MUC DO DAT MOC LO TRINH',
    cnsaKpiThroughput: 'LUU LUONG BAO BOC KEP',
    cnsaKpiStorageRto: 'LUU TRU TAM / RTO KHOI PHUC',
    cnsaPanelTitle: 'CHAM DIEM TUAN THU NSA CNSA 2.0 (2025-2033)',
    cnsaYearLabel: 'NAM MUC TIEU DANH GIA',
    cnsaPreset2026: 'MAC DINH 2026',
    cnsaPreset2030Stress: 'KIEM TRA AP LUC 2030',
    cnsaPresetReady: 'SAN SANG CNSA 2.0 100%',
    cnsaTimelineTitle: 'LO TRINH BAT BUOC CNSA 2.0 (UU TIEN -> DOC QUYEN)',
    kmsPanelTitle: 'MO PHONG XOAY KHOA KMS BAO BOC KEP DA CHU KY (0-DOWNTIME)',
    kmsSecretsLabel: 'QUY MO BI MAT TRONG VAULT',
    kmsNodesLabel: 'SO NODE CUM HSM',
    kmsProfileLabel: 'HO SO KHOA KEK EPOCH N+1 MUC TIEU',
    kmsBatchLabel: 'KICH THUOC LO RE-WRAP',
    kmsCpuLabel: 'NGAN SACH CPU CHAY NEN TOI DA',
    kmsSoakLabel: 'THOI GIAN NGAM KIEM CHUNG KEP',
    kmsInjectFault: 'TIEM LOI CANARY EPOCH N+1',
    kmsClearFault: 'GO LOI CANARY (TIEP TUC CHUYEN DOI)',
    kmsPhaseTableTitle: 'MAY TRANG THAI BAO BOC KEP DA CHU KY (CHUNG MINH 0-DOWNTIME)',
    dossierTitle: 'XUAT HO SO CHUYEN DOI DIEU HANH (1-CLICK)',
    dossierMdTab: 'HO SO DIEU HANH MARKDOWN (.MD)',
    dossierJsonTab: 'DU LIEU KIEM TOAN JSON (.JSON)',
    dossierCopy: 'SAO CHEP HO SO',
    dossierDownload: 'TAI HO SO XUONG',
    quicBenchTitle: 'DO LUONG QUIC (RFC 9000) VS TCP IW10 DUOI MAT GOI & CHONG KHUYEC DAI 3X',
    quicBenchToggleOpen: 'MO RONG BO DO QUIC/TCP',
    quicBenchToggleClose: 'THU GON BO DO',
    quicRttLabel: 'DO TRE CO SO WAN (RTT)',
    quicLossLabel: 'TY LE MAT GOI TIN',
    quicAddrValidOn: 'DA XAC THUC NEW_TOKEN (GO GIOI HAN 3.6KB)',
    quicAddrValidOff: 'CHUA XAC THUC PEER (GIOI HAN 3x 1,200B = 3,600B)',
    quicZeroRttOn: 'QUIC 0-RTT TAI KET NOI: BAT',
    quicZeroRttOff: 'QUIC 1-RTT BAT TAY DAY DU',
    quicCurveTitle: 'DUONG CONG DO TRE P50 / P95 / P99 THEO MAT GOI (ML-KEM-1024 + ML-DSA-65)',
    quicMatrixTitle: 'BANG SO SANH TCP IW10 VS QUIC ANTI-AMPLIFICATION 3X',
    loadingModule: 'DANG TAI MODULE MAT MA LAZY-LOAD...',
    shortcutTitle: 'PHIM TAT STUDIO PRO',
    shortcutTabs: 'Chuyen Tab',
    shortcutPlayPause: 'Chay / Dung 3D',
    shortcutResetCam: 'Dat lai Camera',
    shortcutLang: 'Doi EN / VI',
    shortcutLegend: 'Bang phim tat',
    shortcutClose: 'ESC'
  }
};
