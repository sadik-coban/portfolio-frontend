"use client";

import { useState } from 'react';
import Link from 'next/link';
import { GithubIcon, LinkedinIcon } from '@/components/ui/social-icons';
import { useLang, LangSwitch, localize } from './i18n';
import { jumpToSection } from './jump';
import { Monogram } from './Monogram';
import { site } from './site-config';
import { StatisticalBackdrop } from './home/StatisticalBackdrop';
import { BackblazeCard, type HomeBackblaze } from './home/BackblazeCard';

/** Headline model metrics read server-side from public/site_data.json. */
export type HomeMetrics = { listings: number; r2: number; mape: number; mae: number };
export type HomeBaseline = { baselineMae: number; improvementPct: number };
type ChartId = 'shap' | 'pred' | 'interval';

export default function FinalHome({
    metrics,
    baseline,
    backblaze,
}: {
    recentPosts?: any[];
    curve?: { x: number; price: number }[];
    metrics: HomeMetrics | null;
    baseline?: HomeBaseline | null;
    backblaze?: HomeBackblaze | null;
}) {
    const { lang } = useLang();
    const L = (tr: string, en: string) => (lang === 'tr' ? tr : en);
    const [copied, setCopied] = useState(false);
    const [activeChart, setActiveChart] = useState<ChartId>('shap');
    const copyEmail = async () => {
        try {
            await navigator.clipboard.writeText(site.social.email);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            // ignore clipboard errors
        }
    };
    const loc = lang === 'tr' ? 'tr-TR' : 'en-US';
    const fmtDec = (n: number, d: number) =>
        n.toLocaleString(loc, { minimumFractionDigits: d, maximumFractionDigits: d });

    const mListings = metrics ? metrics.listings.toLocaleString(loc) : (lang === 'tr' ? '29.988' : '29,988');
    const mR2 = metrics ? fmtDec(metrics.r2, 4) : (lang === 'tr' ? '0,9745' : '0.9745');
    const mMape = metrics
        ? (lang === 'tr' ? `%${fmtDec(metrics.mape, 2)}` : `${fmtDec(metrics.mape, 2)}%`)
        : (lang === 'tr' ? '%6,49' : '6.49%');
    const mMae = metrics
        ? '₺' + Math.round(metrics.mae / 1000).toLocaleString(loc) + 'K'
        : '₺110K';
    const mBaseMae = baseline
        ? '₺' + Math.round(baseline.baselineMae / 1000).toLocaleString(loc) + 'K'
        : '₺191K';
    const mImpPct = baseline ? Math.round(baseline.improvementPct) : 43;
    const maeBarWidth = baseline && metrics
        ? Math.max(12, Math.min(92, Math.round((metrics.mae / baseline.baselineMae) * 100)))
        : 57;

    const charts: {
        id: ChartId;
        label: string;
        src: string;
        caption: string;
    }[] = [
        {
            id: 'shap',
            label: 'SHAP',
            src: `/report-figures/car-price/home/${lang}-shap.svg`,
            caption: L(
                '29.988 ilanın kat dışı SHAP katkıları · en etkili 10 öznitelik',
                'Out-of-fold SHAP impact across 29,988 listings · top 10 features',
            ),
        },
        {
            id: 'pred',
            label: L('Tahmin vs Gerçek', 'Pred vs Actual'),
            src: `/report-figures/car-price/home/${lang}-pred-vs-true.svg`,
            caption: L(
                'Kat dışı tahmin ve gerçek ilan fiyatı yoğunluğu',
                'Out-of-fold prediction vs actual listing price density',
            ),
        },
        {
            id: 'interval',
            label: L('%90 Aralık', '90% Interval'),
            src: `/report-figures/car-price/home/${lang}-interval.svg`,
            caption: L(
                'Fiyat çeyrekleri, emsalsiz ilanlar ve ileri test kapsaması',
                'Coverage across quartiles, comparable-less cars, and forward test',
            ),
        },
    ];
    const currentChart = charts.find((c) => c.id === activeChart) ?? charts[0];

    const introLinkCls =
        'font-medium text-[#1a1a1a] underline decoration-[#047857]/45 decoration-[1.5px] underline-offset-[4px] transition-colors hover:text-[#047857] hover:decoration-[#047857]';

    const intro = lang === 'tr' ? (
        <>
            Marmara Üniversitesi İstatistik Bölümü 4. sınıf öğrencisiyim. İstatistiksel modelleme ve tablo verisiyle makine öğrenmesi üzerine çalışıyor;{' '}
            <a href="https://cran.r-project.org/package=MFF" target="_blank" rel="noopener noreferrer" className={introLinkCls}>R paketleri</a>,{' '}
            <Link href={localize('/projects/car-price/predict', lang)} className={introLinkCls}>canlı API servisleri</Link>{' '}
            ve{' '}
            <Link href={localize('/projects/car-price/report/technical', lang)} className={introLinkCls}>teknik raporlar</Link>{' '}
            geliştiriyorum.
        </>
    ) : (
        <>
            Senior-year Statistics student at Marmara University in Istanbul. I work on statistical modelling, tabular machine learning, and shipping models as usable tools, from{' '}
            <a href="https://cran.r-project.org/package=MFF" target="_blank" rel="noopener noreferrer" className={introLinkCls}>R packages on CRAN</a>{' '}
            to{' '}
            <Link href={localize('/projects/car-price/predict', lang)} className={introLinkCls}>FastAPI services</Link>{' '}
            and{' '}
            <Link href={localize('/projects/car-price/report/technical', lang)} className={introLinkCls}>technical reports</Link>.
        </>
    );

    const car = {
        title: L('İkinci El Araç Piyasası Fiyat Tahmini', 'Used Car Market Analysis'),
        summary: L(
            'Türkiye ikinci el pazarından toplanıp tekilleştirilmiş BMW ve Audi ilanları üzerinde LightGBM ve TF-IDF+SVD ile kurduğum fiyat tahmin sistemi. Kat dışı hata değerlendirmesi, araca özel %90 aralıklar, SHAP analizi ve canlı FastAPI servisi içerir.',
            'End-to-end pricing system built on deduplicated Turkish BMW and Audi listings with LightGBM and TF-IDF+SVD text features. Evaluates errors out-of-fold and serves vehicle-adaptive 90% intervals, SHAP explanations, and a live FastAPI backend.',
        ),
        links: [
            { label: L('Genel bakış', 'Overview'), href: '/projects/car-price' },
            { label: L('Pano', 'Dashboard'), href: '/projects/car-price/dashboard' },
            { label: L('Karar notu', 'Decision note'), href: '/projects/car-price/report' },
            { label: L('Teknik rapor', 'Technical report'), href: '/projects/car-price/report/technical' },
        ],
    };

    const mff = {
        title: 'MFF: Meta Fuzzy Functions',
        badge: 'CRAN · R',
        summaryPre: L(
            'Bulanık meta-topluluk modellemesi için CRAN’de yayımlanan R paketi. Birden fazla temel öğrenicinin tahminlerini doğrulama uzayında öğrenilen üyelik ağırlıklarıyla birleştirir; hiperparametre ayarı ve değerlendirme iş akışları sunar. Yazar: ',
            'CRAN R package for fuzzy meta-ensemble modelling. Combines predictions from multiple base learners using membership weights learned in validation prediction space, with built-in tuning and evaluation workflows. Written by ',
        ),
        summaryAuthor: 'Nihat Tak',
        summaryPost: L('; katkıda bulunan (ctb) olarak yer alıyorum.', '; I am a contributor (ctb).'),
        links: [
            { label: 'CRAN', href: 'https://cran.r-project.org/package=MFF' },
            { label: L('PDF kılavuz', 'PDF manual'), href: 'https://cran.r-project.org/web/packages/MFF/MFF.pdf' },
        ],
    };

    const dsc = {
        title: L('DSC Marmara Web Platformu', 'DSC Marmara Web Platform'),
        badge: L('400+ üye', '400+ members'),
        summary: L(
            'Proje Koordinatörü olarak görev yaptığım Marmara Üniversitesi Veri Bilimi Kulübü’nün (400+ üye) iki dilli Next.js web sitesi ve altyapısı. MDX blog, Zoho Mail API, Cloudflare DNS ve Vercel üzerinde çalışır.',
            'Bilingual Next.js website and infrastructure for Marmara University’s 400+ member Data Science Club, where I serve as Project Coordinator. Built with MDX, Zoho Mail API, Cloudflare DNS, and Vercel.',
        ),
        links: [
            { label: 'dscmarmara.com.tr', href: 'https://www.dscmarmara.com.tr' },
            { label: L('GitHub deposu', 'Source on GitHub'), href: 'https://github.com/dscmarmara/website' },
        ],
    };

    return (
        <div className="min-h-screen bg-[#f7f6f3] text-[#1a1a1a]">
            {/* Airy opening stage with subtle Gaussian density & CI whisker backdrop */}
            <section className="relative flex min-h-[78vh] flex-col justify-between overflow-hidden border-b border-[#e5e2dc]">
                <StatisticalBackdrop />

                <header className="relative z-10 mx-auto flex w-full max-w-[1040px] items-center justify-between px-6 py-5">
                    <Monogram />
                    <nav className="flex items-center gap-5 text-[13.5px] font-medium text-[#5f5f5a]">
                        <a href="#work" onClick={(e) => jumpToSection(e, 'work')} className="hover:text-[#1a1a1a] transition-colors">{L('Çalışmalar', 'Work')}</a>
                        <a href="#about" onClick={(e) => jumpToSection(e, 'about')} className="hover:text-[#1a1a1a] transition-colors">{L('Hakkımda', 'About')}</a>
                        <a href={site.social.github} target="_blank" rel="noopener noreferrer" className="hidden sm:inline hover:text-[#1a1a1a] transition-colors">GitHub ↗</a>
                        <a href={site.social.linkedin} target="_blank" rel="noopener noreferrer" className="hidden sm:inline hover:text-[#1a1a1a] transition-colors">LinkedIn ↗</a>
                        <LangSwitch />
                    </nav>
                </header>

                <div className="relative z-10 mx-auto max-w-[660px] px-6 py-12 text-center">
                    <h1 className="text-[42px] font-bold leading-[1.06] tracking-[-0.04em] text-[#1a1a1a] md:text-[54px]">
                        {site.brand}
                    </h1>
                    <p className="mx-auto mt-5 max-w-[54ch] text-[16px] leading-[1.7] text-[#454540] md:text-[16.5px]">
                        {intro}
                    </p>

                    <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                        <a
                            href="#work"
                            onClick={(e) => jumpToSection(e, 'work')}
                            className="inline-flex h-10 items-center rounded-[8px] bg-[#1a1a1a] px-5 text-[13.5px] font-semibold text-[#f7f6f3] transition-opacity hover:opacity-90"
                        >
                            {L('Çalışmaları gör ↓', 'Selected work ↓')}
                        </a>
                    </div>
                    <div className="mt-4 flex items-center justify-center gap-5 text-[13px] font-medium text-[#5f5f5a] sm:hidden">
                        <a href={site.social.github} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:text-[#1a1a1a] transition-colors">
                            <GithubIcon size={14} className="shrink-0" />
                            <span>GitHub</span>
                        </a>
                        <span aria-hidden="true" className="text-[#ccc8c0]">·</span>
                        <a href={site.social.linkedin} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:text-[#1a1a1a] transition-colors">
                            <LinkedinIcon size={14} className="shrink-0" />
                            <span>LinkedIn</span>
                        </a>
                    </div>
                </div>

                <div className="relative z-10 pb-6 text-center">
                    <a
                        href="#work"
                        onClick={(e) => jumpToSection(e, 'work')}
                        aria-label={L('Çalışmalara kaydır', 'Scroll to work')}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[15px] text-[#86857e] transition-colors hover:bg-[#eceae3] hover:text-[#1a1a1a]"
                    >
                        ↓
                    </a>
                </div>
            </section>

            {/* Open 1040px projects showcase */}
            <main id="work" className="mx-auto max-w-[1040px] scroll-mt-6 px-6">
                <div className="pt-12 font-mono text-[11px] uppercase tracking-[0.12em] text-[#86857e]">
                    {L('01 · Seçili Çalışmalar', '01 · Selected Work')}
                </div>

                {/* Primary project: open 2-col split, no boxed card */}
                <article className="grid grid-cols-1 items-center gap-8 border-b border-[#e5e2dc] pt-6 pb-12 lg:grid-cols-[0.95fr_1.05fr] lg:gap-10">
                    <div>
                        <div className="flex items-baseline justify-between gap-4">
                            <h2 className="text-[22px] font-bold tracking-[-0.025em] text-[#1a1a1a]">
                                <Link href={localize('/projects/car-price', lang)} className="hover:text-[#047857] transition-colors">
                                    {car.title}
                                </Link>
                            </h2>
                            <span className="shrink-0 font-mono text-[12px] text-[#86857e]">2026</span>
                        </div>
                        <p className="mt-2.5 text-[15px] leading-[1.65] text-[#454540]">
                            {car.summary}
                        </p>

                        {/* Native 2-bar MAE comparison + OOF metrics */}
                        <div className="mt-5 border-y border-[#e7e4de] py-3.5">
                            <div className="mb-2 flex items-baseline justify-between font-mono text-[10.5px] text-[#86857e]">
                                <span>{L('5-KAT ÇAPRAZ DOĞRULAMA · MAE', '5-FOLD OUT-OF-FOLD · MAE')}</span>
                                <span className="font-semibold text-[#047857]">
                                    {L(`Emsale göre −%${mImpPct} hata`, `−${mImpPct}% vs. baseline`)}
                                </span>
                            </div>
                            <div className="space-y-2">
                                <div className="flex items-center gap-3">
                                    <span className="w-[146px] shrink-0 text-[12.5px] text-[#5f5f5a]">
                                        {L('Emsal medyanı', 'Comparable median')}
                                    </span>
                                    <div className="h-2 min-w-0 flex-1 overflow-hidden rounded-[3px] bg-[#e7e4de]">
                                        <div className="h-full w-full rounded-[3px] bg-[#bfbcb4]" />
                                    </div>
                                    <span className="w-[48px] shrink-0 text-right font-mono text-[12px] tabular-nums text-[#5f5f5a]">
                                        {mBaseMae}
                                    </span>
                                </div>
                                <div className="flex items-center gap-3">
                                    <span className="w-[146px] shrink-0 text-[12.5px] font-medium text-[#1a1a1a]">
                                        LightGBM · TF-IDF+SVD
                                    </span>
                                    <div className="h-2 min-w-0 flex-1 overflow-hidden rounded-[3px] bg-[#e7e4de]">
                                        <div className="h-full rounded-[3px] bg-[#047857]" style={{ width: `${maeBarWidth}%` }} />
                                    </div>
                                    <span className="w-[48px] shrink-0 text-right font-mono text-[12px] font-semibold tabular-nums text-[#047857]">
                                        {mMae}
                                    </span>
                                </div>
                            </div>
                            <p className="mt-2.5 font-mono text-[11.5px] text-[#5f5f5a]">
                                <span className="font-semibold text-[#047857]">{mMape} OOF MAPE</span>
                                {' · '}
                                {mR2} R²
                                {' · '}
                                {mListings} {L('ilan', 'listings')}
                            </p>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-2 text-[12.5px]">
                            <Link
                                href={localize('/projects/car-price/predict', lang)}
                                className="whitespace-nowrap font-semibold text-[#047857] underline decoration-[#047857]/40 underline-offset-4 hover:decoration-[#047857]"
                            >
                                {L('Canlı tahmin →', 'Live prediction →')}
                            </Link>
                            {car.links.map((lk) => (
                                <Link
                                    key={lk.href}
                                    href={localize(lk.href, lang)}
                                    className="whitespace-nowrap font-medium text-[#5f5f5a] hover:text-[#1a1a1a] hover:underline underline-offset-4 transition-colors"
                                >
                                    {lk.label}
                                </Link>
                            ))}
                        </div>
                    </div>

                    <div>
                        <div className="mb-3 flex flex-wrap items-center gap-1.5" role="tablist">
                            {charts.map((c) => {
                                const on = c.id === activeChart;
                                return (
                                    <button
                                        key={c.id}
                                        type="button"
                                        role="tab"
                                        aria-selected={on}
                                        onClick={() => setActiveChart(c.id)}
                                        className={`rounded-full px-2.5 py-1 font-mono text-[11px] transition-colors ${
                                            on
                                                ? 'bg-[#1a1a1a] font-medium text-[#f7f6f3]'
                                                : 'border border-[#dcd8d0] bg-transparent text-[#5f5f5a] hover:border-[#047857] hover:text-[#047857]'
                                        }`}
                                    >
                                        {c.label}
                                    </button>
                                );
                            })}
                        </div>
                        <Link
                            href={localize('/projects/car-price/report/technical', lang)}
                            className="flex min-h-[240px] items-center justify-center sm:min-h-[310px] transition-opacity hover:opacity-90"
                            title={L('Teknik raporda incele', 'Inspect in technical report')}
                        >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                key={currentChart.src}
                                src={currentChart.src}
                                alt={currentChart.caption}
                                loading={currentChart.id === 'shap' ? 'eager' : 'lazy'}
                                decoding="async"
                                className="h-auto w-full mix-blend-multiply"
                            />
                        </Link>
                        <p className="mt-2 font-mono text-[11px] text-[#86857e]">
                            {currentChart.caption}
                        </p>
                    </div>
                </article>

                {/* Second flagship study: Backblaze Drive Stats (static precomputed case study) */}
                {backblaze && <BackblazeCard data={backblaze} lang={lang} />}

                {/* MFF + DSC Marmara open 2-col row */}
                <div className="grid grid-cols-1 gap-10 border-b border-[#e5e2dc] py-10 md:grid-cols-2">
                    <article className="flex flex-col justify-between">
                        <div>
                            <div className="flex items-baseline justify-between gap-4">
                                <h2 className="text-[18.5px] font-bold tracking-[-0.02em] text-[#1a1a1a]">
                                    <a href="https://cran.r-project.org/package=MFF" target="_blank" rel="noopener noreferrer" className="hover:text-[#047857] transition-colors">
                                        {mff.title}
                                    </a>
                                </h2>
                                <span className="shrink-0 font-mono text-[11.5px] text-[#86857e]">{mff.badge}</span>
                            </div>
                            <p className="mt-2 text-[14.5px] leading-[1.65] text-[#454540]">
                                {mff.summaryPre}
                                <a href="https://www.nihattak.com" target="_blank" rel="noopener noreferrer" className="font-medium text-[#1a1a1a] underline decoration-[#d8d6d0] underline-offset-4 hover:decoration-[#047857]">
                                    {mff.summaryAuthor}
                                </a>
                                {mff.summaryPost}
                            </p>
                        </div>
                        <div className="mt-4 flex flex-wrap items-center gap-x-3.5 gap-y-2 text-[13px] font-medium">
                            <code className="w-fit whitespace-nowrap rounded-[5px] bg-[#eceae3] px-2 py-0.5 font-mono text-[11.5px] text-[#33332f]">
                                install.packages(&quot;MFF&quot;)
                            </code>
                            {mff.links.map((lk) => (
                                <a key={lk.href} href={lk.href} target="_blank" rel="noopener noreferrer" className="whitespace-nowrap text-[#047857] hover:underline underline-offset-4">
                                    {lk.label} ↗
                                </a>
                            ))}
                        </div>
                    </article>

                    <article className="flex flex-col justify-between">
                        <div>
                            <div className="flex items-baseline justify-between gap-4">
                                <h2 className="text-[18.5px] font-bold tracking-[-0.02em] text-[#1a1a1a]">
                                    <a href="https://www.dscmarmara.com.tr" target="_blank" rel="noopener noreferrer" className="hover:text-[#047857] transition-colors">
                                        {dsc.title}
                                    </a>
                                </h2>
                                <span className="shrink-0 font-mono text-[11.5px] text-[#86857e]">{dsc.badge}</span>
                            </div>
                            <p className="mt-2 text-[14.5px] leading-[1.65] text-[#454540]">
                                {dsc.summary}
                            </p>
                        </div>
                        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] font-medium">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src="/projects/dsc-marmara-logo.svg" alt="DSC Marmara" className="h-5 w-auto" />
                            {dsc.links.map((lk) => (
                                <a key={lk.href} href={lk.href} target="_blank" rel="noopener noreferrer" className="whitespace-nowrap text-[#047857] hover:underline underline-offset-4">
                                    {lk.label} ↗
                                </a>
                            ))}
                        </div>
                    </article>
                </div>

                <section id="about" className="scroll-mt-8 border-b border-[#e5e2dc] py-12">
                    <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#86857e]">
                        {L('02 · Hakkımda', '02 · About')}
                    </div>

                    <div className="mt-5 grid grid-cols-1 gap-10 md:grid-cols-[1.1fr_0.9fr] md:gap-12">
                        <div className="space-y-4 text-[14.5px] leading-[1.7] text-[#454540]">
                            <p>
                                {L(
                                    'Bir işi yalnızca model kurup bırakmak yerine, verinin hazırlanmasından değerlendirmesine ve pratikte gerçekten işe yarayacak hâle gelmesine kadar bütün olarak ele almayı seviyorum.',
                                    'Rather than stopping at a standalone model, I like seeing a problem through from raw data and evaluation to something that actually works in practice.'
                                )}
                            </p>
                            <p>
                                {L(
                                    'Ağırlıklı olarak Python, R ve SQL ile çalışıyorum. Veri bilimi ve makine öğrenmesi rolleri, staj fırsatları ya da araştırma iş birlikleri için her zaman yazabilirsiniz.',
                                    'I work primarily with Python, R, and SQL. Feel free to reach out about data science or ML roles, internships, or research collaborations.'
                                )}
                            </p>
                        </div>

                        <dl className="divide-y divide-[#e5e2dc] border-y border-[#e5e2dc] text-[13.5px]">
                            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3">
                                <dt className="font-mono text-[11.5px] uppercase tracking-[0.06em] text-[#86857e]">
                                    {L('Eğitim', 'Education')}
                                </dt>
                                <dd className="text-right font-medium text-[#1a1a1a]">
                                    {L('Marmara Üniversitesi, İstatistik (4. Sınıf)', 'Marmara University, Statistics (Senior)')}
                                </dd>
                            </div>
                            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3">
                                <dt className="font-mono text-[11.5px] uppercase tracking-[0.06em] text-[#86857e]">
                                    {L('Konum', 'Location')}
                                </dt>
                                <dd className="text-right font-medium text-[#1a1a1a]">
                                    {L('İstanbul, Türkiye', 'Istanbul, Turkey')}
                                </dd>
                            </div>
                            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3">
                                <dt className="font-mono text-[11.5px] uppercase tracking-[0.06em] text-[#86857e]">
                                    {L('E-posta', 'Email')}
                                </dt>
                                <dd className="flex flex-wrap items-center justify-end gap-2.5 text-right">
                                    <a href={`mailto:${site.social.email}`} className="font-medium text-[#1a1a1a] hover:text-[#047857] hover:underline underline-offset-4 transition-colors">
                                        {site.social.email}
                                    </a>
                                    <button
                                        type="button"
                                        onClick={copyEmail}
                                        className="rounded border border-[#dcd8d0] px-2 py-0.5 font-mono text-[11px] text-[#5f5f5a] transition-colors hover:border-[#047857] hover:text-[#047857]"
                                    >
                                        {copied ? L('Kopyalandı', 'Copied') : L('Kopyala', 'Copy')}
                                    </button>
                                </dd>
                            </div>
                            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3">
                                <dt lang="en" className="font-mono text-[11.5px] uppercase tracking-[0.06em] text-[#86857e]">
                                    GitHub
                                </dt>
                                <dd className="text-right">
                                    <a href={site.social.github} target="_blank" rel="noopener noreferrer" className="font-medium text-[#047857] hover:underline underline-offset-4">
                                        github.com/sadik-coban ↗
                                    </a>
                                </dd>
                            </div>
                            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3">
                                <dt lang="en" className="font-mono text-[11.5px] uppercase tracking-[0.06em] text-[#86857e]">
                                    LinkedIn
                                </dt>
                                <dd className="text-right">
                                    <a href={site.social.linkedin} target="_blank" rel="noopener noreferrer" className="font-medium text-[#047857] hover:underline underline-offset-4">
                                        linkedin.com/in/sadikcoban ↗
                                    </a>
                                </dd>
                            </div>
                        </dl>
                    </div>
                </section>

                <footer className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3.5 py-8 font-mono text-[11.5px] text-[#86857e] sm:flex sm:items-center sm:justify-between">
                    <span className="order-2 sm:order-1">© {new Date().getFullYear()} {site.brand}</span>
                    <div className="order-1 col-span-2 flex items-center justify-between border-b border-[#e5e2dc] pb-3.5 sm:order-2 sm:col-span-1 sm:gap-5 sm:border-0 sm:pb-0">
                        <a href="#about" onClick={(e) => jumpToSection(e, 'about')} className="hover:text-[#1a1a1a] transition-colors">{L('Hakkımda', 'About')}</a>
                        <a href={site.social.github} target="_blank" rel="noopener noreferrer" className="hover:text-[#1a1a1a] transition-colors">GitHub</a>
                        <a href={site.social.linkedin} target="_blank" rel="noopener noreferrer" className="hover:text-[#1a1a1a] transition-colors">LinkedIn</a>
                        <a href={`mailto:${site.social.email}`} className="hidden hover:text-[#1a1a1a] transition-colors sm:inline">{site.social.email}</a>
                    </div>
                    <a href={`mailto:${site.social.email}`} className="order-3 text-right text-[#5f5f5a] hover:text-[#1a1a1a] transition-colors sm:hidden">{site.social.email}</a>
                </footer>
            </main>
        </div>
    );
}
