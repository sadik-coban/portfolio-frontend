"use client";

import { createContext, useContext, useState, useCallback } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { I18N_ENABLED } from './i18n-config';

export type Lang = 'en' | 'tr';

/** Base path of the localized site. English is served unprefixed at the root; Turkish under /tr. */
export const LOCALE_BASE = '';

/** Prefix an in-site href with the active locale. English stays unprefixed; Turkish gets /tr. */
export function localize(href: string, lang: Lang): string {
    if (lang !== 'tr') return href;
    if (href === '/' || href === '') return '/tr';
    return `/tr${href}`;
}

/** Read the active locale from a pathname (first segment). */
export function langFromPath(pathname: string): Lang {
    return pathname === '/tr' || pathname.startsWith('/tr/') ? 'tr' : 'en';
}

/**
 * Swap the locale of a pathname while keeping the current sub-page.
 *
 * Both prefixes are stripped: proxy.ts rewrites the unprefixed English URLs to /en/*, and on the
 * server render usePathname() reports that rewritten path, so /en would otherwise survive and the
 * Turkish link would come out as /tr/en.
 */
function withLang(pathname: string, lang: Lang): string {
    const bare =
        pathname === '/tr' || pathname === '/en'
            ? '/'
            : pathname.startsWith('/tr/') || pathname.startsWith('/en/')
                ? pathname.slice(3)
                : pathname || '/';
    if (lang === 'tr') return bare === '/' ? '/tr' : `/tr${bare}`;
    return bare || '/';
}

type Dict = Record<string, string>;

const en: Dict = {
    'nav.projects': 'Projects',
    'nav.blog': 'Blog',
    'nav.about': 'About',

    'projects.title': 'Projects',
    // Set in full ink: the two-tone split belongs to the homepage H1 alone, where the tonal
    // shift marks the turn in the sentence. Repeated here it read as a component slot.
    'journal.more': 'More engineering notes are on the way.',

    'home.work.viewAll': 'View all projects',
    // "versioned" was the one claim the repo contradicts — there is no model registry. Cut it,
    // and replaced the chiasmus with the thesis the rest of the page actually proves.
    'home.writingLabel': 'Latest writing',
    'home.live': 'LIVE DEMO',
    'home.case': 'CASE STUDY',
    'home.package': 'CRAN PACKAGE',
    'home.site': 'LIVE SITE',

    'blog.title': 'Writing',
    'blog.subtitle': 'Notes on statistics, tabular machine learning, and the systems behind them.',
    'blog.empty': 'No posts yet.',
    'blog.catAll': 'All',
    'blog.featured': 'Featured',
    'blog.readPost': 'Read post',
    'blog.min': 'min read',
    'blog.allPosts': 'All posts',
    'blog.articles': '{n} articles',
    'blog.article': '{n} article',
    'blog.authorRole': 'Statistics Senior · Marmara University',

    'footer.tagline': 'Statistics senior at Marmara University. Statistical modelling, tabular ML, and verifiable software.',
    'footer.nav': 'Navigation',
    'footer.connect': 'Connect',
    'footer.rights': 'All rights reserved.',
    'footer.home': 'Home',

    'sb.overview': 'Overview',
    'sb.dashboard': 'Dashboard',
    'sb.predict': 'Prediction',
    'sb.journal': 'Journal',
    'sb.menu': 'Menu',
    'sb.close': 'Close',

    // Project overview
    'ov.badge': 'Car Price · Overview',
    'ov.title1': 'Used BMW & Audi prices,',
    'ov.title2': 'predicted with 6.5% average error.',
    'ov.lead': 'A LightGBM model trained on 29,988 real Turkish listings, served behind a FastAPI backend on Railway. The scores below are leak-free 5-fold out-of-fold results on the same dataset the reports use.',
    'ov.tryPredict': 'Try live prediction',
    'ov.viewCode': 'View code on GitHub',

    // Predict
    'pr.title': 'ML Price Estimator',
    'pr.kicker': 'Car Price · Prediction',
    'pr.desc': "Estimate a car's asking price from its specs and damage record, with a 90% range.",
    'pr.s1': 'Vehicle Identity',
    'pr.s2': 'Technical Specifications',
    'pr.s3': 'Damage & Body Condition',
    'pr.brand': 'Brand', 'pr.series': 'Series', 'pr.model': 'Model', 'pr.year': 'Year',
    'pr.mileage': 'Mileage (km)', 'pr.segment': 'Segment', 'pr.fuel': 'Fuel',
    'pr.transmission': 'Transmission', 'pr.body': 'Body type', 'pr.drivetrain': 'Drivetrain',
    'pr.power': 'Power (HP)', 'pr.engine': 'Engine (cc)', 'pr.warranty': 'Warranty status',
    'pr.manual': 'Manual', 'pr.selectList': 'Select list', 'pr.select': 'Select', 'pr.loading': 'Loading...',
    'pr.heavy': 'Heavy damage record',
    'pr.calculate': 'Calculate value', 'pr.calculating': 'Calculating...',
    'pr.result': 'Estimated Asking Price', 'pr.liras': 'Turkish lira',
    'pr.min': 'Minimum', 'pr.max': 'Maximum', 'pr.damageScore': 'Damage Score',
    'pr.placeholder': 'Results will appear here',
    'pr.errFields': 'Pick a series and type the model name.',
    'pr.errFail': "Couldn't get a prediction: the service didn't respond. Try again in a moment.",

    // Report & Journal
    // (nlp.title/nlp.kicker removed — the text-analysis page builds its own notebook
    //  shell like the report, so it no longer takes a FinalShell kicker/title.)
    'jr.title': 'Project Journal',
    'jr.kicker': 'Car Price · Journal',
    'jr.desc': 'Development notes, technical challenges and case studies for the Car Price project.',

};

const tr: Dict = {
    'nav.projects': 'Projeler',
    'nav.blog': 'Blog',
    'nav.about': 'Hakkımda',

    'projects.title': 'Projeler',
    'journal.more': 'Daha fazla mühendislik notu yolda.',

    'home.work.viewAll': 'Tüm projeler',
    'home.writingLabel': 'Son yazılar',
    'home.live': 'CANLI DEMO',
    'home.case': 'VAKA ÇALIŞMASI',
    'home.package': 'CRAN PAKETİ',
    'home.site': 'CANLI SİTE',

    'blog.title': 'Yazılar',
    'blog.subtitle': 'İstatistik, tablosal makine öğrenmesi ve arkalarındaki sistemler üzerine notlar.',
    'blog.empty': 'Henüz yazı yok.',
    'blog.catAll': 'Tümü',
    'blog.featured': 'Öne çıkan',
    'blog.readPost': 'Yazıyı oku',
    'blog.min': 'dk okuma',
    'blog.allPosts': 'Tüm yazılar',
    'blog.articles': '{n} yazı',
    'blog.article': '{n} yazı',
    'blog.authorRole': 'İstatistik 4. Sınıf · Marmara Üniversitesi',

    'footer.tagline': 'Marmara Üniversitesi İstatistik 4. sınıf öğrencisi. İstatistiksel modelleme, tablosal ML ve doğrulanabilir yazılımlar.',
    'footer.nav': 'Gezinme',
    'footer.connect': 'İletişim',
    'footer.rights': 'Tüm hakları saklıdır.',
    'footer.home': 'Ana sayfa',

    'sb.overview': 'Genel bakış',
    'sb.dashboard': 'Pano',
    'sb.predict': 'Tahmin',
    'sb.journal': 'Günlük',
    'sb.menu': 'Menü',
    'sb.close': 'Kapat',

    // Project overview
    'ov.badge': 'Araç Fiyatı · Genel bakış',
    'ov.title1': 'İkinci el BMW & Audi fiyatları,',
    'ov.title2': 'ortalama %6,5 hatayla tahmin ediliyor.',
    'ov.lead': '29.988 gerçek Türkiye ilanıyla eğitilen LightGBM modeli, Railway üzerindeki FastAPI arka ucundan servis ediliyor. Aşağıdaki skorlar, raporlarla aynı veri setinde yapılan sızıntısız 5-fold kat dışı değerlendirmenin sonuçları.',
    'ov.tryPredict': 'Canlı tahmini dene',
    'ov.viewCode': 'Kodu GitHub’da gör',

    // Predict
    'pr.title': 'ML Fiyat Tahmin Aracı',
    'pr.kicker': 'Araç Fiyatı · Tahmin',
    'pr.desc': 'Bir aracın ilan fiyatını teknik özelliklerinden ve hasar kaydından, %90 aralığıyla birlikte tahmin et.',
    'pr.s1': 'Araç Kimliği',
    'pr.s2': 'Teknik Özellikler',
    'pr.s3': 'Hasar & Kaporta Durumu',
    'pr.brand': 'Marka', 'pr.series': 'Seri', 'pr.model': 'Model', 'pr.year': 'Yıl',
    'pr.mileage': 'Kilometre (km)', 'pr.segment': 'Segment', 'pr.fuel': 'Yakıt',
    'pr.transmission': 'Vites', 'pr.body': 'Kasa tipi', 'pr.drivetrain': 'Çekiş',
    'pr.power': 'Güç (HP)', 'pr.engine': 'Motor (cc)', 'pr.warranty': 'Garanti durumu',
    'pr.manual': 'Elle gir', 'pr.selectList': 'Listeden seç', 'pr.select': 'Seç', 'pr.loading': 'Yükleniyor...',
    'pr.heavy': 'Ağır hasar kaydı',
    'pr.calculate': 'Değeri hesapla', 'pr.calculating': 'Hesaplanıyor...',
    'pr.result': 'Tahmini İlan Fiyatı', 'pr.liras': 'Türk Lirası',
    'pr.min': 'Minimum', 'pr.max': 'Maksimum', 'pr.damageScore': 'Hasar Skoru',
    'pr.placeholder': 'Sonuçlar burada görünecek',
    'pr.errFields': 'Bir seri seç ve model adını yaz.',
    'pr.errFail': 'Tahmin alınamadı: servis yanıt vermedi. Birazdan tekrar dene.',

    // Report & Journal
    'jr.title': 'Proje Günlüğü',
    'jr.kicker': 'Araç Fiyatı · Günlük',
    'jr.desc': 'Araç Fiyatı projesi için geliştirme notları, teknik zorluklar ve vaka çalışmaları.',

};

const DICTS: Record<Lang, Dict> = { en, tr };

interface Ctx {
    lang: Lang;
    t: (key: string, vars?: Record<string, string | number>) => string;
}

const LanguageContext = createContext<Ctx | null>(null);

export function LanguageProvider({ initialLang = 'en', children }: { initialLang?: Lang; children: React.ReactNode }) {
    // Locale is URL-driven: the server seeds it from the route segment, so SSR and the
    // first client paint already agree — no localStorage read, no language flash on reload.
    const [lang] = useState<Lang>(initialLang);

    const t = useCallback((key: string, vars?: Record<string, string | number>) => {
        let s = DICTS[lang][key] ?? DICTS.en[key] ?? key;
        if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v));
        return s;
    }, [lang]);

    return <LanguageContext.Provider value={{ lang, t }}>{children}</LanguageContext.Provider>;
}

export function useLang() {
    const ctx = useContext(LanguageContext);
    if (!ctx) throw new Error('useLang must be used within LanguageProvider');
    return ctx;
}

// Each language is named in its own words, because a link to the Turkish site is announced
// to the reader who is going there, not to the one leaving.
const LANG_NAME: Record<Lang, string> = { en: 'English', tr: 'Türkçe' };

// One button, showing the language you can move to rather than the one you are in: the reader
// already knows which language the page is in, and the switch only has one thing to do. There
// is no "you are here" state left to paint, so the green fill goes with it — this is an
// action now, and it carries the weight the other nav links do.
export function LangSwitch({ className }: { className?: string }) {
    const { lang } = useLang();
    const pathname = usePathname() || LOCALE_BASE;
    if (!I18N_ENABLED) return null; // Turkish deactivated → hide the EN/TR switch.
    const other: Lang = lang === 'tr' ? 'en' : 'tr';
    return (
        <Link
            href={withLang(pathname, other)}
            hrefLang={other}
            lang={other}
            aria-label={LANG_NAME[other]}
            className={`inline-flex w-max items-center rounded-full border border-[#e4e2dd] px-2.5 py-1 text-xs font-medium text-[#5f5f5a] transition-colors hover:bg-[#f1efe9] hover:text-[#1a1a1a] ${className || ''}`}
        >
            {other.toUpperCase()}
        </Link>
    );
}
