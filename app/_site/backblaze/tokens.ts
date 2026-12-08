// Pure token resolver for the Backblaze case study — a line-for-line port of `TOKEN_RE`,
// `parse_selector`, `selector_key`, `resolve_token` and `resolve_text` in
// backblazestoragedata/scripts/export_site_json.py. Same template, same JSON, same characters out:
// the only difference is that the site wraps every resolved value in
// `<span data-num="" data-src="…">`, so the e2e test can trace each number on the page back to the
// row it came from.
//
// No fs, no React, no DOM: usable from the build-time Markdown renderer, from server components and
// from a test. Formatting is delegated to the frozen format.ts (with Python's tie guard switched on).
//
// Grammar: {{file[field=value,…].path.to.value|fmt}}
//   file   one of the six JSON names; rows are `docs[file].rows`
//   [sel]  optional; without it the file must hold exactly one row (meta)
//   path   dotted; a purely numeric segment indexes a list
//   fmt    see format.ts (int, decN, pctN, ppN, xN, date, month)

import { FORMAT_RE, formatNum, type NumFormat } from './format';
import { BACKBLAZE_FILES, type BackblazeFileName, type BackblazeFiles, type Lang } from './types';

/** Python's TOKEN_RE, verbatim. Groups (positional): 1 file, 2 selector, 3 path, 4 format. */
export const TOKEN_SOURCE = String.raw`\{\{([a-z][a-z_]*)(?:\[([^\[\]{}|]*)\])?\.([a-z0-9_]+(?:\.[a-z0-9_]+)*)\|([a-z]+[0-9]*)\}\}`;

/** A fresh global matcher (global regexes carry `lastIndex`, so never share one). */
export const tokenRegExp = (): RegExp => new RegExp(TOKEN_SOURCE, 'g');

const TOKEN_FULL = new RegExp(`^${TOKEN_SOURCE}$`);
const SELECTOR_COND_RE = /^([a-z_][a-z0-9_]*)=([A-Za-z0-9_.-]+)$/;
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_RE = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/;

export class TokenError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'TokenError';
    }
}

export interface Token {
    /** The whole `{{…}}` text. */
    raw: string;
    file: string;
    /** undefined when the token has no `[…]`; '' for an empty `[]` (which is an error). */
    sel: string | undefined;
    path: string;
    fmt: string;
}

export type TokenDocs = BackblazeFiles;

export type TokenValue = number | string;

/** A run of text, or a resolved value with the source it was read from. */
export type Segment = { text: string; src?: undefined } | { text: string; src: string };

const isRecord = (v: unknown): v is Record<string, unknown> =>
    typeof v === 'object' && v !== null && !Array.isArray(v);

const isFileName = (f: string): f is BackblazeFileName => (BACKBLAZE_FILES as readonly string[]).includes(f);

/** Parse one complete token. Throws if `raw` is not exactly one token. */
export function parseToken(raw: string): Token {
    const m = TOKEN_FULL.exec(raw);
    if (!m) throw new TokenError(`${raw}: not a token`);
    return { raw, file: m[1], sel: m[2], path: m[3], fmt: m[4] };
}

/**
 * The token's address without braces and format — the value of `data-src`:
 * `{{topk_explorer[model_id=r2_retrained,k=100,window=all].caught|int}}`
 *   → `topk_explorer[model_id=r2_retrained,k=100,window=all].caught`
 */
export function tokenSrc(t: Token): string {
    return `${t.file}${t.sel === undefined ? '' : `[${t.sel}]`}.${t.path}`;
}

/** Python `parse_selector`: `field=value[,field=value]`, no field twice. */
export function parseSelector(sel: string): [field: string, value: string][] {
    const conds: [string, string][] = [];
    for (const part of sel.split(',')) {
        const m = SELECTOR_COND_RE.exec(part);
        if (!m) throw new TokenError(`invalid selector condition: ${JSON.stringify(part)}`);
        conds.push([m[1], m[2]]);
    }
    const fields = conds.map(([f]) => f);
    if (new Set(fields).size !== fields.length) throw new TokenError(`duplicate field in selector: ${JSON.stringify(sel)}`);
    return conds;
}

/**
 * Python `selector_key`: what a row value is compared against in a selector. null → "null",
 * an integer → its decimal string, a string → itself; a float, a bool, an object or a list
 * cannot be selected on (null return → the caller raises).
 *
 * JSON.parse cannot tell `5` from `5.0`, so an integral float counts as an int here; Python would
 * refuse it. No selector field in the six files is a float.
 */
export function selectorKey(v: unknown): string | null {
    if (v === null) return 'null';
    if (typeof v === 'boolean') return null;
    if (typeof v === 'number') return Number.isSafeInteger(v) ? String(v) : null;
    if (typeof v === 'string') return v;
    return null;
}

/** Python `resolve_token`: the one scalar the token points at. */
export function resolveToken(t: Token, docs: TokenDocs): TokenValue {
    if (!isFileName(t.file)) throw new TokenError(`${t.raw}: unknown file prefix ${JSON.stringify(t.file)}`);
    const env: unknown = docs[t.file];
    if (!isRecord(env) || !Array.isArray(env.rows)) throw new TokenError(`${t.raw}: ${t.file} has no rows`);
    const rows: unknown[] = env.rows;

    let row: unknown;
    if (t.sel === undefined) {
        if (rows.length !== 1) {
            throw new TokenError(`${t.raw}: a token without a selector needs a single-row file (${t.file}: ${rows.length})`);
        }
        row = rows[0];
    } else {
        const conds = parseSelector(t.sel);
        const matches = rows.filter((r) => {
            for (const [field, value] of conds) {
                if (!isRecord(r) || !Object.prototype.hasOwnProperty.call(r, field)) return false;
                const key = selectorKey(r[field]);
                if (key === null) {
                    throw new TokenError(`${t.raw}: selector field ${JSON.stringify(field)} must be an integer, a string or null`);
                }
                if (key !== value) return false;
            }
            return true;
        });
        if (matches.length !== 1) {
            throw new TokenError(`${t.raw}: selector matched ${matches.length} rows (exactly 1 required)`);
        }
        row = matches[0];
    }

    let cur: unknown = row;
    for (const seg of t.path.split('.')) {
        if (isRecord(cur) && Object.prototype.hasOwnProperty.call(cur, seg)) {
            cur = cur[seg];
        } else if (Array.isArray(cur) && /^[0-9]+$/.test(seg) && Number(seg) < cur.length) {
            cur = cur[Number(seg)];
        } else {
            throw new TokenError(`${t.raw}: path not found (${JSON.stringify(seg)})`);
        }
    }
    if (typeof cur !== 'number' && typeof cur !== 'string') {
        throw new TokenError(`${t.raw}: value is not a scalar number/string (${JSON.stringify(cur)})`);
    }
    return cur;
}

const daysInMonth = (y: number, m: number) =>
    [31, (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];

/**
 * Python `format_value(…, guard=True)`. format.ts does the work; this adds the checks Python makes
 * (or trips over) that a formatter alone does not: a `date` must be a real calendar day (Python
 * builds a `datetime.date`), and a month number must be 01–12 (Python indexes its month-name
 * tuple; for "00" it would quietly print December, here it is an error).
 */
export function formatToken(t: Token, value: TokenValue, lang: Lang): string {
    if (!FORMAT_RE.test(t.fmt)) throw new TokenError(`${t.raw}: unknown format ${JSON.stringify(t.fmt)}`);
    if (typeof value === 'string' && (t.fmt === 'date' || t.fmt === 'month')) {
        const d = t.fmt === 'date' ? DATE_RE.exec(value) : MONTH_RE.exec(value);
        if (d) {
            const y = Number(d[1]);
            const m = Number(d[2]);
            const dayOk = t.fmt !== 'date' || (Number(d[3]) >= 1 && Number(d[3]) <= daysInMonth(y, m));
            if (!(y >= 1 && m >= 1 && m <= 12 && dayOk)) throw new TokenError(`${t.raw}: not a calendar ${t.fmt} (${value})`);
        }
    }
    return formatNum(value, t.fmt as NumFormat, lang, { guard: true, ctx: t.raw });
}

/** Resolve and format one token. */
export function renderToken(t: Token, docs: TokenDocs, lang: Lang): { src: string; text: string; value: TokenValue } {
    const value = resolveToken(t, docs);
    return { src: tokenSrc(t), text: formatToken(t, value, lang), value };
}

// ------------------------------------------------------------------------------------------------
// Whole-text resolution
// ------------------------------------------------------------------------------------------------

const escapeText = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escapeAttr = (s: string) => escapeText(s).replace(/"/g, '&quot;');

/** The one HTML shape a resolved number takes on the page (same attributes as `<Num>`). */
export function numSpanHtml(src: string, text: string): string {
    return `<span data-num="" data-src="${escapeAttr(src)}">${escapeText(text)}</span>`;
}

function assertNoStrayBraces(out: string, input: string): void {
    if (out.includes('{{') || out.includes('}}')) {
        const line = input.split('\n').find((ln) => /\{\{|\}\}/.test(ln.replace(tokenRegExp(), ''))) ?? input;
        throw new TokenError(`malformed token (stray '{{' or '}}'): ${line.slice(0, 160)}`);
    }
}

function replaceTokens(text: string, render: (t: Token) => string): string {
    const out = text.replace(tokenRegExp(), (raw: string, file: string, sel: string | undefined, path: string, fmt: string) =>
        render({ raw, file, sel, path, fmt }),
    );
    assertNoStrayBraces(out, text);
    return out;
}

/** Python `resolve_text`: every token replaced by its formatted text. */
export function resolveTextPlain(text: string, docs: TokenDocs, lang: Lang): string {
    return replaceTokens(text, (t) => renderToken(t, docs, lang).text);
}

/** As `resolveTextPlain`, but each value is wrapped in `<span data-num data-src>` (HTML-escaped). */
export function resolveTextHtml(text: string, docs: TokenDocs, lang: Lang): string {
    return replaceTokens(text, (t) => {
        const r = renderToken(t, docs, lang);
        return numSpanHtml(r.src, r.text);
    });
}

/** As `resolveTextPlain`, but split into plain runs and sourced values (for React rendering). */
export function resolveSegments(text: string, docs: TokenDocs, lang: Lang): Segment[] {
    const out: Segment[] = [];
    let last = 0;
    for (const m of text.matchAll(tokenRegExp())) {
        const at = m.index ?? 0;
        if (at > last) out.push({ text: text.slice(last, at) });
        const r = renderToken({ raw: m[0], file: m[1], sel: m[2], path: m[3], fmt: m[4] }, docs, lang);
        out.push({ text: r.text, src: r.src });
        last = at + m[0].length;
    }
    if (last < text.length) out.push({ text: text.slice(last) });
    assertNoStrayBraces(out.map((s) => s.text).join(''), text);
    return out;
}

/** Every token in a text, in order. */
export function findTokens(text: string): Token[] {
    return Array.from(text.matchAll(tokenRegExp()), (m) => ({ raw: m[0], file: m[1], sel: m[2], path: m[3], fmt: m[4] }));
}
