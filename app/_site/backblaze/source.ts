import { cache } from 'react';
import { promises as fs } from 'fs';
import path from 'path';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkRehype from 'remark-rehype';
import rehypeStringify from 'rehype-stringify';
import { getBackblazeData } from './data';
import { BACKBLAZE_GLOSSARY_TERMS } from './glossary';
import { findTokens, resolveSegments, resolveTextHtml, resolveTextPlain, type Segment, type TokenDocs } from './tokens';
import { SLOT_NAMES, type Lang, type SlotName } from './types';

// Server-only renderer for the Backblaze case study.
//
// The text has one source: the bilingual Markdown template the data repo writes
// (content/backblaze/case_study.{tr,en}.md.tmpl, a byte-for-byte copy). Numbers in it are tokens,
// `{{file[selector].path|format}}`, and components are one-line slots, `<!-- slot:NAME -->`. The
// data repo resolves the same template in Python into a Markdown file; this module resolves it from
// the same JSON into HTML, so the two cannot disagree about a single character of prose.
//
// Order matters. Tokens are resolved BEFORE the Markdown is parsed: a token contains `|`, which
// would split a table cell, and its value has to come out as raw HTML (`<span data-num data-src>`)
// that remark-rehype and rehype-stringify carry through untouched (allowDangerousHtml). Then the
// document is split at slot lines into a list of blocks — html | slot — the same idea as
// app/_site/reports/report-source.ts (whose styling this copies in a lighter form; nothing is
// imported from it). CaseStudy.tsx turns each slot into its component.
//
// Every failure here is a build failure: an unknown, missing, repeated or out-of-order slot, a
// selector that does not match exactly one row, a value sitting on a rounding tie, a stray `{{`.

export type CaseStudyBlock = { type: 'html'; html: string } | { type: 'slot'; name: SlotName };

/** A KPI with its value token and its label resolved into plain runs and sourced values. */
export interface ResolvedKpi {
    id: string;
    value: Segment[];
    label: Segment[];
}

export interface CaseStudyDoc {
    lang: Lang;
    /** The template's H1, tokens resolved, as plain text (page <title>). */
    title: string;
    blocks: CaseStudyBlock[];
    /** meta.kpis, resolved for this language (slot `kpis`). */
    kpis: ResolvedKpi[];
    /** Number of tokens resolved in the template body. */
    tokenCount: number;
    /** Glossary term ids matched inline across the rendered prose. */
    usedTerms: string[];
}

const TEMPLATE_DIR = path.join(process.cwd(), 'content', 'backblaze');

/** Python's SLOT_LINE_RE: the whole line, nothing else on it. */
const SLOT_LINE_RE = /^<!-- slot:([a-z0-9]+) -->$/;

const isSlotName = (s: string): s is SlotName => (SLOT_NAMES as readonly string[]).includes(s);

/** CRLF from a Windows checkout would break the whole-line slot match; the template itself is LF. */
const normalise = (raw: string) => raw.replace(/^﻿/, '').replace(/\r\n?/g, '\n');

// ------------------------------------------------------------------------------------------------
// Editorial styling (classes set on the server: the HTML arrives as a string, there is no component
// to hand them to). Paper palette of the rest of the site: ink #1a1a1a, body #33332f, muted
// #5f5f5a / #86857e, hairline #e9e7e2, accent green #047857.
// ------------------------------------------------------------------------------------------------

const H1 = 'not-prose mb-6 mt-0 text-[32px] font-bold leading-[1.12] tracking-[-0.043em] text-[#1a1a1a] [text-wrap:balance] sm:text-[40px] md:text-[44px]';
const LEAD = 'not-prose mb-6 mt-0 max-w-[680px] text-[18px] leading-[1.62] text-[#4a4a45] sm:text-[19px]';
/** Section number is a CSS counter (reset on the article), not a text node. */
const H2 = 'not-prose mb-4 mt-16 scroll-mt-[84px] border-t border-[#e9e7e2] pt-8 text-[23px] font-semibold leading-[1.25] tracking-[-0.03em] text-[#1a1a1a] [counter-increment:bb-sec] [text-wrap:balance] sm:text-[27px] before:mb-3 before:block before:font-mono before:text-[12px] before:font-medium before:leading-none before:tracking-[0.14em] before:text-[#047857] before:content-[counter(bb-sec,decimal-leading-zero)]';
const H3 = 'not-prose mb-3 mt-10 text-[19px] font-semibold leading-[1.3] tracking-[-0.02em] text-[#1a1a1a]';
/** `*Source: …*` lines under a chart: a caption, not body text. */
const SOURCE_NOTE = 'not-prose mb-8 mt-3 max-w-[680px] text-[13px] leading-[1.6] text-[#86857e]';
/** The section-11 TASLAK / DRAFT notice: must read as a warning, not as prose. */
const DRAFT_NOTE = 'not-prose my-8 max-w-[680px] rounded-[12px] border border-[#ecd08a] border-l-4 border-l-[#d97706] bg-[#fdf7e7] px-4 py-3.5 text-[14.5px] leading-[1.65] text-[#5b4612] sm:px-5 [&_p+p]:mt-2 [&_strong]:font-semibold [&_strong]:text-[#3f2f08]';
const NOTE = 'not-prose my-6 max-w-[680px] rounded-[10px] border border-[#e9e7e2] bg-[#f3f1ec] px-4 py-3 text-[14px] leading-[1.6] text-[#5f5f5a] [&_p+p]:mt-2 [&_strong]:font-semibold [&_strong]:text-[#33332f]';

/** Tables scroll inside their own box, so a phone never scrolls the page sideways. */
const TABLE_WRAP = 'not-prose my-7 max-w-full overflow-x-auto rounded-[12px] border border-[#e4e2dd] bg-[#fdfcf9]';
const TABLE = 'w-full border-collapse text-left text-[14px] leading-[1.5] [overflow-wrap:normal]';
const TABLE_HEAD_ROW = 'bg-[#f1efe9]';
const TABLE_TH = 'px-3 py-2.5 align-bottom font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#86857e] first:pl-4 last:pr-4';
const TABLE_BODY_ROW = 'border-t border-[#ece9e3]';
const TABLE_TD = 'px-3 py-3 align-top text-[#33332f] first:pl-4 first:font-medium first:text-[#1a1a1a] last:pr-4';
const ALIGN: Record<string, string> = { right: 'text-right whitespace-nowrap tabular-nums', center: 'text-center' };
/** Per-column floor before the table starts to scroll; the template's tables are prose cells. */
const TABLE_COL_MIN_PX = 180;

const DRAFT_RE = /^(?:TASLAK|DRAFT)\b/;

type HastNode = {
    type: string;
    tagName?: string;
    value?: string;
    properties?: Record<string, unknown>;
    children?: HastNode[];
};

interface RenderState {
    h2: number;
    leadPending: boolean;
    leadDone: boolean;
}

const cls = (s: string) => s.split(' ');
const elementKids = (n: HastNode, tag?: string) =>
    (n.children ?? []).filter((c) => c.type === 'element' && (tag === undefined || c.tagName === tag));
const textOf = (n: HastNode): string =>
    n.type === 'text' ? (n.value ?? '') : (n.children ?? []).map(textOf).join('');

/** A paragraph that is nothing but one emphasis run: the template's `*Source: …*` captions. */
const isSourceNote = (p: HastNode) => {
    const kids = (p.children ?? []).filter((c) => !(c.type === 'text' && !(c.value ?? '').trim()));
    return kids.length === 1 && kids[0].type === 'element' && kids[0].tagName === 'em';
};

/** A blockquote whose first paragraph opens with **TASLAK…** / **DRAFT…**. */
const isDraft = (q: HastNode) => {
    const p = elementKids(q, 'p')[0];
    const first = p ? elementKids(p)[0] : undefined;
    return first?.tagName === 'strong' && DRAFT_RE.test(textOf(first).trim());
};

function styleTable(table: HastNode): HastNode {
    const head = elementKids(table, 'thead')[0];
    const headRow = head ? elementKids(head, 'tr')[0] : undefined;
    const cols = headRow ? elementKids(headRow, 'th').length : 1;
    const styleCells = (row: HastNode, tag: 'th' | 'td', base: string) => {
        for (const cell of elementKids(row, tag)) {
            const align = cell.properties?.align as string | undefined;
            const rest = { ...(cell.properties ?? {}) };
            delete rest.align;
            cell.properties = { ...rest, className: cls(align && ALIGN[align] ? `${base} ${ALIGN[align]}` : base) };
        }
    };
    table.properties = {
        ...(table.properties ?? {}),
        className: cls(TABLE),
        style: `min-width:${Math.max(cols, 2) * TABLE_COL_MIN_PX}px`,
    };
    if (headRow) {
        headRow.properties = { ...(headRow.properties ?? {}), className: cls(TABLE_HEAD_ROW) };
        styleCells(headRow, 'th', TABLE_TH);
    }
    for (const body of elementKids(table, 'tbody')) {
        for (const row of elementKids(body, 'tr')) {
            row.properties = { ...(row.properties ?? {}), className: cls(TABLE_BODY_ROW) };
            styleCells(row, 'td', TABLE_TD);
        }
    }
    // tabindex: a box that scrolls must be reachable from the keyboard.
    return { type: 'element', tagName: 'div', properties: { className: cls(TABLE_WRAP), tabIndex: 0 }, children: [table] };
}

const decorate = (state: RenderState) => () => (tree: HastNode) => {
    const walk = (parent: HastNode) => {
        const kids = parent.children;
        if (!kids) return;
        for (let i = 0; i < kids.length; i++) {
            const node = kids[i];
            if (node.type !== 'element') continue;
            const tag = node.tagName;
            const top = parent === tree;
            if (top && state.leadPending && tag !== 'p') state.leadPending = false;

            if (tag === 'h1') {
                node.properties = { ...(node.properties ?? {}), className: cls(H1) };
                if (!state.leadDone) state.leadPending = true;
            } else if (tag === 'h2') {
                state.h2 += 1;
                node.properties = {
                    ...(node.properties ?? {}),
                    id: `s-${state.h2}`,
                    dataToc: '2',
                    dataN: String(state.h2).padStart(2, '0'),
                    className: cls(H2),
                };
            } else if (tag === 'h3') {
                node.properties = { ...(node.properties ?? {}), className: cls(H3) };
            } else if (tag === 'p' && top) {
                if (state.leadPending) {
                    node.properties = { ...(node.properties ?? {}), className: cls(LEAD) };
                    state.leadPending = false;
                    state.leadDone = true;
                } else if (isSourceNote(node)) {
                    node.properties = { ...(node.properties ?? {}), className: cls(SOURCE_NOTE) };
                }
            } else if (tag === 'blockquote') {
                const draft = isDraft(node);
                node.properties = {
                    ...(node.properties ?? {}),
                    className: cls(draft ? DRAFT_NOTE : NOTE),
                    role: 'note',
                    ...(draft ? { dataBbDraft: '' } : {}),
                };
            } else if (tag === 'table') {
                kids[i] = styleTable(node);
            } else {
                walk(node);
            }
        }
    };
    walk(tree);
};

/** Token spans that ended up inside `code` / `pre` come out escaped — a template error. */
const ESCAPED_SPAN = /&#x3C;span data-num|&lt;span data-num/;

const SKIP_GLOSSARY_TAGS = new Set(['h1', 'h2', 'h3', 'h4', 'a', 'th', 'pre', 'code', 'button']);
const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

type GlossaryMatcher = {
    regex: RegExp;
    groupMap: { groupIndex: number; termId: string }[];
};

const buildGlossaryMatcher = (lang: Lang): GlossaryMatcher => {
    const entries: { pattern: string; termId: string }[] = [];
    for (const term of BACKBLAZE_GLOSSARY_TERMS) {
        for (const p of term.patterns[lang]) {
            entries.push({ pattern: escapeRegex(p), termId: term.id });
        }
    }
    entries.sort((a, b) => b.pattern.length - a.pattern.length);
    const groupMap: { groupIndex: number; termId: string }[] = [];
    const alts = entries.map((item, idx) => {
        groupMap.push({ groupIndex: idx + 1, termId: item.termId });
        return `(${item.pattern})`;
    });
    return {
        regex: new RegExp(`(?<![\\p{L}\\p{N}_])(?:${alts.join('|')})(?![\\p{L}\\p{N}_])`, 'giu'),
        groupMap,
    };
};

const GLOSSARY_MATCHERS: Record<Lang, GlossaryMatcher> = {
    tr: buildGlossaryMatcher('tr'),
    en: buildGlossaryMatcher('en'),
};

const annotateGlossary = (lang: Lang, gState: { seenInSection: Set<string>; usedTerms: Set<string> }) => () => (tree: HastNode) => {
    const matcher = GLOSSARY_MATCHERS[lang];

    const findTerm = (m: RegExpExecArray): string | null => {
        for (const entry of matcher.groupMap) {
            if (m[entry.groupIndex] !== undefined) return entry.termId;
        }
        return null;
    };

    const splitText = (value: string): HastNode[] | null => {
        matcher.regex.lastIndex = 0;
        const out: HastNode[] = [];
        let last = 0;
        let changed = false;
        let m: RegExpExecArray | null;
        while ((m = matcher.regex.exec(value)) !== null) {
            const termId = findTerm(m);
            if (!termId || gState.seenInSection.has(termId)) continue;
            gState.seenInSection.add(termId);
            gState.usedTerms.add(termId);
            if (m.index > last) out.push({ type: 'text', value: value.slice(last, m.index) });
            out.push({
                type: 'element',
                tagName: 'span',
                properties: { role: 'button', tabIndex: 0, className: ['glossary-term'], dataTerm: termId },
                children: [{ type: 'text', value: m[0] }],
            });
            last = m.index + m[0].length;
            changed = true;
        }
        if (!changed) return null;
        if (last < value.length) out.push({ type: 'text', value: value.slice(last) });
        return out;
    };

    const walk = (node: HastNode) => {
        if (!node.children) return;
        const next: HastNode[] = [];
        for (const child of node.children) {
            if (child.type === 'text') {
                const parts = splitText(child.value ?? '');
                if (parts) next.push(...parts);
                else next.push(child);
                continue;
            }
            if (child.type === 'element') {
                const tag = child.tagName ?? '';
                if (tag === 'h2') {
                    gState.seenInSection.clear();
                    next.push(child);
                    continue;
                }
                const props = child.properties ?? {};
                const classNames = Array.isArray(props.className) ? props.className : [];
                const isSourceCaption = tag === 'p' && classNames.includes('text-[#86857e]') && classNames.includes('text-[13px]');
                if (SKIP_GLOSSARY_TAGS.has(tag) || isSourceCaption || props.dataNum !== undefined || props['data-num'] !== undefined) {
                    next.push(child);
                    continue;
                }
                walk(child);
                next.push(child);
                continue;
            }
            next.push(child);
        }
        node.children = next;
    };
    walk(tree);
};

async function toHtml(
    md: string,
    state: RenderState,
    lang: Lang,
    gState: { seenInSection: Set<string>; usedTerms: Set<string> },
): Promise<string> {
    const file = await unified()
        .use(remarkParse)
        .use(remarkGfm)
        .use(remarkRehype, { allowDangerousHtml: true })
        .use(decorate(state))
        .use(annotateGlossary(lang, gState))
        .use(rehypeStringify, { allowDangerousHtml: true })
        .process(md);
    const html = String(file);
    if (ESCAPED_SPAN.test(html)) throw new Error('backblaze template: a token sits inside inline code or a code block');
    return html;
}

function resolveKpis(docs: TokenDocs, lang: Lang): ResolvedKpi[] {
    const ids = new Set<string>();
    return docs.meta.rows[0].kpis.map((k) => {
        if (ids.has(k.id)) throw new Error(`backblaze meta.kpis: duplicate id ${k.id}`);
        ids.add(k.id);
        const toks = findTokens(k.token);
        if (toks.length !== 1 || toks[0].raw !== k.token) {
            throw new Error(`backblaze meta.kpis.${k.id}: token must be exactly one {{…}} (${k.token})`);
        }
        return { id: k.id, value: resolveSegments(k.token, docs, lang), label: resolveSegments(k.label[lang], docs, lang) };
    });
}

/**
 * Template → blocks. Pure apart from the docs it is handed (no fs), so it can be exercised
 * directly against the JSON.
 */
export async function renderCaseStudy(template: string, docs: TokenDocs, lang: Lang): Promise<CaseStudyDoc> {
    const text = normalise(template);
    const lines = text.split('\n');

    const h1 = lines.find((ln) => ln.trim() !== '');
    if (!h1 || !h1.startsWith('# ')) throw new Error(`backblaze template (${lang}): must open with an H1`);
    const title = resolveTextPlain(h1.slice(2), docs, lang).trim();

    const blocks: CaseStudyBlock[] = [];
    const seen: SlotName[] = [];
    const state: RenderState = { h2: 0, leadPending: false, leadDone: false };
    const glossaryState = { seenInSection: new Set<string>(), usedTerms: new Set<string>() };
    let buffer: string[] = [];

    const flush = async () => {
        const md = buffer.join('\n');
        buffer = [];
        if (!md.trim()) return;
        blocks.push({ type: 'html', html: await toHtml(resolveTextHtml(md, docs, lang), state, lang, glossaryState) });
    };

    for (const [i, line] of lines.entries()) {
        const slot = SLOT_LINE_RE.exec(line);
        if (slot) {
            const name = slot[1];
            if (!isSlotName(name)) throw new Error(`backblaze template (${lang}) line ${i + 1}: unknown slot ${JSON.stringify(name)}`);
            if (seen.includes(name)) throw new Error(`backblaze template (${lang}) line ${i + 1}: slot ${name} appears twice`);
            seen.push(name);
            await flush();
            blocks.push({ type: 'slot', name });
        } else {
            if (line.includes('<!--') || line.includes('-->')) {
                throw new Error(`backblaze template (${lang}) line ${i + 1}: the only comments allowed are slot lines (${line.slice(0, 80)})`);
            }
            buffer.push(line);
        }
    }
    await flush();

    if (seen.join(',') !== SLOT_NAMES.join(',')) {
        throw new Error(`backblaze template (${lang}): slots [${seen.join(', ')}], expected [${SLOT_NAMES.join(', ')}] in that order`);
    }

    return {
        lang,
        title,
        blocks,
        kpis: resolveKpis(docs, lang),
        tokenCount: findTokens(text).length,
        usedTerms: Array.from(glossaryState.usedTerms),
    };
}

/**
 * The template with every token replaced by its plain text and slot lines left as they are — what
 * Python's `render_markdown` writes, minus its header comment and slot tables. For checking the two
 * resolvers against each other.
 */
export function resolveTemplatePlain(template: string, docs: TokenDocs, lang: Lang): string {
    return normalise(template)
        .split('\n')
        .map((line) => (SLOT_LINE_RE.test(line) ? line : resolveTextPlain(line, docs, lang)))
        .join('\n');
}

export const templatePath = (lang: Lang) => path.join(TEMPLATE_DIR, `case_study.${lang}.md.tmpl`);

/** The case study for one language, read and rendered once per build/render. */
export const getCaseStudy = cache(async (lang: Lang): Promise<CaseStudyDoc> => {
    const [template, docs] = await Promise.all([fs.readFile(templatePath(lang), 'utf8'), getBackblazeData()]);
    return renderCaseStudy(template, docs, lang);
});
