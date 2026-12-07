import { describe, expect, it } from 'vitest';
import overviewDoc from '../../../docs/01-project-overview.md?raw';
import userGuideDoc from '../../../docs/02-user-guide.md?raw';
import techArchDoc from '../../../docs/03-tech-architecture.md?raw';
import skillsDoc from '../../../docs/04-engineering-skills.md?raw';

const DOC_FILES = [
  {
    name: '01-project-overview.md',
    content: overviewDoc,
    requiredTerms: [
      'Aegis PQC Vault',
      'FIPS 203',
      'FIPS 204',
      'Mosca',
      '.NET 10',
      'Titanium HSM Key-Insertion Robotic Arm',
      'Deflector Prism Turrets'
    ]
  },
  {
    name: '02-user-guide.md',
    content: userGuideDoc,
    requiredTerms: [
      'HSM Keygen',
      'Quantum Attack',
      'ML-DSA Sign',
      'Vault Sealed',
      'Titanium HSM Key-Insertion Robotic Arm',
      'Deflector Prism Turrets',
      'Mosca'
    ]
  },
  {
    name: '03-tech-architecture.md',
    content: techArchDoc,
    requiredTerms: ['three', 'react', 'StudioStageRuntime', 'fenceSync', 'Content-Security-Policy', 'tvt:pause-bg-webgl']
  },
  {
    name: '04-engineering-skills.md',
    content: skillsDoc,
    requiredTerms: ['NttLatticeEngine', 'EnvelopeCryptoEngine', 'KmsRotationEngine', 'CNSA 2.0', 'golden_vectors.json']
  }
] as const;

describe('Wave 18 Standalone Documentation Dossier (4 Separate Markdown Files)', () => {
  it('loads all 4 standalone markdown files via ?raw as non-empty structured dossiers', () => {
    expect(DOC_FILES).toHaveLength(4);
    for (const doc of DOC_FILES) {
      expect(typeof doc.content).toBe('string');
      expect(doc.content.trim().length).toBeGreaterThan(2500);
      expect(doc.content).toMatch(/^#\s+0[1-4]\./m);
      expect(doc.content).toMatch(/^##\s+/m);
      for (const term of doc.requiredTerms) {
        expect(doc.content, `${doc.name} must document "${term}"`).toContain(term);
      }
    }
  });

  it('enforces zero UI emojis, zero dingbats, and zero raw HTML injection tags across all 4 docs', () => {
    const emojiRe = /[\u{1F300}-\u{1FAFF}]/u;
    const dingbatRe = /[\u2600-\u27BF]/u;
    const extendedPictoRe = /\p{Extended_Pictographic}/u;
    const rawHtmlInjectionRe = /<\s*(script|iframe|object|embed|svg|img|style|link|form|meta)\b|javascript:|on[a-z]+\s*=/i;

    for (const doc of DOC_FILES) {
      expect(emojiRe.test(doc.content), `${doc.name} contains U+1F300..U+1FAFF emoji`).toBe(false);
      expect(dingbatRe.test(doc.content), `${doc.name} contains U+2600..U+27BF dingbat`).toBe(false);
      expect(extendedPictoRe.test(doc.content), `${doc.name} contains Extended_Pictographic`).toBe(false);
      expect(rawHtmlInjectionRe.test(doc.content), `${doc.name} contains raw HTML injection pattern`).toBe(false);
    }
  });

  it('includes both Vietnamese and English headings/terminology for bilingual accessibility', () => {
    for (const doc of DOC_FILES) {
      expect(doc.content).toMatch(/[À-ỹà-ỹ]/);
      expect(doc.content).toMatch(/VI\s*\/\s*EN|English|Tiếng Việt/i);
    }
  });
});
