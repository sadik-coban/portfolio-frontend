'use client';

// C3 — ROC-AUC flatters, PR-AUC tells the truth (model_eval.json, section = ranking, Fold 5 test).
// Two stacked dot panels on the same four model rows, each axis starting at zero: on ROC-AUC the
// rule and LightGBM sit close together; on PR-AUC the gap is several-fold. Reference lines: the
// random ranker (ROC-AUC one half) and the base rate (what a random ranking scores on PR-AUC).

import { useMemo } from 'react';
import PlotlyChart from '@/components/charts/PlotlyChart';
import { formatNum, TIMES } from '../format';
import { JsonText, Num } from '../Num';
import { labelOf, type ChartProps, type EvalModelId, type Lang, type MetaRow, type ModelEvalRow, type RankingRow } from '../types';
import {
    axis,
    baseLayout,
    ChartFrame,
    COLOR,
    DataDetails,
    DataTable,
    fmtMin,
    HOVER,
    L,
    Legend,
    niceTicks,
    PLOT_CONFIG,
    sel,
    THEME,
    useChartData,
    type Layout,
    type Trace,
} from './shared';

/** Entity colours shared with C5: R2 green, R1 violet, R0 rules amber (told apart by symbol). */
const STYLE: Record<EvalModelId, { color: string; symbol: string }> = {
    r0_level: { color: COLOR.amber, symbol: 'diamond' },
    r0_trend: { color: COLOR.amber, symbol: 'square' },
    r1_logreg: { color: COLOR.violet, symbol: 'circle' },
    r2_lgbm: { color: COLOR.green, symbol: 'circle' },
};

const src = (r: RankingRow, field: keyof RankingRow) => `${sel('model_eval', { section: 'ranking', model_id: r.model_id })}.${field}`;

const TOP: [number, number] = [0.6, 1];
const BOTTOM: [number, number] = [0, 0.38];

function buildFigure(rows: RankingRow[], meta: MetaRow, lang: Lang): { data: Trace[]; layout: Layout } {
    const idx = rows.map((_, i) => i);
    const names = rows.map((r) => labelOf(meta, 'model_id', r.model_id, lang));
    const baseRate = meta.split.showcase_test.base_rate;
    const prMax = Math.max(...rows.map((r) => r.pr_auc_pop)) * 1.3;
    const prTicks = niceTicks(0, prMax, 4).filter((v) => v <= prMax);
    const rocTicks = niceTicks(0, 1, 5);

    const dots = (field: 'roc_auc' | 'pr_auc_pop', xa: string, ya: string, pos: string): Trace => ({
        type: 'scatter',
        mode: 'markers+text',
        xaxis: xa,
        yaxis: ya,
        x: rows.map((r) => r[field]),
        y: idx,
        text: rows.map((r) => formatNum(r[field], 'dec4', lang)),
        textposition: pos,
        textfont: { size: 10.5, color: COLOR.text, family: THEME.fontMono },
        cliponaxis: false,
        marker: {
            size: 12,
            color: rows.map((r) => STYLE[r.model_id].color),
            symbol: rows.map((r) => STYLE[r.model_id].symbol),
            line: { color: THEME.surface, width: 1.5 },
        },
        customdata: rows.map((r, i) =>
            field === 'roc_auc'
                ? `<b>${names[i]}</b><br>ROC-AUC ${formatNum(r.roc_auc, 'dec4', lang)}`
                : `<b>${names[i]}</b><br>PR-AUC ${formatNum(r.pr_auc_pop, 'dec4', lang)}<br>` +
                  (lang === 'tr'
                      ? `taban oranın ${formatNum(r.pr_auc_over_base, 'dec1', lang)} katı`
                      : `${formatNum(r.pr_auc_over_base, 'dec1', lang)}${TIMES} the base rate`),
        ),
        hovertemplate: HOVER,
    });

    // Lollipop stems from zero, drawn under the dots.
    const stems = (field: 'roc_auc' | 'pr_auc_pop', xr: string, yr: string) =>
        rows.map((r, i) => ({
            type: 'line',
            xref: xr,
            yref: yr,
            x0: 0,
            x1: r[field],
            y0: i,
            y1: i,
            line: { color: COLOR.axis, width: 2 },
            layer: 'below',
        }));
    const refLine = (x: number, xr: string, yr: string) => ({
        type: 'line',
        xref: xr,
        yref: yr,
        x0: x,
        x1: x,
        y0: -0.6,
        y1: rows.length - 0.4,
        line: { color: COLOR.muted, width: 1, dash: 'dot' },
        layer: 'above',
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
        yshift: 4,
        font: { size: 11, color: COLOR.text, family: THEME.fontSans },
    });
    const yAxis = (domain: [number, number], anchor: string): Layout =>
        axis({
            domain,
            anchor,
            range: [rows.length - 0.5, -0.6],
            tickmode: 'array',
            tickvals: idx,
            ticktext: names,
            showgrid: false,
            tickfont: { size: 11, color: COLOR.text, family: THEME.fontSans },
        });

    const layout = baseLayout(lang, {
        margin: { t: 22, r: 44, b: 26, l: 8 },
        xaxis: { anchor: 'y', range: [0, 1], tickmode: 'array', tickvals: rocTicks, ticktext: rocTicks.map((v) => fmtMin(v, lang)) },
        yaxis: yAxis(TOP, 'x'),
        xaxis2: axis({ anchor: 'y2', range: [0, prMax], tickmode: 'array', tickvals: prTicks, ticktext: prTicks.map((v) => fmtMin(v, lang)) }),
        yaxis2: yAxis(BOTTOM, 'x2'),
        shapes: [...stems('roc_auc', 'x', 'y'), ...stems('pr_auc_pop', 'x2', 'y2'), refLine(0.5, 'x', 'y'), refLine(baseRate, 'x2', 'y2')],
        annotations: [
            panelTitle(TOP[1], 'ROC-AUC'),
            panelTitle(BOTTOM[1], L(lang, 'PR-AUC (popülasyon)', 'PR-AUC (population)')),
        ],
    });

    return { data: [dots('roc_auc', 'x', 'y', 'middle left'), dots('pr_auc_pop', 'x2', 'y2', 'middle right')], layout };
}

export default function C3Ranking({ lang }: ChartProps) {
    const { meta, rows: all, error } = useChartData('model_eval');
    const rows = useMemo(() => (all ? all.filter((r: ModelEvalRow): r is RankingRow => r.section === 'ranking') : null), [all]);
    const fig = useMemo(() => (meta && rows ? buildFigure(rows, meta, lang) : null), [meta, rows, lang]);
    const fold = meta ? <Num value={meta.split.showcase.fold} fmt="int" lang={lang} src="meta.split.showcase.fold" /> : null;

    const table =
        meta && rows ? (
            <DataDetails lang={lang}>
                <DataTable
                    label={L(lang, 'Sıralama metrikleri veri tablosu', 'Ranking metrics data table')}
                    numeric={[false, true, true, true]}
                    head={['Model', L(lang, 'PR-AUC (popülasyon)', 'PR-AUC (population)'), L(lang, 'PR-AUC / taban oran', 'PR-AUC / base rate'), 'ROC-AUC']}
                    rows={rows.map((r) => ({
                        key: r.model_id,
                        cells: [
                            <JsonText key="m" src={`meta.labels.model_id.${r.model_id}`}>
                                {labelOf(meta, 'model_id', r.model_id, lang)}
                            </JsonText>,
                            <Num key="pr" value={r.pr_auc_pop} fmt="dec4" lang={lang} src={src(r, 'pr_auc_pop')} />,
                            <Num key="pb" value={r.pr_auc_over_base} fmt="dec1" lang={lang} src={src(r, 'pr_auc_over_base')} />,
                            <Num key="roc" value={r.roc_auc} fmt="dec4" lang={lang} src={src(r, 'roc_auc')} />,
                        ],
                    }))}
                />
            </DataDetails>
        ) : null;

    return (
        <ChartFrame
            id="c3"
            lang={lang}
            ariaLabel={L(lang, 'Dört modelin ROC-AUC ve PR-AUC değerleri, iki panel', 'ROC-AUC and PR-AUC of four models, two panels')}
            title={L(lang, 'Aynı dört model, iki metrik', 'The same four models, two metrics')}
            subtitle={
                <>
                    {L(lang, 'Fold ', 'Fold ')}
                    {fold}
                    {L(lang, ' testi, popülasyon ağırlıklı; iki eksen de sıfırdan başlar', ' test window, population-weighted; both axes start at zero')}
                </>
            }
            legend={
                meta ? (
                    <Legend
                        items={[
                            {
                                key: 'random',
                                color: COLOR.muted,
                                kind: 'dash',
                                label: (
                                    <>
                                        {L(lang, 'noktalı çizgi: rastgele bir sıralamanın skoru (PR-AUC’de taban oran, ', 'dotted line: what a random ranking scores (on PR-AUC, the base rate, ')}
                                        <Num value={meta.split.showcase_test.base_rate} fmt="pct3" lang={lang} src="meta.split.showcase_test.base_rate" />)
                                    </>
                                ),
                            },
                        ]}
                    />
                ) : null
            }
            heightClass="h-[360px] sm:h-[380px]"
            error={error}
            ready={Boolean(fig)}
            plot={fig ? <PlotlyChart data={fig.data} layout={fig.layout} config={PLOT_CONFIG} guard={false} /> : null}
            table={table}
        />
    );
}
