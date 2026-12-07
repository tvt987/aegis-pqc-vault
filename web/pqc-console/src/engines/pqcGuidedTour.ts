import type { Lang } from '../i18n/translations';
import type { VaultCeremonyPhaseId } from './vaultActivityDirector';

export type GuidedTourStopId =
  | 'HSM_ROBOTIC_TERMINAL'
  | 'ML_KEM_ORRERY_CORE'
  | 'SHOR_SHIELD_BARRIER'
  | 'FULL_VAULT_OVERVIEW';

export interface Vec3Tuple {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface MutableVec3Like {
  x: number;
  y: number;
  z: number;
}

export interface PqcGuidedTourStopSpec {
  readonly id: GuidedTourStopId;
  readonly stopNumber: 1 | 2 | 3 | 4;
  readonly code: '01' | '02' | '03' | '04';
  readonly recommendedPhase: VaultCeremonyPhaseId;
  readonly position: Vec3Tuple;
  readonly lookAt: Vec3Tuple;
  readonly glideSec: number;
  readonly dwellSec: number;
  readonly driftRadians: number;
  readonly title: Readonly<Record<Lang, string>>;
  readonly shortLabel: Readonly<Record<Lang, string>>;
  readonly caption: Readonly<Record<Lang, string>>;
}

export type GuidedTourSegmentMode = 'GLIDE' | 'DWELL';

export interface PqcGuidedTourState {
  readonly active: boolean;
  readonly stopIndex: number;
  readonly segmentMode: GuidedTourSegmentMode;
  readonly segmentElapsedSec: number;
  readonly originPos: Vec3Tuple;
  readonly originLookAt: Vec3Tuple;
  readonly completedStops: number;
}

export interface GuidedTourAdvanceResult {
  readonly state: PqcGuidedTourState;
  readonly stopChanged: boolean;
  readonly activeStop: PqcGuidedTourStopSpec;
}

export const PQC_GUIDED_TOUR_STOPS: readonly PqcGuidedTourStopSpec[] = [
  {
    id: 'HSM_ROBOTIC_TERMINAL',
    stopNumber: 1,
    code: '01',
    recommendedPhase: 'HSM_KEYGEN',
    position: { x: 0.45, y: 2.58, z: 8.15 },
    lookAt: { x: -1.72, y: 1.68, z: 2.25 },
    glideSec: 1.35,
    dwellSec: 5.2,
    driftRadians: 0.055,
    title: {
      EN: '01 Titanium HSM Key-Insertion Arm & FIPS-203 Terminal',
      VI: '01 Cánh Tay HSM Titan & Trạm FIPS-203'
    },
    shortLabel: {
      EN: 'Titanium HSM Arm',
      VI: 'Cánh Tay HSM Titan'
    },
    caption: {
      EN: 'Articulated titanium HSM manipulator seats cryptographic seed cartridges and pulses cyan-gold encapsulation rings into the lattice',
      VI: 'Cánh tay robot HSM titan nạp lõi hạt giống mật mã và phóng vòng bao gói lam-vàng vào mạng lattice'
    }
  },
  {
    id: 'ML_KEM_ORRERY_CORE',
    stopNumber: 2,
    code: '02',
    recommendedPhase: 'ML_DSA_SIGN',
    position: { x: 3.15, y: 4.05, z: 4.15 },
    lookAt: { x: 0.0, y: 3.22, z: 0.0 },
    glideSec: 2.0,
    dwellSec: 5.2,
    driftRadians: 0.075,
    title: {
      EN: '02 ML-KEM Lattice Core & Key Capsules',
      VI: '02 Lõi Lattice ML-KEM & Khoang Khóa'
    },
    shortLabel: {
      EN: 'ML-KEM Lattice Core',
      VI: 'Lõi Lattice ML-KEM'
    },
    caption: {
      EN: 'Refractive q=3329 Module-LWE crystal with 72 basis nodes, cyan ML-DSA-87 verification rings, and orbiting ML-KEM key capsules',
      VI: 'Tinh thể Module-LWE q=3329 khúc xạ cùng 72 nút lưới, vòng ký ML-DSA-87 và cụm khoang khóa quỹ đạo'
    }
  },
  {
    id: 'SHOR_SHIELD_BARRIER',
    stopNumber: 3,
    code: '03',
    recommendedPhase: 'QUANTUM_ATTACK',
    position: { x: 5.55, y: 4.35, z: 5.45 },
    lookAt: { x: 1.45, y: 2.85, z: -0.05 },
    glideSec: 2.1,
    dwellSec: 5.4,
    driftRadians: 0.06,
    title: {
      EN: '03 Shor-Attack Optical Deflector Prisms',
      VI: '03 Tháp Lăng Kính Chặn Shor'
    },
    shortLabel: {
      EN: 'Deflector Prisms',
      VI: 'Lăng Kính Chặn Shor'
    },
    caption: {
      EN: 'Dual rim-mounted optical deflector prism turrets swivel to counter the crimson Shor-QFT lance alongside the emerald lattice shield',
      VI: 'Cặp tháp lăng kính quang học trên vành hầm xoay góc triệt tiêu tia Shor đỏ cùng khiên lưới ngọc lục bảo'
    }
  },
  {
    id: 'FULL_VAULT_OVERVIEW',
    stopNumber: 4,
    code: '04',
    recommendedPhase: 'VAULT_SEALED',
    position: { x: 6.95, y: 5.0, z: 8.65 },
    lookAt: { x: -0.35, y: 2.38, z: 0.25 },
    glideSec: 2.2,
    dwellSec: 5.4,
    driftRadians: 0.05,
    title: {
      EN: '04 Full PQC Vault Overview & FIPS-204 Seal',
      VI: '04 Toàn Cảnh Hầm PQC & Niêm Phong FIPS-204'
    },
    shortLabel: {
      EN: 'Full Vault Overview',
      VI: 'Toàn Cảnh Hầm PQC'
    },
    caption: {
      EN: 'Complete Geneva HSM atelier panorama with snapped emerald FIPS-204 prism seals, orbiting key capsules, and zero-breach halo',
      VI: 'Toàn cảnh xưởng HSM Geneva với niêm phong lăng kính FIPS-204, khoang khóa quỹ đạo và hào quang không rò rỉ'
    }
  }
];

export function clampUnit(t: number): number {
  if (!Number.isFinite(t)) return 0;
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return t;
}

/**
 * C2-continuous quintic smoothstep: s(0)=0, s(1)=1, s'(0)=s'(1)=0, s''(0)=s''(1)=0.
 * Eliminates velocity and acceleration discontinuity (zero camera jerk) at every stop.
 */
export function smootherstepC2(rawT: number): number {
  const t = clampUnit(rawT);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/**
 * Shortest signed angular delta in [-PI, PI] so spherical orbit glides never spin the long way around.
 */
export function shortestAngleDelta(fromRad: number, toRad: number): number {
  return Math.atan2(Math.sin(toRad - fromRad), Math.cos(toRad - fromRad));
}

export function getGuidedTourStop(index: number): PqcGuidedTourStopSpec {
  const len = PQC_GUIDED_TOUR_STOPS.length;
  const safe = ((Math.trunc(index) % len) + len) % len;
  return PQC_GUIDED_TOUR_STOPS[safe];
}

export function createIdleGuidedTourState(): PqcGuidedTourState {
  const overview = PQC_GUIDED_TOUR_STOPS[3];
  return {
    active: false,
    stopIndex: 0,
    segmentMode: 'GLIDE',
    segmentElapsedSec: 0,
    originPos: overview.position,
    originLookAt: overview.lookAt,
    completedStops: 0
  };
}

export function startGuidedTour(
  originPos: Vec3Tuple,
  originLookAt: Vec3Tuple,
  startStopIndex = 0
): PqcGuidedTourState {
  const len = PQC_GUIDED_TOUR_STOPS.length;
  const safeIdx = ((Math.trunc(startStopIndex) % len) + len) % len;
  return {
    active: true,
    stopIndex: safeIdx,
    segmentMode: 'GLIDE',
    segmentElapsedSec: 0,
    originPos: { x: originPos.x, y: originPos.y, z: originPos.z },
    originLookAt: { x: originLookAt.x, y: originLookAt.y, z: originLookAt.z },
    completedStops: 0
  };
}

export function jumpToGuidedTourStop(
  state: PqcGuidedTourState,
  targetStopIndex: number,
  currentPos: Vec3Tuple,
  currentLookAt: Vec3Tuple
): PqcGuidedTourState {
  const len = PQC_GUIDED_TOUR_STOPS.length;
  const safeIdx = ((Math.trunc(targetStopIndex) % len) + len) % len;
  return {
    active: true,
    stopIndex: safeIdx,
    segmentMode: 'GLIDE',
    segmentElapsedSec: 0,
    originPos: { x: currentPos.x, y: currentPos.y, z: currentPos.z },
    originLookAt: { x: currentLookAt.x, y: currentLookAt.y, z: currentLookAt.z },
    completedStops: state.completedStops
  };
}

export function cancelGuidedTour(state: PqcGuidedTourState): PqcGuidedTourState {
  if (!state.active) return state;
  return {
    ...state,
    active: false
  };
}

export function advanceGuidedTourState(
  state: PqcGuidedTourState,
  rawDtSec: number,
  paused = false
): GuidedTourAdvanceResult {
  const currentStop = getGuidedTourStop(state.stopIndex);
  if (!state.active || paused || !Number.isFinite(rawDtSec) || rawDtSec <= 0) {
    return {
      state,
      stopChanged: false,
      activeStop: currentStop
    };
  }

  const dtSec = Math.min(0.2, rawDtSec);
  const elapsed = state.segmentElapsedSec + dtSec;

  if (state.segmentMode === 'GLIDE') {
    if (elapsed >= currentStop.glideSec) {
      return {
        state: {
          ...state,
          segmentMode: 'DWELL',
          segmentElapsedSec: elapsed - currentStop.glideSec
        },
        stopChanged: false,
        activeStop: currentStop
      };
    }
    return {
      state: {
        ...state,
        segmentElapsedSec: elapsed
      },
      stopChanged: false,
      activeStop: currentStop
    };
  }

  // DWELL segment
  if (elapsed >= currentStop.dwellSec) {
    const nextIdx = (state.stopIndex + 1) % PQC_GUIDED_TOUR_STOPS.length;
    const nextStop = getGuidedTourStop(nextIdx);
    return {
      state: {
        active: true,
        stopIndex: nextIdx,
        segmentMode: 'GLIDE',
        segmentElapsedSec: Math.max(0, elapsed - currentStop.dwellSec),
        originPos: currentStop.position,
        originLookAt: currentStop.lookAt,
        completedStops: state.completedStops + 1
      },
      stopChanged: true,
      activeStop: nextStop
    };
  }

  return {
    state: {
      ...state,
      segmentElapsedSec: elapsed
    },
    stopChanged: false,
    activeStop: currentStop
  };
}

/**
 * Zero-allocation spherical orbit + target C2 smoothstep evaluator.
 * Writes directly into pre-allocated outPos and outLookAt vectors (compatible with THREE.Vector3).
 */
export function evaluateGuidedTourPoseInto(
  state: PqcGuidedTourState,
  outPos: MutableVec3Like,
  outLookAt: MutableVec3Like,
  reducedMotion = false
): void {
  const targetStop = getGuidedTourStop(state.stopIndex);

  if (state.segmentMode === 'GLIDE') {
    const rawU = targetStop.glideSec > 0 ? state.segmentElapsedSec / targetStop.glideSec : 1;
    const s = smootherstepC2(rawU);

    // 1. C2 smooth target interpolation
    const lx = state.originLookAt.x + (targetStop.lookAt.x - state.originLookAt.x) * s;
    const ly = state.originLookAt.y + (targetStop.lookAt.y - state.originLookAt.y) * s;
    const lz = state.originLookAt.z + (targetStop.lookAt.z - state.originLookAt.z) * s;
    outLookAt.x = lx;
    outLookAt.y = ly;
    outLookAt.z = lz;

    // 2. Spherical coordinates around start & end lookAt targets so camera arcs around crystal cleanly
    const dx0 = state.originPos.x - state.originLookAt.x;
    const dy0 = state.originPos.y - state.originLookAt.y;
    const dz0 = state.originPos.z - state.originLookAt.z;
    const r0 = Math.max(0.1, Math.hypot(dx0, dy0, dz0));
    const theta0 = Math.atan2(dx0, dz0);
    const phi0 = Math.acos(Math.max(-0.999, Math.min(0.999, dy0 / r0)));

    const dx1 = targetStop.position.x - targetStop.lookAt.x;
    const dy1 = targetStop.position.y - targetStop.lookAt.y;
    const dz1 = targetStop.position.z - targetStop.lookAt.z;
    const r1 = Math.max(0.1, Math.hypot(dx1, dy1, dz1));
    const theta1 = Math.atan2(dx1, dz1);
    const phi1 = Math.acos(Math.max(-0.999, Math.min(0.999, dy1 / r1)));

    const r = r0 + (r1 - r0) * s;
    const theta = theta0 + shortestAngleDelta(theta0, theta1) * s;
    const phi = phi0 + (phi1 - phi0) * s;
    const sinPhi = Math.sin(phi);

    outPos.x = lx + r * sinPhi * Math.sin(theta);
    outPos.y = Math.max(0.85, ly + r * Math.cos(phi));
    outPos.z = lz + r * sinPhi * Math.cos(theta);
    return;
  }

  // DWELL: Hold target lookAt with subtle breathing steadicam azimuth arc (disabled under reducedMotion)
  outLookAt.x = targetStop.lookAt.x;
  outLookAt.y = targetStop.lookAt.y;
  outLookAt.z = targetStop.lookAt.z;

  const dx = targetStop.position.x - targetStop.lookAt.x;
  const dy = targetStop.position.y - targetStop.lookAt.y;
  const dz = targetStop.position.z - targetStop.lookAt.z;
  const r = Math.max(0.1, Math.hypot(dx, dy, dz));
  const baseTheta = Math.atan2(dx, dz);
  const basePhi = Math.acos(Math.max(-0.999, Math.min(0.999, dy / r)));

  const dwellFrac = targetStop.dwellSec > 0 ? clampUnit(state.segmentElapsedSec / targetStop.dwellSec) : 0;
  const driftTheta = reducedMotion ? 0 : Math.sin(dwellFrac * Math.PI) * targetStop.driftRadians;
  const driftPhi = reducedMotion ? 0 : Math.sin(dwellFrac * Math.PI * 2) * 0.012;

  const theta = baseTheta + driftTheta;
  const phi = Math.max(0.18, Math.min(Math.PI * 0.48, basePhi + driftPhi));
  const sinPhi = Math.sin(phi);

  outPos.x = targetStop.lookAt.x + r * sinPhi * Math.sin(theta);
  outPos.y = Math.max(0.85, targetStop.lookAt.y + r * Math.cos(phi));
  outPos.z = targetStop.lookAt.z + r * sinPhi * Math.cos(theta);
}
