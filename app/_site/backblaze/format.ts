// FROZEN CONTRACT. Locale number formatting for the Backblaze case study — a line-for-line port of
// `format_value` in backblazestoragedata/scripts/export_site_json.py, so the site and the generated
// Markdown print the same characters for the same value. Pure: used by the build-time token
// resolver, by the client charts, and by nothing that needs a DOM.
//
// Rounding is done on the shortest decimal representation of the number (what Python calls
// `Decimal(repr(x))`), half away from zero — never on the binary float, so 0.2125 → "21.3%" at
// pct1 here exactly as it does in Python.

import type { Lang } from './types';

export type NumFormat =
    | 'int'
    | 'dec1' | 'dec2' | 'dec3' | 'dec4' | 'dec5' | 'dec6'
    | 'pct0' | 'pct1' | 'pct2' | 'pct3' // fraction 0–1 → percent
    | 'pp1' | 'pp2' | 'pp3' // value is already a percentage
    | 'x1' | 'x2' | 'x3' // multiple, suffixed with ×
    | 'date' // YYYY-MM-DD → "28 February 2026" / "28 Şubat 2026"
    | 'month'; // YYYY-MM   → "December 2025"   / "Aralık 2025"

export const FORMAT_RE = /^(?:int|date|month|dec[1-6]|pct[0-3]|pp[1-3]|x[1-3])$/;

export const MINUS = '−';
export const TIMES = '×';
/** Shown for a null cell in a data table. Tokens never resolve to null. */
export const NULL_DASH = '—';

const LOCALES = {
    tr: { group: '.', decimal: ',', pctPrefix: true },
    en: { group: ',', decimal: '.', pctPrefix: false },
} as const;

const MONTH_NAMES: Record<Lang, readonly string[]> = {
    tr: ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'],
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_RE = /^(\d{4})-(\d{2})(?:-01)?$/;

export interface FormatOptions {
    /**
     * Refuse a value that sits exactly on a rounding boundary (Python's tie guard). The build-time
     * token resolver turns it on; interactive values computed in the browser leave it off.
     */
    guard?: boolean;
    /** Prefix for error messages, e.g. the token being resolved. */
    ctx?: string;
}

function group(intDigits: string, sep: string): string {
    let out = '';
    for (let i = 0; i < intDigits.length; i++) {
        if (i > 0 && (intDigits.length - i) % 3 === 0) out += sep;
        out += intDigits[i];
    }
    return out;
}

/**
 * Round `value × 10^shift` to `nd` decimals, half away from zero, on its shortest decimal
 * representation. Returns the unsigned digit strings and whether the rounded result is negative.
 */
function fixed(value: number, shift: number, nd: number, opts: FormatOptions): { int: string; frac: string; neg: boolean } {
    if (!Number.isFinite(value)) throw new Error(`${opts.ctx ?? 'format'}: not a finite number (${value})`);
    const m = /^(-?)(\d+)(?:\.(\d+))?(?:e([+-]\d+))?$/.exec(String(value));
    if (!m) throw new Error(`${opts.ctx ?? 'format'}: cannot parse ${value}`);
    let digits = m[2] + (m[3] ?? '');
    let point = m[2].length + (m[4] ? parseInt(m[4], 10) : 0) + shift;
    if (point < 1) {
        digits = '0'.repeat(1 - point) + digits;
        point = 1;
    }
    if (point > digits.length) digits = digits.padEnd(point, '0');

    const intPart = digits.slice(0, point);
    const fracAll = digits.slice(point);
    const kept = fracAll.slice(0, nd).padEnd(nd, '0');
    const rest = fracAll.slice(nd);

    if (opts.guard && rest.length > 0 && Math.abs(Number(`0.${rest}`) - 0.5) <= 1e-6) {
        throw new Error(`${opts.ctx ?? 'format'}: ${value} sits on a rounding boundary at ${nd} decimals; change the format`);
    }

    let all = BigInt(intPart + kept);
    if (rest.length > 0 && rest[0] >= '5') all += BigInt(1);
    const s = all.toString().padStart(nd + 1, '0');
    const int = s.slice(0, s.length - nd);
    const frac = nd > 0 ? s.slice(s.length - nd) : '';
    return { int, frac, neg: m[1] === '-' && all !== BigInt(0) };
}

/** Format one value. Numbers for every format except `date` / `month`, which take ISO strings. */
export function formatNum(value: number | string, fmt: NumFormat, lang: Lang, opts: FormatOptions = {}): string {
    const ctx = opts.ctx ?? 'format';
    if (!FORMAT_RE.test(fmt)) throw new Error(`${ctx}: unknown format ${JSON.stringify(fmt)}`);
    const loc = LOCALES[lang];

    if (fmt === 'date' || fmt === 'month') {
        if (typeof value !== 'string') throw new Error(`${ctx}: ${fmt} expects a string (${String(value)})`);
        if (fmt === 'date') {
            const d = DATE_RE.exec(value);
            if (!d) throw new Error(`${ctx}: date must be YYYY-MM-DD (${value})`);
            return `${parseInt(d[3], 10)} ${MONTH_NAMES[lang][parseInt(d[2], 10) - 1]} ${d[1]}`;
        }
        const mo = MONTH_RE.exec(value) ?? DATE_RE.exec(value);
        if (!mo) throw new Error(`${ctx}: month must be YYYY-MM (${value})`);
        return `${MONTH_NAMES[lang][parseInt(mo[2], 10) - 1]} ${mo[1]}`;
    }

    if (typeof value !== 'number') throw new Error(`${ctx}: ${fmt} expects a number (${String(value)})`);
    const parts = /^([a-z]+)(\d*)$/.exec(fmt)!;
    const kind = parts[1];
    const nd = kind === 'int' ? 0 : parseInt(parts[2], 10);
    const { int, frac, neg } = fixed(value, kind === 'pct' ? 2 : 0, nd, opts);
    const body = group(int, loc.group) + (nd > 0 ? loc.decimal + frac : '');
    const sign = neg ? MINUS : '';

    if (kind === 'pct' || kind === 'pp') return loc.pctPrefix ? `${sign}%${body}` : `${sign}${body}%`;
    if (kind === 'x') return `${sign}${body}${TIMES}`;
    return `${sign}${body}`;
}

/** Table-cell variant: null → em dash. */
export function formatCell(value: number | string | null, fmt: NumFormat, lang: Lang, opts: FormatOptions = {}): string {
    return value === null ? NULL_DASH : formatNum(value, fmt, lang, opts);
}
