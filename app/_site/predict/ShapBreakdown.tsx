"use client";

import { useId } from 'react';
import { cn } from '@/lib/utils';
import { useLang } from '../i18n';

// The optional `explanation` field of the /api/predict response. Older backend deployments do not
// send it, so the page renders this card only when it is there.
export type ShapGroup = {
    /** Feature group id ('vehicle_age', 'damage', ...). An id this file does not know is shown as "other". */
    key: string;
    /** The group's summed TreeSHAP value on the log-price scale (φ). */
    log_contrib: number;
    /** (exp(φ) − 1) × 100, rounded to 1 decimal. Negative when the group pulls the price down. */
    pct_effect: number;
};
export type ShapExplanation = {
    method: string; // 'exact_treeshap'
    base_price: number;
    base_log: number;
    pred_log: number;
    /** Sorted by |log_contrib|, largest first. */
    groups: ShapGroup[];
};
/** What the priced car had for each group, already in the page language ("6 yıl", "Automatic"). */
export type ShapValues = Partial<Record<string, string>>;

const MAX_ROWS = 8;
// Effects that round to ±0.0% are noise on this chart; brand usually lands here because the model
// name already carries it.
const MIN_ABS_PCT = 0.05;

const GROUPS: Record<string, { tr: string; en: string }> = {
    vehicle_age: { tr: 'Yaş', en: 'Age' },
    gb_mileage: { tr: 'Kilometre', en: 'Mileage' },
    engine: { tr: 'Motor', en: 'Engine' },
    damage: { tr: 'Hasar / Boya', en: 'Damage / paint' },
    model_series: { tr: 'Model ve Seri', en: 'Model & series' },
    segment: { tr: 'Segment', en: 'Segment' },
    kb_body_type: { tr: 'Kasa', en: 'Body' },
    kb_drivetrain: { tr: 'Çekiş', en: 'Drivetrain' },
    kb_transmission: { tr: 'Vites', en: 'Transmission' },
    kb_fuel: { tr: 'Yakıt', en: 'Fuel' },
    brand: { tr: 'Marka', en: 'Brand' },
};
const OTHER = { tr: 'Diğer özellikler', en: 'Other features' };
// Non-breaking spaces keep the formula on one line in the footnote.
const FORMULA = '(exp(φ) − 1)';

const isKnown = (key: string) => Object.prototype.hasOwnProperty.call(GROUPS, key);
// φ orders the rows (by |φ|, as the backend does); fall back to the percentage if it is ever missing.
const phi = (g: ShapGroup) => (Number.isFinite(g.log_contrib) ? g.log_contrib : Math.log1p(g.pct_effect / 100));

// 'other' and any id this file does not know share one "other" row instead of repeating the label.
// φ adds within a group, so the merged effect is exp(Σφ) − 1.
function foldUnknown(groups: ShapGroup[]): ShapGroup[] {
    const rest = groups.filter((g) => !isKnown(g.key));
    if (rest.length < 2) return groups;
    const sum = rest.reduce((s, g) => s + phi(g), 0);
    return [...groups.filter((g) => isKnown(g.key)), { key: 'other', log_contrib: sum, pct_effect: Math.round(Math.expm1(sum) * 1000) / 10 }];
}

export default function ShapBreakdown({ explanation, price, values, className }: {
    explanation: ShapExplanation;
    /** The estimate shown on the page, so the summary ends on the same number. */
    price: number;
    values: ShapValues;
    className?: string;
}) {
    const { lang } = useLang();
    const headingId = useId();
    const L = (tr: string, en: string) => (lang === 'tr' ? tr : en);
    const loc = lang === 'tr' ? 'tr-TR' : 'en-US';
    const dec = (n: number, digits = 1) => n.toLocaleString(loc, { minimumFractionDigits: digits, maximumFractionDigits: digits });
    const signedPct = (n: number) => {
        const d = dec(Math.abs(n), 1);
        return `${n < 0 ? '−' : '+'}${lang === 'tr' ? `%${d}` : `${d}%`}`;
    };
    // ₺1,54M / ₺1.54M; under a million it reads in thousands (₺850K), like the dashboard's short prices.
    const money = (n: number) => {
        const k = Math.round(n / 1e3);
        return k >= 1000 ? `₺${dec(n / 1e6, 2)}M` : `₺${k.toLocaleString(loc)}K`;
    };

    const rows = foldUnknown((explanation.groups ?? []).filter((g) => g && Number.isFinite(g.pct_effect)))
        .filter((g) => Math.abs(g.pct_effect) >= MIN_ABS_PCT)
        .sort((a, b) => Math.abs(phi(b)) - Math.abs(phi(a)))
        .slice(0, MAX_ROWS);
    if (!rows.length) return null;
    const scale = Math.max(...rows.map((g) => Math.abs(g.pct_effect)));

    const base = explanation.base_price;
    const hasSummary = Number.isFinite(base) && base > 0 && Number.isFinite(price) && price > 0;
    const delta = hasSummary ? (price / base - 1) * 100 : 0;

    return (
        <section
            aria-labelledby={headingId}
            className={cn('@container rounded-[14px] border border-[#e4e2dd] bg-[#fdfcf9] p-5 shadow-[0_1px_3px_rgba(40,40,30,0.05)] sm:p-6', className)}
        >
            <div className="flex items-center justify-between gap-3">
                <h3 id={headingId} className="text-[15px] font-semibold text-[#1a1a1a]">{L('Fiyatı ne etkiledi?', 'What drove this price?')}</h3>
                <span className="shrink-0 rounded-[6px] border border-[#e5e2dc] bg-[#f7f6f3] px-1.5 py-0.5 font-mono text-[10.5px] text-[#86857e]">TreeSHAP</span>
            </div>

            {hasSummary && (
                <p className="mt-3 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 rounded-[10px] border border-[#e5e2dc] bg-[#f7f6f3] px-3 py-2 font-mono text-[11.5px] tabular-nums text-[#5f5f5a]">
                    <span className="whitespace-nowrap">{L('Piyasa tabanı', 'Market baseline')} <span className="font-semibold text-[#1a1a1a]">{money(base)}</span></span>
                    <span aria-hidden="true" className="text-[#86857e]">→</span>
                    <span className="sr-only">, </span>
                    <span className="whitespace-nowrap">{L('Bu araç', 'This car')} <span className="font-semibold text-[#1a1a1a]">{money(price)}</span></span>
                    <span className={cn('whitespace-nowrap font-semibold', delta < 0 ? 'text-[#b91c1c]' : 'text-[#047857]')}>({signedPct(delta)})</span>
                </p>
            )}

            <ol aria-labelledby={headingId} className="mt-3 divide-y divide-[#ece9e3]">
                {rows.map((g, i) => {
                    const known = isKnown(g.key);
                    const name = known ? GROUPS[g.key] : OTHER;
                    const label = L(name.tr, name.en);
                    const value = known ? values[g.key] : undefined;
                    const up = g.pct_effect > 0;
                    const width = (Math.abs(g.pct_effect) / scale) * 50;
                    return (
                        <li
                            key={`${g.key}-${i}`}
                            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 py-2 @md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_4.5rem] @md:gap-x-4"
                        >
                            <span className="col-start-1 row-start-1 line-clamp-2 min-w-0 text-[13px] leading-snug [overflow-wrap:anywhere]" title={value ? `${label} · ${value}` : label}>
                                <span className="font-medium text-[#1a1a1a]">{label}</span>
                                {value && <span className="text-[#5f5f5a]"> · {value}</span>}
                            </span>
                            {/* Diverging bar around a zero line: right and emerald when the group raises the
                                estimate, left and crimson when it lowers it. The signed number carries the same
                                information as text, so the bar is hidden from assistive tech. */}
                            <span aria-hidden="true" className="relative col-span-2 row-start-2 block h-2.5 @md:col-span-1 @md:col-start-2 @md:row-start-1">
                                <span className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-[#f3f1ec]" />
                                <span
                                    className={cn('absolute top-1/2 h-1.5 -translate-y-1/2', up ? 'left-1/2 rounded-r-full bg-[#047857]' : 'right-1/2 rounded-l-full bg-[#b91c1c]')}
                                    style={{ width: `${width}%`, minWidth: 2 }}
                                />
                                <span className="absolute inset-y-0 left-1/2 w-px bg-[#86857e]/60" />
                            </span>
                            <span className={cn('col-start-2 row-start-1 text-right font-mono text-[12px] font-semibold tabular-nums @md:col-start-3', up ? 'text-[#047857]' : 'text-[#b91c1c]')}>
                                <span className="sr-only">, </span>{signedPct(g.pct_effect)}
                            </span>
                        </li>
                    );
                })}
            </ol>

            <p className="mt-3 border-t border-[#e5e2dc] pt-3 text-[11px] leading-[1.5] text-[#86857e]">
                {L(
                    `Her çubuk, kesin LightGBM TreeSHAP etkisini piyasa tabanına uygulanan bir çarpan olarak gösterir ${FORMULA}; modelin bu tahmini nasıl kurduğunu anlatır, fiyatı belirleyen nedensel bir kural değildir.`,
                    `Each bar is the exact LightGBM TreeSHAP effect, applied to the market baseline as a multiplier ${FORMULA}; it shows how the model built this estimate, not a causal pricing rule.`,
                )}
            </p>
        </section>
    );
}
