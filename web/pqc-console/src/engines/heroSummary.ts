import type { Lang } from '../i18n/translations';

export interface HeroSuiteSummary {
  suiteId: string;
  shortLabel: string;
  displayName: string;
  ianaCodePoint: string;
  isQuantumSafe: boolean;
  isHybrid: boolean;
  nistCategory: number;
  clientKeyShareBytes: number;
  serverKeyShareBytes: number;
  sigPublicKeyBytes: number;
  sigBytes: number;
  quantumCoreSvpBits: number;
}

export const HERO_SUITES: readonly HeroSuiteSummary[] = [
  {
    suiteId: 'TLS13_X25519MLKEM768_ECDSA',
    shortLabel: 'Hybrid 768',
    displayName: 'Hybrid X25519MLKEM768 + ECDSA-P256',
    ianaCodePoint: '0x11EC / 0x0403',
    isQuantumSafe: true,
    isHybrid: true,
    nistCategory: 3,
    clientKeyShareBytes: 1216,
    serverKeyShareBytes: 1120,
    sigPublicKeyBytes: 65,
    sigBytes: 72,
    quantumCoreSvpBits: 166
  },
  {
    suiteId: 'TLS13_X25519MLKEM768_MLDSA65',
    shortLabel: 'Hybrid + DSA-65',
    displayName: 'Hybrid X25519MLKEM768 + ML-DSA-65',
    ianaCodePoint: '0x11EC / 0x0905',
    isQuantumSafe: true,
    isHybrid: true,
    nistCategory: 3,
    clientKeyShareBytes: 1216,
    serverKeyShareBytes: 1120,
    sigPublicKeyBytes: 1952,
    sigBytes: 3309,
    quantumCoreSvpBits: 166
  },
  {
    suiteId: 'TLS13_MLKEM1024_MLDSA87',
    shortLabel: 'CNSA Cat 5',
    displayName: 'CNSA 2.0 ML-KEM-1024 + ML-DSA-87',
    ianaCodePoint: '0x0202 / 0x0906',
    isQuantumSafe: true,
    isHybrid: false,
    nistCategory: 5,
    clientKeyShareBytes: 1568,
    serverKeyShareBytes: 1568,
    sigPublicKeyBytes: 2592,
    sigBytes: 4627,
    quantumCoreSvpBits: 232
  },
  {
    suiteId: 'TLS13_X25519_ECDSA_P256',
    shortLabel: 'X25519 Base',
    displayName: 'Classical X25519 + ECDSA-P256',
    ianaCodePoint: '0x001D / 0x0403',
    isQuantumSafe: false,
    isHybrid: false,
    nistCategory: 0,
    clientKeyShareBytes: 32,
    serverKeyShareBytes: 32,
    sigPublicKeyBytes: 65,
    sigBytes: 72,
    quantumCoreSvpBits: 0
  },
  {
    suiteId: 'TLS13_RSA2048_LEGACY',
    shortLabel: 'RSA Legacy',
    displayName: 'Legacy RSA-2048 + X25519',
    ianaCodePoint: '0x001D / RSA-PSS',
    isQuantumSafe: false,
    isHybrid: false,
    nistCategory: 0,
    clientKeyShareBytes: 32,
    serverKeyShareBytes: 32,
    sigPublicKeyBytes: 294,
    sigBytes: 256,
    quantumCoreSvpBits: 0
  }
];

export function computeHeroTelemetry(params: {
  suiteId: string;
  mtuBytes: number;
  certChainLength: number;
  isIpv6: boolean;
  shelfLifeYears: number;
  migrationYears: number;
  crqcHorizonYears: number;
  shorQubitCount: number;
}) {
  const suite = HERO_SUITES.find((s) => s.suiteId === params.suiteId) ?? HERO_SUITES[0];
  const mssBytes = Math.max(536, params.mtuBytes - (params.isIpv6 ? 60 : 40));
  const clientHelloBytes = 240 + suite.clientKeyShareBytes;
  const serverHelloBytes = 148 + suite.serverKeyShareBytes;
  const certBytes =
    params.certChainLength * (420 + suite.sigPublicKeyBytes + suite.sigBytes) + suite.sigBytes;
  const totalBytes = clientHelloBytes + serverHelloBytes + certBytes;
  const clientHelloPackets = Math.ceil(clientHelloBytes / mssBytes);

  const exposure = params.shelfLifeYears + params.migrationYears - params.crqcHorizonYears;
  const moscaRisk = suite.isQuantumSafe
    ? 'MITIGATED'
    : exposure >= 5
      ? 'CRITICAL'
      : exposure > 0
        ? 'HIGH'
        : exposure >= -2
          ? 'ELEVATED'
          : 'MODERATE';

  const clampedQ = Math.min(20_000_000, Math.max(2_000, Math.round(params.shorQubitCount)));
  const logMin = Math.log10(2_000);
  const logMax = Math.log10(20_000_000);
  const shorIntensityNorm = Math.round(((Math.log10(clampedQ) - logMin) / (logMax - logMin)) * 1000) / 1000;
  const logicalQubits = Math.max(2, Math.floor(clampedQ / 1000));

  return {
    suite,
    mssBytes,
    clientHelloBytes,
    totalBytes,
    clientHelloPackets,
    moscaRisk,
    shorIntensityNorm,
    logicalQubits
  };
}

export interface HeroChromeCopy {
  brandSub: string;
  twinBadge: string;
  camHero: string;
  camMacro: string;
  camCutaway: string;
  camTop: string;
  lightDay: string;
  lightDusk: string;
  hudHint: string;
  resetView: string;
  pausedBadge: string;
  statusBreach: string;
  statusDeflected: string;
  statusArmed: string;
  statusExposed: string;
  railTitle: string;
  suiteLabel: string;
  presetHybrid: string;
  presetBreach: string;
  presetCnsa: string;
  presetVpn: string;
  injectShor: string;
  stopShor: string;
  cutawayOn: string;
  cutawayOff: string;
  encapsOn: string;
  encapsOff: string;
  qubitsLabel: string;
  kpiPosture: string;
  kpiWire: string;
  kpiMosca: string;
  kpiSvp: string;
  wireStripTitle: string;
  mssFitOk: string;
  mssFitFrag: string;
  jumpLabel: string;
  jumpTls: string;
  jumpNtt: string;
  jumpWebCrypto: string;
  jumpCbom: string;
  jumpCnsa: string;
  workbenchLoading: string;
  footerLeft: string;
  footerRight: string;
  shortcutTitle: string;
  shortcutClose: string;
  ceremonyTitle: string;
  autoCycleOn: string;
  autoCycleOff: string;
  docsLauncher: string;
  tourStart: string;
  tourStop: string;
  soundOff: string;
  soundOn: string;
}

export const HERO_COPY: Record<Lang, HeroChromeCopy> = {
  EN: {
    brandSub: 'GENEVA FIPS 203 / 204 HSM ATELIER',
    twinBadge: 'DETERMINISTIC TWIN',
    camHero: 'Orrery Hero',
    camMacro: 'Lattice Macro',
    camCutaway: 'HSM Cutaway',
    camTop: 'Top Gimbal',
    lightDay: 'Daylight',
    lightDusk: 'Vault Dusk',
    hudHint: 'Drag orbit · Ctrl+Scroll zoom · Click 3D ring',
    resetView: 'Reset',
    pausedBadge: 'PAUSED',
    statusBreach: 'SHOR CRQC BREACH',
    statusDeflected: 'SHOR DEFLECTED',
    statusArmed: 'ML-KEM ARMED',
    statusExposed: 'HNDL EXPOSED',
    railTitle: 'VAULT CONTROL DECK',
    suiteLabel: 'TLS 1.3 KEM / SIG PROFILE',
    presetHybrid: 'Hybrid 768',
    presetBreach: 'RSA Breach',
    presetCnsa: 'CNSA Cat 5',
    presetVpn: 'VPN MTU 1420',
    injectShor: 'Inject Shor CRQC',
    stopShor: 'Stop Shor Attack',
    cutawayOn: 'Close Cutaway',
    cutawayOff: 'HSM Cutaway',
    encapsOn: 'Encaps Flow: ON',
    encapsOff: 'Encaps Flow: OFF',
    qubitsLabel: 'SHOR PHYSICAL QUBITS',
    kpiPosture: 'POSTURE',
    kpiWire: 'CLIENT HELLO',
    kpiMosca: 'MOSCA HNDL',
    kpiSvp: 'CORE-SVP',
    wireStripTitle: 'FIPS WIRE PAYLOAD',
    mssFitOk: '1-PKT FIT',
    mssFitFrag: 'FRAGMENTED',
    jumpLabel: 'DEEP ENGINEERING LABS',
    jumpTls: 'TLS / QUIC',
    jumpNtt: 'NTT q=3329',
    jumpWebCrypto: 'AEAD Seal',
    jumpCbom: 'CBOM IaC',
    jumpCnsa: 'CNSA / KMS',
    workbenchLoading: 'Hydrating deferred cryptography workbench...',
    footerLeft: 'AEGIS PQC VAULT // .NET 10 + TYPESCRIPT PARITY // FIPS 203/204 + CNSA 2.0',
    footerRight: 'ARCHITECT: TRUONG VAN TINH',
    shortcutTitle: 'STUDIO SHORTCUTS',
    shortcutClose: 'ESC',
    ceremonyTitle: 'LIVING CEREMONY',
    autoCycleOn: 'Auto: ON',
    autoCycleOff: 'Auto-Cycle',
    docsLauncher: 'Docs & Tech',
    tourStart: 'Tour',
    tourStop: 'Stop Tour',
    soundOff: 'Sound: OFF',
    soundOn: 'Sound: ON'
  },
  VI: {
    brandSub: 'KHO HSM LATTICE FIPS 203 / 204',
    twinBadge: 'BẢN SAO ĐỒNG BỘ',
    camHero: 'Toàn Cảnh',
    camMacro: 'Lõi Lattice',
    camCutaway: 'Mặt Cắt HSM',
    camTop: 'Góc Đỉnh',
    lightDay: 'Ánh Sáng',
    lightDusk: 'Hầm Tối',
    hudHint: 'Kéo xoay · Ctrl+Cuộn phóng · Nhấn 3D',
    resetView: 'Đặt Lại',
    pausedBadge: 'TẠM DỪNG',
    statusBreach: 'LỖ HỔNG SHOR',
    statusDeflected: 'CHẶN SHOR OK',
    statusArmed: 'ML-KEM SẴN SÀNG',
    statusExposed: 'RỦI RO HNDL',
    railTitle: 'ĐIỀU KHIỂN VAULT',
    suiteLabel: 'HỒ SƠ KEM / CHỮ KÝ TLS 1.3',
    presetHybrid: 'Hybrid 768',
    presetBreach: 'Phá RSA',
    presetCnsa: 'CNSA Cấp 5',
    presetVpn: 'VPN MTU 1420',
    injectShor: 'Kích Hoạt Shor',
    stopShor: 'Dừng Tấn Công',
    cutawayOn: 'Đóng Mặt Cắt',
    cutawayOff: 'Mặt Cắt HSM',
    encapsOn: 'Luồng Khóa: BẬT',
    encapsOff: 'Luồng Khóa: TẮT',
    qubitsLabel: 'QUBIT VẬT LÝ SHOR',
    kpiPosture: 'BẢO MẬT',
    kpiWire: 'CLIENT HELLO',
    kpiMosca: 'MOSCA HNDL',
    kpiSvp: 'ĐỘ BỀN SVP',
    wireStripTitle: 'TẢI TRỌNG FIPS 203/204',
    mssFitOk: '1 GÓI MSS',
    mssFitFrag: 'PHÂN MẢNH',
    jumpLabel: 'PHÒNG LAB CHUYÊN SÂU',
    jumpTls: 'TLS / QUIC',
    jumpNtt: 'NTT q=3329',
    jumpWebCrypto: 'Niêm Phong',
    jumpCbom: 'CBOM IaC',
    jumpCnsa: 'CNSA / KMS',
    workbenchLoading: 'Đang tải khu vực phòng lab mật mã...',
    footerLeft: 'AEGIS PQC VAULT // ĐỒNG BỘ .NET 10 + TYPESCRIPT // FIPS 203/204 + CNSA 2.0',
    footerRight: 'KIẾN TRÚC SƯ: TRƯƠNG VĂN TÌNH',
    shortcutTitle: 'PHÍM TẮT STUDIO',
    shortcutClose: 'ESC',
    ceremonyTitle: 'NGHI THỨC VAULT',
    autoCycleOn: 'Tự Động: BẬT',
    autoCycleOff: 'Tự Động',
    docsLauncher: 'Tài Liệu',
    tourStart: 'Tham Quan',
    tourStop: 'Dừng Tour',
    soundOff: 'Âm Thanh: TẮT',
    soundOn: 'Âm Thanh: BẬT'
  }
};
