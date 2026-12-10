import fs from 'fs';
import path from 'path';
import { test, expect, type APIRequestContext, type Locator, type Page } from '@playwright/test';
import {
    findRow,
    lift,
    missed,
    net,
    rFromSlider,
    rStar,
    recall,
    savingsShare,
    ticketPrecision,
} from '../app/_site/backblaze/explorer-math';

// The Backblaze case study promises that no number on the page is typed by hand: the text is a
// template whose tokens are resolved from six JSON files at build time, and the charts and the
// explorer read the same files in the browser. These tests hold the page to that promise.
//
//   1. Number provenance — every digit in the article is tagged with its JSON source.
//   2. Anchor values     — ~20 numbers recomputed here from the raw JSON, without the resolver.
//   3. Explorer          — the seven formulas, at the defaults and after each control moves.
//   4. 360 px, touch     — no sideways scroll, charts fit, sliders answer taps, charts don't trap swipes.
//   5. Network           — same-origin static GETs only, each JSON at most once (production build).
//   6. Privacy           — noindex, absent from the sitemap, not linked from the homepage.
//
// Run against `npm run build && npm run start`: the network audit skips itself on a dev server.

type Lang = 'en' | 'tr';
const LANGS: Lang[] = ['en', 'tr'];
const pagePath = (lang: Lang) => (lang === 'tr' ? '/tr/projects/backblaze' : '/projects/backblaze');

const FILES = ['meta', 'fleet_monthly', 'smart_signal', 'model_eval', 'backtest_folds', 'topk_explorer'] as const;
type FileName = (typeof FILES)[number];
const dataPath = (name: FileName) => `/backblaze/data/${name}.json`;
const CHARTS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'] as const;

// Literals that contain digits but are names, not measurements. Kept identical to DIGIT_ALLOWLIST
// in backblazestoragedata/scripts/export_site_json.py; removed longest first.
const DIGIT_ALLOWLIST = [
    'p = β·p_s / (β·p_s − p_s + 1)',
    'net = caught × (r − 1) − fp_episodes',
    'r* = 1 + fp_episodes / caught',
    'SMART 5/187/197/198',
    'WDC WUH721816ALE6L4',
    'WUH721816ALE6L4',
    "USENIX ATC '18",
    "USENIX ATC '22",
    "IEEE ICDCS '20",
    'Microsoft 365',
    'ST8000NM0055',
    'ST8000DM002',
    'SMART 187',
    'SMART 197',
    'SMART 198',
    'SMART 5',
    "OSDI '20",
    'models/v1',
    'SHA-256',
    'O/E = 1',
    '17+3',
    '%95',
    '95%',
    'R0',
    'R1',
    'R2',
    'C1',
    'C2',
    'C3',
    'C4',
    'C5',
    'C6',
];

// ---------------------------------------------------------------------------------------------
// An independent formatter. Deliberately NOT app/_site/backblaze/format.ts: it leans on Intl, so
// a bug in the site's own formatter cannot agree with itself here.
// ---------------------------------------------------------------------------------------------
const LOCALE: Record<Lang, string> = { en: 'en-US', tr: 'tr-TR' };
const MINUS = '−';

function dec(lang: Lang, value: number, digits: number): string {
    const body = Math.abs(value).toLocaleString(LOCALE[lang], {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
        useGrouping: true,
    });
    const isZero = Number(Math.abs(value).toFixed(digits)) === 0;
    return (value < 0 && !isZero ? MINUS : '') + body;
}
const int = (lang: Lang, value: number) => dec(lang, value, 0);
/** `value` is already a percentage. */
function pp(lang: Lang, value: number, digits: number): string {
    const body = dec(lang, Math.abs(value), digits);
    const sign = value < 0 ? MINUS : '';
    return lang === 'tr' ? `${sign}%${body}` : `${sign}${body}%`;
}
/** `value` is a fraction 0–1. */
const pct = (lang: Lang, value: number, digits: number) => pp(lang, value * 100, digits);
function date(lang: Lang, iso: string): string {
    return new Intl.DateTimeFormat(lang === 'tr' ? 'tr-TR' : 'en-GB', {
        day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
    }).format(new Date(`${iso}T00:00:00Z`));
}
const DAY = 86_400_000;
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY);

// ---------------------------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------------------------
/* eslint-disable @typescript-eslint/no-explicit-any -- the tests read raw JSON on purpose, without the app's types */
type Json = any;

async function fetchJson(request: APIRequestContext, name: FileName): Promise<Json> {
    const res = await request.get(dataPath(name));
    expect(res.status(), `${dataPath(name)} should answer 200`).toBe(200);
    return res.json();
}

async function fetchAll(request: APIRequestContext): Promise<Record<FileName, Json>> {
    const entries = await Promise.all(FILES.map(async (f) => [f, await fetchJson(request, f)] as const));
    return Object.fromEntries(entries) as Record<FileName, Json>;
}

const topkRow = (topk: Json, modelId: string, k: number, window: string): Json => {
    const hits = topk.rows.filter((r: Json) => r.model_id === modelId && r.k === k && r.window === window);
    expect(hits.length, `topk_explorer[${modelId},${k},${window}] must be exactly one row`).toBe(1);
    return hits[0];
};

/** All six Plotly charts drawn and the explorer showing numbers. */
async function waitForFigures(page: Page) {
    await expect(page.locator('[data-bb-article]')).toBeVisible();
    await expect(page.locator('[data-bb-stub]'), 'no placeholder component may ship').toHaveCount(0);
    await expect(page.locator('[data-bb-explorer] [data-bb-metric="net"]')).toBeVisible({ timeout: 30_000 });
    for (const c of CHARTS) {
        const plot = page.locator(`[data-bb-chart="${c}"] [data-bb-plot]`);
        await plot.scrollIntoViewIfNeeded();
        await expect(plot.locator('svg.main-svg').first(), `${c} should draw`).toBeVisible({ timeout: 30_000 });
    }
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Some element tagged with exactly this source shows exactly this text. */
async function expectSourced(page: Page, src: string, text: string) {
    const tagged = page.locator(`[data-bb-article] [data-num][data-src=${JSON.stringify(src)}]`);
    const exact = tagged.filter({ hasText: new RegExp(`^\\s*${escapeRe(text)}\\s*$`) });
    if ((await exact.count()) === 0) {
        const seen = await tagged.allTextContents();
        expect(seen, `no [data-src="${src}"] shows "${text}"`).toContain(text);
    }
}

const raw = async (loc: Locator): Promise<number> => {
    const v = await loc.first().getAttribute('data-raw');
    expect(v, 'data-raw must be present').not.toBeNull();
    return Number(v);
};

const overflow = (page: Page) =>
    page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }));

// ---------------------------------------------------------------------------------------------
// 0. explorer-math.ts against the mart columns (no browser)
// ---------------------------------------------------------------------------------------------
test.describe('explorer-math', () => {
    const read = (name: FileName) =>
        JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'public', 'backblaze', 'data', `${name}.json`), 'utf8'));

    test('the seven formulas reproduce the exported columns on all rows', () => {
        const rows: Json[] = read('topk_explorer').rows;
        expect(rows).toHaveLength(54);
        for (const row of rows) {
            const id = `${row.model_id}/k=${row.k}/${row.window}`;
            expect(net(row, 5), `${id} net r=5`).toBe(row.net_savings_r5);
            expect(net(row, 10), `${id} net r=10`).toBe(row.net_savings_r10);
            expect(net(row, 20), `${id} net r=20`).toBe(row.net_savings_r20);
            expect(Math.abs(rStar(row) - row.break_even_ratio), `${id} r*`).toBeLessThanOrEqual(5.0001e-5);
            expect(Math.abs(recall(row) - row.disk_recall), `${id} recall`).toBeLessThanOrEqual(5.0001e-5);
            expect(Math.abs(ticketPrecision(row) - row.ticket_precision), `${id} ticket precision`).toBeLessThanOrEqual(5.0001e-5);
            // lift is recomputed from inputs already rounded to 4 decimals / 6 significant digits.
            expect(Math.abs(lift(row) / row.alarm_lift - 1), `${id} lift`).toBeLessThan(2e-3);
            expect(missed(row), `${id} missed`).toBe(row.n_events - row.caught);
            expect(savingsShare(row, 10), `${id} savings share`)
                .toBeCloseTo((row.caught * 9 - row.fp_episodes) / (row.n_events * 10), 12);
            expect(findRow(rows as never, row.model_id, row.k, row.window), `${id} findRow`).toBe(row);
        }
    });

    test('the r slider is exact at its ends and at the default, and monotone in between', () => {
        expect(rFromSlider(0)).toBe(1);
        expect(rFromSlider(1)).toBe(10);
        expect(rFromSlider(2)).toBe(100);
        let prev = 0;
        for (let i = 0; i <= 200; i++) {
            const x = i / 100;
            const r = rFromSlider(x);
            expect(r, `r at x=${x}`).toBeGreaterThanOrEqual(prev);
            expect(Math.abs(r / 10 ** x - 1), `r at x=${x} tracks 10^x`).toBeLessThan(0.01);
            prev = r;
        }
    });

    test('fold rows do not add up to the "all" row', () => {
        const rows: Json[] = read('topk_explorer').rows;
        const meta = read('meta').rows[0];
        const sel = rows.filter((r) => r.model_id === 'r2_retrained' && r.k === 100);
        const folds = sel.filter((r) => r.window !== 'all').reduce((s, r) => s + r.n_events, 0);
        const all = sel.find((r) => r.window === 'all').n_events;
        expect(folds).toBe(meta.derived.fold_events_sum);
        expect(folds).toBeGreaterThan(all);
    });
});

// ---------------------------------------------------------------------------------------------
// 1–3, 6 (page part): per language, in both projects
// ---------------------------------------------------------------------------------------------
for (const lang of LANGS) {
    test.describe(`${pagePath(lang)}`, () => {
        test('loads, hydrates cleanly and does not scroll sideways', async ({ page }) => {
            const errors: string[] = [];
            page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
            page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });

            const res = await page.goto(pagePath(lang));
            expect(res?.status()).toBe(200);
            await expect(page.locator('html')).toHaveAttribute('lang', lang);
            await waitForFigures(page);
            await page.waitForLoadState('networkidle');

            const { scrollWidth, innerWidth } = await overflow(page);
            expect(scrollWidth, `overflows by ${scrollWidth - innerWidth}px`).toBeLessThanOrEqual(innerWidth + 1);
            expect(errors, 'no page or console errors').toEqual([]);
        });

        // 1 -----------------------------------------------------------------------------------
        test('every digit in the article is sourced from JSON', async ({ page }) => {
            await page.goto(pagePath(lang));
            await waitForFigures(page);

            const body = await page.locator('body').innerText();
            expect(body, 'no unresolved token').not.toContain('{{');
            expect(body, 'no unresolved token').not.toContain('}}');

            const audit = await page.evaluate(({ allow, files }) => {
                const root = document.querySelector('[data-bb-article]');
                if (!root) return { stray: ['<no [data-bb-article]>'], badSrc: [] as string[], tagged: 0 };
                const stray: string[] = [];
                const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
                for (let node = walker.nextNode(); node; node = walker.nextNode()) {
                    const el = node.parentElement;
                    if (!el || el.closest('[data-num], svg, script, style')) continue;
                    let text = node.nodeValue ?? '';
                    for (const lit of allow) text = text.split(lit).join(' ');
                    if (/\p{N}/u.test(text)) stray.push((node.nodeValue ?? '').trim().slice(0, 140));
                }
                const tagged = Array.from(root.querySelectorAll('[data-num]'));
                const badSrc = tagged
                    .map((el) => el.getAttribute('data-src') ?? '')
                    .filter((src) => !files.some((f) => src === f || src.startsWith(`${f}.`) || src.startsWith(`${f}[`)));
                return { stray, badSrc, tagged: tagged.length };
            }, { allow: DIGIT_ALLOWLIST, files: [...FILES] });

            expect(audit.stray, 'digits outside [data-num] and off the allow-list').toEqual([]);
            expect(audit.badSrc, 'data-src must name one of the six JSON files').toEqual([]);
            // 182 tokens per template, before the KPI strip, the timeline, the tables and the explorer.
            expect(audit.tagged).toBeGreaterThanOrEqual(182);
        });

        // 2 -----------------------------------------------------------------------------------
        test('anchor values match numbers recomputed from the raw JSON', async ({ page, request }) => {
            const d = await fetchAll(request);
            const meta = d.meta.rows[0];
            const fleet: Json[] = d.fleet_monthly.rows;
            const flags: Json[] = d.smart_signal.rows.filter((r: Json) => r.kind === 'flag');
            const brands = flags.filter((r) => r.brand_id !== 'all');
            const folds: Json[] = d.backtest_folds.rows;
            const retrained = folds.filter((r) => r.model_id === 'r2_retrained');
            const evalRows: Json[] = d.model_eval.rows;
            const top = topkRow(d.topk_explorer, 'r2_retrained', 100, 'all');
            const TOP = 'topk_explorer[model_id=r2_retrained,k=100,window=all]';

            const driveDays = fleet.reduce((s, r) => s + r.drive_days, 0);
            const failures = fleet.reduce((s, r) => s + r.failures, 0);
            const brandFailures = brands.reduce((s, r) => s + r.failures, 0);
            const brandSignalEver = brands.reduce((s, r) => s + r.failures_with_signal_ever, 0);
            const dec2025 = fleet.find((r) => r.month === '2025-12');
            const apr2026 = fleet.find((r) => r.month === '2026-04');
            const day0 = d.smart_signal.rows.find((r: Json) => r.kind === 'trajectory' && r.grp === 'failed' && r.days_before === 0);
            const fold5 = retrained.find((r) => r.fold === 5);
            const r2 = evalRows.find((r) => r.section === 'ranking' && r.model_id === 'r2_lgbm');
            const rawCal = evalRows.find((r) => r.section === 'calibration' && r.variant_id === 'raw_sampled');
            const r0Rule = evalRows.find((r) => r.section === 'operating_points' && r.op_id === 'rule_any_critical');
            const gaps = retrained.map((r) => daysBetween(r.train_end, r.test_start) - 1);
            const prAucMean = retrained.reduce((s, r) => s + r.pr_auc, 0) / retrained.length;

            // Cross-file sanity first: the independent derivations must agree with each other.
            expect(brandFailures).toBe(failures);
            expect(failures).toBe(meta.scope.failures);
            expect(top.tp_episodes + top.fp_episodes).toBe(top.n_episodes);

            const anchors: Array<[src: string, text: string]> = [
                // scope: totals re-added from the 18 monthly rows
                ['meta.scope.data_hdd_drive_days', int(lang, driveDays)],
                ['meta.scope.failures', int(lang, failures)],
                ['meta.scope.min_date', date(lang, fleet[0].month + '-01')],
                // fleet AFR = failures / drive-days × 365 × 100
                ['meta.derived.fleet_afr', pp(lang, (failures * 365 * 100) / driveDays, 3)],
                // silent failures, re-added from the four brand rows
                ['meta.derived.silent_failure_rows', int(lang, brandFailures - brandSignalEver)],
                ['meta.derived.silent_failure_share', pct(lang, 1 - brandSignalEver / brandFailures, 2)],
                ['meta.derived.fail_day_signal_n', int(lang, day0.n)],
                ['meta.derived.fail_day_signal_share', pct(lang, day0.n_pos / day0.n, 1)],
                // the two extreme months
                ['fleet_monthly[month=2025-12].failures', int(lang, dec2025.failures)],
                ['fleet_monthly[month=2025-12].failure_oe', dec(lang, dec2025.failure_oe, 3)],
                ['fleet_monthly[month=2026-04].failures', int(lang, apr2026.failures)],
                ['fleet_monthly[month=2026-04].failure_oe', dec(lang, apr2026.failure_oe, 3)],
                // Fold 5: base rate from the backtest mart, ranking and calibration from metrics.json
                ['meta.split.showcase_test.base_rate', pct(lang, fold5.base_rate, 3)],
                ['model_eval[section=ranking,model_id=r2_lgbm].pr_auc_pop', dec(lang, r2.pr_auc_pop, 4)],
                ['model_eval[section=calibration,variant_id=raw_sampled].pred_obs_ratio', dec(lang, rawCal.pred_obs_ratio, 3)],
                ['model_eval[section=operating_points,model_id=r0_level,op_id=rule_any_critical].approx_alarms_per_day', int(lang, r0Rule.approx_alarms_per_day)],
                // walk-forward: mean PR-AUC and the real embargo, from the ten fold rows
                ['meta.derived.pr_auc_retrained_mean', dec(lang, prAucMean, 4)],
                ['meta.derived.fold_gap_days_min', int(lang, Math.min(...gaps))],
                ['meta.derived.fold_gap_days_max', int(lang, Math.max(...gaps))],
                // Top-K replay, R2 Retrained, K = 100, all windows
                [`${TOP}.caught`, int(lang, top.caught)],
                [`${TOP}.n_events`, int(lang, top.n_events)],
                [`${TOP}.disk_recall`, pct(lang, top.caught / top.n_events, 1)],
                [`${TOP}.ticket_precision`, pct(lang, top.tp_episodes / top.n_episodes, 1)],
                [`${TOP}.break_even_ratio`, dec(lang, 1 + top.fp_episodes / top.caught, 2)],
                [`${TOP}.net_savings_r10`, int(lang, top.caught * 9 - top.fp_episodes)],
            ];

            await page.goto(pagePath(lang));
            await expect(page.locator('[data-bb-article]')).toBeVisible();
            for (const [src, text] of anchors) await expectSourced(page, src, text);

            // The headline definition is the mart's (per failure record), not notebook 01's (per drive).
            const article = await page.locator('[data-bb-article]').innerText();
            expect(article).not.toContain(dec(lang, meta.notebook_b.nb01_silent_failure_share_pct.value, 2));

            // The KPI strip shows the four headline values.
            await expect(page.locator('[data-bb-slot="kpis"] [data-bb-kpi]')).toHaveCount(meta.kpis.length);
            const kpis = page.locator('[data-bb-slot="kpis"]');
            await expect(kpis).toContainText(int(lang, driveDays));
            await expect(kpis).toContainText(pct(lang, 1 - brandSignalEver / brandFailures, 2));
            await expect(kpis).toContainText(pct(lang, top.caught / top.n_events, 1));
        });

        // 3 -----------------------------------------------------------------------------------
        test('Top-K explorer: defaults, formulas and every control', async ({ page, request }) => {
            const d = await fetchAll(request);
            const ex = d.meta.rows[0].explorer;
            const explorer = page.locator('[data-bb-explorer]');
            const metric = (id: string) => explorer.locator(`[data-bb-metric="${id}"]`);
            const readout = (id: string) => explorer.locator(`[data-bb-readout="${id}"]`);
            const kInput = explorer.locator('input[type="range"][data-bb-control="k"]');
            const rInput = explorer.locator('input[type="range"][data-bb-control="r"]');
            const windowSelect = explorer.locator('select[data-bb-control="window"]');
            const radio = (id: string) => explorer.locator(`[data-bb-control="model"] [role="radio"][data-value="${id}"]`);

            /** Every metric on screen equals the formula applied to the one selected row. */
            const expectState = async (modelId: string, k: number, window: string, r: number) => {
                const row = topkRow(d.topk_explorer, modelId, k, window);
                const what = `${modelId}, K=${k}, ${window}, r=${r}`;
                const expectedNet = row.caught * (r - 1) - row.fp_episodes;
                await expect(metric('net'), `net for ${what}`).toHaveAttribute('data-raw', String(expectedNet));
                await expect(metric('net')).toHaveText(int(lang, expectedNet));
                expect(await raw(readout('k')), `K readout for ${what}`).toBe(k);
                expect(await raw(readout('r')), `r readout for ${what}`).toBe(r);
                expect(await raw(metric('r_star')), `r* for ${what}`).toBeCloseTo(1 + row.fp_episodes / row.caught, 9);
                await expect(metric('r_star')).toHaveText(dec(lang, 1 + row.fp_episodes / row.caught, 2));
                expect(await raw(metric('recall')), `recall for ${what}`).toBeCloseTo(row.caught / row.n_events, 9);
                expect(await raw(metric('missed')), `missed for ${what}`).toBe(row.n_events - row.caught);
                await expect(metric('missed')).toHaveText(int(lang, row.n_events - row.caught));
                expect(await raw(metric('precision')), `precision for ${what}`).toBe(row.alarm_precision);
                await expect(metric('precision')).toHaveText(pct(lang, row.alarm_precision, 2));
                expect(await raw(metric('lift')), `lift for ${what}`).toBe(row.alarm_lift);
                expect(await raw(metric('lead')), `lead for ${what}`).toBe(row.median_lead_days);
                expect(await raw(metric('fa_disks')), `false-alarm drives for ${what}`).toBe(row.fa_disks_per_month);
                expect(await raw(explorer.locator('[data-bb-submetric="ticket_precision"]')), `ticket precision for ${what}`)
                    .toBeCloseTo(row.tp_episodes / row.n_episodes, 9);
                expect(await raw(explorer.locator('[data-bb-submetric="savings_share"]')), `savings share for ${what}`)
                    .toBeCloseTo(expectedNet / (row.n_events * r), 9);
                return row;
            };

            await page.goto(pagePath(lang));
            // The section renders a skeleton until its JSON arrives; wait for the real one before scrolling.
            await expect(metric('net')).toBeVisible({ timeout: 30_000 });
            await explorer.scrollIntoViewIfNeeded();
            await expect(explorer.locator('[data-bb-metric]')).toHaveCount(8);
            await expect(explorer.locator('svg[data-bb-minichart]')).toBeVisible();

            // Defaults come from meta.explorer, and at r = 10 the browser's net is the mart's column.
            expect([ex.model_default, ex.k_default, ex.window_default, ex.r_default]).toEqual(['r2_retrained', 100, 'all', 10]);
            await expect(radio(ex.model_default)).toHaveAttribute('aria-checked', 'true');
            await expect(windowSelect).toHaveValue(ex.window_default);
            const base = await expectState('r2_retrained', 100, 'all', 10);
            expect(base.caught * 9 - base.fp_episodes).toBe(base.net_savings_r10);
            expect(Number((1 + base.fp_episodes / base.caught).toFixed(4))).toBe(base.break_even_ratio);

            // K: three stops, keyboard-operable.
            expect(ex.k_stops).toEqual([50, 100, 350]);
            await kInput.focus();
            await page.keyboard.press('ArrowRight');
            await expectState('r2_retrained', 350, 'all', 10);
            await page.keyboard.press('Home');
            await expectState('r2_retrained', 50, 'all', 10);
            await page.keyboard.press('ArrowRight');
            await expectState('r2_retrained', 100, 'all', 10);

            // r: log slider, exact at both ends. At r = 1 a caught failure saves nothing: net = −fp.
            await rInput.focus();
            await page.keyboard.press('End');
            await expectState('r2_retrained', 100, 'all', ex.r_max);
            await page.keyboard.press('Home');
            const atOne = await expectState('r2_retrained', 100, 'all', ex.r_min);
            await expect(metric('net')).toHaveText(`${MINUS}${int(lang, atOne.fp_episodes)}`);
            // One step up from the minimum: r is no longer an integer, and the page still agrees with itself.
            await page.keyboard.press('ArrowRight');
            const rStep = await raw(readout('r'));
            expect(rStep).toBeGreaterThan(1);
            expect(rStep).toBeLessThan(1.1);
            expect(await raw(metric('net'))).toBeCloseTo(atOne.caught * (rStep - 1) - atOne.fp_episodes, 6);
            await page.keyboard.press('End');

            // Scorer and window.
            await radio('r0_composite').click();
            await expect(radio('r0_composite')).toHaveAttribute('aria-checked', 'true');
            await expect(radio('r2_retrained')).toHaveAttribute('aria-checked', 'false');
            await expectState('r0_composite', 100, 'all', ex.r_max);
            await radio('r2_static').click();
            await windowSelect.selectOption('fold5');
            await expectState('r2_static', 100, 'fold5', ex.r_max);
            // Back to "all": it reads its own row, never a sum of folds.
            await windowSelect.selectOption('all');
            const all = await expectState('r2_static', 100, 'all', ex.r_max);
            expect(all.n_events).toBeLessThan(d.meta.rows[0].derived.fold_events_sum);
        });

        // 6 (page part) -----------------------------------------------------------------------
        test('is noindex', async ({ page }) => {
            await page.goto(pagePath(lang));
            const robots = await page.locator('head meta[name="robots"]').getAttribute('content');
            expect(robots ?? '').toContain('noindex');
            expect(robots ?? '').toContain('nofollow');
        });

        // 5 -----------------------------------------------------------------------------------
        test('network: same-origin static GETs only, each JSON at most once', async ({ page, baseURL }) => {
            test.setTimeout(90_000);
            const origin = new URL(baseURL!).origin;
            const requests: Array<{ url: string; method: string; type: string }> = [];
            const failed: string[] = [];
            const sockets: string[] = [];
            page.on('request', (r) => requests.push({ url: r.url(), method: r.method(), type: r.resourceType() }));
            page.on('response', (r) => { if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`); });
            page.on('requestfailed', (r) => failed.push(`failed ${r.url()} (${r.failure()?.errorText ?? ''})`));
            page.on('websocket', (ws) => sockets.push(ws.url()));

            await page.goto(pagePath(lang));
            const isDev = await page.evaluate(() => !!document.querySelector('nextjs-portal'));
            test.skip(isDev || sockets.length > 0, 'the network audit only means something against `next start`');

            await waitForFigures(page);
            // Walk the whole page so nothing lazy is left unrequested, then use the explorer.
            const height = await page.evaluate(() => document.documentElement.scrollHeight);
            for (let y = 0; y < height; y += 500) {
                await page.evaluate((top) => window.scrollTo(0, top), y);
                await page.waitForTimeout(40);
            }
            const explorer = page.locator('[data-bb-explorer]');
            await explorer.locator('input[data-bb-control="k"]').focus();
            await page.keyboard.press('ArrowRight');
            await explorer.locator('input[data-bb-control="r"]').focus();
            await page.keyboard.press('End');
            await explorer.locator('select[data-bb-control="window"]').selectOption('fold3');
            await page.waitForLoadState('networkidle');

            const http = requests.filter((r) => /^https?:/.test(r.url));
            expect(http.length).toBeGreaterThan(5);
            expect(http.filter((r) => r.method !== 'GET').map((r) => `${r.method} ${r.url}`), 'GET only').toEqual([]);
            expect(http.filter((r) => new URL(r.url).origin !== origin).map((r) => r.url), 'same origin only').toEqual([]);
            expect(sockets, 'no sockets').toEqual([]);
            expect(failed, 'no failed or 4xx/5xx responses').toEqual([]);

            // Nothing but the six files (and Next's own prefetch of prerendered payloads) is fetched by script.
            const scripted = http.filter((r) => r.type === 'fetch' || r.type === 'xhr').map((r) => new URL(r.url));
            const unexpected = scripted.filter((u) =>
                !FILES.some((f) => u.pathname === dataPath(f)) && !u.searchParams.has('_rsc'));
            expect(unexpected.map(String), 'no API calls').toEqual([]);
            expect(http.filter((r) => new URL(r.url).pathname.startsWith('/api/')).map((r) => r.url), 'no /api/').toEqual([]);

            for (const f of FILES) {
                const n = http.filter((r) => new URL(r.url).pathname === dataPath(f)).length;
                expect(n, `${dataPath(f)} requested ${n} times`).toBeLessThanOrEqual(1);
                // meta carries the labels; the other five each feed a chart or the explorer.
                if (f !== 'meta') expect(n, `${dataPath(f)} should be requested`).toBe(1);
            }
        });
    });
}

// ---------------------------------------------------------------------------------------------
// 4. 360 × 740, touch
// ---------------------------------------------------------------------------------------------
test.describe('360x740 touch', () => {
    test.use({ viewport: { width: 360, height: 740 }, hasTouch: true });
    // The mobile project already emulates a touch phone; the desktop project would only repeat it.
    test.skip(({ isMobile }) => !isMobile, 'runs in the mobile project');

    for (const lang of LANGS) {
        test(`${pagePath(lang)} fits, charts are readable and nothing traps a swipe`, async ({ page }) => {
            test.setTimeout(90_000);
            await page.goto(pagePath(lang));
            expect(await page.evaluate(() => window.innerWidth)).toBe(360);
            await waitForFigures(page);
            await page.waitForLoadState('networkidle');

            // No sideways scroll, with every chart drawn and every table in the DOM.
            const { scrollWidth, innerWidth } = await overflow(page);
            expect(scrollWidth, `overflows by ${scrollWidth - innerWidth}px`).toBeLessThanOrEqual(innerWidth + 1);

            // Six charts, each visible, as wide as its container and inside the viewport.
            for (const c of CHARTS) {
                const plot = page.locator(`[data-bb-chart="${c}"] [data-bb-plot]`);
                await plot.scrollIntoViewIfNeeded();
                await expect(plot).toBeVisible();
                const box = (await plot.boundingBox())!;
                const svg = (await plot.locator('svg.main-svg').first().boundingBox())!;
                expect(box.x, `${c} left edge`).toBeGreaterThanOrEqual(0);
                expect(box.x + box.width, `${c} right edge`).toBeLessThanOrEqual(361);
                expect(box.width, `${c} is not squeezed`).toBeGreaterThanOrEqual(280);
                expect(box.height, `${c} has a fixed height`).toBeGreaterThanOrEqual(200);
                expect(Math.abs(svg.width - box.width), `${c} drawing matches its container`).toBeLessThanOrEqual(2);
                expect(svg.x + svg.width, `${c} drawing right edge`).toBeLessThanOrEqual(361);
            }

            // A swipe that starts on a chart scrolls the page (Plotly must not swallow the gesture).
            // Real touch points through CDP, so the browser's own gesture recogniser decides.
            const cdp = await page.context().newCDPSession(page);
            const swipeUpFrom = async (target: Locator, what: string) => {
                await target.evaluate((el) => el.scrollIntoView({ block: 'center' }));
                await page.waitForTimeout(150);
                const box = (await target.boundingBox())!;
                const x = Math.round(box.x + box.width / 2);
                const y = Math.round(box.y + box.height / 2);
                const before = await page.evaluate(() => window.scrollY);
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
                for (let i = 1; i <= 13; i++) {
                    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - i * 20 }] });
                    await page.waitForTimeout(16);
                }
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
                await expect
                    .poll(() => page.evaluate(() => window.scrollY), { message: `a swipe over ${what} scrolls the page` })
                    .toBeGreaterThan(before + 120);
            };
            // Control: the same gesture over plain text, so a failure below means the chart, not the tool.
            await swipeUpFrom(page.locator('[data-bb-article] h2').first(), 'a heading');
            for (const c of CHARTS) {
                await swipeUpFrom(page.locator(`[data-bb-chart="${c}"] [data-bb-plot]`), c);
            }
            await swipeUpFrom(page.locator('[data-bb-explorer] svg[data-bb-minichart]'), 'the explorer mini chart');

            // Controls: big enough to hit, and they answer taps.
            const explorer = page.locator('[data-bb-explorer]');
            const kInput = explorer.locator('input[data-bb-control="k"]');
            const rInput = explorer.locator('input[data-bb-control="r"]');
            const readout = (id: string) => explorer.locator(`[data-bb-readout="${id}"]`);
            await kInput.evaluate((el) => el.scrollIntoView({ block: 'center' }));
            for (const control of [
                kInput,
                rInput,
                explorer.locator('select[data-bb-control="window"]'),
                ...(await explorer.locator('[data-bb-control="model"] [role="radio"]').all()),
            ]) {
                const b = (await control.boundingBox())!;
                expect(b.height, 'touch target height').toBeGreaterThanOrEqual(44);
                expect(b.x + b.width, 'control stays in the viewport').toBeLessThanOrEqual(361);
            }

            const tapAt = async (input: Locator, fraction: number) => {
                await input.evaluate((el) => el.scrollIntoView({ block: 'center' }));
                const b = (await input.boundingBox())!;
                await page.touchscreen.tap(b.x + b.width * fraction, b.y + b.height / 2);
            };
            await tapAt(kInput, 0.97);
            await expect(readout('k')).toHaveAttribute('data-raw', '350');
            await tapAt(kInput, 0.03);
            await expect(readout('k')).toHaveAttribute('data-raw', '50');
            await tapAt(rInput, 0.97);
            await expect.poll(() => raw(readout('r')), { message: 'tap near the right end raises r' }).toBeGreaterThan(50);
            await tapAt(rInput, 0.03);
            await expect.poll(() => raw(readout('r')), { message: 'tap near the left end lowers r' }).toBeLessThan(2);

            const radio = explorer.locator('[data-bb-control="model"] [role="radio"][data-value="r0_composite"]');
            await radio.tap();
            await expect(radio).toHaveAttribute('aria-checked', 'true');

            // Still no sideways scroll after interacting.
            const after = await overflow(page);
            expect(after.scrollWidth).toBeLessThanOrEqual(after.innerWidth + 1);
        });
    }
});

// ---------------------------------------------------------------------------------------------
// 6. Privacy: a hidden preview route
// ---------------------------------------------------------------------------------------------
test.describe('privacy', () => {
    test('the sitemap does not list the page', async ({ request }) => {
        const res = await request.get('/sitemap.xml');
        expect(res.status()).toBe(200);
        const xml = await res.text();
        expect(xml).toContain('<urlset');
        expect(xml.toLowerCase()).not.toContain('backblaze');
    });

    for (const home of ['/', '/tr']) {
        test(`${home} links to the Backblaze case study preview with valid section anchors`, async ({ page, request }) => {
            const html = await (await request.get(home)).text();
            expect(html).toContain('projects/backblaze');
            await page.goto(home);
            const links = page.locator('a[href*="projects/backblaze" i]');
            await expect(links.first()).toBeVisible();
            const hrefs = await links.evaluateAll((els) => els.map((e) => e.getAttribute('href') || ''));
            const hashes = [...new Set(hrefs.map((h) => h.split('#')[1]).filter(Boolean))];
            expect(hashes.length, 'homepage should carry section anchor links').toBeGreaterThan(0);
            const target = home === '/tr' ? '/tr/projects/backblaze' : '/projects/backblaze';
            await page.goto(target);
            for (const hash of hashes) {
                await expect(page.locator(`#${hash}`), `anchor #${hash} must exist on ${target}`).toHaveCount(1);
            }
        });
    }
});
