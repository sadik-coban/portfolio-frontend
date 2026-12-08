'use client';

// C6 — Embargoed walk-forward: static vs retrained (backtest_folds.json).
// PR-AUC per fold with its drive-level bootstrap 95% CI as error bars. The two families are nudged
// apart on x so their bars never overlap; in Fold 1 they are the same model by definition.

import { useMemo } from 'react';
import PlotlyChart from '@/components/charts/PlotlyChart';
import { formatCell, formatNum } from '../format';
import { JsonText, Num } from '../Num';
import { labelOf, type BacktestFoldRow, type BacktestModelId, type ChartProps, type Lang, type MetaRow, type WindowId } from '../types';
import {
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
    niceTicks,
    PLOT_CONFIG,
    sel,
    THEME,
    useChartData,
    type Layout,
    type Trace,
} from './shared';

/** Same colours as the explorer: retrained green, static violet. */
const FAMILIES: { id: BacktestModelId; color: string; dx: number }[] = [
    { id: 'r2_static', color: COLOR.violet, dx: -0.08 },
    { id: 'r2_retrained', color: COLOR.green, dx: 0.08 },
];

const src = (r: BacktestFoldRow, field: keyof BacktestFoldRow) => `${sel('backtest_folds', { model_id: r.model_id, fold: r.fold })}.${field}`;
const foldWindow = (fold: number) => `fold${fold}` as WindowId;

function signed(v: number, lang: Lang): string {
    return `${v > 0 ? '+' : ''}${formatNum(v, 'dec4', lang)}`;
}

function buildFigure(rows: BacktestFoldRow[], meta: MetaRow, lang: Lang): { data: Trace[]; layout: Layout } {
    const ci = L(lang, '%95 GA', '95% CI');
    const data: Trace[] = FAMILIES.map(({ id, color, dx }) => {
        const pts = rows.filter((r) => r.model_id === id).sort((a, b) => a.fold - b.fold);
        const name = labelOf(meta, 'model_id', id, lang);
        return {
            type: 'scatter',
            mode: 'lines+markers',
            x: pts.map((r) => r.fold + dx),
            y: pts.map((r) => r.pr_auc),
            line: { color, width: 1.8 },
            marker: { color, size: 8, line: { color: THEME.surface, width: 1.3 } },
            error_y: {
                type: 'data',
                symmetric: false,
                array: pts.map((r) => r.pr_auc_ci_hi - r.pr_auc),
                arrayminus: pts.map((r) => r.pr_auc - r.pr_auc_ci_lo),
                color,
                thickness: 1.4,
                width: 4,
            },
            customdata: pts.map(
                (r) =>
                    `<b>${name}</b> · ${labelOf(meta, 'window', foldWindow(r.fold), lang)}<br>` +
                    `PR-AUC ${formatNum(r.pr_auc, 'dec4', lang)} (${ci} ${formatNum(r.pr_auc_ci_lo, 'dec4', lang)} – ${formatNum(r.pr_auc_ci_hi, 'dec4', lang)})` +
                    (r.delta_pr_auc_vs_static !== null && r.delta_ci_lo !== null && r.delta_ci_hi !== null
                        ? `<br>${L(lang, 'statiğe göre fark', 'vs static')} ${signed(r.delta_pr_auc_vs_static, lang)} (${ci} ${signed(r.delta_ci_lo, lang)} – ${signed(r.delta_ci_hi, lang)})`
                        : '') +
                    `<br>${L(lang, 'Test', 'Test')} ${formatNum(r.test_start, 'date', lang)} – ${formatNum(r.test_end, 'date', lang)}`,
            ),
            hovertemplate: HOVER,
        };
    });

    const folds = Array.from(new Set(rows.map((r) => r.fold))).sort((a, b) => a - b);
    const start = new Map(rows.map((r) => [r.fold, r.test_start]));
    const yMax = Math.max(...rows.map((r) => r.pr_auc_ci_hi)) * 1.12;
    const yTicks = niceTicks(0, yMax, 5).filter((v) => v <= yMax);
    const layout = baseLayout(lang, {
        margin: { t: 10, r: 10, b: 44, l: 8 },
        xaxis: {
            range: [folds[0] - 0.45, folds[folds.length - 1] + 0.45],
            tickmode: 'array',
            tickvals: folds,
            ticktext: folds.map((f) => {
                const [mName, year] = formatNum(start.get(f) ?? '', 'month', lang).split(' ');
                return `${labelOf(meta, 'window', foldWindow(f), lang)}<br><span style="font-size:9px">${mName.slice(0, 3)} ${year}</span>`;
            }),
            showgrid: false,
        },
        yaxis: {
            range: [0, yMax],
            tickmode: 'array',
            tickvals: yTicks,
            ticktext: yTicks.map((v) => fmtMin(v, lang)),
            title: axisTitle(L(lang, 'PR-AUC (popülasyon)', 'PR-AUC (population)')),
        },
    });
    return { data, layout };
}

export default function C6BacktestFolds({ lang }: ChartProps) {
    const { meta, rows, error } = useChartData('backtest_folds');
    const fig = useMemo(() => (meta && rows ? buildFigure(rows, meta, lang) : null), [meta, rows, lang]);

    const legend =
        meta ? (
            <Legend
                items={FAMILIES.map(({ id, color }) => ({
                    key: id,
                    color,
                    kind: 'errorbar' as const,
                    label: (
                        <JsonText src={`meta.labels.model_id.${id}`}>
                            {labelOf(meta, 'model_id', id, lang)}
                        </JsonText>
                    ),
                }))}
            />
        ) : null;

    let table = null;
    if (meta && rows) {
        const st = new Map(rows.filter((r) => r.model_id === 'r2_static').map((r) => [r.fold, r]));
        const re = rows.filter((r) => r.model_id === 'r2_retrained').sort((a, b) => a.fold - b.fold);
        const withCi = (r: BacktestFoldRow) => (
            <>
                <Num value={r.pr_auc} fmt="dec4" lang={lang} src={src(r, 'pr_auc')} /> (<Num value={r.pr_auc_ci_lo} fmt="dec4" lang={lang} src={src(r, 'pr_auc_ci_lo')} /> –{' '}
                <Num value={r.pr_auc_ci_hi} fmt="dec4" lang={lang} src={src(r, 'pr_auc_ci_hi')} />)
            </>
        );
        table = (
            <DataDetails lang={lang}>
                <DataTable
                    label={L(lang, 'Walk-forward fold veri tablosu', 'Walk-forward folds data table')}
                    numeric={[false, true, true, true, true]}
                    head={[
                        'Fold',
                        L(lang, 'Statik PR-AUC (%95 GA)', 'Static PR-AUC (95% CI)'),
                        L(lang, 'Yeniden eğitilen PR-AUC (%95 GA)', 'Retrained PR-AUC (95% CI)'),
                        L(lang, 'Fark (%95 GA)', 'Difference (95% CI)'),
                        L(lang, 'İzotonik tahmin/gözlenen (yeniden eğitilen)', 'Isotonic predicted/observed (retrained)'),
                    ]}
                    rows={re.map((r) => {
                        const s = st.get(r.fold);
                        return {
                            key: String(r.fold),
                            cells: [
                                <JsonText key="f" src={`meta.labels.window.${foldWindow(r.fold)}`}>
                                    {labelOf(meta, 'window', foldWindow(r.fold), lang)}
                                </JsonText>,
                                s ? <span key="s">{withCi(s)}</span> : <span key="s">{formatCell(null, 'dec4', lang)}</span>,
                                <span key="r">{withCi(r)}</span>,
                                <span key="d">
                                    <Num value={r.delta_pr_auc_vs_static} fmt="dec4" lang={lang} src={src(r, 'delta_pr_auc_vs_static')} /> (
                                    <Num value={r.delta_ci_lo} fmt="dec4" lang={lang} src={src(r, 'delta_ci_lo')} /> –{' '}
                                    <Num value={r.delta_ci_hi} fmt="dec4" lang={lang} src={src(r, 'delta_ci_hi')} />)
                                </span>,
                                <Num key="iso" value={r.pred_obs_iso} fmt="dec2" lang={lang} src={src(r, 'pred_obs_iso')} />,
                            ],
                        };
                    })}
                />
            </DataDetails>
        );
    }

    return (
        <ChartFrame
            id="c6"
            lang={lang}
            ariaLabel={L(lang, 'Fold başına PR-AUC ve %95 güven aralığı: statik ve yeniden eğitilen model', 'PR-AUC per fold with 95% CI: static vs retrained model')}
            title={L(lang, 'Walk-forward PR-AUC, fold başına', 'Walk-forward PR-AUC by fold')}
            subtitle={L(
                lang,
                'Hata çubukları: disk düzeyinde bootstrap %95 GA · alt satır: test penceresinin ilk ayı',
                'Error bars: drive-level bootstrap 95% CI · second line: first month of the test window',
            )}
            legend={legend}
            heightClass="h-[300px] sm:h-[330px]"
            error={error}
            ready={Boolean(fig)}
            plot={fig ? <PlotlyChart data={fig.data} layout={fig.layout} config={PLOT_CONFIG} guard={false} /> : null}
            table={table}
        />
    );
}
