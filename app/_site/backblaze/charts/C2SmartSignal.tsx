'use client';

// C2 — Pre-failure SMART signal (smart_signal.json).
// Share of drives with any critical counter above zero, failed vs matched control, over the days
// before failure. The failed group's denominator changes by day (only failed drives observed that
// day are counted), which the note under the chart says and the table shows (n per day).

import { useMemo } from 'react';
import PlotlyChart from '@/components/charts/PlotlyChart';
import { formatNum } from '../format';
import { JsonText, Num } from '../Num';
import { labelOf, type ChartProps, type GroupId, type Lang, type MetaRow, type SmartFlagRow, type SmartSignalRow, type SmartTrajectoryRow } from '../types';
import {
    axisTitle,
    baseLayout,
    ChartFrame,
    COLOR,
    DataDetails,
    DataTable,
    HOVER,
    L,
    Legend,
    pctTick,
    PLOT_CONFIG,
    sel,
    THEME,
    useChartData,
    type Layout,
    type Trace,
} from './shared';

const COLORS: Record<GroupId, string> = { failed: COLOR.red, control: COLOR.muted };
const GROUPS: GroupId[] = ['failed', 'control'];

const tsrc = (r: SmartTrajectoryRow, field: keyof SmartTrajectoryRow) =>
    `${sel('smart_signal', { kind: 'trajectory', grp: r.grp, days_before: r.days_before })}.${field}`;
const fsrc = (r: SmartFlagRow, field: keyof SmartFlagRow | '#silent_share') =>
    `${sel('smart_signal', { kind: 'flag', brand_id: r.brand_id })}${field.startsWith('#') ? field : `.${field}`}`;

interface Split {
    traj: Record<GroupId, SmartTrajectoryRow[]>;
    flags: SmartFlagRow[];
}

function split(rows: SmartSignalRow[]): Split {
    const traj: Record<GroupId, SmartTrajectoryRow[]> = { failed: [], control: [] };
    const flags: SmartFlagRow[] = [];
    for (const r of rows) {
        if (r.kind === 'trajectory') traj[r.grp].push(r);
        else flags.push(r);
    }
    for (const g of GROUPS) traj[g].sort((a, b) => a.days_before - b.days_before);
    return { traj, flags };
}

function buildFigure({ traj }: Split, meta: MetaRow, lang: Lang): { data: Trace[]; layout: Layout } {
    const days = L(lang, 'gün', 'days');
    const data: Trace[] = GROUPS.map((g) => {
        const name = labelOf(meta, 'grp', g, lang);
        return {
            type: 'scatter',
            mode: 'lines',
            name,
            x: traj[g].map((r) => r.days_before),
            y: traj[g].map((r) => r.share_pos),
            line: { color: COLORS[g], width: g === 'failed' ? 2.2 : 2 },
            customdata: traj[g].map(
                (r) =>
                    `<b>${name}</b> · ${formatNum(r.days_before, 'int', lang)} ${days}<br>` +
                    `${L(lang, 'sinyal payı', 'signal share')} ${formatNum(r.share_pos, 'pct1', lang)} (${formatNum(r.n_pos, 'int', lang)} / ${formatNum(r.n, 'int', lang)})`,
            ),
            hovertemplate: HOVER,
        };
    });

    const minDay = Math.min(...GROUPS.map((g) => traj[g][0]?.days_before ?? 0));
    const step = meta.label.horizon_days;
    const xTicks: number[] = [];
    for (let v = 0; v >= minDay; v -= step) xTicks.unshift(v);
    const yTicks = [0, 0.25, 0.5, 0.75, 1];

    const ends = GROUPS.map((g) => traj[g][traj[g].length - 1]).filter(Boolean);
    const layout = baseLayout(lang, {
        margin: { t: 10, r: 46, b: 36, l: 8 },
        xaxis: {
            range: [minDay - 1, 1],
            tickmode: 'array',
            tickvals: xTicks,
            ticktext: xTicks.map((v) => formatNum(v, 'int', lang)),
            title: axisTitle(L(lang, 'arızaya kalan gün', 'days before failure')),
            showgrid: false,
        },
        yaxis: {
            range: [0, 1.02],
            tickmode: 'array',
            tickvals: yTicks,
            ticktext: yTicks.map((v) => pctTick(v, lang)),
            title: axisTitle(L(lang, 'kritik sayaç > 0 olan disk payı', 'share of drives with a critical counter > 0')),
        },
        annotations: ends.map((r) => ({
            x: r.days_before,
            y: r.share_pos,
            xref: 'x',
            yref: 'y',
            text: `<b>${formatNum(r.share_pos, 'pct1', lang)}</b>`,
            showarrow: false,
            xanchor: 'left',
            xshift: 6,
            font: { size: 10.5, color: COLOR.text, family: THEME.fontMono },
        })),
    });
    return { data, layout };
}

export default function C2SmartSignal({ lang }: ChartProps) {
    const { meta, rows, error } = useChartData('smart_signal');
    const parts = useMemo(() => (rows ? split(rows) : null), [rows]);
    const fig = useMemo(() => (meta && parts ? buildFigure(parts, meta, lang) : null), [meta, parts, lang]);

    const legend =
        meta ? (
            <Legend
                items={GROUPS.map((g) => ({
                    key: g,
                    color: COLORS[g],
                    kind: 'line' as const,
                    label: labelOf(meta, 'grp', g, lang),
                }))}
            />
        ) : null;

    const note = (
        <p className="mt-2 px-1 text-[12px] leading-relaxed text-[#86857e]">
            {L(
                lang,
                'Arızalı grubun paydası güne göre değişir: her gün yalnızca o gün gözlenen arızalı diskler sayılır (günlük n tabloda). Kontrol diskleri model ve yaş bandına göre eşleştirildi.',
                'The failed group’s denominator changes by day: each day counts only the failed drives observed on that day (daily n in the table). Control drives are matched on model and age band.',
            )}
        </p>
    );

    let table = null;
    if (meta && parts) {
        const byDay = new Map(parts.traj.control.map((r) => [r.days_before, r]));
        const days = parts.traj.failed.filter((r) => byDay.has(r.days_before));
        table = (
            <DataDetails lang={lang}>
                <DataTable
                    label={L(lang, 'Günlere göre sinyal payı veri tablosu', 'Signal share by day data table')}
                    numeric={[true, true, true, true, true]}
                    head={[
                        L(lang, 'Gün', 'Day'),
                        L(lang, 'Arızalı n', 'Failed n'),
                        L(lang, 'Arızalı: sinyal payı', 'Failed: signal share'),
                        L(lang, 'Kontrol n', 'Control n'),
                        L(lang, 'Kontrol: sinyal payı', 'Control: signal share'),
                    ]}
                    rows={days.map((f) => {
                        const c = byDay.get(f.days_before)!;
                        return {
                            key: String(f.days_before),
                            cells: [
                                <Num key="d" value={f.days_before} fmt="int" lang={lang} src={tsrc(f, 'days_before')} />,
                                <Num key="fn" value={f.n} fmt="int" lang={lang} src={tsrc(f, 'n')} />,
                                <Num key="fs" value={f.share_pos} fmt="pct2" lang={lang} src={tsrc(f, 'share_pos')} />,
                                <Num key="cn" value={c.n} fmt="int" lang={lang} src={tsrc(c, 'n')} />,
                                <Num key="cs" value={c.share_pos} fmt="pct2" lang={lang} src={tsrc(c, 'share_pos')} />,
                            ],
                        };
                    })}
                />
                <DataTable
                    label={L(lang, 'Markaya göre sinyalsiz arızalar veri tablosu', 'Silent failures by brand data table')}
                    numeric={[false, true, true, true, true]}
                    head={[
                        L(lang, 'Marka', 'Brand'),
                        L(lang, 'Arıza satırı', 'Failure records'),
                        L(lang, 'Arıza gününde sinyal', 'Signal on failure day'),
                        L(lang, 'Herhangi bir günde sinyal', 'Signal on any day'),
                        L(lang, 'Sinyalsiz pay', 'Silent share'),
                    ]}
                    rows={parts.flags.map((r) => ({
                        key: r.brand_id,
                        cells: [
                            <JsonText key="b" src={`meta.labels.brand_id.${r.brand_id}`}>
                                {labelOf(meta, 'brand_id', r.brand_id, lang)}
                            </JsonText>,
                            <Num key="f" value={r.failures} fmt="int" lang={lang} src={fsrc(r, 'failures')} />,
                            <Num key="s" value={r.failures_with_signal} fmt="int" lang={lang} src={fsrc(r, 'failures_with_signal')} />,
                            <Num key="e" value={r.failures_with_signal_ever} fmt="int" lang={lang} src={fsrc(r, 'failures_with_signal_ever')} />,
                            <Num key="p" value={(r.failures - r.failures_with_signal_ever) / r.failures} fmt="pct1" lang={lang} src={fsrc(r, '#silent_share')} />,
                        ],
                    }))}
                />
            </DataDetails>
        );
    }

    return (
        <ChartFrame
            id="c2"
            lang={lang}
            ariaLabel={L(lang, 'Arızadan önceki günlerde kritik SMART sinyali: arızalı ve kontrol diskleri', 'Critical SMART signal in the days before failure: failed vs control drives')}
            title={L(lang, 'Kritik sayacı sıfırın üstünde olan disklerin payı', 'Share of drives with a critical counter above zero')}
            subtitle={L(lang, 'SMART 5/187/197/198, markalar toplanmış; arızalı diskler ve eşleştirilmiş kontrol', 'SMART 5/187/197/198, brands summed; failed drives vs matched control')}
            legend={legend}
            heightClass="h-[280px] sm:h-[320px]"
            error={error}
            ready={Boolean(fig)}
            plot={fig ? <PlotlyChart data={fig.data} layout={fig.layout} config={PLOT_CONFIG} guard={false} /> : null}
            note={note}
            table={table}
        />
    );
}
