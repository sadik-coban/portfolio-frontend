import type { Metadata } from 'next';
import CaseStudy from '@/app/_site/backblaze/CaseStudy';
import { getBackblazeData } from '@/app/_site/backblaze/data';
import { getCaseStudy } from '@/app/_site/backblaze/source';
import type { Lang } from '@/app/_site/backblaze/types';
import { pageSeo, type LangParams } from '@/app/_site/seo';
import { site } from '@/app/_site/site-config';

// Backblaze case study — a hidden preview. Deliberately absent from site.pages (so sitemap.ts never
// lists it) and from the homepage's project list, and marked noindex/nofollow. Both languages are
// prerendered: [lang]/layout.tsx supplies the params and nothing here reads headers or cookies.
//
// All text — numbers included — is rendered at build time from content/backblaze/*.md.tmpl and the
// six JSON files in public/backblaze/data/ (source.ts, data.ts).

const PATH = '/projects/backblaze';

/** Kept free of digits on purpose: every number on this page comes from the JSON. */
const DESCRIPTION: Record<Lang, string> = {
    en: 'Backblaze drive-failure case study: a drifting base rate, the counter-based SMART signal ceiling, temporal validation with an embargo, and a fixed Top-K alarm budget. Every number is rendered from the exported data.',
    tr: 'Backblaze disk arızası vaka çalışması: kayan taban oran, sayaç tabanlı SMART sinyal tavanı, ambargolu zamansal doğrulama ve sabit bir Top-K alarm bütçesi. Her sayı dışa aktarılan veriden render ediliyor.',
};

const toLang = (lang: string): Lang => (lang === 'tr' ? 'tr' : 'en');

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
    const lang = toLang((await params).lang);
    const base = pageSeo(lang, PATH);
    // The H1 of the template: same words as the page heading, no second copy to keep in sync.
    const { title } = await getCaseStudy(lang);
    const description = DESCRIPTION[lang];
    return {
        ...base,
        title: { absolute: site.title.template.replace('%s', title) },
        description,
        openGraph: { ...base.openGraph, title, description },
        twitter: { card: 'summary', title, description },
        robots: { index: false, follow: false },
    };
}

export default async function Page({ params }: LangParams) {
    const lang = toLang((await params).lang);
    const [doc, data] = await Promise.all([getCaseStudy(lang), getBackblazeData()]);
    return <CaseStudy lang={lang} doc={doc} meta={data.meta.rows[0]} folds={data.backtest_folds.rows} />;
}
