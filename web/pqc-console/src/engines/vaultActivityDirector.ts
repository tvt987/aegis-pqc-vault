import type { Lang } from '../i18n/translations';

export type VaultCeremonyPhaseId =
  | 'HSM_KEYGEN'
  | 'QUANTUM_ATTACK'
  | 'ML_DSA_SIGN'
  | 'VAULT_SEALED';

export type VaultCeremonyAccent = 'emerald' | 'crimson' | 'cyan' | 'gold';
export type OfficerPostureMode = 'keygen' | 'alert' | 'inspect' | 'sealed';
export type KeyArcMode = 'keygen' | 'defense' | 'sign' | 'sealed';

export interface VaultPhaseChoreography {
  readonly keyInsertion: number;
  readonly arcFlowRate: number;
  readonly arcMode: KeyArcMode;
  readonly probeAttack: number;
  readonly shieldFlare: number;
  readonly fipsRingSpeed: number;
  readonly fipsRingLockAlign: number;
  readonly mldsaVerifyRings: number;
  readonly sealedHalo: number;
  readonly officerPosture: OfficerPostureMode;
}

export interface VaultCeremonyPhaseSpec {
  readonly id: VaultCeremonyPhaseId;
  readonly stepNumber: 1 | 2 | 3 | 4;
  readonly durationSec: number;
  readonly accent: VaultCeremonyAccent;
  readonly telemetryCode: string;
  readonly label: Readonly<Record<Lang, string>>;
  readonly shortBadge: Readonly<Record<Lang, string>>;
  readonly caption: Readonly<Record<Lang, string>>;
  readonly choreography: VaultPhaseChoreography;
}

export interface VaultActivityState {
  readonly activePhase: VaultCeremonyPhaseId;
  readonly autoCycle: boolean;
  readonly phaseElapsedSec: number;
  readonly cycleCount: number;
}

export const VAULT_CEREMONY_PHASES: readonly VaultCeremonyPhaseSpec[] = [
  {
    id: 'HSM_KEYGEN',
    stepNumber: 1,
    durationSec: 7.5,
    accent: 'emerald',
    telemetryCode: 'FIPS-203 // ML-KEM-1024 KEYGEN',
    label: {
      EN: 'HSM Keygen',
      VI: 'Khởi Tạo Khóa ML-KEM'
    },
    shortBadge: {
      EN: 'PHASE 01',
      VI: 'PHA 01'
    },
    caption: {
      EN: 'Chief cryptographer inserts titanium HSM key; golden lattice seeds stream into vault orrery',
      VI: 'Chuyên gia nạp khóa HSM titan; hạt giống mạng lattice truyền vào lõi vault'
    },
    choreography: {
      keyInsertion: 1.0,
      arcFlowRate: 1.25,
      arcMode: 'keygen',
      probeAttack: 0.0,
      shieldFlare: 0.14,
      fipsRingSpeed: 0.55,
      fipsRingLockAlign: 0.15,
      mldsaVerifyRings: 0.0,
      sealedHalo: 0.0,
      officerPosture: 'keygen'
    }
  },
  {
    id: 'QUANTUM_ATTACK',
    stepNumber: 2,
    durationSec: 7.5,
    accent: 'crimson',
    telemetryCode: 'SHOR-QFT // LATTICE SHIELD ACTIVE',
    label: {
      EN: 'Quantum Attack',
      VI: 'Chặn Tấn Công Shor'
    },
    shortBadge: {
      EN: 'PHASE 02',
      VI: 'PHA 02'
    },
    caption: {
      EN: 'Crimson Shor probe attacks vault; emerald hexagonal lattice shield flares and deflects cleanly',
      VI: 'Đầu dò Shor đỏ tấn công; khiên lưới lục giác ngọc lục bảo bung sáng và chặn đứng'
    },
    choreography: {
      keyInsertion: 0.92,
      arcFlowRate: 1.65,
      arcMode: 'defense',
      probeAttack: 1.0,
      shieldFlare: 1.0,
      fipsRingSpeed: 1.85,
      fipsRingLockAlign: 0.45,
      mldsaVerifyRings: 0.08,
      sealedHalo: 0.0,
      officerPosture: 'alert'
    }
  },
  {
    id: 'ML_DSA_SIGN',
    stepNumber: 3,
    durationSec: 7.5,
    accent: 'cyan',
    telemetryCode: 'FIPS-204 // ML-DSA-87 VERIFY',
    label: {
      EN: 'ML-DSA Sign',
      VI: 'Ký Số Hậu Lượng Tử'
    },
    shortBadge: {
      EN: 'PHASE 03',
      VI: 'PHA 03'
    },
    caption: {
      EN: 'Cyan ML-DSA-87 verification rings lock around central seal while officer audits signature hash',
      VI: 'Vòng xác thực ML-DSA-87 xanh lam khóa dấu niêm phong khi chuyên gia kiểm tra chữ ký'
    },
    choreography: {
      keyInsertion: 0.85,
      arcFlowRate: 1.35,
      arcMode: 'sign',
      probeAttack: 0.0,
      shieldFlare: 0.22,
      fipsRingSpeed: 0.85,
      fipsRingLockAlign: 0.72,
      mldsaVerifyRings: 1.0,
      sealedHalo: 0.18,
      officerPosture: 'inspect'
    }
  },
  {
    id: 'VAULT_SEALED',
    stepNumber: 4,
    durationSec: 7.5,
    accent: 'gold',
    telemetryCode: 'ZERO-BREACH // FIPS 203 SEALED',
    label: {
      EN: 'Vault Sealed',
      VI: 'Niêm Phong FIPS 203'
    },
    shortBadge: {
      EN: 'PHASE 04',
      VI: 'PHA 04'
    },
    caption: {
      EN: 'Golden-emerald zero-breach confirmation halo crowns vault orrery and HSM hardware console',
      VI: 'Vầng hào quang vàng-ngọc xác nhận niêm phong không rò rỉ trên lõi vault và trạm HSM'
    },
    choreography: {
      keyInsertion: 1.0,
      arcFlowRate: 0.72,
      arcMode: 'sealed',
      probeAttack: 0.0,
      shieldFlare: 0.30,
      fipsRingSpeed: 0.35,
      fipsRingLockAlign: 1.0,
      mldsaVerifyRings: 0.35,
      sealedHalo: 1.0,
      officerPosture: 'sealed'
    }
  }
];

export const VAULT_CEREMONY_PHASE_ORDER: readonly VaultCeremonyPhaseId[] =
  VAULT_CEREMONY_PHASES.map((phase) => phase.id);

const PHASE_LOOKUP: Readonly<Record<VaultCeremonyPhaseId, VaultCeremonyPhaseSpec>> = {
  HSM_KEYGEN: VAULT_CEREMONY_PHASES[0],
  QUANTUM_ATTACK: VAULT_CEREMONY_PHASES[1],
  ML_DSA_SIGN: VAULT_CEREMONY_PHASES[2],
  VAULT_SEALED: VAULT_CEREMONY_PHASES[3]
};

export function getVaultCeremonyPhaseSpec(phaseId: VaultCeremonyPhaseId): VaultCeremonyPhaseSpec {
  return PHASE_LOOKUP[phaseId] ?? VAULT_CEREMONY_PHASES[0];
}

export function createVaultActivityState(
  initialPhase: VaultCeremonyPhaseId = 'HSM_KEYGEN',
  autoCycle = false
): VaultActivityState {
  return {
    activePhase: PHASE_LOOKUP[initialPhase] ? initialPhase : 'HSM_KEYGEN',
    autoCycle,
    phaseElapsedSec: 0,
    cycleCount: 0
  };
}

export function selectVaultCeremonyPhase(
  state: VaultActivityState,
  phaseId: VaultCeremonyPhaseId,
  options: { readonly keepAutoCycle?: boolean } = {}
): VaultActivityState {
  const validPhase = PHASE_LOOKUP[phaseId] ? phaseId : state.activePhase;
  return {
    activePhase: validPhase,
    autoCycle: options.keepAutoCycle ? state.autoCycle : false,
    phaseElapsedSec: 0,
    cycleCount: state.cycleCount
  };
}

export function stepNextVaultCeremonyPhase(state: VaultActivityState): VaultActivityState {
  const idx = VAULT_CEREMONY_PHASE_ORDER.indexOf(state.activePhase);
  const nextIdx = (idx + 1) % VAULT_CEREMONY_PHASE_ORDER.length;
  const wrapped = nextIdx === 0;
  return {
    activePhase: VAULT_CEREMONY_PHASE_ORDER[nextIdx],
    autoCycle: state.autoCycle,
    phaseElapsedSec: 0,
    cycleCount: state.cycleCount + (wrapped ? 1 : 0)
  };
}

export function toggleVaultAutoCycle(state: VaultActivityState): VaultActivityState {
  return {
    ...state,
    autoCycle: !state.autoCycle,
    phaseElapsedSec: 0
  };
}

export function advanceVaultActivityState(
  state: VaultActivityState,
  rawDtSec: number,
  paused = false
): VaultActivityState {
  if (paused || !Number.isFinite(rawDtSec) || rawDtSec <= 0) {
    return state;
  }
  const dtSec = Math.min(0.25, rawDtSec);
  const spec = getVaultCeremonyPhaseSpec(state.activePhase);
  const nextElapsed = state.phaseElapsedSec + dtSec;

  if (!state.autoCycle) {
    return {
      ...state,
      phaseElapsedSec: nextElapsed
    };
  }

  if (nextElapsed >= spec.durationSec) {
    const stepped = stepNextVaultCeremonyPhase(state);
    return {
      ...stepped,
      phaseElapsedSec: Math.max(0, nextElapsed - spec.durationSec)
    };
  }

  return {
    ...state,
    phaseElapsedSec: nextElapsed
  };
}
