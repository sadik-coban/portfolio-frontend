'use client';

// Shared pieces of the six Backblaze charts: data hook, Plotly layout base, figure frame, legend,
// collapsible data table and locale-aware tick helpers. Chart colours come only from
// makeHybridTheme(); the HTML chrome reuses the report pages' paper tokens (report-source.ts).
//
// Digit rule (e2e/backblaze.spec.ts): outside an <svg>, a digit only ever reaches the page through
// Num / JsonText / numAttrs. Nothing in this file types one into JSX.

import type { ReactNode } from 'react';
import { makeHybridTheme } from '@/app/_charts/types';
import { formatNum, type NumFormat } from '../format';
import type { BackblazeFileName, BackblazeRows, ChartSlot, Lang, MetaRow } from '../types';
import { useBackblazeJson } from '../useBackblazeJson';

export type Trace = Record<string, unknown>;
export type Layout = Record<string, unknown>;

export const THEME = makeHybridTheme();

/** Chart colours, all from makeHybridTheme(). Teal and cyan are left out: too close to green. */
export const COLOR = {
    green: THEME.palette[0],
    violet: THEME.palette[2],
    amber: THEME.palette[3],
    red: THEME.palette[4],
    text: THEME.text,
    muted: THEME.muted,
    grid: THEME.grid,
    axis: THEME.axis,
    surface: THEME.surface,
} as const;

/** `#rrggbb` + alpha → `rgba()`. */
export function alpha(hex: string, a: number): string {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

export const L = (lang: Lang, tr: string, en: string): string => (lang === 'tr' ? tr : en);

/** Token-style selector: sel('fleet_monthly', { month: '2025-12' }) → `fleet_monthly[month=2025-12]`. */
export function sel(file: BackblazeFileName, keys: Record<string, string | number>): string {
    return `${file}[${Object.entries(keys).map(([k, v]) => `${k}=${v}`).join(',')}]`;
}

// ----------------------------------------------------------------------------------------------
// Data
// ----------------------------------------------------------------------------------------------

export interface ChartData<K extends BackblazeFileName> {
    meta: MetaRow | null;
    rows: BackblazeRows[K][] | null;
    error: Error | null;
}

/** meta.json (labels) + the chart's own file, both through the shared module cache. */
export function useChartData<K extends BackblazeFileName>(name: K): ChartData<K> {
    const meta = useBackblazeJson('meta');
    const file = useBackblazeJson(name);
    return {
        meta: meta.data?.rows[0] ?? null,
        rows: (file.data?.rows as BackblazeRows[K][] | undefined) ?? null,
        error: meta.error ?? file.error,
    };
}

// ----------------------------------------------------------------------------------------------
// Plotly
// ----------------------------------------------------------------------------------------------

/** Stable object: PlotlyChart re-renders whenever `config` changes identity. */
export const PLOT_CONFIG = {
    displayModeBar: false,
    responsive: true,
    scrollZoom: false,
    doubleClick: false,
    showTips: false,
} as const;

/** Every axis goes through here: fixed range (no zoom/pan), recessive grid, mono ticks. */
export function axis(over: Layout = {}): Layout {
    return {
        fixedrange: true,
        automargin: true,
        gridcolor: THEME.grid,
        zeroline: false,
        linecolor: THEME.axis,
        showline: false,
        ticks: '',
        tickfont: { size: 10, color: THEME.muted, family: THEME.fontMono },
        title: { font: { size: 10, color: THEME.muted } },
        ...over,
    };
}

export const axisTitle = (text: string, standoff = 6): Layout => ({ text, standoff, font: { size: 10, color: THEME.muted } });

/** Layout base (pattern: app/_site/reports/figures.tsx `base()`): transparent, dragmode off. */
export function baseLayout(lang: Lang, over: Layout = {}): Layout {
    const { xaxis = {}, yaxis = {}, ...rest } = over as { xaxis?: Layout; yaxis?: Layout };
    return {
        autosize: true,
        margin: { t: 10, r: 12, b: 34, l: 8 },
        paper_bgcolor: 'rgba(0,0,0,0)',
        plot_bgcolor: 'rgba(0,0,0,0)',
        font: { family: THEME.fontSans, size: 11, color: THEME.muted },
        showlegend: false,
        dragmode: false,
        hovermode: 'closest',
        separators: lang === 'tr' ? ',.' : '.,',
        hoverlabel: {
            bgcolor: THEME.surface,
            bordercolor: '#e4e2dd',
            align: 'left',
            font: { color: THEME.text, family: THEME.fontSans, size: 12 },
        },
        xaxis: axis(xaxis),
        yaxis: axis(yaxis),
        ...rest,
    };
}

/** Hover text is pre-formatted with formatNum and handed over as customdata. */
export const HOVER = '%{customdata}<extra></extra>';

// ----------------------------------------------------------------------------------------------
// Number helpers for ticks, hover text and annotations (all inside the Plotly SVG)
// ----------------------------------------------------------------------------------------------

/** Shortest decimal form (≤ maxDec decimals), localised: 0.5 → "0,5", 10 → "10", 20000 → "20.000". */
export function fmtMin(v: number, lang: Lang, maxDec = 3): string {
    const rounded = Number(v.toFixed(maxDec));
    const s = String(rounded);
    const d = s.includes('.') && !/e/i.test(s) ? s.length - s.indexOf('.') - 1 : 0;
    return formatNum(rounded, (d === 0 ? 'int' : `dec${d}`) as NumFormat, lang);
}

/** Percent tick for a 0–1 fraction (pct0 when whole, else pct1). */
export function pctTick(frac: number, lang: Lang): string {
    const whole = Math.abs(frac * 100 - Math.round(frac * 100)) < 1e-9;
    return formatNum(whole ? Math.round(frac * 100) / 100 : frac, whole ? 'pct0' : 'pct1', lang);
}

/** Nice linear ticks covering [min, max]. */
export function niceTicks(min: number, max: number, target = 5): number[] {
    if (!(max > min)) return [min];
    const raw = (max - min) / Math.max(1, target - 1);
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const norm = raw / mag;
    const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10) * mag;
    const start = Math.floor(min / step + 1e-9) * step;
    const out: number[] = [];
    for (let v = start; v <= max + step * 1e-6; v += step) out.push(Number(v.toPrecision(12)));
    if (out[out.length - 1] < max - step * 1e-6) out.push(Number((out[out.length - 1] + step).toPrecision(12)));
    return out;
}

/** Log ticks m × 10^n (m in `mantissas`) inside [min, max]. */
export function logTicks(min: number, max: number, mantissas: readonly number[] = [1, 2, 5]): number[] {
    const out: number[] = [];
    for (let e = Math.floor(Math.log10(min)); e <= Math.ceil(Math.log10(max)); e++) {
        for (const m of mantissas) {
            const v = Number((m * Math.pow(10, e)).toPrecision(12));
            if (v >= min * (1 - 1e-9) && v <= max * (1 + 1e-9)) out.push(v);
        }
    }
    return out;
}

// ----------------------------------------------------------------------------------------------
// HTML chrome
// ----------------------------------------------------------------------------------------------

export type SwatchKind =
    | 'line'
    | 'dash'
    | 'band'
    | 'circle'
    | 'circle-open'
    | 'triangle-up'
    | 'triangle-down'
    | 'diamond'
    | 'square'
    | 'errorbar';

export function Swatch({ color, kind }: { color: string; kind: SwatchKind }) {
    const ring = { stroke: THEME.surface, strokeWidth: 1.2 };
    return (
        <svg width="20" height="12" viewBox="0 0 20 12" aria-hidden="true" focusable="false" className="shrink-0">
            {kind === 'line' && <line x1="1" y1="6" x2="19" y2="6" stroke={color} strokeWidth="2" strokeLinecap="round" />}
            {kind === 'dash' && <line x1="1" y1="6" x2="19" y2="6" stroke={color} strokeWidth="2" strokeDasharray="3 3" />}
            {kind === 'band' && <rect x="1" y="2" width="18" height="8" rx="2" fill={alpha(color, 0.18)} />}
            {kind === 'circle' && <circle cx="10" cy="6" r="4" fill={color} {...ring} />}
            {kind === 'circle-open' && <circle cx="10" cy="6" r="4.2" fill="none" stroke={color} strokeWidth="1.5" />}
            {kind === 'triangle-up' && <path d="M10 1.5 L15 10 L5 10 Z" fill={color} {...ring} />}
            {kind === 'triangle-down' && <path d="M10 10.5 L15 2 L5 2 Z" fill={color} {...ring} />}
            {kind === 'diamond' && <path d="M10 1 L15 6 L10 11 L5 6 Z" fill={color} {...ring} />}
            {kind === 'square' && <rect x="5.5" y="1.5" width="9" height="9" fill={color} {...ring} />}
            {kind === 'errorbar' && (
                <g stroke={color} strokeWidth="1.5">
                    <line x1="10" y1="1" x2="10" y2="11" />
                    <line x1="7" y1="1" x2="13" y2="1" />
                    <line x1="7" y1="11" x2="13" y2="11" />
                    <circle cx="10" cy="6" r="3" fill={color} stroke={THEME.surface} strokeWidth="1" />
                </g>
            )}
        </svg>
    );
}

export interface LegendItem {
    key: string;
    color: string;
    kind: SwatchKind;
    label: ReactNode;
}

export function Legend({ items }: { items: LegendItem[] }) {
    return (
        <ul className="mb-2 mt-2 flex flex-wrap gap-x-4 gap-y-1.5 px-1 text-[12px] leading-snug text-[#5f5f5a]">
            {items.map((it) => (
                <li key={it.key} className="inline-flex min-w-0 items-center gap-1.5">
                    <Swatch color={it.color} kind={it.kind} />
                    <span className="min-w-0">{it.label}</span>
                </li>
            ))}
        </ul>
    );
}

interface ChartFrameProps {
    id: ChartSlot;
    lang: Lang;
    /** Plain-text name of the chart (aria-label of the plot). May contain digits: it is an attribute. */
    ariaLabel: string;
    title: ReactNode;
    subtitle?: ReactNode;
    legend?: ReactNode;
    /** Fixed height classes, reserved before the data arrives (no layout jump). */
    heightClass: string;
    error: Error | null;
    ready: boolean;
    plot: ReactNode;
    note?: ReactNode;
    table?: ReactNode;
}

/** `<figure data-bb-chart>` → caption, legend, fixed-height `[data-bb-plot]`, note, `<details data-bb-table>`. */
export function ChartFrame({ id, lang, ariaLabel, title, subtitle, legend, heightClass, error, ready, plot, note, table }: ChartFrameProps) {
    return (
        <figure
            data-bb-chart={id}
            className="not-prose my-8 min-w-0 max-w-full rounded-[14px] border border-[#e4e2dd] bg-[#fdfcf9] p-3 shadow-[0_1px_3px_rgba(40,40,30,0.05)] sm:p-4"
        >
            <figcaption className="px-1">
                <span className="block text-[13.5px] font-semibold leading-snug text-[#1a1a1a]">{ready ? title : ' '}</span>
                {subtitle !== undefined && (
                    <span className="mt-0.5 block font-mono text-[11px] leading-snug text-[#86857e]">{ready ? subtitle : ' '}</span>
                )}
            </figcaption>
            {ready ? legend : null}
            <div data-bb-plot role="img" aria-label={ariaLabel} className={`relative w-full min-w-0 ${heightClass}`}>
                {error ? (
                    <div className="flex h-full items-center justify-center rounded-[10px] bg-[#f3f1ec] px-4 text-center font-mono text-[12px] text-[#86857e]">
                        {L(lang, 'Grafik verisi yüklenemedi.', 'Chart data could not be loaded.')}
                    </div>
                ) : ready ? (
                    plot
                ) : (
                    <div className="h-full w-full animate-pulse rounded-[10px] bg-[#f3f1ec]" aria-hidden="true" />
                )}
            </div>
            {ready ? note : null}
            {ready ? table : null}
        </figure>
    );
}

/** Collapsible accessible data view under a chart. */
export function DataDetails({ lang, children }: { lang: Lang; children: ReactNode }) {
    return (
        <details data-bb-table className="group mt-3 min-w-0 border-t border-[#ece9e3] pt-1">
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-1 font-mono text-[11px] uppercase tracking-[0.08em] text-[#5f5f5a] hover:text-[#047857] focus-visible:rounded-[6px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857] [&::-webkit-details-marker]:hidden">
                <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" className="transition-transform group-open:rotate-90">
                    <path d="M3 1.5 L7 5 L3 8.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
                </svg>
                {L(lang, 'Veri tablosu', 'Data table')}
            </summary>
            <div className="space-y-4 pb-1">{children}</div>
        </details>
    );
}

export interface TableRow {
    key: string;
    cells: ReactNode[];
}

const TABLE_WRAP = 'my-2 max-w-full overflow-x-auto rounded-[12px] border border-[#e4e2dd]';
const TH = 'px-2 py-[10px] align-bottom font-mono leading-[1.4] text-[10px] font-normal uppercase tracking-[0.05em] text-[#5f5f5a] first:pl-3.5 last:pr-3.5';
const TD = 'px-2 py-[9px] align-middle font-mono leading-[1.45] text-[12px] text-[#5f5f5a] first:pl-3.5 first:text-[#1a1a1a] last:pr-3.5';
const NUMERIC = 'text-right whitespace-nowrap tabular-nums';

interface DataTableProps {
    /** Accessible name of the scrolling region (an attribute, so digits are fine). */
    label: string;
    caption?: ReactNode;
    head: ReactNode[];
    rows: TableRow[];
    numeric: boolean[];
}

/** Table styled like the report pages' tables (report-source.ts), scrolling inside its own box. */
export function DataTable({ label, caption, head, rows, numeric }: DataTableProps) {
    return (
        <div className={TABLE_WRAP} tabIndex={0} role="region" aria-label={label}>
            <table className="w-full border-collapse text-left" style={{ minWidth: 220 + (head.length - 1) * 84 }}>
                {caption ? <caption className="px-3.5 pb-1 pt-2.5 text-left text-[12px] font-semibold text-[#1a1a1a]">{caption}</caption> : null}
                <thead>
                    <tr className="bg-[#f1efe9]">
                        {head.map((h, i) => (
                            <th key={i} scope="col" className={`${TH} ${numeric[i] ? 'text-right' : ''}`}>
                                {h}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((r) => (
                        <tr key={r.key} className="border-t border-[#ece9e3] bg-[#fdfcf9]">
                            {r.cells.map((c, i) =>
                                i === 0 ? (
                                    <th key={i} scope="row" className={`${TD} font-normal ${numeric[i] ? NUMERIC : ''}`}>
                                        {c}
                                    </th>
                                ) : (
                                    <td key={i} className={`${TD} ${numeric[i] ? NUMERIC : ''}`}>
                                        {c}
                                    </td>
                                ),
                            )}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
