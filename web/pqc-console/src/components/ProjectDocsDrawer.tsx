import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import overviewDoc from '../../docs/01-project-overview.md?raw';
import userGuideDoc from '../../docs/02-user-guide.md?raw';
import techArchDoc from '../../docs/03-tech-architecture.md?raw';
import skillsDoc from '../../docs/04-engineering-skills.md?raw';
import type { Lang } from '../i18n/translations';

export interface ProjectDocEntry {
  readonly id: string;
  readonly filename: string;
  readonly tabCode: string;
  readonly labelVi: string;
  readonly labelEn: string;
  readonly content: string;
}

export const PROJECT_DOCS: readonly ProjectDocEntry[] = [
  {
    id: 'overview',
    filename: 'docs/01-project-overview.md',
    tabCode: '01',
    labelVi: 'Tổng Quan',
    labelEn: 'Overview',
    content: overviewDoc
  },
  {
    id: 'user-guide',
    filename: 'docs/02-user-guide.md',
    tabCode: '02',
    labelVi: 'Hướng Dẫn',
    labelEn: 'User Guide',
    content: userGuideDoc
  },
  {
    id: 'tech-architecture',
    filename: 'docs/03-tech-architecture.md',
    tabCode: '03',
    labelVi: 'Công Nghệ',
    labelEn: 'Architecture',
    content: techArchDoc
  },
  {
    id: 'engineering-skills',
    filename: 'docs/04-engineering-skills.md',
    tabCode: '04',
    labelVi: 'Kỹ Năng',
    labelEn: 'Skills',
    content: skillsDoc
  }
];

type MarkdownBlock =
  | { readonly type: 'heading'; readonly level: 1 | 2 | 3 | 4; readonly text: string; readonly anchor: string }
  | { readonly type: 'paragraph'; readonly text: string }
  | { readonly type: 'blockquote'; readonly lines: string[] }
  | { readonly type: 'code'; readonly lang: string; readonly code: string }
  | { readonly type: 'hr' }
  | { readonly type: 'list'; readonly ordered: boolean; readonly items: string[] }
  | { readonly type: 'table'; readonly headers: string[]; readonly rows: string[][] };

function slugifyHeading(raw: string, index: number): string {
  const base = raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `doc-sec-${index}-${base || 'section'}`;
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|')) return false;
  const cells = splitTableRow(trimmed);
  return cells.length > 0 && cells.every((c) => /^:?-{3,}:?$/.test(c));
}

function parseMarkdownBlocks(markdown: string): MarkdownBlock[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: MarkdownBlock[] = [];
  let i = 0;
  let headingIdx = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (trimmed === '') {
      i += 1;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      blocks.push({ type: 'code', lang, code: codeLines.join('\n') });
      continue;
    }

    // Horizontal rule
    if (/^-{3,}$/.test(trimmed) || /^\*{3,}$/.test(trimmed)) {
      blocks.push({ type: 'hr' });
      i += 1;
      continue;
    }

    // Heading (# .. ####)
    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      const level = headingMatch[1].length as 1 | 2 | 3 | 4;
      const text = headingMatch[2].trim();
      headingIdx += 1;
      blocks.push({
        type: 'heading',
        level,
        text,
        anchor: slugifyHeading(text, headingIdx)
      });
      i += 1;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push({ type: 'blockquote', lines: quoteLines });
      continue;
    }

    // GitHub-Flavored Markdown table
    if (trimmed.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = splitTableRow(lines[i]);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length) {
        const rowLine = lines[i].trim();
        if (rowLine === '' || !rowLine.includes('|')) break;
        rows.push(splitTableRow(rowLine));
        i += 1;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    // Bullet list
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length) {
        const cur = lines[i];
        const curTrim = cur.trim();
        if (/^[-*]\s+/.test(curTrim)) {
          items.push(curTrim.replace(/^[-*]\s+/, ''));
          i += 1;
        } else if (/^\s{2,}[-*]\s+/.test(cur)) {
          items.push(curTrim.replace(/^[-*]\s+/, ''));
          i += 1;
        } else if (curTrim !== '' && /^\s{2,}/.test(cur) && items.length > 0) {
          items[items.length - 1] = `${items[items.length - 1]} ${curTrim}`;
          i += 1;
        } else {
          break;
        }
      }
      blocks.push({ type: 'list', ordered: false, items });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length) {
        const cur = lines[i];
        const curTrim = cur.trim();
        if (/^\d+\.\s+/.test(curTrim)) {
          items.push(curTrim.replace(/^\d+\.\s+/, ''));
          i += 1;
        } else if (curTrim !== '' && /^\s{2,}/.test(cur) && items.length > 0) {
          items[items.length - 1] = `${items[items.length - 1]} ${curTrim}`;
          i += 1;
        } else {
          break;
        }
      }
      blocks.push({ type: 'list', ordered: true, items });
      continue;
    }

    // Paragraph (collect consecutive text lines)
    const paraLines: string[] = [];
    while (i < lines.length) {
      const curTrim = lines[i].trim();
      if (
        curTrim === '' ||
        curTrim.startsWith('```') ||
        curTrim.startsWith('#') ||
        curTrim.startsWith('>') ||
        /^-{3,}$/.test(curTrim) ||
        /^[-*]\s+/.test(curTrim) ||
        /^\d+\.\s+/.test(curTrim) ||
        (curTrim.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
      ) {
        break;
      }
      paraLines.push(curTrim);
      i += 1;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: 'paragraph', text: paraLines.join(' ') });
    } else {
      i += 1;
    }
  }

  return blocks;
}

function renderInlineMarkdown(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const tokenRe =
    /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\((https?:\/\/[^\s)]+)\)|\*[^*\s][^*]*\*)/g;
  let lastIndex = 0;
  let tokenIdx = 0;
  let match: RegExpExecArray | null = tokenRe.exec(text);

  while (match !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `${keyPrefix}-${tokenIdx}`;
    tokenIdx += 1;

    if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code key={key} className="docs-inline-code">
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={key} className="docs-strong">
          {renderInlineMarkdown(token.slice(2, -2), `${key}-b`)}
        </strong>
      );
    } else if (token.startsWith('[') && match[2]) {
      const closeBracket = token.indexOf('](');
      const label = token.slice(1, closeBracket);
      const href = match[2];
      nodes.push(
        <a
          key={key}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="docs-link"
        >
          {label}
        </a>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(<em key={key}>{token.slice(1, -1)}</em>);
    } else {
      nodes.push(token);
    }

    lastIndex = match.index + token.length;
    match = tokenRe.exec(text);
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export interface ProjectDocsDrawerProps {
  readonly isOpen?: boolean;
  readonly onClose?: () => void;
  readonly lang?: Lang;
  readonly hideLauncher?: boolean;
}

export const ProjectDocsDrawer: React.FC<ProjectDocsDrawerProps> = ({
  isOpen: controlledOpen,
  onClose,
  lang = 'EN',
  hideLauncher = false
}) => {
  const [internalOpen, setInternalOpen] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<number>(0);
  const [copied, setCopied] = useState<boolean>(false);
  const bodyRef = useRef<HTMLDivElement | null>(null);

  const isControlled = typeof controlledOpen === 'boolean';
  const isOpen = isControlled ? controlledOpen : internalOpen;

  const handleClose = useCallback(() => {
    if (isControlled) {
      onClose?.();
    } else {
      setInternalOpen(false);
    }
  }, [isControlled, onClose]);

  const handleToggle = useCallback(() => {
    if (isControlled) {
      if (controlledOpen) onClose?.();
    } else {
      setInternalOpen((prev) => !prev);
    }
  }, [controlledOpen, isControlled, onClose]);

  // Pause background WebGL2 render loop while reading documentation (0% GPU usage)
  useEffect(() => {
    if (!isOpen) return;
    window.dispatchEvent(new CustomEvent('tvt:pause-bg-webgl', { detail: { paused: true } }));
    return () => {
      window.dispatchEvent(new CustomEvent('tvt:pause-bg-webgl', { detail: { paused: false } }));
    };
  }, [isOpen]);

  // Escape key closes modal cleanly
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isOpen, handleClose]);

  const activeDoc = PROJECT_DOCS[activeTab] ?? PROJECT_DOCS[0];

  const parsedBlocks = useMemo(() => parseMarkdownBlocks(activeDoc.content), [activeDoc.content]);

  const sectionAnchors = useMemo(
    () =>
      parsedBlocks.filter(
        (b): b is Extract<MarkdownBlock, { type: 'heading' }> => b.type === 'heading' && b.level === 2
      ),
    [parsedBlocks]
  );

  // Reset scroll to top on tab switch
  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = 0;
    }
    setCopied(false);
  }, [activeTab]);

  const handleCopyMarkdown = useCallback(async () => {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(activeDoc.content);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      }
    } catch {
      // Defensive silent fallback if clipboard permission is blocked
    }
  }, [activeDoc.content]);

  const jumpToAnchor = useCallback((anchorId: string) => {
    const container = bodyRef.current;
    if (!container) return;
    const target = container.querySelector<HTMLElement>(`#${CSS.escape(anchorId)}`);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  return (
    <>
      {!hideLauncher && (
        <button
          type="button"
          data-testid="project-docs-launcher"
          className={`btn sm docs-launcher-btn ${isOpen ? 'active-toggle' : ''}`}
          onClick={handleToggle}
          aria-expanded={isOpen}
          aria-haspopup="dialog"
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3 2.5h7.5L13 5v8.5H3z" />
            <path d="M10.5 2.5V5H13" />
            <path d="M5.5 8h5" />
            <path d="M5.5 10.5h3.5" />
          </svg>
          <span>{lang === 'VI' ? 'Tài Liệu' : 'Docs & Tech'}</span>
        </button>
      )}

      {isOpen && (
        <div
          className="docs-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) handleClose();
          }}
        >
          <section
            data-testid="project-docs-drawer"
            className="docs-modal"
            role="dialog"
            aria-modal="true"
            aria-label={lang === 'VI' ? 'Hồ Sơ Tài Liệu Kỹ Thuật Dự Án' : 'Project Engineering Dossier'}
          >
            <header className="docs-modal-header">
              <div className="docs-modal-title-group">
                <span className="docs-modal-kicker">AEGIS PQC VAULT // ENGINEERING DOSSIER</span>
                <span className="docs-modal-file mono">{activeDoc.filename}</span>
              </div>

              <div className="docs-modal-actions">
                <button
                  type="button"
                  className={`btn sm ${copied ? 'emerald' : ''}`}
                  onClick={handleCopyMarkdown}
                >
                  {copied
                    ? lang === 'VI'
                      ? 'Đã Sao Chép'
                      : 'Copied'
                    : lang === 'VI'
                      ? 'Chép Markdown'
                      : 'Copy Markdown'}
                </button>
                <button
                  type="button"
                  data-testid="project-docs-close"
                  className="btn sm primary"
                  onClick={handleClose}
                >
                  {lang === 'VI' ? 'Đóng (ESC)' : 'Close (ESC)'}
                </button>
              </div>
            </header>

            <nav className="docs-tab-bar" role="tablist" aria-label="Documentation chapters">
              {PROJECT_DOCS.map((doc, idx) => {
                const isActive = idx === activeTab;
                return (
                  <button
                    key={doc.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    data-testid={`project-docs-tab-${idx}`}
                    className={`docs-tab-btn ${isActive ? 'active' : ''}`}
                    onClick={() => setActiveTab(idx)}
                  >
                    <span className="docs-tab-num mono">{doc.tabCode}</span>
                    <span className="docs-tab-label">{doc.labelVi}</span>
                    <span className="docs-tab-sub">{doc.labelEn}</span>
                  </button>
                );
              })}
            </nav>

            {sectionAnchors.length > 0 && (
              <div className="docs-jump-strip" aria-label="Quick section jump">
                <span className="docs-jump-kicker mono">
                  {lang === 'VI' ? 'MỤC LỤC:' : 'SECTIONS:'}
                </span>
                {sectionAnchors.map((sec) => (
                  <button
                    key={sec.anchor}
                    type="button"
                    className="docs-jump-pill"
                    onClick={() => jumpToAnchor(sec.anchor)}
                  >
                    {sec.text}
                  </button>
                ))}
              </div>
            )}

            <div ref={bodyRef} className="docs-modal-body scroll-contain">
              <article className="docs-article">
                {parsedBlocks.map((block, bIdx) => {
                  const key = `${activeDoc.id}-blk-${bIdx}`;
                  if (block.type === 'heading') {
                    if (block.level === 1) {
                      return (
                        <h1 key={key} id={block.anchor} className="docs-h1">
                          {renderInlineMarkdown(block.text, key)}
                        </h1>
                      );
                    }
                    if (block.level === 2) {
                      return (
                        <h2 key={key} id={block.anchor} className="docs-h2">
                          {renderInlineMarkdown(block.text, key)}
                        </h2>
                      );
                    }
                    if (block.level === 3) {
                      return (
                        <h3 key={key} id={block.anchor} className="docs-h3">
                          {renderInlineMarkdown(block.text, key)}
                        </h3>
                      );
                    }
                    return (
                      <h4 key={key} id={block.anchor} className="docs-h4">
                        {renderInlineMarkdown(block.text, key)}
                      </h4>
                    );
                  }

                  if (block.type === 'hr') {
                    return <hr key={key} className="docs-hr" />;
                  }

                  if (block.type === 'blockquote') {
                    return (
                      <blockquote key={key} className="docs-quote">
                        {block.lines.map((line, lIdx) => (
                          <p key={`${key}-q-${lIdx}`}>
                            {renderInlineMarkdown(line, `${key}-q-${lIdx}`)}
                          </p>
                        ))}
                      </blockquote>
                    );
                  }

                  if (block.type === 'code') {
                    return (
                      <div key={key} className="docs-code-wrap">
                        {block.lang && <div className="docs-code-lang mono">{block.lang}</div>}
                        <pre className="docs-pre mono">
                          <code>{block.code}</code>
                        </pre>
                      </div>
                    );
                  }

                  if (block.type === 'table') {
                    return (
                      <div key={key} className="docs-table-wrap scroll-contain">
                        <table className="docs-table">
                          <thead>
                            <tr>
                              {block.headers.map((h, hIdx) => (
                                <th key={`${key}-th-${hIdx}`}>
                                  {renderInlineMarkdown(h, `${key}-th-${hIdx}`)}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {block.rows.map((row, rIdx) => (
                              <tr key={`${key}-tr-${rIdx}`}>
                                {row.map((cell, cIdx) => (
                                  <td key={`${key}-td-${rIdx}-${cIdx}`}>
                                    {renderInlineMarkdown(cell, `${key}-td-${rIdx}-${cIdx}`)}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    );
                  }

                  if (block.type === 'list') {
                    const ListTag = block.ordered ? 'ol' : 'ul';
                    return (
                      <ListTag key={key} className={block.ordered ? 'docs-ol' : 'docs-ul'}>
                        {block.items.map((item, itemIdx) => (
                          <li key={`${key}-li-${itemIdx}`}>
                            {renderInlineMarkdown(item, `${key}-li-${itemIdx}`)}
                          </li>
                        ))}
                      </ListTag>
                    );
                  }

                  return (
                    <p key={key} className="docs-p">
                      {renderInlineMarkdown(block.text, key)}
                    </p>
                  );
                })}
              </article>
            </div>
          </section>
        </div>
      )}
    </>
  );
};

export default ProjectDocsDrawer;
