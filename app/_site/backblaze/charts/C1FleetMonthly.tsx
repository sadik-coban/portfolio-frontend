'use client';

// C1 — The base rate is not stationary (fleet_monthly.json).
// Monthly AFR with its Poisson 95% band (tonexty). Months whose mix-adjusted O/E interval excludes
// 1 get a triangle (up = more failures than expected, down = fewer); the two months listed in
// meta.derived.oe_extreme_months are annotated; the label-pending month is drawn open and dotted.

import { useMemo } from 'react';
import PlotlyChart from '@/components/charts/PlotlyChart';
import { formatNum } from '../format';
import { JsonText, Num } from '../Num';
import { labelOf, type ChartProps, type FleetMonthlyRow, type Lang, type MetaRow } from '../types';
import {
    alpha,
    axisTitle,
    baseLayout,
    ChartFrame,
    COLOR,
    DataDetails,
    DataTable,
    HOVER,
    L,
    Legend,
    niceTicks,
    pctTick,
    PLOT_CONFIG,
    sel,
    THEME,
    useChartData,
    type Layout,
    type Trace,
} from './shared';

const src = (r: FleetMonthlyRow, field: keyof FleetMonthlyRow) => `${sel('fleet_monthly', { month: r.month })}.${field}`;

/** "Aralık 2025" → "Ara<br>2025" (tick label inside the SVG). */
function tickMonth(m: string, lang: Lang): string {
    const [name, year] = formatNum(m, 'month', lang).split(' ');
    return `${name.slice(0, 3)}<br>${year}`;
}

const excess = (r: FleetMonthlyRow) => r.failure_oe_lo > 1;
const deficit = (r: FleetMonthlyRow) => r.failure_oe_hi < 1;

function buildFigure(rows: FleetMonthlyRow[], meta: MetaRow, lang: Lang): { data: Trace[]; layout: Layout } {
    const ci = L(lang, '%95 GA', '95% CI');
    const pendingLabel = labelOf(meta, 'label_status', 'pending', lang);
    const hover = (r: FleetMonthlyRow) =>
        [
            `<b>${formatNum(r.month, 'month', lang)}</b>`,
            `AFR ${formatNum(r.afr, 'pp3', lang)} (${ci} ${formatNum(r.afr_lo, 'pp3', lang)} – ${formatNum(r.afr_hi, 'pp3', lang)})`,
            `${L(lang, 'Arıza', 'Failures')} ${formatNum(r.failures, 'int', lang)} · ${L(lang, 'beklenen', 'expected')} ${formatNum(r.failures_expected_mix, 'dec1', lang)}`,
            `O/E ${formatNum(r.failure_oe, 'dec3', lang)} (${ci} ${formatNum(r.failure_oe_lo, 'dec3', lang)} – ${formatNum(r.failure_oe_hi, 'dec3', lang)})`,
            ...(r.label_status === 'pending' ? [`<i>${pendingLabel}</i>`] : []),
        ].join('<br>');

    const x = rows.map((r) => r.month);
    const final = rows.filter((r) => r.label_status === 'final');
    const pending = rows.filter((r) => r.label_status === 'pending');
    const lastFinal = final[final.length - 1];
    const markers = (subset: FleetMonthlyRow[], symbol: string, color: string, name: string): Trace => ({
        type: 'scatter',
        mode: 'markers',
        name,
        x: subset.map((r) => r.month),
        y: subset.map((r) => r.afr),
        marker: { symbol, size: 11, color, line: { color: THEME.surface, width: 1.2 } },
        customdata: subset.map(hover),
        hovertemplate: HOVER,
    });

    const data: Trace[] = [
        { type: 'scatter', mode: 'lines', x, y: rows.map((r) => r.afr_hi), line: { width: 0, color: alpha(COLOR.green, 0) }, hoverinfo: 'skip' },
        {
            type: 'scatter',
            mode: 'lines',
            x,
            y: rows.map((r) => r.afr_lo),
            fill: 'tonexty',
            fillcolor: alpha(COLOR.green, 0.16),
            line: { width: 0, color: alpha(COLOR.green, 0) },
            hoverinfo: 'skip',
        },
        {
            type: 'scatter',
            mode: 'lines+markers',
            name: 'AFR',
            x: final.map((r) => r.month),
            y: final.map((r) => r.afr),
            line: { color: COLOR.green, width: 2 },
            marker: { size: 5, color: COLOR.green },
            customdata: final.map(hover),
            hovertemplate: HOVER,
        },
    ];
    if (pending.length) {
        const seg = lastFinal ? [lastFinal, ...pending] : pending;
        data.push(
            {
                type: 'scatter',
                mode: 'lines',
                x: seg.map((r) => r.month),
                y: seg.map((r) => r.afr),
                line: { color: COLOR.green, width: 2, dash: 'dot' },
                hoverinfo: 'skip',
            },
            {
                type: 'scatter',
                mode: 'markers',
                name: pendingLabel,
                x: pending.map((r) => r.month),
                y: pending.map((r) => r.afr),
                marker: { symbol: 'circle-open', size: 17, color: COLOR.muted, line: { width: 1.6, color: COLOR.muted } },
                customdata: pending.map(hover),
                hovertemplate: HOVER,
            },
        );
    }
    data.push(markers(rows.filter(excess), 'triangle-up', COLOR.red, 'O/E > 1'), markers(rows.filter(deficit), 'triangle-down', COLOR.violet, 'O/E < 1'));

    const yMax = Math.max(...rows.map((r) => r.afr_hi)) * 1.32;
    const yTicks = niceTicks(0, yMax, 5).filter((v) => v <= yMax);
    const xTicks = rows.filter((r) => ['01', '04', '07', '10'].includes(r.month.slice(5, 7))).map((r) => r.month);

    const annotations = meta.derived.oe_extreme_months
        .map((m) => rows.find((r) => r.month === m))
        .filter((r): r is FleetMonthlyRow => Boolean(r))
        .map((r) => {
            const low = r.failure_oe < 1;
            return {
                x: r.month,
                y: r.afr,
                xref: 'x',
                yref: 'y',
                text: `<b>${formatNum(r.month, 'month', lang)}</b><br>O/E ${formatNum(r.failure_oe, 'dec3', lang)}`,
                showarrow: true,
                arrowhead: 0,
                arrowwidth: 1,
                arrowcolor: COLOR.muted,
                ax: low ? -46 : 0,
                ay: low ? 6 : -34,
                xanchor: low ? 'right' : 'center',
                yanchor: low ? 'middle' : 'bottom',
                align: low ? 'right' : 'center',
                font: { size: 10.5, color: COLOR.text, family: THEME.fontSans },
                bgcolor: alpha(THEME.surface, 0.85),
                borderpad: 1,
            };
        });

    const layout = baseLayout(lang, {
        margin: { t: 8, r: 10, b: 40, l: 8 },
        xaxis: {
            type: 'category',
            showgrid: false,
            tickmode: 'array',
            tickvals: xTicks,
            ticktext: xTicks.map((m) => tickMonth(m, lang)),
            range: [-0.6, rows.length - 0.4],
        },
        yaxis: {
            range: [0, yMax],
            tickmode: 'array',
            tickvals: yTicks,
            ticktext: yTicks.map((v) => pctTick(v / 100, lang)),
            title: axisTitle(L(lang, 'AFR (yıllık)', 'AFR (annualised)')),
        },
        annotations,
    });
    return { data, layout };
}

export default function C1FleetMonthly({ lang }: ChartProps) {
    const { meta, rows, error } = useChartData('fleet_monthly');
    const fig = useMemo(() => (meta && rows ? buildFigure(rows, meta, lang) : null), [meta, rows, lang]);
    const ready = Boolean(meta && rows && fig);

    const legend =
        meta && rows ? (
            <Legend
                items={[
                    { key: 'afr', color: COLOR.green, kind: 'line', label: L(lang, 'Aylık AFR', 'Monthly AFR') },
                    { key: 'band', color: COLOR.green, kind: 'band', label: L(lang, 'Poisson %95 GA', 'Poisson 95% CI') },
                    { key: 'hi', color: COLOR.red, kind: 'triangle-up', label: L(lang, 'O/E aralığı O/E = 1 üstünde', 'O/E CI above O/E = 1') },
                    { key: 'lo', color: COLOR.violet, kind: 'triangle-down', label: L(lang, 'O/E aralığı O/E = 1 altında', 'O/E CI below O/E = 1') },
                    ...(rows.some((r) => r.label_status === 'pending')
                        ? [{ key: 'pending', color: COLOR.muted, kind: 'circle-open' as const, label: <JsonText src="meta.labels.label_status.pending">{labelOf(meta, 'label_status', 'pending', lang)}</JsonText> }]
                        : []),
                ]}
            />
        ) : null;

    const table =
        meta && rows ? (
            <DataDetails lang={lang}>
                <DataTable
                    label={L(lang, 'Aylık AFR ve O/E veri tablosu', 'Monthly AFR and O/E data table')}
                    numeric={[false, true, true, true, true, true, true, true, true, false]}
                    head={[
                        L(lang, 'Ay', 'Month'),
                        L(lang, 'Drive-day', 'Drive-days'),
                        L(lang, 'Arıza', 'Failures'),
                        'AFR',
                        L(lang, 'AFR %95 GA', 'AFR 95% CI'),
                        L(lang, 'Beklenen', 'Expected'),
                        'O/E',
                        L(lang, 'O/E %95 GA', 'O/E 95% CI'),
                        <>
                            ≥<Num value={meta.derived.large_capacity_tb} fmt="int" lang={lang} src="meta.derived.large_capacity_tb" /> TB {L(lang, 'payı', 'share')}
                        </>,
                        L(lang, 'Etiket', 'Label'),
                    ]}
                    rows={rows.map((r) => ({
                        key: r.month,
                        cells: [
                            <Num key="m" value={r.month} fmt="month" lang={lang} src={src(r, 'month')} className="whitespace-nowrap" />,
                            <Num key="dd" value={r.drive_days} fmt="int" lang={lang} src={src(r, 'drive_days')} />,
                            <Num key="f" value={r.failures} fmt="int" lang={lang} src={src(r, 'failures')} />,
                            <Num key="afr" value={r.afr} fmt="pp3" lang={lang} src={src(r, 'afr')} />,
                            <span key="afrci">
                                <Num value={r.afr_lo} fmt="pp3" lang={lang} src={src(r, 'afr_lo')} /> – <Num value={r.afr_hi} fmt="pp3" lang={lang} src={src(r, 'afr_hi')} />
                            </span>,
                            <Num key="exp" value={r.failures_expected_mix} fmt="dec1" lang={lang} src={src(r, 'failures_expected_mix')} />,
                            <Num key="oe" value={r.failure_oe} fmt="dec4" lang={lang} src={src(r, 'failure_oe')} />,
                            <span key="oeci">
                                <Num value={r.failure_oe_lo} fmt="dec4" lang={lang} src={src(r, 'failure_oe_lo')} /> – <Num value={r.failure_oe_hi} fmt="dec4" lang={lang} src={src(r, 'failure_oe_hi')} />
                            </span>,
                            <Num key="sh" value={r.share_ge20tb} fmt="pct2" lang={lang} src={src(r, 'share_ge20tb')} />,
                            <JsonText key="ls" src={`meta.labels.label_status.${r.label_status}`}>
                                {labelOf(meta, 'label_status', r.label_status, lang)}
                            </JsonText>,
                        ],
                    }))}
                />
            </DataDetails>
        ) : null;

    return (
        <ChartFrame
            id="c1"
            lang={lang}
            ariaLabel={L(lang, 'Aylık AFR grafiği, %95 güven bandı ile', 'Monthly AFR chart with 95% confidence band')}
            title={L(lang, 'Aylık yıllıklandırılmış arıza oranı (AFR), veri HDD’leri', 'Monthly annualised failure rate (AFR), data HDDs')}
            subtitle={L(
                lang,
                'O/E: gözlenen / model karışımından beklenen arıza; üçgenler %95 aralığı O/E = 1 dışında kalan aylar',
                'O/E: observed / failures expected from the model mix; triangles mark months whose 95% CI excludes O/E = 1',
            )}
            legend={legend}
            heightClass="h-[300px] sm:h-[340px]"
            error={error}
            ready={ready}
            plot={fig ? <PlotlyChart data={fig.data} layout={fig.layout} config={PLOT_CONFIG} guard={false} /> : null}
            table={table}
        />
    );
}
