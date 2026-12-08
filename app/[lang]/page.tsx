import { getBlogPosts } from '@/lib/mdx';
import FinalHome from '@/app/_site/FinalHome';
import type { HomeBackblaze } from '@/app/_site/home/BackblazeCard';
import { getBackblazeData } from '@/app/_site/backblaze/data';
import { findRow } from '@/app/_site/backblaze/explorer-math';
import { getReportData } from '@/app/_site/report/site-data';
import { WRITING_ENABLED } from '@/app/_site/writing-config';
import type { Metadata } from 'next';
import { pageSeo, type LangParams } from '@/app/_site/seo';
import { site } from '@/app/_site/site-config';

// The homepage shares its segment with the root layout, and a layout's title.template only
// reaches the segments below it, so the brand suffix is added here.
export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
    const base = pageSeo((await params).lang, '');
    return typeof base.title === 'string'
        ? { ...base, title: { absolute: site.title.template.replace('%s', base.title) } }
        : base;
}

// The homepage figure and metric strip come from public/site_data.json — the single clean v2 export.
export default async function Page() {
    const recentPosts = WRITING_ENABLED ? getBlogPosts().slice(0, 3) : [];
    const [d, bb] = await Promise.all([getReportData(), getBackblazeData()]);
    const curve = (d?.drivers?.age_price ?? []).map((r: any) => ({ x: r.age, price: r.median / 1e6 }));
    const lgb = d?.model?.comparison?.lightgbm;
    const metrics = lgb && d?.overview?.n_listings
        ? { listings: d.overview.n_listings, r2: lgb.r2, mape: lgb.mape, mae: lgb.mae }
        : null;
    const ovb = d?.model?.overall_vs_baseline;
    const baseline = ovb?.baseline_mae && ovb?.improvement_pct != null
        ? { baselineMae: ovb.baseline_mae, improvementPct: ovb.improvement_pct }
        : null;
    const bbMeta = bb.meta.rows[0];
    const kDef = bbMeta.explorer.k_default;
    const winDef = bbMeta.explorer.window_default;
    const r0 = findRow(bb.topk_explorer.rows, 'r0_composite', kDef, winDef);
    const r2 = findRow(bb.topk_explorer.rows, 'r2_retrained', kDef, winDef);
    const backblaze: HomeBackblaze = {
        driveDays: bbMeta.scope.data_hdd_drive_days,
        models: bbMeta.scope.data_hdd_models,
        failedDrives: bbMeta.scope.failed_drives,
        nDays: r2.n_days,
        nMonths: bbMeta.scope.n_months,
        oeOutMonths: bbMeta.derived.oe_ci_excludes_one_months,
        oeExtremeMonths: bbMeta.derived.oe_extreme_months,
        embargoDays: bbMeta.split.showcase.embargo_days,
        budgetK: kDef,
        rDefault: bbMeta.explorer.r_default,
        rMin: bbMeta.explorer.r_min,
        rMax: bbMeta.explorer.r_max,
        r0: {
            caught: r0.caught,
            nEvents: r0.n_events,
            fpEpisodes: r0.fp_episodes,
            ticketPrecision: r0.ticket_precision,
            alarmLift: r0.alarm_lift,
        },
        r2: {
            caught: r2.caught,
            nEvents: r2.n_events,
            fpEpisodes: r2.fp_episodes,
            ticketPrecision: r2.ticket_precision,
            alarmLift: r2.alarm_lift,
        },
        months: bb.fleet_monthly.rows.map((m) => ({
            month: m.month,
            oe: m.failure_oe,
            lo: m.failure_oe_lo,
            hi: m.failure_oe_hi,
            pending: m.label_status === 'pending',
        })),
    };
    return <FinalHome recentPosts={recentPosts} curve={curve} metrics={metrics} baseline={baseline} backblaze={backblaze} />;
}
