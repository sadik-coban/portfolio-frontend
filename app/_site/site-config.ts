// ─────────────────────────────────────────────────────────────────────────────
// SINGLE SOURCE OF TRUTH for all SEO, social and brand text.
// Edit a value here and it updates everywhere: page <title>s, meta descriptions,
// Open Graph / Twitter tags, the JSON-LD Person schema, the sitemap/robots base
// URL, the PWA manifest, and the footer/wordmark brand.
// (Localized UI copy still lives in i18n.tsx — this file is the SEO/brand layer.)
// ─────────────────────────────────────────────────────────────────────────────

/** Both languages ship, so every page's title and description carry both. */
type Bi = { en: string; tr: string };
type PageSeo = { title: Bi; description: Bi };

export const site = {
    /** Production origin. Overridden by NEXT_PUBLIC_BASE_URL in the environment. */
    baseUrl: process.env.NEXT_PUBLIC_BASE_URL || 'https://www.sadikcoban.com',

    /** Brand / personal name — wordmark aria-label, footer ©, JSON-LD name. */
    brand: 'Sadık Çoban',

    /** Browser-tab titles. `default` = home/fallback; other pages render as
     *  "<page title>" run through `template` → e.g. "About | Sadık Çoban". */
    title: {
        default: 'Sadık Çoban | Statistics & Machine Learning',
        template: '%s | Sadık Çoban',
    },

    /** Site-wide fallback meta description (pages can override below). */
    description:
        'Portfolio of Sadık Çoban, a senior Statistics student at Marmara University: statistical modelling and tabular ML, from a CRAN package to a live car-price API.',

    /** Open Graph (link-preview) defaults. Leave `image` empty for no preview image. */
    openGraph: {
        siteName: 'Sadık Çoban',
        locale: 'en_US',
        type: 'website' as const,
        title: 'Sadık Çoban | Statistics & Machine Learning',
        description: 'Sadık Çoban’s work in statistical modelling and tabular machine learning, from a CRAN package to a live car-price API.',
        image: '', // e.g. '/og.png' (place the file in /public) — enables a large preview when set.
    },

    /** Twitter card. Becomes summary_large_image automatically when an image is set. */
    twitter: {
        title: 'Sadık Çoban | Statistics & Machine Learning',
        description: 'Sadık Çoban’s work in statistical modelling and tabular machine learning, from a CRAN package to a live car-price API.',
        image: '',
    },

    /** schema.org/Person JSON-LD, rendered in the root layout. */
    person: {
        jobTitle: 'Statistics Undergraduate',
        description: 'Senior Statistics student at Marmara University working on statistical modelling and tabular machine learning, from a CRAN package to a live car-price API.',
        worksFor: 'DSC Marmara',
    },

    /** Public profiles — feed JSON-LD `sameAs`, the footer icons and the contact email. */
    social: {
        github: 'https://github.com/sadik-coban',
        linkedin: 'https://www.linkedin.com/in/sadikcoban',
        email: 's.c_2004@hotmail.com',
    },

    /** PWA manifest. */
    manifest: {
        name: 'Sadık Çoban | Statistics & Machine Learning',
        shortName: "Sadık's Portfolio",
        themeColor: '#ffffff',
        backgroundColor: '#ffffff',
        icons: [
            { src: '/web-app-manifest-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' as const },
            { src: '/web-app-manifest-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' as const },
        ],
    },

    /** Per-page SEO. Key = route path (no locale prefix). title → "<title> | brand". */
    pages: {
        '/': {
            title: { en: 'Statistics & Machine Learning', tr: 'İstatistik ve Makine Öğrenmesi' },
            description: {
                en: 'Senior Statistics student at Marmara University working on statistical modelling and tabular machine learning, from a CRAN package to a live car-price API.',
                tr: 'Marmara Üniversitesi İstatistik 4. sınıf öğrencisi. Bir CRAN paketinden canlı araç fiyatı API’sine kadar istatistiksel modelleme ve tablo verisiyle makine öğrenmesi üzerine çalışıyor.',
            },
        },
        '/about': {
            title: { en: 'About', tr: 'Hakkımda' },
            description: {
                en: 'About Sadık Çoban, a senior Statistics undergraduate at Marmara University who contributes to the CRAN package MFF and is Project Coordinator at DSC Marmara.',
                tr: 'Marmara Üniversitesi İstatistik 4. sınıf öğrencisi Sadık Çoban hakkında: CRAN paketi MFF katkıları ve DSC Marmara Proje Koordinatörlüğü.',
            },
        },
        '/projects/car-price': {
            title: { en: 'Used Car Market Analysis', tr: 'İkinci El Araç Piyasası Analizi' },
            description: {
                en: 'A car-price prediction system built on LightGBM with TF-IDF+SVD text features: scraping, deduplication, leak-free 5-fold evaluation, vehicle-adaptive scale intervals, forward testing, SHAP explainability, and a FastAPI serving layer.',
                tr: 'LightGBM ve TF-IDF+SVD metin öznitelikleriyle kurulmuş araç fiyat tahmini sistemi: veri toplama, tekrar eden kayıtların temizlenmesi, sızıntısız 5-fold değerlendirme, araca özel ölçek aralığı, ileri test, SHAP açıklanabilirliği ve FastAPI servis katmanı.',
            },
        },
        '/projects/car-price/dashboard': {
            title: { en: 'Dashboard', tr: 'Pano' },
            description: {
                en: 'Live market dashboard for the car-price project: price trends, brand ranges, mileage density, and damage analysis over real listings.',
                tr: 'Araç fiyatı projesinin canlı piyasa panosu: gerçek ilanlar üzerinde fiyat eğilimleri, marka aralıkları, kilometre yoğunluğu ve hasar analizi.',
            },
        },
        '/projects/car-price/predict': {
            title: { en: 'Price Prediction', tr: 'Fiyat Tahmini' },
            description: {
                en: 'Estimate a car’s market value with a LightGBM · TF-IDF+SVD model. Each prediction comes with a price range around the point estimate.',
                tr: 'LightGBM · TF-IDF+SVD modeliyle bir aracın piyasa değerini tahmin edin. Model, nokta tahminiyle birlikte bir fiyat aralığı da verir.',
            },
        },
        '/projects/car-price/report': {
            title: { en: 'Decision note', tr: 'Karar notu' },
            description: {
                en: 'What the car-price model is worth in money and where not to trust it: the error against a dealer’s own rule of thumb, what moves a price, adaptive uncertainty ranges, and the cases the model cannot price.',
                tr: 'Araç fiyat modelinin parasal karşılığı ve nerede ona güvenilmemesi gerektiği: galerinin kendi pratik hesabına kıyasla hata, fiyatı neyin belirlediği, uyarlanabilir belirsizlik aralıkları ve modelin fiyatlayamadığı durumlar.',
            },
        },
        '/projects/car-price/report/technical': {
            title: { en: 'Technical Report', tr: 'Teknik Rapor' },
            description: {
                en: 'The protocol behind the car-price model: cleaning and leakage checks, hedonic regression, model comparison, LOFO, vehicle-adaptive scale intervals, forward testing, and SHAP explainability.',
                tr: 'Araç fiyat modelinin protokolü: temizlik ve sızıntı kontrolleri, hedonik regresyon, model karşılaştırma, LOFO, araca özel ölçek aralığı, ileri test ve SHAP açıklanabilirliği.',
            },
        },
        '/projects/car-price/journal': {
            title: { en: 'Project Journal', tr: 'Proje Günlüğü' },
            description: {
                en: 'Engineering notes, technical challenges and case studies behind the car-price prediction project.',
                tr: 'Araç fiyat tahmini projesinin ardındaki mühendislik notları, teknik zorluklar ve vaka çalışmaları.',
            },
        },
        '/blog': {
            title: { en: 'Blog', tr: 'Blog' },
            description: {
                en: 'Notes on statistics, tabular machine learning, and the systems behind them, by Sadık Çoban.',
                tr: 'Sadık Çoban’dan istatistik, tablo verisiyle makine öğrenmesi ve arkalarındaki sistemler üzerine notlar.',
            },
        },
    } as Record<string, PageSeo>,
};

/** schema.org/Person object for the JSON-LD <script> in the root layout. */
export function personJsonLd() {
    return {
        '@context': 'https://schema.org',
        '@type': 'Person',
        '@id': `${site.baseUrl}/#person`,
        name: site.brand,
        url: site.baseUrl,
        jobTitle: site.person.jobTitle,
        description: site.person.description,
        alumniOf: { '@type': 'CollegeOrUniversity', name: 'Marmara University' },
        memberOf: { '@type': 'Organization', name: site.person.worksFor },
        sameAs: [site.social.github, site.social.linkedin],
    };
}
