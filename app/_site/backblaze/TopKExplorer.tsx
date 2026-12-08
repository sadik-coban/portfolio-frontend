'use client';

// Top-K budget and cost-ratio explorer (CASE_STUDY_PLAN.md §6.3). Reads only topk_explorer.json
// (the 5-window replay) plus meta.explorer / meta.labels; never the Fold 5 single-window
// operating points of C5. Every value is one exported row or one formula of explorer-math.ts on
// that row. The "all" window reads its own row: fold rows are never summed.
//
// DOM contract (e2e/backblaze.spec.ts): section[data-bb-explorer]; controls [data-bb-control=
// model|k|r|window]; readouts [data-bb-readout=k|r][data-raw]; eight [data-bb-metric] values and
// two [data-bb-submetric] values, each with data-raw / data-num / data-src; svg[data-bb-minichart].

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { formatCell, formatNum, type NumFormat } from './format';
import { JsonText, Num, numAttrs } from './Num';
import {
    EXPLORER_METRICS,
    labelOf,
    type ChartProps,
    type ExplorerMetricId,
    type Lang,
    type MetaRow,
    type ScorerId,
    type TopKRow,
    type WindowId,
} from './types';
import { useBackblazeJson } from './useBackblazeJson';
import {
    findRow,
    missed,
    net,
    rDecimals,
    recall,
    rFromSlider,
    rowSelector,
    rStar,
    savingsShare,
    sliderFromR,
    ticketPrecision,
} from './explorer-math';
import { COLOR, fmtMin, L, logTicks, niceTicks, THEME } from './charts/shared';

/** Same scorer colours as C6: retrained green, static violet; the R0 rule amber. */
const SCORER_COLOR: Record<ScorerId, string> = {
    r2_retrained: COLOR.green,
    r2_static: COLOR.violet,
    r0_composite: COLOR.amber,
};

const rFormat = (r: number): NumFormat => (['int', 'dec1', 'dec2'] as const)[Math.min(2, rDecimals(r))];

const LABEL = 'block font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#5f5f5a]';
const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857]';

// ----------------------------------------------------------------------------------------------
// Root: loading / error, then the stateful view once both files are in
// ----------------------------------------------------------------------------------------------

export default function TopKExplorer({ lang }: ChartProps) {
    const meta = useBackblazeJson('meta');
    const topk = useBackblazeJson('topk_explorer');
    const m = meta.data?.rows[0] ?? null;
    const rows = topk.data?.rows ?? null;
    const error = meta.error ?? topk.error;

    if (m && rows) return <ExplorerView meta={m} rows={rows} lang={lang} />;
    return (
        <section
            data-bb-explorer
            aria-label={L(lang, 'Top-K kaşifi (pencere replay verisi)', 'Top-K explorer (window replay data)')}
            aria-busy={!error}
            className="not-prose my-8 min-w-0 rounded-[14px] border border-[#e4e2dd] bg-[#fdfcf9] p-4 sm:p-6"
        >
            {error ? (
                <p className="py-10 text-center font-mono text-[12px] text-[#86857e]">{L(lang, 'Kaşif verisi yüklenemedi.', 'Explorer data could not be loaded.')}</p>
            ) : (
                <div className="h-[1680px] animate-pulse rounded-[10px] bg-[#f3f1ec] sm:h-[1240px] lg:h-[1060px]" aria-hidden="true" />
            )}
        </section>
    );
}

// ----------------------------------------------------------------------------------------------
// View
// ----------------------------------------------------------------------------------------------

interface MetricSpec {
    id: ExplorerMetricId;
    label: string;
    value: number | null;
    fmt: NumFormat;
    src: string;
    unit?: string;
    note?: ReactNode;
    /** Math symbol shown after the label, exempt from the label's capitals (r*). */
    symbol?: string;
    /** A loanword label keeps its own casing rules under lang=tr ("Lift", not "LİFT"). */
    labelLang?: Lang;
}

function ExplorerView({ meta, rows, lang }: { meta: MetaRow; rows: TopKRow[]; lang: Lang }) {
    const ex = meta.explorer;
    const [modelId, setModelId] = useState<ScorerId>(ex.model_default);
    const [kIdx, setKIdx] = useState<number>(() => Math.max(0, ex.k_stops.indexOf(ex.k_default)));
    const [x, setX] = useState<number>(() => sliderFromR(ex.r_default));
    const [win, setWin] = useState<WindowId>(ex.window_default);
    const buttons = useRef<Partial<Record<ScorerId, HTMLButtonElement | null>>>({});
    const uid = useId();
    const ids = { model: `${uid}-model`, k: `${uid}-k`, r: `${uid}-r`, w: `${uid}-w` };

    const k = ex.k_stops[kIdx];
    const r = rFromSlider(x);
    const rFmt = rFormat(r);
    const nFolds = meta.derived.n_folds;

    let atK: TopKRow[] = [];
    let lookupError: string | null = null;
    try {
        atK = ex.model_ids.map((id) => findRow(rows, id, k, win));
    } catch (e) {
        lookupError = e instanceof Error ? e.message : String(e);
    }
    const row = atK.find((x2) => x2.model_id === modelId) ?? null;

    const onRadioKey = (e: KeyboardEvent<HTMLDivElement>) => {
        const order = ex.model_ids;
        const i = order.indexOf(modelId);
        let next = -1;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (i + 1) % order.length;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (i - 1 + order.length) % order.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = order.length - 1;
        if (next < 0) return;
        e.preventDefault();
        setModelId(order[next]);
        buttons.current[order[next]]?.focus();
    };

    const rNum = <Num value={r} fmt={rFmt} lang={lang} src="meta.explorer#r" />;
    const S = row ? rowSelector(row) : '';
    const rStarValue = row ? rStar(row) : null;
    const metrics: MetricSpec[] = row
        ? [
              {
                  id: 'precision',
                  label: L(lang, 'Alarm kesinliği', 'Alarm precision'),
                  value: row.alarm_precision,
                  fmt: 'pct2',
                  src: `${S}.alarm_precision`,
                  note: L(lang, 'birim: alarm günü', 'unit: alarm-day'),
              },
              {
                  id: 'recall',
                  label: L(lang, 'Olay recall', 'Event recall'),
                  value: recall(row),
                  fmt: 'pct2',
                  src: `${S}#recall`,
                  note: (
                      <>
                          <Num value={row.caught} fmt="int" lang={lang} src={`${S}.caught`} /> / <Num value={row.n_events} fmt="int" lang={lang} src={`${S}.n_events`} />{' '}
                          {L(lang, 'olay yakalandı', 'events caught')}
                      </>
                  ),
              },
              {
                  id: 'lift',
                  label: 'Lift',
                  labelLang: 'en',
                  value: row.alarm_lift,
                  fmt: 'x1',
                  src: `${S}.alarm_lift`,
                  note: L(lang, 'alarm günü kesinliği / taban oran', 'alarm-day precision / base rate'),
              },
              {
                  id: 'lead',
                  label: L(lang, 'Medyan öncülük', 'Median lead time'),
                  value: row.median_lead_days,
                  fmt: 'dec1',
                  src: `${S}.median_lead_days`,
                  unit: L(lang, 'gün', 'days'),
                  note: (
                      <>
                          {L(lang, 'yalnızca yakalanan arızalarda; etiket gereği en fazla ', 'caught failures only; capped by the label at ')}
                          <Num value={meta.label.horizon_days} fmt="int" lang={lang} src="meta.label.horizon_days" />
                          {L(lang, ' gün', ' days')}
                      </>
                  ),
              },
              {
                  id: 'fa_disks',
                  label: L(lang, 'Yanlış alarmlı disk', 'False-alarm drives'),
                  value: row.fa_disks_per_month,
                  fmt: 'dec1',
                  src: `${S}.fa_disks_per_month`,
                  unit: L(lang, '/ ay', '/ month'),
                  note: L(lang, 'ayda, alarm alıp arızalanmayan disk', 'per month, alarmed drives that did not fail'),
              },
              {
                  id: 'net',
                  label: L(lang, 'Net tasarruf', 'Net savings'),
                  value: net(row, r),
                  fmt: 'int',
                  src: `${S}#net`,
                  note: (
                      <>
                          {'r = '}
                          {rNum}
                          {L(lang, ' için, yanlış alarm birimiyle', ', in false-alarm units')}
                      </>
                  ),
              },
              {
                  id: 'r_star',
                  label: L(lang, 'Başa baş oranı', 'Break-even ratio'),
                  symbol: 'r*',
                  value: rStarValue !== null && Number.isFinite(rStarValue) ? rStarValue : null,
                  fmt: 'dec2',
                  src: `${S}#r_star`,
                  note:
                      rStarValue !== null && r > rStarValue
                          ? L(lang, 'r > r*: seçili oranda kâra geçer', 'r > r*: pays off at the selected ratio')
                          : L(lang, 'r ≤ r*: seçili oranda kâra geçmez', 'r ≤ r*: does not pay off at the selected ratio'),
              },
              {
                  id: 'missed',
                  label: L(lang, 'Kaçan arıza olayı', 'Missed failure events'),
                  value: missed(row),
                  fmt: 'int',
                  src: `${S}#missed`,
                  note: (
                      <>
                          {L(lang, 'toplam ', 'out of ')}
                          <Num value={row.n_events} fmt="int" lang={lang} src={`${S}.n_events`} />
                          {L(lang, ' olaydan', ' events')}
                      </>
                  ),
              },
          ]
        : [];
    const byId = new Map(metrics.map((mm) => [mm.id, mm]));

    const sectionLabel =
        lang === 'tr'
            ? `Top-K kaşifi: ${nFolds} pencere replay verisi, bütçe ve maliyet oranı`
            : `Top-K explorer: replay data over ${nFolds} windows, budget and cost ratio`;

    return (
        <section
            data-bb-explorer
            aria-label={sectionLabel}
            className="not-prose my-8 min-w-0 rounded-[14px] border border-[#e4e2dd] bg-[#fdfcf9] p-4 shadow-[0_1px_3px_rgba(40,40,30,0.05)] sm:p-6"
        >
            <header className="mb-5">
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#047857]">
                    {L(lang, 'Top-K kaşifi · ', 'Top-K explorer · ')}
                    <Num value={nFolds} fmt="int" lang={lang} src="meta.derived.n_folds" />
                    {L(lang, ' pencere replay', '-window replay')}
                </p>
                <p className="mt-1 text-[15px] font-semibold leading-snug text-[#1a1a1a]">
                    {L(lang, 'Günlük alarm bütçesi ve maliyet oranı', 'Daily alarm budget and cost ratio')}
                </p>
            </header>

            {/* Controls */}
            <div className="grid min-w-0 gap-x-8 gap-y-5 sm:grid-cols-2">
                <div className="min-w-0 sm:col-span-2">
                    <span id={ids.model} className={LABEL}>
                        {L(lang, 'Skorlayıcı', 'Scorer')}
                    </span>
                    <div role="radiogroup" aria-labelledby={ids.model} data-bb-control="model" onKeyDown={onRadioKey} className="mt-2 flex flex-wrap gap-2">
                        {ex.model_ids.map((id) => {
                            const on = id === modelId;
                            return (
                                <button
                                    key={id}
                                    ref={(el) => {
                                        buttons.current[id] = el;
                                    }}
                                    type="button"
                                    role="radio"
                                    aria-checked={on}
                                    data-value={id}
                                    tabIndex={on ? 0 : -1}
                                    onClick={() => setModelId(id)}
                                    className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-left text-[13.5px] leading-tight transition-colors ${FOCUS} ${
                                        on ? 'border-[#1a1a1a] bg-[#1a1a1a] text-[#fdfcf9]' : 'border-[#dcd9d2] bg-transparent text-[#33332f] hover:border-[#9a9a92]'
                                    }`}
                                >
                                    <span aria-hidden="true" className="inline-block size-2.5 shrink-0 rounded-full" style={{ background: SCORER_COLOR[id] }} />
                                    <JsonText src={`meta.labels.model_id.${id}`}>{labelOf(meta, 'model_id', id, lang)}</JsonText>
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div className="min-w-0">
                    <div className="flex items-baseline justify-between gap-3">
                        <label htmlFor={ids.k} className={LABEL}>
                            {L(lang, 'Günlük alarm bütçesi K', 'Daily alarm budget K')}
                        </label>
                        <span
                            data-bb-readout="k"
                            data-raw={String(k)}
                            data-num=""
                            data-src={`meta.explorer.k_stops.${kIdx}`}
                            className="font-mono text-[15px] font-semibold tabular-nums text-[#1a1a1a]"
                        >
                            {formatNum(k, 'int', lang)}
                        </span>
                    </div>
                    <input
                        id={ids.k}
                        type="range"
                        data-bb-control="k"
                        min={0}
                        max={ex.k_stops.length - 1}
                        step={1}
                        value={kIdx}
                        onChange={(e) => setKIdx(Number(e.currentTarget.value))}
                        aria-valuetext={`K = ${formatNum(k, 'int', lang)}`}
                        className={`mt-1 block h-11 w-full cursor-pointer touch-manipulation accent-[#059669] ${FOCUS}`}
                    />
                    <div className="grid grid-cols-3 font-mono text-[11px] tabular-nums text-[#86857e]" aria-hidden="true">
                        {ex.k_stops.map((s, i) => (
                            <span key={s} className={i === 0 ? 'text-left' : i === ex.k_stops.length - 1 ? 'text-right' : 'text-center'}>
                                <Num value={s} fmt="int" lang={lang} src={`meta.explorer.k_stops.${i}`} className={i === kIdx ? 'font-semibold text-[#1a1a1a]' : undefined} />
                            </span>
                        ))}
                    </div>
                </div>

                <div className="min-w-0">
                    <div className="flex items-baseline justify-between gap-3">
                        <label htmlFor={ids.r} className={LABEL}>
                            {L(lang, 'Maliyet oranı ', 'Cost ratio ')}
                            <span className="normal-case">
                                r = C<sub>FN</sub> / C<sub>FP</sub>
                            </span>
                        </label>
                        <span
                            data-bb-readout="r"
                            data-raw={String(r)}
                            data-num=""
                            data-src="meta.explorer#r"
                            className="font-mono text-[15px] font-semibold tabular-nums text-[#1a1a1a]"
                        >
                            {formatNum(r, rFmt, lang)}
                        </span>
                    </div>
                    <input
                        id={ids.r}
                        type="range"
                        data-bb-control="r"
                        min={Math.log10(ex.r_min)}
                        max={Math.log10(ex.r_max)}
                        step={0.01}
                        value={x}
                        onChange={(e) => setX(Number(e.currentTarget.value))}
                        aria-valuetext={`r = ${formatNum(r, rFmt, lang)}`}
                        className={`mt-1 block h-11 w-full cursor-pointer touch-manipulation accent-[#059669] ${FOCUS}`}
                    />
                    <div className="flex justify-between font-mono text-[11px] tabular-nums text-[#86857e]" aria-hidden="true">
                        <Num value={ex.r_min} fmt="int" lang={lang} src="meta.explorer.r_min" />
                        <span>{L(lang, 'log ölçek', 'log scale')}</span>
                        <Num value={ex.r_max} fmt="int" lang={lang} src="meta.explorer.r_max" />
                    </div>
                </div>

                <div className="min-w-0">
                    <label htmlFor={ids.w} className={LABEL}>
                        {L(lang, 'Pencere', 'Window')}
                    </label>
                    <select
                        id={ids.w}
                        data-bb-control="window"
                        value={win}
                        onChange={(e) => setWin(e.currentTarget.value as WindowId)}
                        className={`mt-2 block h-11 w-full min-w-0 cursor-pointer rounded-[10px] border border-[#dcd9d2] bg-[#fdfcf9] px-3 text-[14px] text-[#1a1a1a] ${FOCUS}`}
                    >
                        {ex.windows.map((w) => (
                            <option key={w} value={w} {...numAttrs(`meta.labels.window.${w}`)}>
                                {labelOf(meta, 'window', w, lang)}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="min-w-0 self-end text-[12.5px] leading-relaxed text-[#5f5f5a]">
                    {row ? (
                        <>
                            <JsonText src={`meta.labels.window.${win}`}>{labelOf(meta, 'window', win, lang)}</JsonText>
                            {': '}
                            <Num value={row.n_days} fmt="int" lang={lang} src={`${S}.n_days`} />
                            {L(lang, ' gün, ', ' days, ')}
                            <Num value={row.n_events} fmt="int" lang={lang} src={`${S}.n_events`} />
                            {L(lang, ' arıza olayı; her gün en riskli K diske alarm.', ' failure events; each day the K riskiest drives get an alarm.')}
                        </>
                    ) : null}
                </div>
            </div>

            {lookupError || !row ? (
                <p className="mt-6 font-mono text-[12px] text-[#86857e]">{L(lang, 'Bu seçim için satır bulunamadı.', 'No row for this selection.')}</p>
            ) : (
                <>
                    {/* Eight metrics: flat value + label strips (no boxed cards) */}
                    <dl className="mt-7 grid grid-cols-2 gap-x-5 sm:gap-x-6 lg:grid-cols-4">
                        {EXPLORER_METRICS.map((id) => {
                            const mm = byId.get(id)!;
                            return (
                                <div key={id} className="min-w-0 border-t border-[#e4e2dd] pb-4 pt-3">
                                    <dt className={`${LABEL} min-h-[2.4em] leading-snug`}>
                                        <span lang={mm.labelLang}>{mm.label}</span>
                                        {mm.symbol ? <span className="normal-case"> {mm.symbol}</span> : null}
                                    </dt>
                                    <dd className="mt-1.5 flex min-w-0 flex-wrap items-baseline gap-x-1.5">
                                        <span
                                            data-bb-metric={id}
                                            data-raw={mm.value === null ? '' : String(mm.value)}
                                            data-num=""
                                            data-src={mm.src}
                                            className="text-[26px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-[#1a1a1a] sm:text-[28px]"
                                        >
                                            {formatCell(mm.value, mm.fmt, lang)}
                                        </span>
                                        {mm.unit ? <span className="text-[12.5px] text-[#5f5f5a]">{mm.unit}</span> : null}
                                    </dd>
                                    {mm.note ? <dd className="mt-1.5 text-[12px] leading-snug text-[#86857e]">{mm.note}</dd> : null}
                                </div>
                            );
                        })}
                    </dl>

                    <div className="mt-1 grid gap-x-6 gap-y-2 border-t border-[#e4e2dd] pt-3 text-[13px] leading-relaxed text-[#5f5f5a] sm:grid-cols-2">
                        <p className="min-w-0">
                            {L(lang, 'Bilet kesinliği ', 'Ticket precision ')}
                            <span
                                data-bb-submetric="ticket_precision"
                                data-raw={String(ticketPrecision(row))}
                                data-num=""
                                data-src={`${S}#ticket_precision`}
                                className="font-semibold tabular-nums text-[#1a1a1a]"
                            >
                                {formatNum(ticketPrecision(row), 'pct2', lang)}
                            </span>
                            {L(lang, ' · birim: bilet · ', ' · unit: ticket · ')}
                            <Num value={row.n_episodes} fmt="int" lang={lang} src={`${S}.n_episodes`} />
                            {L(lang, ' bilet, ', ' tickets, ')}
                            <Num value={row.fp_episodes} fmt="int" lang={lang} src={`${S}.fp_episodes`} />
                            {L(lang, ' yanlış', ' false')}
                        </p>
                        <p className="min-w-0">
                            {L(lang, 'Tasarruf payı ', 'Savings share ')}
                            <span
                                data-bb-submetric="savings_share"
                                data-raw={String(savingsShare(row, r))}
                                data-num=""
                                data-src={`${S}#savings_share`}
                                className="font-semibold tabular-nums text-[#1a1a1a]"
                            >
                                {formatNum(savingsShare(row, r), 'pct1', lang)}
                            </span>
                            {L(lang, ' · net / (olay × r): hiç alarm yokken ödenecek maliyetin payı', ' · net / (events × r): share of the cost of raising no alarm at all')}
                        </p>
                    </div>

                    <MiniChart lang={lang} meta={meta} rows={atK} selected={modelId} r={r} rFmt={rFmt} k={k} kIdx={kIdx} win={win} />
                </>
            )}
        </section>
    );
}

// ----------------------------------------------------------------------------------------------
// Mini chart: net savings vs r for the three scorers at the selected K and window (inline SVG)
// ----------------------------------------------------------------------------------------------

interface MiniChartProps {
    lang: Lang;
    meta: MetaRow;
    rows: TopKRow[];
    selected: ScorerId;
    r: number;
    rFmt: NumFormat;
    k: number;
    kIdx: number;
    win: WindowId;
}

const MINI_H = 220;
const PAD = { l: 52, r: 14, t: 24, b: 30 };
const SAMPLES = 64;

function MiniChart({ lang, meta, rows, selected, r, rFmt, k, kIdx, win }: MiniChartProps) {
    const wrap = useRef<HTMLDivElement>(null);
    const [w, setW] = useState(0);
    const baseId = useId();
    const titleId = `${baseId}-mini`;

    useEffect(() => {
        const el = wrap.current;
        if (!el || typeof ResizeObserver === 'undefined') return;
        const ro = new ResizeObserver((entries) => {
            const cw = Math.floor(entries[0]?.contentRect.width ?? 0);
            setW((prev) => (prev === cw ? prev : cw));
        });
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    const { r_min: rMin, r_max: rMax } = meta.explorer;
    const lx0 = Math.log10(rMin);
    const lx1 = Math.log10(rMax);
    const values = rows.flatMap((row) => [net(row, rMin), net(row, rMax)]);
    const vMin = Math.min(0, ...values);
    const vMax = Math.max(0, ...values);
    const pad = (vMax - vMin || 1) * 0.06;
    const y0 = vMin - pad;
    const y1 = vMax + pad;
    const yTicks = niceTicks(vMin, vMax, 4).filter((t) => t >= y0 && t <= y1);
    const plotW = Math.max(1, w - PAD.l - PAD.r);
    const plotH = MINI_H - PAD.t - PAD.b;
    const X = (rv: number) => PAD.l + ((Math.log10(rv) - lx0) / (lx1 - lx0)) * plotW;
    const Y = (v: number) => PAD.t + (1 - (v - y0) / (y1 - y0)) * plotH;
    const xTicks = logTicks(rMin, rMax, [1, 2, 5]);
    const order = [...rows].sort((a, b) => (a.model_id === selected ? 1 : 0) - (b.model_id === selected ? 1 : 0));
    const label = (id: ScorerId) => labelOf(meta, 'model_id', id, lang);
    const rLabel = `r = ${formatNum(r, rFmt, lang)}`;
    const xr = X(r);
    const anchor = xr < PAD.l + 30 ? 'start' : xr > w - PAD.r - 30 ? 'end' : 'middle';

    const title =
        lang === 'tr'
            ? `Net tasarruf ile maliyet oranı r arasındaki ilişki (log ölçek), K = ${formatNum(k, 'int', lang)}, ${labelOf(meta, 'window', win, lang)}: ` +
              rows.map((row) => `${label(row.model_id)} başa baş r* = ${formatNum(rStar(row), 'dec2', lang)}`).join('; ')
            : `Net savings against the cost ratio r (log scale), K = ${formatNum(k, 'int', lang)}, ${labelOf(meta, 'window', win, lang)}: ` +
              rows.map((row) => `${label(row.model_id)} break-even r* = ${formatNum(rStar(row), 'dec2', lang)}`).join('; ');

    return (
        <div className="mt-7 min-w-0">
            <p className={LABEL}>
                {L(lang, 'Net tasarruf – r · K = ', 'Net savings vs r · K = ')}
                <Num value={k} fmt="int" lang={lang} src={`meta.explorer.k_stops.${kIdx}`} />
                {' · '}
                <JsonText src={`meta.labels.window.${win}`}>{labelOf(meta, 'window', win, lang)}</JsonText>
            </p>
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-[#5f5f5a]">
                {rows.map((row) => (
                    <li key={row.model_id} className="inline-flex items-center gap-1.5">
                        <span aria-hidden="true" className="inline-block h-[3px] w-4 rounded-full" style={{ background: SCORER_COLOR[row.model_id] }} />
                        <JsonText src={`meta.labels.model_id.${row.model_id}`} className={row.model_id === selected ? 'font-semibold text-[#1a1a1a]' : undefined}>
                            {label(row.model_id)}
                        </JsonText>
                        <span>
                            {' r* = '}
                            <Num value={Number.isFinite(rStar(row)) ? rStar(row) : null} fmt="dec2" lang={lang} src={`${rowSelector(row)}#r_star`} />
                        </span>
                    </li>
                ))}
            </ul>
            <div ref={wrap} className="mt-2 w-full min-w-0">
                <svg
                    data-bb-minichart
                    role="img"
                    aria-labelledby={titleId}
                    width={w || '100%'}
                    height={MINI_H}
                    viewBox={w ? `0 0 ${w} ${MINI_H}` : undefined}
                    className="block max-w-full select-none"
                    style={{ fontFamily: THEME.fontMono }}
                >
                    <title id={titleId}>{title}</title>
                    {w > 0 ? (
                        <>
                            {yTicks.map((t) => (
                                <g key={`y${t}`}>
                                    <line x1={PAD.l} x2={w - PAD.r} y1={Y(t)} y2={Y(t)} stroke={t === 0 ? COLOR.text : COLOR.grid} strokeOpacity={t === 0 ? 0.55 : 1} strokeWidth={1} />
                                    <text x={PAD.l - 6} y={Y(t)} dy="0.32em" textAnchor="end" fontSize={10} fill={COLOR.muted}>
                                        {formatNum(t, 'int', lang)}
                                    </text>
                                </g>
                            ))}
                            {xTicks.map((t) => (
                                <g key={`x${t}`}>
                                    <line x1={X(t)} x2={X(t)} y1={PAD.t} y2={MINI_H - PAD.b} stroke={COLOR.grid} strokeWidth={1} />
                                    <text x={X(t)} y={MINI_H - PAD.b + 14} textAnchor="middle" fontSize={10} fill={COLOR.muted}>
                                        {fmtMin(t, lang)}
                                    </text>
                                </g>
                            ))}
                            <text x={w - PAD.r} y={MINI_H - 3} textAnchor="end" fontSize={9.5} fill={COLOR.muted}>
                                {L(lang, 'r (log ölçek)', 'r (log scale)')}
                            </text>
                            {order.map((row) => {
                                const on = row.model_id === selected;
                                const d = Array.from({ length: SAMPLES }, (_, i) => {
                                    const rv = Math.pow(10, lx0 + ((lx1 - lx0) * i) / (SAMPLES - 1));
                                    return `${i ? 'L' : 'M'}${X(rv).toFixed(1)},${Y(net(row, rv)).toFixed(1)}`;
                                }).join('');
                                return (
                                    <path
                                        key={row.model_id}
                                        d={d}
                                        fill="none"
                                        stroke={SCORER_COLOR[row.model_id]}
                                        strokeWidth={on ? 2.6 : 1.6}
                                        strokeOpacity={on ? 1 : 0.7}
                                        strokeLinejoin="round"
                                    />
                                );
                            })}
                            <line x1={xr} x2={xr} y1={PAD.t - 4} y2={MINI_H - PAD.b} stroke={COLOR.text} strokeWidth={1} strokeDasharray="3 3" />
                            <text x={xr} y={PAD.t - 8} textAnchor={anchor} fontSize={10.5} fontWeight={600} fill={COLOR.text}>
                                {rLabel}
                            </text>
                            {order.map((row) => {
                                const rs = rStar(row);
                                if (!Number.isFinite(rs) || rs < rMin || rs > rMax) return null;
                                return (
                                    <path
                                        key={`rs-${row.model_id}`}
                                        d={`M${X(rs)},${Y(0) - 5} L${X(rs) + 5},${Y(0)} L${X(rs)},${Y(0) + 5} L${X(rs) - 5},${Y(0)} Z`}
                                        fill={SCORER_COLOR[row.model_id]}
                                        stroke={THEME.surface}
                                        strokeWidth={1.5}
                                    />
                                );
                            })}
                            {order.map((row) => (
                                <circle
                                    key={`p-${row.model_id}`}
                                    cx={xr}
                                    cy={Y(net(row, r))}
                                    r={row.model_id === selected ? 4.5 : 3.2}
                                    fill={SCORER_COLOR[row.model_id]}
                                    stroke={THEME.surface}
                                    strokeWidth={1.5}
                                />
                            ))}
                        </>
                    ) : null}
                </svg>
            </div>
            <p className="mt-1 text-[11.5px] leading-snug text-[#86857e]">
                {L(
                    lang,
                    'Eğriler, her skorlayıcının net tasarrufunu r’ye göre gösterir (formül yukarıda). Eşkenar dörtgenler başa baş oranını (r*) sıfır çizgisinde, noktalar seçili r’deki değeri gösterir.',
                    'Curves show each scorer’s net savings against r (formula above). Diamonds mark the break-even ratio (r*) on the zero line; dots mark the value at the selected r.',
                )}
            </p>
        </div>
    );
}
