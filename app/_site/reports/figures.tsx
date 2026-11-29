"use client";

import { useMemo } from 'react';
import PlotlyChart from '@/components/charts/PlotlyChart';
import { makeHybridTheme } from '../../_charts/types';

// Native interactive Plotly builders mapped 1:1 to clean v2 public/site_data.json slugs.
// Matplotlib-only visuals (05-engine-rule boxplot, 10-shap-beeswarm, 12-shap-waterfall) intentionally
// fall through to their bilingual PNG fallbacks rendered by ReportFigure.

type Lang = 'tr' | 'en';
type Fig = { traces: unknown[]; layout: Record<string, unknown>; height: number };

const FEATURE_LABELS: Record<string, { tr: string; en: string }> = {
    vehicle_age: { tr: 'Yaş', en: 'Age' },
    engine: { tr: 'Motor (hp+cc)', en: 'Engine (hp+cc)' },
    gb_mileage: { tr: 'Kilometre', en: 'Mileage' },
    model_series: { tr: 'Model + seri adı', en: 'Model + series' },
    damage: { tr: 'Hasar (13 kolon)', en: 'Damage (13 cols)' },
    segment: { tr: 'Segment', en: 'Segment' },
    kb_body_type: { tr: 'Kasa tipi', en: 'Body type' },
    kb_transmission: { tr: 'Vites', en: 'Transmission' },
    kb_fuel: { tr: 'Yakıt', en: 'Fuel' },
    kb_drivetrain: { tr: 'Çekiş', en: 'Drivetrain' },
    brand: { tr: 'Marka', en: 'Brand' },
};

export function buildReportFigures(d: any, lang: Lang): Record<string, Fig> {
    if (!d?.model || !d?.drivers) return {};

    const L = (tr: string, en: string) => (lang === 'tr' ? tr : en);
    const loc = lang === 'tr' ? 'tr-TR' : 'en-US';
    const theme = makeHybridTheme();
    const green = theme.accent, amber = '#d97706', blue = '#2563eb', muted = '#9a9a92';
    const pct = (v: number, dec = 1) => (lang === 'tr' ? `%${v.toFixed(dec)}` : `${v.toFixed(dec)}%`);
    const fmtK = (v: number) => '₺' + Math.round(v / 1000).toLocaleString(loc) + 'K';
    const flab = (k: string) => {
        const entry = FEATURE_LABELS[k];
        return entry ? L(entry.tr, entry.en) : k;
    };

    const base = (over: any = {}) => {
        const { xaxis = {}, yaxis = {}, ...rest } = over;
        return {
            margin: { t: 18, r: 16, b: 36, l: 8 },
            paper_bgcolor: 'transparent',
            plot_bgcolor: 'transparent',
            font: { family: theme.fontSans, size: 11, color: theme.muted },
            showlegend: false,
            dragmode: false as const,
            hoverlabel: { bgcolor: theme.surface, bordercolor: '#e4e2dd', font: { color: theme.text, family: theme.fontSans, size: 12 } },
            xaxis: { fixedrange: true, automargin: true, gridcolor: theme.grid, zeroline: false, linecolor: theme.grid, tickfont: { size: 10, color: theme.muted }, ...xaxis },
            yaxis: { fixedrange: true, automargin: true, gridcolor: theme.grid, zeroline: false, linecolor: theme.grid, tickfont: { size: 10, color: theme.muted }, ...yaxis },
            ...rest,
        };
    };

    const out: Record<string, Fig> = {};
    const put = (slug: string, traces: any, layout: any, height: number) => {
        const arr = Array.isArray(traces) ? traces.filter(Boolean) : [traces];
        if (!arr.length) return;
        out[slug] = { traces: arr, layout, height };
    };

    // 01-base-vs-model
    const ovb = d.model.overall_vs_baseline;
    const smb = d.model.same_listing_vs_baseline;
    if (ovb && smb) {
        const cats = [
            L('Bütün ilanlar', 'All listings'),
            L('Emsali olan ilanlar', 'Listings with comparables'),
        ];
        put(
            '01-base-vs-model',
            [
                {
                    type: 'bar', name: L('Emsal medyanı (taban)', 'Comparable median (baseline)'),
                    x: cats, y: [ovb.baseline_mae / 1000, smb.baseline_mae / 1000],
                    marker: { color: muted },
                    text: [fmtK(ovb.baseline_mae), fmtK(smb.baseline_mae)], textposition: 'outside', cliponaxis: false,
                },
                {
                    type: 'bar', name: L('Tahmin modeli (LightGBM)', 'Prediction model (LightGBM)'),
                    x: cats, y: [ovb.model_mae / 1000, smb.model_mae / 1000],
                    marker: { color: green },
                    text: [fmtK(ovb.model_mae), fmtK(smb.model_mae)], textposition: 'outside', cliponaxis: false,
                },
            ],
            base({
                barmode: 'group', showlegend: true, legend: { orientation: 'h', y: 1.16, x: 0, font: { size: 10 } },
                margin: { t: 32, r: 16, b: 32, l: 8 },
                yaxis: { title: { text: L('Ortalama mutlak hata (bin ₺)', 'MAE (₺K)'), font: { size: 10 } }, rangemode: 'tozero' },
            }),
            280,
        );
    }

    // 02-hedonic-effects
    const hTerms = d.drivers?.hedonic?.terms;
    if (hTerms) {
        const rows = [
            { k: 'age', label: L('Yaş (+1 yıl)', 'Age (+1 year)') },
            { k: 'km100k', label: L('Kilometre (+100 bin)', 'Mileage (+100k km)') },
            { k: 'heavy_damage', label: L('Ağır hasar kaydı', 'Heavy damage record') },
            { k: 'changed', label: L('Değişen parça (her biri)', 'Changed panel (each)') },
            { k: 'painted', label: L('Boyalı parça (her biri)', 'Painted panel (each)') },
        ].filter((r) => hTerms[r.k]?.model_control);
        const yLabels = rows.map((r) => r.label);
        const mkTrace = (col: 'segment_control' | 'model_control', name: string, color: string) => ({
            type: 'scatter', mode: 'markers', name,
            x: rows.map((r) => hTerms[r.k][col].pct),
            y: yLabels,
            error_x: {
                type: 'data', symmetric: false,
                array: rows.map((r) => hTerms[r.k][col].hi - hTerms[r.k][col].pct),
                arrayminus: rows.map((r) => hTerms[r.k][col].pct - hTerms[r.k][col].lo),
                color, thickness: 1.4, width: 3,
            },
            marker: { size: 8, color },
            hovertemplate: `%{y} · ${name}: %{x:.2f}%<extra></extra>`,
        });
        put(
            '02-hedonic-effects',
            [
                mkTrace('segment_control', L('Segment kontrolü', 'Segment control'), muted),
                mkTrace('model_control', L('Araç modeli kontrolü', 'Car model control'), green),
            ],
            base({
                showlegend: true, legend: { orientation: 'h', y: 1.14, x: 0, font: { size: 10 } },
                margin: { t: 28, r: 16, b: 36, l: 8 },
                yaxis: { autorange: 'reversed' },
                xaxis: { zeroline: true, zerolinecolor: '#6b6a63', ticksuffix: '%', title: { text: L('Kontrollü fark (%)', 'Controlled diff (%)'), font: { size: 10 } } },
            }),
            300,
        );
    }

    // 03-quartile-error
    const qs: any[] = d.errors?.by_quartile ?? [];
    if (qs.length) {
        const xQ = qs.map((r) => r.quarter === 'Q1' ? L('Q1 (ucuz)', 'Q1 (cheap)') : r.quarter === 'Q4' ? L('Q4 (pahalı)', 'Q4 (costly)') : r.quarter);
        put(
            '03-quartile-error',
            [
                {
                    type: 'bar', name: L('Medyan hata (%)', 'Median error (%)'), x: xQ, y: qs.map((r) => r.median_abs_pct),
                    marker: { color: green }, text: qs.map((r) => pct(r.median_abs_pct, 1)), textposition: 'outside', yaxis: 'y',
                },
                {
                    type: 'scatter', mode: 'lines+markers', name: L('Ortalama hata (bin ₺)', 'MAE (₺K)'),
                    x: xQ, y: qs.map((r) => Math.round(r.mae / 1000)),
                    marker: { size: 8, color: amber }, line: { width: 2.2, color: amber }, yaxis: 'y2',
                    hovertemplate: '%{x}: ₺%{y}K<extra></extra>',
                },
            ],
            base({
                showlegend: true, legend: { orientation: 'h', y: 1.15, x: 0, font: { size: 10 } },
                margin: { t: 30, r: 44, b: 30, l: 8 },
                yaxis: { title: { text: L('Medyan |artık| (%)', 'Median |resid| (%)'), font: { size: 10 } }, rangemode: 'tozero' },
                yaxis2: { overlaying: 'y', side: 'right', gridcolor: 'transparent', tickfont: { size: 10, color: amber }, title: { text: L('MAE (bin ₺)', 'MAE (₺K)'), font: { size: 10, color: amber } }, rangemode: 'tozero' },
            }),
            290,
        );
    }

    // 04-interval-coverage
    const covQ = d.errors?.interval?.coverage_by_quartile;
    const iv = d.errors?.interval;
    const fwd = d.errors?.forward_test;
    if (covQ && iv && fwd) {
        const cats = ['Q1', 'Q2', 'Q3', 'Q4', L('Emsalsiz (OOF)', 'No comp. (OOF)'), L('İleri test', 'Forward test')];
        const sVals = ['Q1', 'Q2', 'Q3', 'Q4'].map((q) => covQ[q].single_pct).concat([iv.single.no_comparable_pct, fwd.single_coverage_pct]);
        const scVals = ['Q1', 'Q2', 'Q3', 'Q4'].map((q) => covQ[q].scale_pct).concat([iv.scale.no_comparable_pct, fwd.scale_coverage_pct]);
        put(
            '04-interval-coverage',
            [
                { type: 'bar', name: L('Eski tek pay', 'Legacy single margin'), x: cats, y: sVals, marker: { color: muted } },
                { type: 'bar', name: L('Ölçek modeli', 'Scale model'), x: cats, y: scVals, marker: { color: green } },
            ],
            base({
                barmode: 'group', showlegend: true, legend: { orientation: 'h', y: 1.15, x: 0, font: { size: 10 } },
                margin: { t: 30, r: 16, b: 32, l: 8 },
                yaxis: { range: [55, 100], ticksuffix: '%', title: { text: L('Kapsama (%)', 'Coverage (%)'), font: { size: 10 } } },
                shapes: [{ type: 'line', x0: -0.5, x1: 5.5, y0: 90, y1: 90, line: { color: '#1a1a1a', width: 1.2, dash: 'dash' } }],
            }),
            290,
        );
    }

    // 06-hedonic-ladder
    const lad = d.drivers?.hedonic?.ladder;
    if (lad) {
        const order = [
            { k: 'identity_segment', label: L('Yalnız kaba kimlik', 'Coarse identity only') },
            { k: 'condition', label: L('Yalnız durum', 'Condition only') },
            { k: 'identity_model', label: L('Yalnız araç modeli adı', 'Car model name only') },
            { k: 'identity_full', label: L('Tam kimlik (+ motor)', 'Full identity (+ engine)') },
            { k: 'condition_engine', label: L('Durum + motor', 'Condition + engine') },
            { k: 'segment_control', label: L('Durum + segment kontrolü', 'Condition + segment ctrl') },
            { k: 'model_control', label: L('Durum + model kontrolü', 'Condition + model ctrl') },
        ];
        put(
            '06-hedonic-ladder',
            [{
                type: 'bar', orientation: 'h',
                y: order.map((r) => r.label),
                x: order.map((r) => lad[r.k].r2_out_of_fold),
                marker: { color: order.map((r) => (r.k === 'model_control' ? green : muted)) },
                text: order.map((r) => lad[r.k].r2_out_of_fold.toFixed(3)),
                textposition: 'outside', cliponaxis: false,
            }],
            base({
                margin: { t: 10, r: 44, b: 32, l: 8 },
                yaxis: { autorange: 'reversed' },
                xaxis: { range: [0, 1.08], title: { text: L('Kat dışı R² (log fiyat)', 'OOF R² (log price)'), font: { size: 10 } } },
            }),
            290,
        );
    }

    // 07-lofo
    const lofo = d.model?.lofo;
    if (lofo) {
        const keys = Object.keys(lofo);
        put(
            '07-lofo',
            [{
                type: 'bar', orientation: 'h',
                y: keys.map(flab),
                x: keys.map((k) => lofo[k].d_rmse / 1000),
                marker: { color: green },
                text: keys.map((k) => `+₺${(lofo[k].d_rmse / 1000).toFixed(lofo[k].d_rmse < 2000 ? 1 : 0)}K · ${lofo[k].d_mape >= 0 ? '+' : ''}${lofo[k].d_mape.toFixed(2)}p`),
                textposition: 'outside', cliponaxis: false,
            }],
            base({
                margin: { t: 10, r: 90, b: 32, l: 8 },
                yaxis: { autorange: 'reversed' },
                xaxis: { title: { text: L('Grup çıkarılınca ΔRMSE (bin ₺)', 'ΔRMSE when dropped (₺K)'), font: { size: 10 } } },
            }),
            260,
        );
    }

    // 08-hit-reliability
    const oofDec = d.errors?.interval?.hit_probability?.deciles;
    const fwdDec = d.errors?.forward_test?.deciles;
    if (oofDec && fwdDec) {
        put(
            '08-hit-reliability',
            [
                {
                    type: 'scatter', mode: 'lines+markers', name: L('Kat dışı (OOF)', 'Out-of-fold (OOF)'),
                    x: oofDec.map((r: any) => r.predicted), y: oofDec.map((r: any) => r.observed),
                    line: { color: green, width: 2.2 }, marker: { size: 6, color: green },
                },
                {
                    type: 'scatter', mode: 'lines+markers', name: L('İleri test', 'Forward test'),
                    x: fwdDec.map((r: any) => r.predicted), y: fwdDec.map((r: any) => r.observed),
                    line: { color: amber, width: 2 }, marker: { size: 6, symbol: 'square', color: amber },
                },
            ],
            base({
                showlegend: true, legend: { orientation: 'h', y: 1.14, x: 0, font: { size: 10 } },
                margin: { t: 28, r: 16, b: 36, l: 8 },
                xaxis: { range: [40, 100], ticksuffix: '%', title: { text: L('Öngörülen ±%10 olasılığı', 'Predicted ±10% hit prob.'), font: { size: 10 } } },
                yaxis: { range: [40, 100], ticksuffix: '%', title: { text: L('Gerçekleşen isabet', 'Observed hit'), font: { size: 10 } } },
                shapes: [{ type: 'line', x0: 40, y0: 40, x1: 100, y1: 100, line: { color: '#6b6a63', width: 1, dash: 'dash' } }],
            }),
            300,
        );
    }

    // 09-shap-groups
    const sGrps: any[] = d.shap?.groups ?? [];
    if (sGrps.length) {
        put(
            '09-shap-groups',
            [{
                type: 'bar', orientation: 'h',
                y: sGrps.map((r) => flab(r.key)),
                x: sGrps.map((r) => r.share_pct),
                marker: { color: green },
                text: sGrps.map((r) => pct(r.share_pct, 1)), textposition: 'outside', cliponaxis: false,
            }],
            base({
                margin: { t: 10, r: 44, b: 32, l: 8 },
                yaxis: { autorange: 'reversed' },
                xaxis: { range: [0, Math.max(...sGrps.map((r) => r.share_pct)) * 1.16], ticksuffix: '%', title: { text: L('Ortalama |SHAP| payı (%)', 'Mean |SHAP| share (%)'), font: { size: 10 } } },
            }),
            320,
        );
    }

    // 11-shap-models
    const cmpShares: any[] = (d.shap?.model_comparison?.shares ?? []).slice(0, 6);
    if (cmpShares.length) {
        const cats = cmpShares.map((r) => flab(r.key));
        put(
            '11-shap-models',
            [
                { type: 'bar', name: 'LightGBM (final)', x: cats, y: cmpShares.map((r) => r.lightgbm_pct), marker: { color: green } },
                { type: 'bar', name: 'CatBoost (SVD)', x: cats, y: cmpShares.map((r) => r.catboost_pct), marker: { color: blue } },
            ],
            base({
                barmode: 'group', showlegend: true, legend: { orientation: 'h', y: 1.15, x: 0, font: { size: 10 } },
                margin: { t: 28, r: 16, b: 44, l: 8 },
                yaxis: { ticksuffix: '%', title: { text: L('SHAP payı (%)', 'SHAP share (%)'), font: { size: 10 } } },
            }),
            290,
        );
    }

    return out;
}

const CONFIG = { displayModeBar: false as const, responsive: true, scrollZoom: false, doubleClick: false as const };

/** Renders an interactive Plotly chart if mapped, otherwise the clean bilingual PNG fallback. */
export function ReportFigure({ fig, caption, fallback }: { fig?: Fig; caption: string; fallback?: string }) {
    if (!fig) {
        if (!fallback) return null;
        return (
            <figure className="m-0 my-7">
                {/* eslint-disable-next-line @next/next/no-img-element -- bilingual matplotlib PNG */}
                <img src={fallback} alt={caption} className="w-full rounded-[12px] border border-[#e4e2dd] bg-[#fdfcf9]" />
                <figcaption className="mt-2 px-1 font-mono text-[11px] text-[#86857e]">{caption}</figcaption>
            </figure>
        );
    }
    return (
        <figure className="m-0 my-7 rounded-[14px] border border-[#e4e2dd] bg-[#fdfcf9] p-3 shadow-[0_1px_3px_rgba(40,40,30,0.05)] sm:p-4">
            <figcaption className="mb-2 px-1 text-[13px] font-semibold text-[#1a1a1a]">{caption}</figcaption>
            <div style={{ height: fig.height, minHeight: 220, width: '100%' }}>
                <PlotlyChart data={fig.traces as any} layout={fig.layout as any} config={CONFIG} guard={false} />
            </div>
        </figure>
    );
}

export function useReportFigures(kind: 'car-price' | 'text-analysis', data: any, lang: Lang) {
    return useMemo(
        () => (kind === 'car-price' ? buildReportFigures(data, lang) : {}),
        [kind, data, lang],
    );
}
