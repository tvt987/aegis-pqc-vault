import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { HERO_COPY } from './heroSummary';

describe('Wave 11 Field-Hardening Rules 1-12 & 60 FPS Smoothness Guards', () => {
  it('enforces Rule 3/9/10/11 runtime safeguards: preserveDrawingBuffer:false, fenceSync, shadowMap.autoUpdate, clamped dt, and visibility/Intersection observers', () => {
    const rt = readFileSync(resolve(process.cwd(), 'src/graphics/studioStageRuntime.ts'), 'utf-8');
    expect(rt).toContain('preserveDrawingBuffer: false');
    expect(rt).toContain('shadowMap.autoUpdate');
    expect(rt).toContain('fenceSync');
    expect(rt).toContain('SYNC_GPU_COMMANDS_COMPLETE');
    expect(rt).toContain('telemetryWarmupSkip = 3');
    expect(rt).toContain('Math.round(1000 / Math.max(displayedMs, 16.6667))');
    expect(rt).toContain("document.addEventListener('visibilitychange'");
    expect(rt).toContain('new IntersectionObserver');
    expect(rt).toContain('threshold: 0.05');
    expect(rt).toContain('renderer.setSize(width, height, false)');
    expect(rt).toContain('__TVT_STAGE_METRICS__');
    expect(rt).toContain('scene.traverse(');
  });

  it('enforces Rule 12 Anti-Scroll-Trap on 3D wheel listener and ZERO PointLights/clippingPlanes in scene', () => {
    const sceneSrc = readFileSync(resolve(process.cwd(), 'src/graphics/vaultOrreryScene.ts'), 'utf-8');
    expect(sceneSrc).toContain('if (!(e.ctrlKey || e.metaKey || e.altKey))');
    expect(sceneSrc).not.toContain('new THREE.PointLight');
    expect(sceneSrc).not.toContain('localClippingEnabled');
    expect(sceneSrc).toContain('createLatticeCrystalRefractMaterial');
    expect(sceneSrc).toContain('createSectionCutawayMaterial');
    expect(sceneSrc).toContain('createShorQuantumBeamMaterial');
    expect(sceneSrc).toContain('createKeyEncapsFlowMaterial');
    expect(sceneSrc).toContain('createGenevaVaultDomeMaterial');
  });

  it('enforces Rule 11 & Rule 12 CSS laws: ZERO backdrop-blur, overflow-x: clip, NO overscroll-behavior:contain on html/body, NO global smooth scroll', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/styles/theme.css'), 'utf-8');
    expect(css).not.toContain('backdrop-filter');
    expect(css).toContain('overflow-x: clip');
    expect(css).not.toMatch(/html\s*,\s*body\s*\{[^}]*overscroll-behavior\s*:\s*contain/s);
    expect(css).not.toMatch(/html\s*\{[^}]*scroll-behavior\s*:\s*smooth/s);
    expect(css).toContain('.scroll-contain');
    expect(css).toContain('overscroll-behavior: contain');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('content-visibility: auto');
    expect(css).toContain('cubic-bezier(0.22, 1, 0.36, 1)');
  });

  it('enforces Rule 5 Vite base: "./" and Windows path normalization in manualChunks', () => {
    const viteCfg = readFileSync(resolve(process.cwd(), 'vite.config.ts'), 'utf-8');
    expect(viteCfg).toContain("base: './'");
    expect(viteCfg).toContain("id.split('\\\\').join('/')");
    expect(viteCfg).toContain("'graphics-aaa'");
    expect(viteCfg).toContain("'workbench-deep'");
  });

  it('implements studio keyboard shortcuts while guarding editable inputs and zero emojis in HERO_COPY', () => {
    const appSrc = readFileSync(resolve(process.cwd(), 'src/App.tsx'), 'utf-8');
    expect(appSrc).toContain("window.addEventListener('keydown'");
    expect(appSrc).toContain("target.tagName === 'INPUT'");
    expect(appSrc).toContain("target.tagName === 'TEXTAREA'");
    expect(appSrc).toContain("target.tagName === 'SELECT'");
    expect(appSrc).toContain('target.isContentEditable');
    expect(appSrc).toContain("e.code === 'Space'");
    expect(appSrc).toContain("e.key === '?'");
    expect(appSrc).toContain('shortcut-legend-pill');

    const emojiRe = /\p{Extended_Pictographic}/u;
    const enKeys = Object.keys(HERO_COPY.EN).sort();
    const viKeys = Object.keys(HERO_COPY.VI).sort();
    expect(enKeys).toEqual(viKeys);
    for (const k of enKeys) {
      expect(emojiRe.test(HERO_COPY.EN[k as keyof typeof HERO_COPY.EN])).toBe(false);
      expect(emojiRe.test(HERO_COPY.VI[k as keyof typeof HERO_COPY.VI])).toBe(false);
    }
  });
});
