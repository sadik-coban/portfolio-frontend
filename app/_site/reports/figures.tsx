"use client";

import { useMemo } from 'react';
import PlotlyChart from '@/components/charts/PlotlyChart';
import { GREEN_RAMP, makeHybridTheme } from '../../_charts/types';

// Native interactive Plotly builders mapped 1:1 to clean v2 public/site_data.json slugs.
// SHAP-specific visuals (10-shap-beeswarm, 12-shap-waterfall, 18-shap-dependence, 19-shap-km-age)
// intentionally fall through to their bilingual PNG fallbacks rendered by ReportFigure.

type Lang = 'tr' | 'en';
type Fig = { traces: unknown[]; layout: Record<string, unknown>; height: number };

const FEATURE_LABELS: Record<string, { tr: string; en: string }> = {
    price: { tr: 'Fiyat', en: 'Price' },
    vehicle_age: { tr: 'Yaş', en: 'Age' },
    engine: { tr: 'Motor (hp+cc)', en: 'Engine (hp+cc)' },
    gb_mileage: { tr: 'Kilometre', en: 'Mileage' },
    power_hp_val: { tr: 'Güç (hp)', en: 'Power (hp)' },
    engine_cc_val: { tr: 'Hacim (cc)', en: 'Engine (cc)' },
    count_painted: { tr: 'Boyalı parça', en: 'Painted panels' },
    count_changed: { tr: 'Değişen parça', en: 'Changed panels' },
    is_heavy_damaged: { tr: 'Ağır hasar', en: 'Heavy damage' },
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
    const fmtN = (v: number) => Math.round(v).toLocaleString(loc);
    const fmtDec = (v: number, dec = 1) => v.toLocaleString(loc, { minimumFractionDigits: dec, maximumFractionDigits: dec });
    const fmtM = (v: number) => '₺' + fmtDec(v / 1e6, 2) + 'M';
    const pct = (v: number, dec = 1) => (lang === 'tr' ? `%${fmtDec(v, dec)}` : `${fmtDec(v, dec)}%`);
    const fmtK = (v: number) => '₺' + Math.round(v / 1000).toLocaleString(loc) + 'K';
    const flab = (k: string) => {
        const entry = FEATURE_LABELS[k];
        return entry ? L(entry.tr, entry.en) : k;
    };
    const colorbar = (title: string) => ({
        title: { text: title, font: { size: 10, color: theme.muted } },
        thickness: 10, len: 0.75, tickfont: { size: 9, color: theme.muted },
    });
    const idxAxis = (labels: string[], extra: any = {}) => ({
        tickmode: 'array', tickvals: labels.map((_, i) => i), ticktext: labels, ...extra,
    });
    const rampScale: [number, string][] = GREEN_RAMP.map((c, i, a) => [i / (a.length - 1), c]);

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
                    hovertemplate: '%{x}: %{text}<extra></extra>',
                },
                {
                    type: 'bar', name: L('Tahmin modeli (LightGBM)', 'Prediction model (LightGBM)'),
                    x: cats, y: [ovb.model_mae / 1000, smb.model_mae / 1000],
                    marker: { color: green },
                    text: [fmtK(ovb.model_mae), fmtK(smb.model_mae)], textposition: 'outside', cliponaxis: false,
                    hovertemplate: '%{x}: %{text}<extra></extra>',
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
        const xQ = qs.map((r) => r.quarter === 'Q1' ? L('Q1 (ucuz)', 'Q1 (cheap)') : r.quarter === 'Q4' ? L('Q4 (pahalı)', 'Q4 (expensive)') : r.quarter);
        put(
            '03-quartile-error',
            [
                {
                    type: 'bar', name: L('Medyan hata (%)', 'Median error (%)'), x: xQ, y: qs.map((r) => r.median_abs_pct),
                    marker: { color: green }, text: qs.map((r) => pct(r.median_abs_pct, 1)),
                    textposition: 'inside', insidetextanchor: 'end', textfont: { color: '#ffffff', size: 10 },
                    customdata: qs.map((r) => pct(r.median_abs_pct, 1)),
                    hovertemplate: '%{x}: %{customdata}<extra></extra>',
                    yaxis: 'y',
                },
                {
                    type: 'scatter', mode: 'lines+markers', name: L('Ortalama mutlak hata (bin ₺)', 'MAE (₺K)'),
                    x: xQ, y: qs.map((r) => Math.round(r.mae / 1000)),
                    marker: { size: 8, color: amber }, line: { width: 2.2, color: amber }, yaxis: 'y2',
                    hovertemplate: '%{x}: ₺%{y}K<extra></extra>',
                },
            ],
            base({
                showlegend: true, legend: { orientation: 'h', y: 1.15, x: 0, font: { size: 10 } },
                margin: { t: 30, r: 44, b: 30, l: 8 },
                yaxis: { title: { text: L('Medyan |artık| (%)', 'Median |resid| (%)'), font: { size: 10 } }, rangemode: 'tozero' },
                yaxis2: { overlaying: 'y', side: 'right', gridcolor: 'transparent', tickfont: { size: 10, color: amber }, title: { text: L('Ortalama mutlak hata (bin ₺)', 'MAE (₺K)'), font: { size: 10, color: amber } }, rangemode: 'tozero' },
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
                {
                    type: 'bar', name: L('Sabit tek pay', 'Fixed margin'), x: cats, y: sVals, marker: { color: muted },
                    customdata: sVals.map((v) => pct(v, 1)), hovertemplate: '%{x}: %{customdata}<extra></extra>',
                },
                {
                    type: 'bar', name: L('Ölçek aralığı', 'Scale interval'), x: cats, y: scVals, marker: { color: green },
                    customdata: scVals.map((v) => pct(v, 1)), hovertemplate: '%{x}: %{customdata}<extra></extra>',
                },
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
                text: order.map((r) => fmtDec(lad[r.k].r2_out_of_fold, 3)),
                textposition: 'outside', cliponaxis: false,
                customdata: order.map((r) => fmtDec(lad[r.k].r2_out_of_fold, 4)),
                hovertemplate: '%{y}: R² = %{customdata}<extra></extra>',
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
                text: keys.map((k) => {
                    const dm = Number(lofo[k].d_mape);
                    const sgn = dm >= 0 ? '+' : '−';
                    const dmTxt = fmtDec(Math.abs(dm), Math.abs(dm) < 0.1 ? 3 : 2);
                    return `+₺${fmtDec(lofo[k].d_rmse / 1000, lofo[k].d_rmse < 2000 ? 1 : 0)}K · ${sgn}${dmTxt}p`;
                }),
                textposition: 'outside', cliponaxis: false,
                hovertemplate: '%{y}: %{text}<extra></extra>',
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
                    customdata: oofDec.map((r: any) => `${pct(r.predicted, 1)} → ${pct(r.observed, 1)}`),
                    hovertemplate: '%{customdata}<extra></extra>',
                },
                {
                    type: 'scatter', mode: 'lines+markers', name: L('İleri test', 'Forward test'),
                    x: fwdDec.map((r: any) => r.predicted), y: fwdDec.map((r: any) => r.observed),
                    line: { color: amber, width: 2 }, marker: { size: 6, symbol: 'square', color: amber },
                    customdata: fwdDec.map((r: any) => `${pct(r.predicted, 1)} → ${pct(r.observed, 1)}`),
                    hovertemplate: '%{customdata}<extra></extra>',
                },
            ],
            base({
                showlegend: true, legend: { orientation: 'h', y: 1.14, x: 0, font: { size: 10 } },
                margin: { t: 28, r: 16, b: 36, l: 8 },
                xaxis: { range: [40, 100], ticksuffix: '%', title: { text: L('Öngörülen ±%10 isabet olasılığı', 'Predicted ±10% hit prob.'), font: { size: 10 } } },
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
                hovertemplate: '%{y}: %{text}<extra></extra>',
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
                {
                    type: 'bar', name: 'LightGBM (final)', x: cats, y: cmpShares.map((r) => r.lightgbm_pct), marker: { color: green },
                    customdata: cmpShares.map((r) => pct(r.lightgbm_pct, 1)), hovertemplate: '%{x}: %{customdata}<extra></extra>',
                },
                {
                    type: 'bar', name: 'CatBoost (SVD)', x: cats, y: cmpShares.map((r) => r.catboost_pct), marker: { color: blue },
                    customdata: cmpShares.map((r) => pct(r.catboost_pct, 1)), hovertemplate: '%{x}: %{customdata}<extra></extra>',
                },
            ],
            base({
                barmode: 'group', showlegend: true, legend: { orientation: 'h', y: 1.15, x: 0, font: { size: 10 } },
                margin: { t: 28, r: 16, b: 44, l: 8 },
                yaxis: { ticksuffix: '%', title: { text: L('SHAP payı (%)', 'SHAP share (%)'), font: { size: 10 } } },
            }),
            290,
        );
    }

    // 05-engine-rule (interactive 2-panel boxplot from cleaning percentiles)
    const engPcts = d.cleaning?.engine_rule?.percentiles;
    if (engPcts?.engine_cc && engPcts?.power_hp) {
        const erMeta: [string, string, string, string][] = [
            ['engine_cc', L('Motor hacmi (cc)', 'Engine size (cc)'), 'upper', 'cc'],
            ['power_hp', L('Motor gücü (hp)', 'Power (hp)'), 'mid', 'hp'],
        ];
        const cands: [string, string][] = [
            ['lower', L('Alt sınır', 'Lower')],
            ['mid', L('Orta nokta', 'Midpoint')],
            ['upper', L('Üst sınır', 'Upper')],
        ];
        const TOP: [number, number] = [0.58, 1];
        const BOTTOM: [number, number] = [0, 0.4];
        const t05: any[] = [];
        const notes05: any[] = [];
        erMeta.forEach(([mk, mTitle, chosenKey, unit], idx) => {
            const xs = idx === 0 ? 'x' : 'x2';
            const ys = idx === 0 ? 'y' : 'y2';
            const topY = idx === 0 ? TOP[1] : BOTTOM[1];
            notes05.push({
                text: mTitle, xref: 'paper', yref: 'paper', x: 0.5, y: topY,
                xanchor: 'center', yanchor: 'bottom', showarrow: false, font: { size: 11, color: theme.text },
            });
            cands.forEach(([ck, cLabel], j) => {
                const p = engPcts[mk]?.[ck];
                if (!p || p.length < 5) return;
                const isChosen = ck === chosenKey;
                const name = isChosen ? `${cLabel}<br>(${L('seçilen', 'chosen')})` : cLabel;
                t05.push({
                    type: 'box', xaxis: xs, yaxis: ys, x: [name], width: 0.48,
                    lowerfence: [p[0]], q1: [p[1]], median: [p[2]], q3: [p[3]], upperfence: [p[4]],
                    boxpoints: false, fillcolor: isChosen ? green : '#e4e2dd',
                    line: { color: '#33332f', width: 1.2 }, whiskerwidth: 0.38,
                    hovertemplate: `${cLabel} · ${L('medyan', 'median')}: ${fmtDec(p[2], 1)} ${unit}<extra></extra>`,
                });
                notes05.push({
                    xref: xs, yref: ys, x: j + 0.27, y: p[2],
                    text: isChosen ? `<b>${fmtDec(p[2], 1)}</b>` : fmtDec(p[2], 1),
                    xanchor: 'left', showarrow: false, font: { size: 10, color: theme.text },
                });
            });
        });
        put(
            '05-engine-rule',
            t05,
            base({
                margin: { t: 28, r: 16, b: 36, l: 8 },
                xaxis: { fixedrange: true, automargin: true, gridcolor: theme.grid, linecolor: theme.grid, tickfont: { size: 10, color: theme.muted }, anchor: 'y' },
                yaxis: { fixedrange: true, automargin: true, gridcolor: theme.grid, linecolor: theme.grid, tickfont: { size: 10, color: theme.muted }, domain: TOP, rangemode: 'tozero', title: { text: L('|aday − referans| (cc)', '|cand. − ref.| (cc)'), font: { size: 10 } } },
                xaxis2: { fixedrange: true, automargin: true, gridcolor: theme.grid, linecolor: theme.grid, tickfont: { size: 10, color: theme.muted }, anchor: 'y2' },
                yaxis2: { fixedrange: true, automargin: true, gridcolor: theme.grid, linecolor: theme.grid, tickfont: { size: 10, color: theme.muted }, domain: BOTTOM, rangemode: 'tozero', title: { text: L('|aday − referans| (hp)', '|cand. − ref.| (hp)'), font: { size: 10 } } },
                annotations: notes05,
            }),
            480,
        );
    }

    // 13-spearman (compact 8x8 useful correlation matrix)
    const spCore = d.drivers?.spearman_core;
    if (spCore?.keys?.length && spCore?.matrix?.length) {
        const spLbls: string[] = spCore.keys.map(flab);
        const DIVERGE: [number, string][] = [[0, '#ef4444'], [0.5, '#fdfcf9'], [1, '#059669']];
        const cellNotes: any[] = [];
        for (let i = 0; i < spLbls.length; i++) {
            for (let j = 0; j < spLbls.length; j++) {
                const v = Number(spCore.matrix[i][j]);
                cellNotes.push({
                    x: j, y: i, xref: 'x', yref: 'y', showarrow: false,
                    text: fmtDec(v, 2),
                    font: { size: 9, color: Math.abs(v) > 0.6 ? '#ffffff' : theme.text },
                });
            }
        }
        put(
            '13-spearman',
            [{
                type: 'heatmap', z: spCore.matrix,
                x: spLbls.map((_, i) => i), y: spLbls.map((_, i) => i),
                zmin: -1, zmax: 1, colorscale: DIVERGE, showscale: true, colorbar: colorbar('ρ'),
                xgap: 1.5, ygap: 1.5,
                customdata: spLbls.map((ry) => spLbls.map((cx) => `${ry} · ${cx}`)),
                hovertemplate: '%{customdata}: %{z:.2f}<extra></extra>',
            }],
            base({
                margin: { t: 10, r: 16, b: 18, l: 12 },
                xaxis: idxAxis(spLbls, { tickangle: -35, range: [-0.5, spLbls.length - 0.5] }),
                yaxis: idxAxis(spLbls, { range: [spLbls.length - 0.5, -0.5] }),
                annotations: cellNotes,
            }),
            420,
        );
    }

    // 14-series-segment
    const ssRows: any[] = d.drivers?.series_segment ?? [];
    if (ssRows.length) {
        const serRows = [...new Set(ssRows.map((r) => String(r.series)))].sort();
        const segCols = ['B', 'C', 'D', 'E', 'F', 'S'].filter((s) => ssRows.some((r) => r.segment === s));
        const lookup = new Map(ssRows.map((r) => [`${r.series}|${r.segment}`, r]));
        const z = serRows.map((sr) => segCols.map((sc) => { const h = lookup.get(`${sr}|${sc}`); return h ? h.median / 1e6 : null; }));
        const cd = serRows.map((sr) => segCols.map((sc) => { const h = lookup.get(`${sr}|${sc}`); return h ? `${sr} · ${sc}: ${fmtM(h.median)} · ${fmtN(h.n)} ${L('ilan', 'listings')}` : ''; }));
        const singles = ssRows.filter((r) => r.n === 1);
        put(
            '14-series-segment',
            [
                {
                    type: 'heatmap', z, x: segCols.map((_, i) => i), y: serRows.map((_, i) => i),
                    colorscale: rampScale, showscale: true, colorbar: colorbar('₺M'),
                    hoverongaps: false, xgap: 1.5, ygap: 1.5, customdata: cd, hovertemplate: '%{customdata}<extra></extra>',
                },
                singles.length && {
                    type: 'scatter', mode: 'markers',
                    x: singles.map((r) => segCols.indexOf(r.segment) + 0.3),
                    y: singles.map((r) => serRows.indexOf(r.series) - 0.28),
                    marker: { size: 6, color: '#111111', line: { width: 1, color: '#ffffff' } },
                    hovertemplate: L('tek ilan', 'single listing') + '<extra></extra>',
                },
            ],
            base({
                margin: { t: 8, r: 12, b: 28, l: 8 },
                xaxis: idxAxis(segCols, { range: [-0.5, segCols.length - 0.5] }),
                yaxis: idxAxis(serRows, { range: [serRows.length - 0.5, -0.5] }),
            }),
            540,
        );
    }

    // 15-error-hist
    const rh = d.errors?.residual_hist;
    if (rh?.counts?.length) {
        const pctSpan = (v: number) => (lang === 'tr' ? (v < 0 ? `−%${Math.abs(v)}` : `%${v}`) : `${v}%`);
        put(
            '15-error-hist',
            [{
                type: 'bar',
                x: rh.counts.map((_: number, i: number) => rh.lo + (i + 0.5) * rh.step),
                y: rh.counts, width: rh.step * 0.9, marker: { color: green },
                customdata: rh.counts.map((_: number, i: number) => `${pctSpan(rh.lo + i * rh.step)} … ${pctSpan(rh.lo + (i + 1) * rh.step)}`),
                hovertemplate: '%{customdata}: %{y:,} ' + L('ilan', 'listings') + '<extra></extra>',
            }],
            base({
                bargap: 0.08, margin: { t: 28, r: 16, b: 50, l: 8 },
                xaxis: { title: { text: L('Artık % (eksi = model yüksek tahmin etti) · gri bant = ±%10', 'Residual % (negative = over-predicted) · grey band = ±10%'), font: { size: 10 } }, ticksuffix: '%' },
                yaxis: { title: { text: L('İlan sayısı', 'Listings'), font: { size: 10 } } },
                shapes: [
                    { type: 'rect', xref: 'x', yref: 'paper', x0: -10, x1: 10, y0: 0, y1: 1, fillcolor: '#86857e', opacity: 0.1, line: { width: 0 }, layer: 'below' },
                    { type: 'line', xref: 'x', yref: 'paper', x0: 0, x1: 0, y0: 0, y1: 1, line: { dash: 'dash', color: '#b91c1c', width: 1.2 } },
                ],
                annotations: [{
                    xref: 'paper', yref: 'paper', x: 0, y: 1, xanchor: 'left', yanchor: 'bottom', showarrow: false, font: { size: 10, color: theme.muted },
                    text: L(`görünüm dışı: ${fmtN(rh.below)} ilan < −%${-rh.lo} · ${fmtN(rh.above)} ilan > +%${rh.hi}`, `outside view: ${fmtN(rh.below)} < −${-rh.lo}% · ${fmtN(rh.above)} > +${rh.hi}%`),
                }],
            }),
            300,
        );
    }

    // 16-pred-vs-true
    const pvt = d.errors?.pred_vs_true_grid;
    if (pvt?.cells?.length) {
        const capM = Number(pvt.cap_m || 6.5);
        const xs = [...new Set<number>(pvt.cells.map((c: number[]) => c[0]))].sort((a, b) => a - b);
        const ys = [...new Set<number>(pvt.cells.map((c: number[]) => c[1]))].sort((a, b) => a - b);
        const zMat: (number | null)[][] = ys.map(() => xs.map(() => null));
        const cntMat: string[][] = ys.map(() => xs.map(() => ''));
        for (const [cx, cy, cnt] of pvt.cells as [number, number, number][]) {
            const xi = xs.indexOf(cx), yi = ys.indexOf(cy);
            if (xi >= 0 && yi >= 0) {
                zMat[yi][xi] = Math.log10(cnt + 1);
                cntMat[yi][xi] = `${L('Gerçek', 'Actual')}: ₺${fmtDec(cx, 2)}M · ${L('Tahmin', 'Pred')}: ₺${fmtDec(cy, 2)}M<br>${fmtN(cnt)} ${L('ilan', 'listings')}`;
            }
        }
        const outs: number[][] = pvt.outliers ?? [];
        put(
            '16-pred-vs-true',
            [
                {
                    type: 'heatmap', x: xs, y: ys, z: zMat, colorscale: rampScale, showscale: false,
                    hoverongaps: false, customdata: cntMat, hovertemplate: '%{customdata}<extra></extra>',
                },
                outs.length && {
                    type: 'scatter', mode: 'markers', name: L('En uç artıklar', 'Largest misses'),
                    x: outs.map((p) => p[0]), y: outs.map((p) => p[1]),
                    marker: { size: 6, color: 'rgba(185,28,28,0)', line: { width: 1.4, color: '#b91c1c' } },
                    hovertemplate: `${L('Gerçek', 'Actual')}: ₺%{x:.2f}M · ${L('Tahmin', 'Pred')}: ₺%{y:.2f}M<extra></extra>`,
                },
                {
                    type: 'scatter', mode: 'lines', x: [0, capM], y: [0, capM],
                    line: { dash: 'dash', color: '#5f5f5a', width: 1.1 }, hoverinfo: 'skip',
                },
            ],
            base({
                margin: { t: 10, r: 16, b: 36, l: 12 },
                xaxis: { range: [0, capM], title: { text: L('Gerçek fiyat (₺M)', 'Actual price (₺M)'), font: { size: 10 } } },
                yaxis: { range: [0, capM], title: { text: L('Kat dışı tahmin (₺M)', 'OOF prediction (₺M)'), font: { size: 10 } } },
            }),
            360,
        );
    }

    // 17-n-vs-error
    const nve = d.errors?.n_vs_error;
    if (nve?.points?.length) {
        const cap = Number(nve.cap || 40);
        const pts: number[][] = nve.points;
        const many = pts.filter((p) => p[0] >= 5 && p[1] <= cap);
        const few = pts.filter((p) => p[0] < 5 && p[1] <= cap);
        const over = pts.filter((p) => p[1] > cap);
        const buckets: any[] = nve.buckets ?? [];
        const dotTrace = (rows: number[][], extra: any) => ({
            type: 'scatter', mode: 'markers',
            x: rows.map((r) => r[0]), y: rows.map((r) => r[1]),
            hovertemplate: '%{x} ' + L('ilan', 'listings') + ' · %{y:.1f}%<extra></extra>',
            ...extra,
        });
        put(
            '17-n-vs-error',
            [
                many.length && dotTrace(many, { name: L('model (5+ ilan)', 'model (5+ listings)'), marker: { size: 6, color: green, opacity: 0.45 } }),
                few.length && dotTrace(few, { name: L('model (1–4 ilan: birkaç ilanın medyanı, gürültülü)', 'model (1–4 listings: median of a few listings, noisy)'), marker: { size: 7, color: 'rgba(0,0,0,0)', line: { color: green, width: 1 } } }),
                over.length && {
                    type: 'scatter', mode: 'markers',
                    x: over.map((r) => r[0]), y: over.map(() => cap + 1.5),
                    name: L(`%${cap} üstü: ${over.length} model (kenarda)`, `above ${cap}%: ${over.length} models (at edge)`),
                    marker: { size: 8, color: '#86857e', symbol: 'triangle-up' },
                    customdata: over.map((r) => r[1]),
                    hovertemplate: '%{x} ' + L('ilan', 'listings') + ' · %{customdata:.1f}%<extra></extra>',
                },
                buckets.length && {
                    type: 'scatter', mode: 'lines+markers',
                    x: buckets.map((b) => b.x), y: buckets.map((b) => b.y),
                    name: L('grup medyanı (1 · 2–4 · 5–19 · 20–99 · 100+ ilan)', 'bucket median (1 · 2–4 · 5–19 · 20–99 · 100+ listings)'),
                    line: { color: '#b91c1c', width: 2.4 }, marker: { size: 7, color: '#b91c1c' },
                    customdata: buckets.map((b) => `${b.bucket} (${fmtN(b.models)} ${L('model', 'models')})`),
                    hovertemplate: '%{customdata}: %{y:.1f}%<extra></extra>',
                },
            ],
            base({
                margin: { t: 10, r: 16, b: 54, l: 10 },
                showlegend: true, legend: { font: { size: 9 }, orientation: 'h', y: -0.24 },
                xaxis: {
                    type: 'log', tickmode: 'array',
                    tickvals: [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000],
                    ticktext: [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].map(fmtN),
                    title: { text: L('Modeldeki ilan sayısı (log)', 'Listings per model (log)'), font: { size: 10 } },
                },
                yaxis: { range: [0, cap + 4], ticksuffix: '%', title: { text: L('Model başına medyan hata', 'Median error per model'), font: { size: 10 } } },
                annotations: buckets.map((b) => ({
                    xref: 'x', yref: 'y',
                    x: Math.log10(Math.max(1, Number(b.x))), y: Number(b.y),
                    text: `<b>${pct(b.y, 1)}</b>`,
                    yshift: 14, showarrow: false,
                    bgcolor: 'rgba(253,252,249,0.9)', borderpad: 2,
                    font: { size: 10, color: '#b91c1c' },
                })),
            }),
            350,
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
