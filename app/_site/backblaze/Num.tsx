// FROZEN CONTRACT. The one way a JSON-sourced value reaches the page.
//
// Rule enforced by e2e/backblaze.spec.ts: inside the article, every run of digits is either inside
// an element carrying `data-num` (with a `data-src` that starts with one of the six file names),
// inside an <svg>, or on the short allow-list of non-numeric literals (SMART ids, R0–R2, C1–C6,
// 95%, model names, the three formulas). So: never type a digit into JSX. Render it through here.
//
// No hooks and no 'use client' — usable from server and client components alike.

import type { ReactNode } from 'react';
import { formatCell, type NumFormat } from './format';
import type { Lang } from './types';

interface NumProps {
    /** null renders an em dash (still tagged, so the source stays traceable). */
    value: number | string | null;
    fmt: NumFormat;
    lang: Lang;
    /**
     * Where the value comes from, in token syntax without the braces or the format:
     * `fleet_monthly[month=2025-12].failures`, `meta.derived.fleet_afr`. For a value computed in
     * the browser from one row, name the row and append `#formula`:
     * `topk_explorer[model_id=r2_retrained,k=100,window=all]#net`.
     */
    src: string;
    className?: string;
}

export function Num({ value, fmt, lang, src, className }: NumProps) {
    return (
        <span data-num="" data-src={src} className={className}>
            {formatCell(value, fmt, lang)}
        </span>
    );
}

interface JsonTextProps {
    /** A string read from JSON that may contain digits (a label such as "Fold 5" or "~50 alarms/day budget"). */
    children: ReactNode;
    /** e.g. `meta.labels.op_id.budget_50` */
    src: string;
    className?: string;
}

/** Tags a JSON-sourced label so its digits count as sourced. For <option>/<button>, set the two attributes directly. */
export function JsonText({ children, src, className }: JsonTextProps) {
    return (
        <span data-num="" data-src={src} className={className}>
            {children}
        </span>
    );
}

/** The same two attributes, for elements that cannot wrap their text in a span (`<option {...numAttrs(src)}>`). */
export const numAttrs = (src: string) => ({ 'data-num': '', 'data-src': src }) as const;
