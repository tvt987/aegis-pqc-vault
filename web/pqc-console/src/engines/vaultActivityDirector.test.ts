import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  VAULT_CEREMONY_PHASES,
  VAULT_CEREMONY_PHASE_ORDER,
  advanceVaultActivityState,
  createVaultActivityState,
  getVaultCeremonyPhaseSpec,
  selectVaultCeremonyPhase,
  stepNextVaultCeremonyPhase,
  toggleVaultAutoCycle
} from './vaultActivityDirector';

describe('Wave 18 Living World Vault Activity Director', () => {
  it('defines all 4 bilingual PQC ceremony phases in exact order with zero Unicode emojis', () => {
    expect(VAULT_CEREMONY_PHASE_ORDER).toEqual([
      'HSM_KEYGEN',
      'QUANTUM_ATTACK',
      'ML_DSA_SIGN',
      'VAULT_SEALED'
    ]);
    expect(VAULT_CEREMONY_PHASES).toHaveLength(4);

    const emojiRe = /\p{Extended_Pictographic}/u;
    for (const phase of VAULT_CEREMONY_PHASES) {
      expect(phase.label.EN.length).toBeGreaterThan(3);
      expect(phase.label.VI.length).toBeGreaterThan(3);
      expect(phase.caption.EN.length).toBeGreaterThan(15);
      expect(phase.caption.VI.length).toBeGreaterThan(15);
      expect(phase.durationSec).toBeGreaterThan(0);

      expect(emojiRe.test(phase.label.EN)).toBe(false);
      expect(emojiRe.test(phase.label.VI)).toBe(false);
      expect(emojiRe.test(phase.caption.EN)).toBe(false);
      expect(emojiRe.test(phase.caption.VI)).toBe(false);
      expect(emojiRe.test(phase.telemetryCode)).toBe(false);
    }
  });

  it('exposes distinct non-human vault robotics choreography targets for each ceremony phase', () => {
    const keygen = getVaultCeremonyPhaseSpec('HSM_KEYGEN').choreography;
    const attack = getVaultCeremonyPhaseSpec('QUANTUM_ATTACK').choreography;
    const sign = getVaultCeremonyPhaseSpec('ML_DSA_SIGN').choreography;
    const sealed = getVaultCeremonyPhaseSpec('VAULT_SEALED').choreography;

    expect(keygen.keyInsertion).toBe(1.0);
    expect(keygen.probeAttack).toBe(0);
    expect(keygen.prismDeflectIntensity).toBe(0);
    expect(keygen.prismSealLock).toBe(0);
    expect(keygen.armPosture).toBe('insert');
    expect(keygen.capsuleFormation).toBe('orbit');

    expect(attack.probeAttack).toBe(1.0);
    expect(attack.shieldFlare).toBe(1.0);
    expect(attack.prismDeflectIntensity).toBe(1.0);
    expect(attack.fipsRingSpeed).toBeGreaterThan(keygen.fipsRingSpeed);
    expect(attack.armPosture).toBe('lockdown');
    expect(attack.capsuleFormation).toBe('intercept');

    expect(sign.mldsaVerifyRings).toBe(1.0);
    expect(sign.probeAttack).toBe(0);
    expect(sign.armPosture).toBe('scan');
    expect(sign.capsuleFormation).toBe('diamond');

    expect(sealed.sealedHalo).toBe(1.0);
    expect(sealed.fipsRingLockAlign).toBe(1.0);
    expect(sealed.prismSealLock).toBe(1.0);
    expect(sealed.armPosture).toBe('sealed');
    expect(sealed.capsuleFormation).toBe('crown');
  });

  it('manages manual selection, stepping, cycle wrap count, and auto-cycle toggling deterministically', () => {
    const init = createVaultActivityState();
    expect(init.activePhase).toBe('HSM_KEYGEN');
    expect(init.autoCycle).toBe(false);
    expect(init.phaseElapsedSec).toBe(0);
    expect(init.cycleCount).toBe(0);

    const toggledOn = toggleVaultAutoCycle(init);
    expect(toggledOn.autoCycle).toBe(true);

    // Manual phase click pauses auto-cycle by default and resets phase timer
    const manualAttack = selectVaultCeremonyPhase(
      { ...toggledOn, phaseElapsedSec: 3.2 },
      'QUANTUM_ATTACK'
    );
    expect(manualAttack.activePhase).toBe('QUANTUM_ATTACK');
    expect(manualAttack.autoCycle).toBe(false);
    expect(manualAttack.phaseElapsedSec).toBe(0);

    // Optional keepAutoCycle preserves autoCycle flag
    const keptAuto = selectVaultCeremonyPhase(toggledOn, 'ML_DSA_SIGN', { keepAutoCycle: true });
    expect(keptAuto.activePhase).toBe('ML_DSA_SIGN');
    expect(keptAuto.autoCycle).toBe(true);

    // Stepping through all 4 phases wraps cleanly and increments cycleCount
    let cur = createVaultActivityState('HSM_KEYGEN', true);
    cur = stepNextVaultCeremonyPhase(cur);
    expect(cur.activePhase).toBe('QUANTUM_ATTACK');
    expect(cur.cycleCount).toBe(0);
    cur = stepNextVaultCeremonyPhase(cur);
    expect(cur.activePhase).toBe('ML_DSA_SIGN');
    cur = stepNextVaultCeremonyPhase(cur);
    expect(cur.activePhase).toBe('VAULT_SEALED');
    cur = stepNextVaultCeremonyPhase(cur);
    expect(cur.activePhase).toBe('HSM_KEYGEN');
    expect(cur.cycleCount).toBe(1);
  });

  it('advances timers safely, respects pause & invalid dt, and auto-cycles when duration elapses', () => {
    const base = createVaultActivityState('HSM_KEYGEN', true);

    // Paused / non-positive / NaN dt never mutates state
    expect(advanceVaultActivityState(base, 0.2, true)).toBe(base);
    expect(advanceVaultActivityState(base, 0, false)).toBe(base);
    expect(advanceVaultActivityState(base, -1, false)).toBe(base);
    expect(advanceVaultActivityState(base, Number.NaN, false)).toBe(base);

    // Clamps giant dt spikes to 0.25s
    const spiked = advanceVaultActivityState(base, 12.0, false);
    expect(spiked.phaseElapsedSec).toBeCloseTo(0.25, 5);
    expect(spiked.activePhase).toBe('HSM_KEYGEN');

    // Does NOT advance phase when autoCycle is disabled
    let manual = createVaultActivityState('HSM_KEYGEN', false);
    for (let i = 0; i < 40; i += 1) {
      manual = advanceVaultActivityState(manual, 0.25, false);
    }
    expect(manual.activePhase).toBe('HSM_KEYGEN');
    expect(manual.phaseElapsedSec).toBeGreaterThan(7.5);

    // Advances to QUANTUM_ATTACK once durationSec (7.5s) elapses under autoCycle
    let auto = createVaultActivityState('HSM_KEYGEN', true);
    for (let i = 0; i < 31; i += 1) {
      auto = advanceVaultActivityState(auto, 0.25, false);
    }
    expect(auto.activePhase).toBe('QUANTUM_ATTACK');
  });

  it('enforces Wave 21C Zero-Lag 60 FPS and Context-Authentic Non-Human Vault Robotics invariants in livingVaultActors.ts', () => {
    const src = readFileSync(
      resolve(process.cwd(), 'src/graphics/livingVaultActors.ts'),
      'utf-8'
    );
    expect(src).not.toContain('new THREE.PointLight');
    expect(src).not.toContain('dangerouslySetInnerHTML');
    expect(src).not.toContain('innerHTML');
    expect(src).not.toContain('eval(');
    // Confirm ZERO cartoon human character geometry remains
    expect(src).not.toContain('officerRoot');
    expect(src).not.toContain('skinMat');
    expect(src).not.toContain('hairCrown');
    expect(src).not.toContain('blazerCore');
    expect(src).not.toContain('scleraMat');
    expect(src).not.toContain('Chief Cryptographer');
    // Confirm Wave 21C horological HSM robotics & quantum optical deflectors are present
    expect(src).toContain('titanium-hsm-robotic-arm');
    expect(src).toContain('deflector-prism-turret-alpha');
    expect(src).toContain('deflector-prism-turret-beta');
    expect(src).toContain('ml-kem-key-capsule-');
    expect(src).toContain('pulseRingMeshes');
    const emojiRe = /\p{Extended_Pictographic}/u;
    expect(emojiRe.test(src)).toBe(false);

    // Confirm zero human cryptographer captions remain in ceremony phase specs
    for (const phase of VAULT_CEREMONY_PHASES) {
      expect(phase.caption.EN.toLowerCase()).not.toContain('cryptographer');
      expect(phase.caption.EN.toLowerCase()).not.toContain('officer');
      expect(phase.caption.VI.toLowerCase()).not.toContain('chuyên gia');
    }
  });
});
