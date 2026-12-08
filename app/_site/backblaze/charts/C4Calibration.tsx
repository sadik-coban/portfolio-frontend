'use client';

// C4 — Subsampling inflates probabilities (model_eval.json, section = calibration, Fold 5 test).
// Log-x horizontal bars of mean predicted / observed rate for the three variants. Each bar grows
// out of the x = 1 reference (predicted = observed), so its length is the calibration error on
// the log scale: the raw subsampled output far to the right, the corrected variants just left.

import { useMemo } from 'react';
import PlotlyChart from '@/components/charts/PlotlyChart';
import { formatNum, TIMES } from '../format';
import { JsonText, Num } from '../Num';
import { labelOf, type CalibrationRow, type ChartProps, type Lang, type MetaRow, type ModelEvalRow, type VariantId } from '../types';
import {
    baseLayout,
    ChartFrame,
    COLOR,
    DataDetails,
    DataTable,
    fmtMin,
    HOVER,
    L,
    logTicks,
    PLOT_CONFIG,
    sel,
    THEME,
    useChartData,
    type Layout,
    type Trace,
} from './shared';

const COLORS: Record<VariantId, string> = {
    raw_sampled: COLOR.amber,
    prior_corrected: COLOR.green,
    prior_isotonic: COLOR.violet,
};

const src = (r: CalibrationRow, field: keyof CalibrationRow) => `${sel('model_eval', { section: 'calibration', variant_id: r.variant_id })}.${field}`;

function buildFigure(rows: CalibrationRow[], meta: MetaRow, lang: Lang): { data: Trace[]; layout: Layout } {
    const v = rows.map((r) => r.pred_obs_ratio);
    const lo = Math.min(1, ...v) * 0.45;
    const hi = Math.max(1, ...v) * 2.4;
    const ticks = logTicks(lo, hi, [1, 2, 5]);
    const names = rows.map((r) => labelOf(meta, 'variant_id', r.variant_id, lang));
    const y = rows.map((_, i) => i);

    const bars: Trace = {
        type: 'bar',
        orientation: 'h',
        y,
        base: rows.map(() => 1),
        x: v.map((x) => x - 1),
        width: 0.38,
        marker: { color: rows.map((r) => COLORS[r.variant_id]), line: { width: 0 } },
        customdata: rows.map(
            (r, i) =>
                `<b>${names[i]}</b><br>${L(lang, 'Tahmin / gözlenen', 'Predicted / observed')} ${formatNum(r.pred_obs_ratio, 'x3', lang)}<br>` +
                `${L(lang, 'Ortalama tahmin', 'Mean prediction')} ${formatNum(r.mean_pred_pct, 'pp3', lang)} · ${L(lang, 'gözlenen', 'observed')} ${formatNum(r.observed_rate_pct, 'pp3', lang)}`,
        ),
        hovertemplate: HOVER,
    };

    const annotations = [
        ...rows.map((r, i) => ({
            x: 0,
            y: i - 0.25,
            xref: 'paper',
            yref: 'y',
            text: names[i],
            showarrow: false,
            xanchor: 'left',
            yanchor: 'bottom',
            bgcolor: THEME.surface,
            borderpad: 1,
            font: { size: 11, color: COLOR.text, family: THEME.fontSans },
        })),
        ...rows.map((r) => {
            const right = r.pred_obs_ratio >= 1;
            return {
                x: Math.log10(r.pred_obs_ratio),
                y: rows.indexOf(r),
                xref: 'x',
                yref: 'y',
                text: `<b>${formatNum(r.pred_obs_ratio, 'x3', lang)}</b>`,
                showarrow: false,
                xanchor: right ? 'left' : 'right',
                xshift: right ? 4 : -4,
                font: { size: 11, color: COLOR.text, family: THEME.fontMono },
            };
        }),
        {
            x: 0,
            y: 1,
            xref: 'x',
            yref: 'paper',
            text: L(lang, 'tahmin = gözlenen', 'predicted = observed'),
            showarrow: false,
            xanchor: 'left',
            yanchor: 'bottom',
            xshift: 3,
            font: { size: 10, color: COLOR.muted, family: THEME.fontSans },
        },
    ];

    const layout = baseLayout(lang, {
        margin: { t: 20, r: 14, b: 26, l: 8 },
        bargap: 0.5,
        xaxis: {
            type: 'log',
            range: [Math.log10(lo), Math.log10(hi)],
            tickmode: 'array',
            tickvals: ticks,
            ticktext: ticks.map((t) => `${fmtMin(t, lang)}${TIMES}`),
        },
        yaxis: { range: [rows.length - 0.45, -0.75], showgrid: false, showticklabels: false },
        shapes: [{ type: 'line', xref: 'x', yref: 'paper', x0: 1, x1: 1, y0: 0, y1: 1, line: { color: COLOR.text, width: 1.2 } }],
        annotations,
    });
    return { data: [bars], layout };
}

export default function C4Calibration({ lang }: ChartProps) {
    const { meta, rows: all, error } = useChartData('model_eval');
    const rows = useMemo(() => (all ? all.filter((r: ModelEvalRow): r is CalibrationRow => r.section === 'calibration') : null), [all]);
    const fig = useMemo(() => (meta && rows ? buildFigure(rows, meta, lang) : null), [meta, rows, lang]);

    const table =
        meta && rows ? (
            <DataDetails lang={lang}>
                <DataTable
                    label={L(lang, 'Kalibrasyon veri tablosu', 'Calibration data table')}
                    numeric={[false, true, true, true]}
                    head={[L(lang, 'Varyant', 'Variant'), 'Brier', L(lang, 'ECE (log kutular)', 'ECE (log bins)'), L(lang, 'Tahmin / gözlenen', 'Predicted / observed')]}
                    rows={rows.map((r) => ({
                        key: r.variant_id,
                        cells: [
                            <JsonText key="v" src={`meta.labels.variant_id.${r.variant_id}`}>
                                {labelOf(meta, 'variant_id', r.variant_id, lang)}
                            </JsonText>,
                            <Num key="b" value={r.brier} fmt="dec6" lang={lang} src={src(r, 'brier')} />,
                            <Num key="e" value={r.ece_log} fmt="dec6" lang={lang} src={src(r, 'ece_log')} />,
                            <Num key="po" value={r.pred_obs_ratio} fmt="dec3" lang={lang} src={src(r, 'pred_obs_ratio')} />,
                        ],
                    }))}
                />
            </DataDetails>
        ) : null;

    return (
        <ChartFrame
            id="c4"
            lang={lang}
            ariaLabel={L(lang, 'Üç kalibrasyon varyantının tahmin / gözlenen oranı, log ölçek', 'Predicted / observed ratio of three calibration variants, log scale')}
            title={L(lang, 'Ortalama tahmin, gözlenen oranın kaç katı?', 'Mean prediction as a multiple of the observed rate')}
            subtitle={
                <>
                    {'Fold '}
                    {meta ? <Num value={meta.split.showcase.fold} fmt="int" lang={lang} src="meta.split.showcase.fold" /> : null}
                    {L(lang, ' testi · log ölçek · çubuklar tahmin = gözlenen çizgisinden başlar', ' test window · log scale · bars start at the predicted = observed line')}
                </>
            }
            heightClass="h-[250px] sm:h-[260px]"
            error={error}
            ready={Boolean(fig)}
            plot={fig ? <PlotlyChart data={fig.data} layout={fig.layout} config={PLOT_CONFIG} guard={false} /> : null}
            table={table}
        />
    );
}
