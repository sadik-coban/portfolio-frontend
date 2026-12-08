"use client";

import { useState } from 'react';
import Link from 'next/link';
import { localize, type Lang } from '../i18n';
import { rStar, recall, savingsShare } from '../backblaze/explorer-math';

export type HomeBackblazeMonth = {
    month: string;
    oe: number;
    lo: number;
    hi: number;
    pending: boolean;
};

export type HomeBackblazeRow = {
    caught: number;
    nEvents: number;
    fpEpisodes: number;
    ticketPrecision: number;
    alarmLift: number;
};

export type HomeBackblaze = {
    driveDays: number;
    models: number;
    failedDrives: number;
    nDays: number;
    nMonths: number;
    oeOutMonths: number;
    oeExtremeMonths: string[];
    embargoDays: number;
    budgetK: number;
    rDefault: number;
    rMin: number;
    rMax: number;
    r0: HomeBackblazeRow;
    r2: HomeBackblazeRow;
    months: HomeBackblazeMonth[];
};

type TabId = 'oe' | 'rstar';

const MONTH_SHORT: Record<Lang, readonly string[]> = {
    tr: ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'],
    en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

function shortMonth(iso: string, lang: Lang): string {
    const [y, m] = iso.split('-');
    const idx = Number(m) - 1;
    return `${MONTH_SHORT[lang][idx] ?? m} '${y.slice(2)}`;
}

export function BackblazeCard({ data, lang }: { data: HomeBackblaze; lang: Lang }) {
    const [tab, setTab] = useState<TabId>('oe');
    const L = (tr: string, en: string) => (lang === 'tr' ? tr : en);
    const loc = lang === 'tr' ? 'tr-TR' : 'en-US';
    const fmtDec = (n: number, d: number) =>
        n.toLocaleString(loc, { minimumFractionDigits: d, maximumFractionDigits: d });
    const fmtPct = (v: number, d = 1) =>
        lang === 'tr' ? `%${fmtDec(v * 100, d)}` : `${fmtDec(v * 100, d)}%`;

    const driveDaysM = fmtDec(data.driveDays / 1e6, 1);
    const gainPct = Math.round(((data.r2.caught - data.r0.caught) / data.r0.caught) * 100);
    const r0BarW = Math.max(12, Math.min(96, Math.round((data.r0.ticketPrecision / data.r2.ticketPrecision) * 100)));
    const r2Recall = recall({ caught: data.r2.caught, n_events: data.r2.nEvents });
    const r2LiftStr = `${fmtDec(data.r2.alarmLift, 1)}×`;

    const tabs: { id: TabId; label: string }[] = [
        { id: 'oe', label: L('O/E rejimi', 'O/E regime') },
        { id: 'rstar', label: L('Başabaş r*', 'Break-even r*') },
    ];

    const caption = tab === 'oe'
        ? L(
            `Aylık gözlenen/beklenen arıza oranı ve Poisson güven aralığı · ${data.nMonths} ayın ${data.oeOutMonths} tanesinde aralık beklenen düzeyin dışında`,
            `Monthly observed/expected failures with Poisson confidence intervals · ${data.oeOutMonths} of ${data.nMonths} months fall outside expectation`,
        )
        : L(
            `Günde ${data.budgetK} alarm · ${data.nDays} gün · r > r* ise model kâra geçer`,
            `${data.budgetK} alarms/day · ${data.nDays} days · above r* the model pays off`,
        );

    const chartHref = tab === 'oe' ? '/projects/backblaze#s-2' : '/projects/backblaze#bb-explorer';

    return (
        <article className="grid grid-cols-1 items-center gap-8 border-b border-[#e5e2dc] py-12 lg:grid-cols-[0.95fr_1.05fr] lg:gap-10">
            <div>
                <div className="flex items-baseline justify-between gap-4">
                    <h2 className="text-[22px] font-bold tracking-[-0.025em] text-[#1a1a1a]">
                        <Link href={localize('/projects/backblaze', lang)} className="hover:text-[#047857] transition-colors">
                            {L('Backblaze Disk Arızaları: Kestirimci Bakım', 'Backblaze Drive Failures: Predictive Maintenance')}
                        </Link>
                    </h2>
                    <span className="shrink-0 font-mono text-[12px] text-[#86857e]">2026</span>
                </div>
                <p className="mt-2.5 text-[15px] leading-[1.65] text-[#454540]">
                    {L(
                        `${driveDaysM} milyon veri HDD drive-day (${data.models} model, ${data.failedDrives.toLocaleString(loc)} arızalı disk) üzerinde gerçek dünya kısıtları: kayan taban oran, sessiz SMART sayaçları, ${data.embargoDays} günlük ambargolu walk-forward backtest, prior düzeltmesi ve sabit Top-${data.budgetK} alarm bütçesi.`,
                        `Real-world predictive maintenance study over ${driveDaysM}M data-HDD drive-days (${data.models} models, ${data.failedDrives.toLocaleString(loc)} failed drives): non-stationary failure regimes, silent SMART counters, ${data.embargoDays}-day embargoed walk-forward backtesting, prior correction, and a fixed Top-${data.budgetK} alarm budget.`,
                    )}
                </p>

                {/* Native 2-bar ticket precision comparison matching Used Car's strip */}
                <div className="mt-5 border-y border-[#e7e4de] py-3.5">
                    <div className="mb-2 flex items-baseline justify-between gap-2 font-mono text-[10.5px] text-[#86857e]">
                        <span>
                            {L(
                                `${data.nDays} GÜNLÜK REPLAY · TOP-${data.budgetK}/GÜN BİLET KESİNLİĞİ`,
                                `${data.nDays}-DAY REPLAY · TOP-${data.budgetK}/DAY TICKET PRECISION`,
                            )}
                        </span>
                        <span className="shrink-0 font-semibold text-[#047857]">
                            {L(`+%${gainPct} yakalanan olay`, `+${gainPct}% caught vs. R0`)}
                        </span>
                    </div>
                    <div className="space-y-2">
                        <div className="flex items-center gap-3">
                            <span className="w-[146px] shrink-0 text-[12.5px] text-[#5f5f5a]">
                                {L('R0 sayaç kuralı', 'R0 counter rule')}
                            </span>
                            <div className="h-2 min-w-0 flex-1 overflow-hidden rounded-[3px] bg-[#e7e4de]">
                                <div className="h-full rounded-[3px] bg-[#bfbcb4]" style={{ width: `${r0BarW}%` }} />
                            </div>
                            <span className="w-[52px] shrink-0 text-right font-mono text-[12px] tabular-nums text-[#5f5f5a]">
                                {fmtPct(data.r0.ticketPrecision, 1)}
                            </span>
                        </div>
                        <div className="flex items-center gap-3">
                            <span className="w-[146px] shrink-0 text-[12.5px] font-medium text-[#1a1a1a]">
                                LightGBM · Top-{data.budgetK}
                            </span>
                            <div className="h-2 min-w-0 flex-1 overflow-hidden rounded-[3px] bg-[#e7e4de]">
                                <div className="h-full w-full rounded-[3px] bg-[#047857]" />
                            </div>
                            <span className="w-[52px] shrink-0 text-right font-mono text-[12px] font-semibold tabular-nums text-[#047857]">
                                {fmtPct(data.r2.ticketPrecision, 1)}
                            </span>
                        </div>
                    </div>
                    <p className="mt-2.5 font-mono text-[11.5px] text-[#5f5f5a]">
                        <span className="font-semibold text-[#047857]">
                            {data.r2.caught.toLocaleString(loc)} / {data.r2.nEvents.toLocaleString(loc)}
                        </span>{' '}
                        {L('olay yakalandı', 'events caught')}
                        {' · '}
                        {fmtPct(r2Recall, 1)} recall
                        {' · '}
                        {r2LiftStr} lift
                    </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-[12.5px]">
                    <Link
                        href={localize('/projects/backblaze', lang)}
                        className="whitespace-nowrap font-semibold text-[#047857] underline decoration-[#047857]/40 underline-offset-4 hover:decoration-[#047857]"
                    >
                        {L('Vaka çalışmasını oku →', 'Read case study →')}
                    </Link>
                    <Link
                        href={localize('/projects/backblaze#bb-explorer', lang)}
                        className="whitespace-nowrap font-medium text-[#5f5f5a] hover:text-[#1a1a1a] hover:underline underline-offset-4 transition-colors"
                    >
                        {L('Etkileşimli Top-K aracı', 'Interactive Top-K explorer')}
                    </Link>
                    <Link
                        href={localize('/projects/backblaze#s-8', lang)}
                        className="whitespace-nowrap font-medium text-[#5f5f5a] hover:text-[#1a1a1a] hover:underline underline-offset-4 transition-colors"
                    >
                        {L('Backtest ve drift', 'Backtest & drift')}
                    </Link>
                </div>
            </div>

            <div>
                <div className="mb-3 flex flex-wrap items-center gap-1.5" role="tablist">
                    {tabs.map((t) => {
                        const on = t.id === tab;
                        return (
                            <button
                                key={t.id}
                                type="button"
                                role="tab"
                                aria-selected={on}
                                onClick={() => setTab(t.id)}
                                className={`rounded-full px-2.5 py-1 font-mono text-[11px] transition-colors ${
                                    on
                                        ? 'bg-[#1a1a1a] font-medium text-[#f7f6f3]'
                                        : 'border border-[#dcd8d0] bg-transparent text-[#5f5f5a] hover:border-[#047857] hover:text-[#047857]'
                                }`}
                            >
                                {t.label}
                            </button>
                        );
                    })}
                </div>
                <Link
                    href={localize(chartHref, lang)}
                    className="block rounded-[10px] border border-[#e7e4de] bg-[#fbfaf7] p-3 transition-colors hover:border-[#047857]/45 sm:p-4"
                    title={L('Vaka çalışmasında incele', 'Inspect in case study')}
                >
                    {tab === 'oe' ? (
                        <OeRegimeSvg
                            months={data.months}
                            extremeMonths={data.oeExtremeMonths}
                            lang={lang}
                            fmtDec={fmtDec}
                        />
                    ) : (
                        <BreakEvenSvg
                            r0={data.r0}
                            r2={data.r2}
                            rMin={data.rMin}
                            rMax={data.rMax}
                            rDefault={data.rDefault}
                            lang={lang}
                            fmtDec={fmtDec}
                        />
                    )}
                </Link>
                <p className="mt-2 font-mono text-[11px] text-[#86857e]">
                    {caption}
                </p>
            </div>
        </article>
    );
}

function OeRegimeSvg({
    months,
    extremeMonths,
    lang,
    fmtDec,
}: {
    months: HomeBackblazeMonth[];
    extremeMonths: string[];
    lang: Lang;
    fmtDec: (n: number, d: number) => string;
}) {
    const W = 520;
    const H = 264;
    const pad = { l: 42, r: 16, t: 22, b: 36 };
    const pw = W - pad.l - pad.r;
    const ph = H - pad.t - pad.b;

    const minLog = Math.log2(0.28);
    const maxLog = Math.log2(2.15);
    const yOf = (v: number) => pad.t + ((maxLog - Math.log2(Math.max(0.25, v))) / (maxLog - minLog)) * ph;
    const xOf = (i: number) => pad.l + (months.length > 1 ? (i / (months.length - 1)) * pw : pw / 2);

    const yTicks = [0.35, 0.5, 1.0, 1.5, 2.0];
    const extremeSet = new Set(extremeMonths);
    const linePoints = months.map((m, i) => `${xOf(i).toFixed(1)},${yOf(m.oe).toFixed(1)}`).join(' ');

    return (
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full select-none" role="img" aria-label={lang === 'tr' ? 'Aylık O/E arıza rejimi' : 'Monthly O/E failure regime'}>
            {yTicks.map((tv) => {
                const y = yOf(tv);
                const isOne = tv === 1.0;
                return (
                    <g key={tv}>
                        <line
                            x1={pad.l}
                            x2={W - pad.r}
                            y1={y}
                            y2={y}
                            stroke={isOne ? '#5f5f5a' : '#e9e7e2'}
                            strokeWidth={isOne ? 1.2 : 1}
                            strokeDasharray={isOne ? '4 3' : undefined}
                        />
                        <text
                            x={pad.l - 7}
                            y={y + 3.5}
                            textAnchor="end"
                            fill={isOne ? '#1a1a1a' : '#86857e'}
                            fontWeight={isOne ? 600 : 400}
                            fontSize={10}
                            fontFamily="var(--font-geist-mono), ui-monospace, monospace"
                        >
                            {fmtDec(tv, tv === 0.35 ? 2 : 1)}
                        </text>
                    </g>
                );
            })}

            <polyline fill="none" stroke="#c8c5bc" strokeWidth={1.3} points={linePoints} />

            {months.map((m, i) => {
                const x = xOf(i);
                const y = yOf(m.oe);
                const yLo = yOf(m.lo);
                const yHi = yOf(m.hi);
                const outside = m.lo > 1 || m.hi < 1;
                const isExtreme = extremeSet.has(m.month);
                const color = isExtreme ? '#047857' : outside ? '#1a1a1a' : '#9a9a92';
                const showTick = i === 0 || i === 5 || i === 11 || i === months.length - 1;
                return (
                    <g key={m.month}>
                        <line x1={x} x2={x} y1={yLo} y2={yHi} stroke={color} strokeWidth={isExtreme ? 2 : 1.4} opacity={outside ? 0.85 : 0.65} />
                        <circle
                            cx={x}
                            cy={y}
                            r={isExtreme ? 4.4 : 3.2}
                            fill={m.pending ? '#fbfaf7' : color}
                            stroke={color}
                            strokeWidth={m.pending ? 1.8 : 1}
                        />
                        {isExtreme && (
                            <text
                                x={Math.min(W - pad.r - 4, Math.max(pad.l + 4, x))}
                                y={m.oe > 1 ? yHi - 7 : yLo + 13}
                                textAnchor="middle"
                                fill="#047857"
                                fontSize={10}
                                fontWeight={600}
                                fontFamily="var(--font-geist-mono), ui-monospace, monospace"
                            >
                                {shortMonth(m.month, lang)} · {fmtDec(m.oe, 2)}
                            </text>
                        )}
                        {showTick && (
                            <text
                                x={x}
                                y={H - 10}
                                textAnchor={i === 0 ? 'start' : i === months.length - 1 ? 'end' : 'middle'}
                                fill="#86857e"
                                fontSize={10}
                                fontFamily="var(--font-geist-mono), ui-monospace, monospace"
                            >
                                {shortMonth(m.month, lang)}
                            </text>
                        )}
                    </g>
                );
            })}

            <text
                x={W - pad.r}
                y={yOf(1.0) - 5}
                textAnchor="end"
                fill="#5f5f5a"
                fontSize={9.5}
                fontFamily="var(--font-geist-mono), ui-monospace, monospace"
            >
                O/E = 1
            </text>
        </svg>
    );
}

function BreakEvenSvg({
    r0,
    r2,
    rMin,
    rMax,
    rDefault,
    lang,
    fmtDec,
}: {
    r0: HomeBackblazeRow;
    r2: HomeBackblazeRow;
    rMin: number;
    rMax: number;
    rDefault: number;
    lang: Lang;
    fmtDec: (n: number, d: number) => string;
}) {
    const W = 520;
    const H = 264;
    const pad = { l: 46, r: 18, t: 22, b: 36 };
    const pw = W - pad.l - pad.r;
    const ph = H - pad.t - pad.b;

    const toRow = (x: HomeBackblazeRow) => ({
        caught: x.caught,
        n_events: x.nEvents,
        fp_episodes: x.fpEpisodes,
    });
    const r0Obj = toRow(r0);
    const r2Obj = toRow(r2);
    const rStar0 = rStar(r0Obj);
    const rStar2 = rStar(r2Obj);

    const minX = Math.log10(rMin);
    const maxX = Math.log10(rMax);
    const xOf = (r: number) => pad.l + ((Math.log10(r) - minX) / (maxX - minX)) * pw;

    const minY = -0.35;
    const maxY = 0.26;
    const yOf = (v: number) => pad.t + ((maxY - Math.max(minY, Math.min(maxY, v))) / (maxY - minY)) * ph;

    const samples = Array.from({ length: 65 }, (_, i) => Math.pow(10, minX + (i / 64) * (maxX - minX)));
    const pathFor = (row: { caught: number; n_events: number; fp_episodes: number }) =>
        samples.map((r, i) => `${i === 0 ? 'M' : 'L'}${xOf(r).toFixed(1)},${yOf(savingsShare(row, r)).toFixed(1)}`).join(' ');

    const xTicks = [1, 2, 5, 10, 25, 100];
    const yTicks = [-0.2, 0, 0.1, 0.2];
    const yZero = yOf(0);
    const xDef = xOf(rDefault);

    const diamond = (cx: number, cy: number, size: number) =>
        `${cx},${cy - size} ${cx + size},${cy} ${cx},${cy + size} ${cx - size},${cy}`;

    return (
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full select-none" role="img" aria-label={lang === 'tr' ? 'Maliyet oranına göre net tasarruf payı' : 'Net savings share by cost ratio'}>
            {yTicks.map((tv) => {
                const y = yOf(tv);
                const isZero = tv === 0;
                const label = tv === 0 ? '0%' : `${tv > 0 ? '+' : '−'}${Math.round(Math.abs(tv) * 100)}%`;
                return (
                    <g key={tv}>
                        <line
                            x1={pad.l}
                            x2={W - pad.r}
                            y1={y}
                            y2={y}
                            stroke={isZero ? '#5f5f5a' : '#e9e7e2'}
                            strokeWidth={isZero ? 1.2 : 1}
                            strokeDasharray={isZero ? '4 3' : undefined}
                        />
                        <text
                            x={pad.l - 7}
                            y={y + 3.5}
                            textAnchor="end"
                            fill={isZero ? '#1a1a1a' : '#86857e'}
                            fontWeight={isZero ? 600 : 400}
                            fontSize={10}
                            fontFamily="var(--font-geist-mono), ui-monospace, monospace"
                        >
                            {label}
                        </text>
                    </g>
                );
            })}

            <line x1={xDef} x2={xDef} y1={pad.t} y2={H - pad.b} stroke="#c8c5bc" strokeWidth={1} strokeDasharray="3 3" />
            <text
                x={xDef + 4}
                y={pad.t + 11}
                fill="#86857e"
                fontSize={9.5}
                fontFamily="var(--font-geist-mono), ui-monospace, monospace"
            >
                r = {rDefault}
            </text>

            <path d={pathFor(r0Obj)} fill="none" stroke="#9a9a92" strokeWidth={2} />
            <path d={pathFor(r2Obj)} fill="none" stroke="#047857" strokeWidth={2.4} />

            <polygon points={diamond(xOf(rStar0), yZero, 5)} fill="#9a9a92" />
            <polygon points={diamond(xOf(rStar2), yZero, 5.5)} fill="#047857" />

            <text
                x={xOf(rStar2) - 4}
                y={yZero - 11}
                textAnchor="end"
                fill="#047857"
                fontSize={10}
                fontWeight={600}
                fontFamily="var(--font-geist-mono), ui-monospace, monospace"
            >
                R2 r*={fmtDec(rStar2, 2)}
            </text>
            <text
                x={xOf(rStar0) + 6}
                y={yZero + 16}
                textAnchor="start"
                fill="#5f5f5a"
                fontSize={10}
                fontFamily="var(--font-geist-mono), ui-monospace, monospace"
            >
                R0 r*={fmtDec(rStar0, 2)}
            </text>

            {xTicks.map((rv) => (
                <text
                    key={rv}
                    x={xOf(rv)}
                    y={H - 10}
                    textAnchor="middle"
                    fill="#86857e"
                    fontSize={10}
                    fontFamily="var(--font-geist-mono), ui-monospace, monospace"
                >
                    {rv}×
                </text>
            ))}

            <g transform={`translate(${W - pad.r - 120}, ${pad.t + 2})`}>
                <line x1={0} x2={14} y1={6} y2={6} stroke="#047857" strokeWidth={2.4} />
                <text x={19} y={9.5} fill="#1a1a1a" fontSize={10} fontFamily="var(--font-geist-mono), ui-monospace, monospace">
                    R2 LightGBM
                </text>
                <line x1={0} x2={14} y1={21} y2={21} stroke="#9a9a92" strokeWidth={2} />
                <text x={19} y={24.5} fill="#5f5f5a" fontSize={10} fontFamily="var(--font-geist-mono), ui-monospace, monospace">
                    {lang === 'tr' ? 'R0 kuralı' : 'R0 rule'}
                </text>
            </g>
        </svg>
    );
}
