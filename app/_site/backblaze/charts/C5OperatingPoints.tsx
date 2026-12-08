'use client';

// C5 — What happens as the budget grows (model_eval.json, section = operating_points).
// Fold 5 test window, a single window with one pooled threshold and weighted rows: a different
// definition from the explorer's replay, so this chart never shows replay numbers and vice versa.
// Precision is per alarm-day and recall per drive, so they get two panels with their own axis
// titles on a shared log-x of approximate alarms per day. R1 / R2 are lines; the R0 rules have a
// single operating point each.

import { useMemo } from 'react';
import PlotlyChart from '@/components/charts/PlotlyChart';
import { formatNum } from '../format';
import { JsonText, Num } from '../Num';
import { labelOf, type ChartProps, type EvalModelId, type Lang, type MetaRow, type ModelEvalRow, type OperatingPointRow } from '../types';
import {
    axis,
    axisTitle,
    baseLayout,
    ChartFrame,
    COLOR,
    DataDetails,
    DataTable,
    fmtMin,
    HOVER,
    L,
    Legend,
    logTicks,
    niceTicks,
    pctTick,
    PLOT_CONFIG,
    sel,
    THEME,
    useChartData,
    type Layout,
    type Trace,
} from './shared';

/** Same entity colours as C3. */
const STYLE: Record<EvalModelId, { color: string; symbol: string; line: boolean }> = {
    r2_lgbm: { color: COLOR.green, symbol: 'circle', line: true },
    r1_logreg: { color: COLOR.violet, symbol: 'circle', line: true },
    r0_level: { color: COLOR.amber, symbol: 'diamond', line: false },
    r0_trend: { color: COLOR.amber, symbol: 'square', line: false },
};
const ORDER: EvalModelId[] = ['r2_lgbm', 'r1_logreg', 'r0_level', 'r0_trend'];

const src = (r: OperatingPointRow, field: keyof OperatingPointRow) =>
    `${sel('model_eval', { section: 'operating_points', model_id: r.model_id, op_id: r.op_id })}.${field}`;

const TOP: [number, number] = [0.58, 1];
const BOTTOM: [number, number] = [0, 0.42];

function buildFigure(rows: OperatingPointRow[], meta: MetaRow, lang: Lang): { data: Trace[]; layout: Layout } {
    const hover = (r: OperatingPointRow) =>
        `<b>${labelOf(meta, 'model_id', r.model_id, lang)}</b><br>${labelOf(meta, 'op_id', r.op_id, lang)}<br>` +
        `~${formatNum(r.approx_alarms_per_day, 'int', lang)} ${L(lang, 'alarm/gün', 'alarms/day')}<br>` +
        `${L(lang, 'Kesinlik (alarm günü)', 'Precision (alarm-day)')} ${formatNum(r.precision_pct, 'pp2', lang)}<br>` +
        `${L(lang, 'Disk recall', 'Disk recall')} ${formatNum(r.disk_recall_pct, 'pp2', lang)}<br>` +
        `${L(lang, 'Medyan öncülük', 'Median lead')} ${formatNum(r.median_lead_days, 'int', lang)} ${L(lang, 'gün', 'days')}`;

    const data: Trace[] = [];
    for (const [field, xa, ya] of [
        ['precision_pct', 'x', 'y'],
        ['disk_recall_pct', 'x2', 'y2'],
    ] as const) {
        for (const id of ORDER) {
            const pts = rows.filter((r) => r.model_id === id).sort((a, b) => a.approx_alarms_per_day - b.approx_alarms_per_day);
            if (!pts.length) continue;
            const st = STYLE[id];
            data.push({
                type: 'scatter',
                mode: st.line ? 'lines+markers' : 'markers',
                xaxis: xa,
                yaxis: ya,
                x: pts.map((r) => r.approx_alarms_per_day),
                y: pts.map((r) => r[field]),
                line: { color: st.color, width: 2 },
                marker: { color: st.color, symbol: st.symbol, size: st.line ? 7 : 12, line: { color: THEME.surface, width: 1.3 } },
                customdata: pts.map(hover),
                hovertemplate: HOVER,
            });
        }
    }

    const xs = rows.map((r) => r.approx_alarms_per_day);
    const lo = Math.min(...xs) * 0.6;
    const hi = Math.max(...xs) * 1.7;
    const xTicks = logTicks(lo, hi, [1]);
    const xRange = [Math.log10(lo), Math.log10(hi)];
    const pMax = Math.max(...rows.map((r) => r.precision_pct)) * 1.15;
    const rMax = Math.min(100, Math.max(...rows.map((r) => r.disk_recall_pct)) * 1.12);
    const pTicks = niceTicks(0, pMax, 4).filter((v) => v <= pMax);
    const rTicks = niceTicks(0, rMax, 5).filter((v) => v <= rMax);
    const xAxis = (anchor: string, labels: boolean): Layout =>
        axis({
            type: 'log',
            anchor,
            range: xRange,
            tickmode: 'array',
            tickvals: xTicks,
            ticktext: xTicks.map((v) => fmtMin(v, lang)),
            showticklabels: labels,
            ...(labels ? { title: axisTitle(L(lang, 'yaklaşık alarm / gün (log ölçek)', 'approx. alarms per day (log scale)')) } : {}),
        });
    const yAxis = (domain: [number, number], anchor: string, ticks: number[], max: number, title: string): Layout =>
        axis({
            domain,
            anchor,
            range: [0, max],
            tickmode: 'array',
            tickvals: ticks,
            ticktext: ticks.map((v) => pctTick(v / 100, lang)),
            title: axisTitle(title),
        });
    const panelTitle = (y: number, text: string) => ({
        x: 0.5,
        y,
        xref: 'paper',
        yref: 'paper',
        text: `<b>${text}</b>`,
        showarrow: false,
        xanchor: 'center',
        yanchor: 'bottom',
        yshift: 2,
        font: { size: 11, color: COLOR.text, family: THEME.fontSans },
    });

    const r0 = rows.find((r) => r.model_id === 'r0_level');
    const layout = baseLayout(lang, {
        margin: { t: 20, r: 14, b: 40, l: 8 },
        xaxis: xAxis('y', false),
        yaxis: yAxis(TOP, 'x', pTicks, pMax, L(lang, 'alarm günü', 'alarm-days')),
        xaxis2: xAxis('y2', true),
        yaxis2: yAxis(BOTTOM, 'x2', rTicks, rMax, L(lang, 'disk', 'drives')),
        annotations: [
            panelTitle(TOP[1], L(lang, 'Kesinlik (alarm günü bazında)', 'Precision (per alarm-day)')),
            panelTitle(BOTTOM[1], L(lang, 'Disk recall (disk bazında)', 'Disk recall (per drive)')),
            ...(r0
                ? [
                      {
                          x: Math.log10(r0.approx_alarms_per_day),
                          y: r0.disk_recall_pct,
                          xref: 'x2',
                          yref: 'y2',
                          text: `${labelOf(meta, 'model_id', 'r0_level', lang)}<br><b>${formatNum(r0.disk_recall_pct, 'pp2', lang)}</b> · ~${formatNum(r0.approx_alarms_per_day, 'int', lang)} ${L(lang, 'alarm/gün', 'alarms/day')}`,
                          showarrow: true,
                          arrowhead: 0,
                          arrowwidth: 1,
                          arrowcolor: COLOR.muted,
                          axref: 'x2',
                          ayref: 'y2',
                          ax: Math.log10(r0.approx_alarms_per_day),
                          ay: r0.disk_recall_pct * 0.28,
                          xanchor: 'right',
                          yanchor: 'middle',
                          align: 'right',
                          font: { size: 10, color: COLOR.text, family: THEME.fontSans },
                          bgcolor: THEME.surface,
                      },
                  ]
                : []),
        ],
    });
    return { data, layout };
}

export default function C5OperatingPoints({ lang }: ChartProps) {
    const { meta, rows: all, error } = useChartData('model_eval');
    const rows = useMemo(() => (all ? all.filter((r: ModelEvalRow): r is OperatingPointRow => r.section === 'operating_points') : null), [all]);
    const fig = useMemo(() => (meta && rows ? buildFigure(rows, meta, lang) : null), [meta, rows, lang]);

    const legend =
        meta ? (
            <Legend
                items={ORDER.map((id) => ({
                    key: id,
                    color: STYLE[id].color,
                    kind: STYLE[id].line ? ('line' as const) : id === 'r0_level' ? ('diamond' as const) : ('square' as const),
                    label: (
                        <JsonText src={`meta.labels.model_id.${id}`}>
                            {labelOf(meta, 'model_id', id, lang)}
                        </JsonText>
                    ),
                }))}
            />
        ) : null;

    const table =
        meta && rows ? (
            <DataDetails lang={lang}>
                <DataTable
                    label={L(lang, 'Çalışma noktaları veri tablosu (tek pencere)', 'Operating points data table (single window)')}
                    numeric={[false, false, true, true, true, true]}
                    head={[
                        'Model',
                        L(lang, 'Çalışma noktası', 'Operating point'),
                        L(lang, 'Alarm/gün (yaklaşık)', 'Alarms/day (approx.)'),
                        L(lang, 'Kesinlik (alarm günü)', 'Precision (alarm-day)'),
                        L(lang, 'Disk recall', 'Disk recall'),
                        L(lang, 'Medyan öncülük (gün)', 'Median lead (days)'),
                    ]}
                    rows={rows.map((r) => ({
                        key: `${r.model_id}-${r.op_id}`,
                        cells: [
                            <JsonText key="m" src={`meta.labels.model_id.${r.model_id}`}>
                                {labelOf(meta, 'model_id', r.model_id, lang)}
                            </JsonText>,
                            <JsonText key="op" src={`meta.labels.op_id.${r.op_id}`}>
                                {labelOf(meta, 'op_id', r.op_id, lang)}
                            </JsonText>,
                            <Num key="a" value={r.approx_alarms_per_day} fmt="int" lang={lang} src={src(r, 'approx_alarms_per_day')} />,
                            <Num key="p" value={r.precision_pct} fmt="pp3" lang={lang} src={src(r, 'precision_pct')} />,
                            <Num key="r" value={r.disk_recall_pct} fmt="pp2" lang={lang} src={src(r, 'disk_recall_pct')} />,
                            <Num key="l" value={r.median_lead_days} fmt="int" lang={lang} src={src(r, 'median_lead_days')} />,
                        ],
                    }))}
                />
            </DataDetails>
        ) : null;

    return (
        <ChartFrame
            id="c5"
            lang={lang}
            ariaLabel={L(
                lang,
                'Tek pencere çalışma noktaları: alarm bütçesine göre kesinlik ve disk recall, log ölçek',
                'Single-window operating points: precision and disk recall by alarm budget, log scale',
            )}
            title={L(lang, 'Bütçe büyüdükçe: kesinlik düşer, recall artar', 'As the budget grows: precision falls, recall rises')}
            subtitle={
                <>
                    {'Fold '}
                    {meta ? <Num value={meta.split.showcase.fold} fmt="int" lang={lang} src="meta.split.showcase.fold" /> : null}
                    {L(
                        lang,
                        ', tek pencere · tek havuzlanmış eşik, ağırlıklı satırlar · aşağıdaki kaşifle aynı tanım değil',
                        ', single window · one pooled threshold, weighted rows · not the explorer’s definition',
                    )}
                </>
            }
            legend={legend}
            heightClass="h-[420px] sm:h-[440px]"
            error={error}
            ready={Boolean(fig)}
            plot={fig ? <PlotlyChart data={fig.data} layout={fig.layout} config={PLOT_CONFIG} guard={false} /> : null}
            table={table}
        />
    );
}
