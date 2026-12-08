// Pure formulas of the Top-K explorer (CASE_STUDY_PLAN.md §6.3). No React, no DOM, no imports
// with runtime cost: TopKExplorer renders these, and e2e/backblaze.spec.ts imports this module to
// check every one of the 54 topk_explorer.json rows against the exported columns.
//
// C_FP = 1 throughout (a false alarm is the unit of cost); r = C_FN / C_FP.

import type { ScorerId, TopKRow, WindowId } from './types';

/** Share of failure events caught: caught / n_events. */
export function recall(row: Pick<TopKRow, 'caught' | 'n_events'>): number {
    return row.caught / row.n_events;
}

/**
 * Lift over the base rate: alarm_precision / base_rate. Both inputs are rounded in the export, so
 * this lands within ~0.1% of the mart's `alarm_lift`; the explorer displays the mart value.
 */
export function lift(row: Pick<TopKRow, 'alarm_precision' | 'base_rate'>): number {
    return row.alarm_precision / row.base_rate;
}

/** Net savings in false-alarm units: caught × (r − 1) − fp_episodes (dashboard/core/stats.py). */
export function net(row: Pick<TopKRow, 'caught' | 'fp_episodes'>, r: number): number {
    return row.caught * (r - 1) - row.fp_episodes;
}

/** Break-even cost ratio: 1 + fp_episodes / caught. The scorer pays off when r > r*. */
export function rStar(row: Pick<TopKRow, 'caught' | 'fp_episodes'>): number {
    return 1 + row.fp_episodes / row.caught;
}

/** Net savings as a share of the cost of missing every event: net / (n_events × r). */
export function savingsShare(row: Pick<TopKRow, 'caught' | 'fp_episodes' | 'n_events'>, r: number): number {
    return net(row, r) / (row.n_events * r);
}

/** Share of tickets that proved correct: tp_episodes / n_episodes. */
export function ticketPrecision(row: Pick<TopKRow, 'tp_episodes' | 'n_episodes'>): number {
    return row.tp_episodes / row.n_episodes;
}

/** Failure events not caught: n_events − caught. */
export function missed(row: Pick<TopKRow, 'caught' | 'n_events'>): number {
    return row.n_events - row.caught;
}

/** Significant digits kept for r, so the value used is exactly the value shown. */
export const R_SIGNIFICANT_DIGITS = 3;

/**
 * Log slider position → cost ratio: r = 10^x, rounded to three significant digits. Exact at the
 * decades (x = 0 → 1, x = 1 → 10, x = 2 → 100), and the number returned is the number displayed.
 */
export function rFromSlider(x: number): number {
    if (!Number.isFinite(x)) throw new Error(`rFromSlider: not a finite number (${x})`);
    return Number(Math.pow(10, x).toPrecision(R_SIGNIFICANT_DIGITS));
}

/** Inverse of rFromSlider (for the slider's default position). */
export function sliderFromR(r: number): number {
    if (!(r > 0)) throw new Error(`sliderFromR: r must be positive (${r})`);
    return Math.log10(r);
}

/** Decimals needed to print r exactly as rFromSlider returned it (0, 1 or 2). */
export function rDecimals(r: number): number {
    const s = String(r);
    if (/e/i.test(s)) return 0;
    const dot = s.indexOf('.');
    return dot < 0 ? 0 : s.length - dot - 1;
}

/** Token-style selector of one replay row, used as the prefix of every explorer `data-src`. */
export function rowSelector(row: Pick<TopKRow, 'model_id' | 'k' | 'window'>): string {
    return `topk_explorer[model_id=${row.model_id},k=${row.k},window=${row.window}]`;
}

/**
 * The one replay row for (scorer, K, window). Throws unless exactly one row matches. The `all`
 * window is its own row; fold rows are never summed (boundary events sit in two windows).
 */
export function findRow(rows: readonly TopKRow[], modelId: ScorerId, k: number, window: WindowId): TopKRow {
    const hits = rows.filter((r) => r.model_id === modelId && r.k === k && r.window === window);
    if (hits.length !== 1) {
        throw new Error(`topk_explorer[model_id=${modelId},k=${k},window=${window}] matched ${hits.length} rows, expected 1`);
    }
    return hits[0];
}
