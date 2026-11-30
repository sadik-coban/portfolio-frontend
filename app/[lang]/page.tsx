import { getBlogPosts } from '@/lib/mdx';
import FinalHome from '@/app/_site/FinalHome';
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
    const d = await getReportData();
    const curve = (d?.drivers?.age_price ?? []).map((r: any) => ({ x: r.age, price: r.median / 1e6 }));
    const lgb = d?.model?.comparison?.lightgbm;
    const metrics = lgb && d?.overview?.n_listings
        ? { listings: d.overview.n_listings, r2: lgb.r2, mape: lgb.mape, mae: lgb.mae }
        : null;
    const ovb = d?.model?.overall_vs_baseline;
    const baseline = ovb?.baseline_mae && ovb?.improvement_pct != null
        ? { baselineMae: ovb.baseline_mae, improvementPct: ovb.improvement_pct }
        : null;
    return <FinalHome recentPosts={recentPosts} curve={curve} metrics={metrics} baseline={baseline} />;
}
