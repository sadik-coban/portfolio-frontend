"use client";

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { GithubIcon } from '@/components/ui/social-icons';
import FinalShell from '../FinalShell';
import { useLang, localize } from '../i18n';

// Clean v2 site_data.json schema overview — single source shared with all reports and charts.
type Props = { initialData?: any };

const fmtN = (n: number, loc: string) => Math.round(n).toLocaleString(loc);
const fmtK = (n: number, loc: string) => '₺' + Math.round(n / 1000).toLocaleString(loc) + 'K';

export default function FinalOverview({ initialData }: Props) {
    const { t, lang } = useLang();
    const L = (tr: string, en: string) => (lang === 'tr' ? tr : en);
    const loc = lang === 'tr' ? 'tr-TR' : 'en-US';
    const fmtDec = (v: number, digits: number) => v.toLocaleString(loc, { minimumFractionDigits: digits, maximumFractionDigits: digits });
    const fmtM = (n: number) => '₺' + fmtDec(n / 1e6, 2) + 'M';
    const pctFmt = (v: number, digits = 1) => {
        const s = fmtDec(v, digits);
        return lang === 'tr' ? `%${s}` : `${s}%`;
    };
    const sPct = (v: number) => `${v < 0 ? '−' : '+'}${pctFmt(Math.abs(v), 2)}`;

    const d = initialData;
    const ov = d?.overview;
    const comp = d?.model?.comparison;
    const tiers = d?.model?.baseline_tiers;
    const ovb = d?.model?.overall_vs_baseline;
    const abl = d?.model?.brand_ablation;
    const hed = d?.drivers?.hedonic;
    const iv = d?.errors?.interval;
    const fwd = d?.errors?.forward_test;

    const win = comp?.lightgbm;
    const base = comp?.baseline_model_year;
    const starKey = comp?.catboost_svd?.mape < comp?.lightgbm?.mape ? 'catboost_svd' : 'lightgbm';
    const star = (key: string) => (key === starKey ? ' ★' : '');

    const residue = ov ? ov.n_raw - ov.n_listings : 0;
    const keptCols = ov?.n_features ?? 25;
    const rawCols = ov?.raw_columns ?? 117;

    const S = {
        card: 'rounded-[14px] border border-[#e4e2dd] bg-[#fdfcf9]',
        cap: 'font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#86857e]',
        h2: 'text-[20px] sm:text-[24px] font-semibold tracking-[-0.025em] text-[#1a1a1a]',
        n: 'font-mono text-[12.5px] font-bold text-[#047857]',
        lede: 'max-w-[64ch] text-[15px] text-[#5f5f5a]',
        mono: 'font-mono tabular-nums',
    };

    const Mini = ({ rows }: { rows: { l: string; w: number; c: string; v: string }[] }) => (
        <div className="mt-3 flex flex-col gap-[5px]">
            {rows.map((r, i) => (
                <div key={i} className="flex items-center gap-[7px]">
                    <span className="w-[86px] shrink-0 truncate font-mono text-[9.5px] text-[#86857e]">{r.l}</span>
                    <span className="h-2 min-w-0 flex-1 overflow-hidden rounded-[4px] bg-[#eeece7]">
                        <i className="block h-full rounded-[4px]" style={{ width: `${Math.min(100, Math.max(2, r.w))}%`, background: r.c }} />
                    </span>
                    <span className="w-[48px] shrink-0 text-right font-mono text-[9.5px] font-bold tabular-nums text-[#1a1a1a]">{r.v}</span>
                </div>
            ))}
        </div>
    );

    const Node = ({ t: nt, d: nd_, tag, teal }: { t: string; d: string; tag: string; teal?: boolean }) => (
        <div className={`min-w-[152px] max-w-[212px] shrink-0 rounded-[11px] border px-3 py-[10px] ${teal ? 'border-[#cfe8dc] bg-[#eef6f1]' : 'border-[#e4e2dd] bg-[#fbfbf9]'}`}>
            <div className={`font-mono text-[12px] font-semibold ${teal ? 'text-[#065f46]' : 'text-[#1a1a1a]'}`}>{nt}</div>
            <div className="mt-1 text-[11px] leading-[1.45] text-[#5f5f5a]">{nd_}</div>
            <span className="mt-[6px] inline-block rounded-[5px] bg-[#f3f1ec] px-[6px] py-[2px] font-mono text-[9.5px] text-[#86857e]">{tag}</span>
        </div>
    );
    const Arrow = () => <span className="shrink-0 self-center px-[7px] text-[#9a9a92]">→</span>;

    if (!d || !ov || !win) {
        return (
            <FinalShell active="overview" kicker={t('ov.badge')} title={L('Ne değerinde?', "What's it worth?")}>
                <p className={S.lede}>{L('Veri yükleniyor…', 'Loading data…')}</p>
            </FinalShell>
        );
    }

    const tierRows = tiers ? [tiers.key_year, tiers.key, tiers.overall].filter(Boolean) : [];
    const hedAge = hed?.terms?.age?.model_control;
    const hedKm = hed?.terms?.km100k?.model_control;
    const hedR2 = hed?.ladder?.model_control?.r2_out_of_fold;

    return (
        <FinalShell active="overview" kicker={t('ov.badge')} title={`${t('ov.title1')} ${t('ov.title2')}`}>
            <p className={S.lede}>{t('ov.lead')}</p>

            {/* ── headline metrics ── */}
            <div className="mt-9 grid grid-cols-2 gap-3 lg:grid-cols-4">
                {[
                    { v: pctFmt(win.mape, 2), k: 'MAPE · OOF', n: L('ortalama mutlak % hata', 'mean abs. % error'), teal: true },
                    { v: fmtDec(win.r2, 4), k: 'R² · OOF', n: L('açıklanan varyans', 'variance explained'), teal: true },
                    { v: fmtK(win.mae, loc), k: 'MAE', n: `${fmtK(win.medae, loc)} ${L('medyan mutlak hata', 'median abs. error')}`, teal: true },
                    { v: fmtN(ov.n_listings, loc), k: L('ilan', 'listings'), n: L('benzersiz · TR plakalı', 'unique · TR-plated') },
                ].map((m) => (
                    <div key={m.k + m.v} className={`${S.card} px-4 pb-3 pt-[15px]`}>
                        <div className={`${S.mono} text-[22px] font-bold leading-none tracking-[-0.02em] sm:text-[28px] ${m.teal ? 'text-[#047857]' : 'text-[#1a1a1a]'}`}>{m.v}</div>
                        <div className="mt-2 font-mono text-[10px] uppercase tracking-[0.05em] text-[#86857e]">{m.k}</div>
                        <div className="mt-[3px] text-[11.5px] text-[#5f5f5a]">{m.n}</div>
                    </div>
                ))}
            </div>

            {/* ── lift vs the dealer's reflex ── */}
            {base && ovb && (
                <div className={`${S.card} mt-5 p-4`}>
                    <div className={`${S.cap} mb-3`}>{L('emsal medyanına karşı tipik hata · MAE (₺)', 'typical error vs. the comparable median · MAE (₺)')}</div>
                    {[
                        { l: L('Emsal medyanı', 'Comparable median'), sub: L(' · taban', ' · baseline'), w: 100, c: '#c9c6bf', v: fmtK(base.mae, loc), b: false },
                        { l: 'LightGBM · TF-IDF+SVD', sub: L(' · model', ' · the model'), w: (win.mae / base.mae) * 100, c: '#047857', v: fmtK(win.mae, loc), b: true },
                    ].map((r) => (
                        <div key={r.l} className="mb-[9px] flex items-center gap-3 last:mb-0">
                            <div className="w-[150px] shrink-0 font-mono text-[12px] sm:w-[190px]">
                                <span className={r.b ? 'text-[#047857]' : 'text-[#33332f]'}>{r.l}</span>
                                <span className="text-[#86857e]">{r.sub}</span>
                            </div>
                            <div className="h-[14px] min-w-0 flex-1 overflow-hidden rounded-[5px] bg-[#eeece7]">
                                <div className="h-full rounded-[5px]" style={{ width: `${r.w}%`, background: r.c }} />
                            </div>
                            <div className={`${S.mono} w-[78px] shrink-0 text-right text-[12px] font-bold text-[#1a1a1a]`}>{r.v}</div>
                        </div>
                    ))}
                    <p className="mt-3 max-w-[620px] text-[12.5px] leading-[1.55] text-[#5f5f5a]">
                        {L(
                            `Modelin ortalama hatası, aynı model ve yılın medyan fiyatını kullanan emsal kuralının hatasından %${Math.round(ovb.improvement_pct)} düşük (araç başına ${fmtK(ovb.gap_tl, loc)}). Model ve yılın ötesinde farkın çoğunu km, yaş ve hasar kapatıyor.`,
                            `The model's mean error is ${Math.round(ovb.improvement_pct)}% (${fmtK(ovb.gap_tl, loc)} per car) lower than that of the comparable rule, which uses the median price of the same model and year. Beyond model and year, mileage, age, and damage close most of the gap.`,
                        )}
                    </p>
                </div>
            )}

            {/* CTAs */}
            <div className="mt-6 flex flex-wrap gap-3">
                <Link href={localize('/projects/car-price/predict', lang)} className="inline-flex h-[44px] items-center gap-2 rounded-[10px] bg-[#047857] px-5 text-[14px] font-semibold text-white transition-colors hover:bg-[#065f46]">
                    {t('ov.tryPredict')} <ArrowRight size={17} />
                </Link>
                <Link href={localize('/projects/car-price/report', lang)} className="inline-flex h-[44px] items-center gap-2 rounded-[10px] border border-[#d8d6d0] bg-[#fdfcf9] px-5 text-[14px] font-semibold text-[#5f5f5a] transition-colors hover:border-[#86857e]">
                    {L('Karar notunu oku', 'Read the decision note')} <ArrowRight size={16} />
                </Link>
                <a href="https://github.com/sadik-coban/car-price-prediction-pipeline" target="_blank" rel="noopener noreferrer" className="inline-flex h-[44px] items-center gap-2 rounded-[10px] border border-[#d8d6d0] bg-[#fdfcf9] px-5 text-[14px] font-semibold text-[#5f5f5a] transition-colors hover:border-[#86857e]">
                    <GithubIcon size={18} /> {t('ov.viewCode')}
                </a>
            </div>

            {/* ── 01 · how it's served ── */}
            <section className="mt-12 border-t border-[#e9e7e2] pt-9">
                <div className="mb-2 flex items-baseline gap-3">
                    <span className={S.n}>[01]</span><h2 className={S.h2}>{L('Nasıl servis ediliyor', "How it's served")}</h2>
                </div>
                <p className={`${S.lede} mb-5`}>
                    {L(
                        'Çevrimdışı tarafta ilanlar bir DuckDB dosyasına ve nesne depolamadaki bir model paketine dönüşür. Çevrimiçi tarafta FastAPI açılışta bu paketi belleğe alır; yaklaşık 30 bin ilan arka uçta kalır.',
                        'Offline, listings become a DuckDB file and a serving bundle in object storage. Online, FastAPI loads that bundle into memory at boot, and the roughly 30K listings stay on the backend.',
                    )}
                </p>
                <div className={`${S.card} px-4 pb-5 pt-4`}>
                    <div className={`${S.cap} mb-3 flex items-center gap-2`}><i className="h-2 w-2 rounded-[3px] bg-[#c9c6bf]" />{L('kurulum · çevrimdışı', 'build · offline')}</div>
                    <div className="flex items-stretch overflow-x-auto pb-1.5">
                        <Node t={L('Taranan ilanlar', 'Scraped listings')} d={L(`${ov.n_snapshots} tarama · Oca–Haz 2026`, `${ov.n_snapshots} snapshots · Jan–Jun 2026`)} tag={fmtN(ov.n_raw, loc)} />
                        <Arrow />
                        <Node t="cars.duckdb" d={L('tekil · TR plakalı · salt-okunur', 'deduped · TR-plated · read-only')} tag="Railway Volume" />
                        <Arrow />
                        <Node t={L('LightGBM eğitimi', 'LightGBM train')} d={L('TF-IDF+SVD · log1p hedef', 'TF-IDF+SVD · log1p target')} tag={L('5-fold kat dışı', '5-fold out-of-fold')} />
                        <Arrow />
                        <Node t={L('S3 paketi', 'S3 bundle')} d="…svd.txt + encoders.pkl" tag="Railway S3" />
                    </div>

                    <div className="mt-5 border-t border-dashed border-[#ece9e3] pt-5">
                        <div className={`${S.cap} mb-3 flex items-center gap-2`}><i className="h-2 w-2 rounded-[3px] bg-[#047857]" />{L('servis · çevrimiçi · istek akışı', 'serve · online · request flow')}</div>
                        <div className="flex items-stretch overflow-x-auto pb-1.5">
                            <Node teal t={L('Next.js istemci', 'Next.js client')} d="sadikcoban.com" tag="Proxy API" />
                            <Arrow />
                            <Node teal t="FastAPI v2.1.0" d={L('uvicorn · Railway', 'uvicorn · Railway')} tag="APIRouter" />
                            <Arrow />
                            <Node teal t="lgb_service" d={L('paket bellekte · thread-safe', 'bundle in memory · thread-safe')} tag={L('açılışta yüklenir', 'boot-loaded')} />
                            <Arrow />
                            <Node teal t="predict" d={L('expm1 · %90 ölçek aralığı + 10’da N', 'expm1 · 90% scale interval + N out of 10')} tag={L('ölçek + isabet', 'scale + hit')} />
                        </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                        {[['POST', '/api/predict', ''], ['GET', '/api/bi/meta · /agg', '']].map(([m, p, x]) => (
                            <span key={p} className="rounded-[8px] border border-[#e4e2dd] bg-[#fbfbf9] px-[9px] py-[5px] font-mono text-[11px] text-[#33332f]">
                                <b className={m === 'POST' ? 'text-[#047857]' : 'text-[#0d9aba]'}>{m}</b> {p}{x && <span className="text-[#86857e]"> · {x}</span>}
                            </span>
                        ))}
                    </div>
                    <p className="mt-4 max-w-[70ch] text-[12.5px] leading-[1.6] text-[#5f5f5a]">
                        <b className="text-[#33332f]">{L('Paket: ', 'Bundle: ')}</b>
                        <code className="rounded-[4px] bg-[#f3f1ec] px-[5px] font-mono text-[11.5px]">{'{model, scale_model, comparables, tfidf, cat_maps, feat_cols}'}</code>
                        {L(
                            '. Model 9 kategorik ve 14 sayısal özniteliğin yanında serbest metin alanlarını da (model & series → TF-IDF → TruncatedSVD, 170 boyut) kullanır; pakette ayrıca araca özel ölçek modeli ve emsal sayım tablosu var. Eğitim ile servis aynı ön-işleme hattını paylaşır.',
                            '. The model uses 9 categorical and 14 numeric features plus the free-text fields (model & series → TF-IDF → TruncatedSVD, 170 dims); the bundle also holds the adaptive scale model and comparable counts. Training and serving share the exact same preprocessing.',
                        )}
                    </p>
                </div>
            </section>

            {/* ── 02 · scores ── */}
            {comp && (
                <section className="mt-12 border-t border-[#e9e7e2] pt-9">
                    <div className="mb-2 flex items-baseline gap-3">
                        <span className={S.n}>[02]</span><h2 className={S.h2}>{L('Skorlar', 'Scores')}</h2>
                    </div>
                    <p className={`${S.lede} mb-5`}>
                        {L('Üç model varyantı aynı sızıntısız 5-fold bölünmesini paylaşır; emsal medyanı tabanı da aynı katlarda hesaplanır.',
                            'Three model variants share one leak-free 5-fold split, benchmarked against a comparable-median baseline on the same folds.')}
                    </p>
                    <div className={`${S.card} overflow-hidden`}>
                        <div className={`${S.cap} px-4 pt-[13px]`}>{L('model karşılaştırması · 5-fold kat dışı', 'model comparison · 5-fold out-of-fold')}</div>
                        <div className="overflow-x-auto">
                            <table className="mt-2 w-full border-collapse font-mono text-[12.5px]">
                                <thead>
                                    <tr>{[L('Varyant', 'Variant'), 'MAPE', 'R²', 'MAE ₺', 'MedAE ₺', 'RMSE ₺'].map((h, i) => (
                                        <th key={h} className={`px-3 py-2 font-semibold uppercase tracking-[0.04em] text-[10px] text-[#86857e] ${i === 0 ? 'text-left' : 'text-right'}`}>{h}</th>
                                    ))}</tr>
                                </thead>
                                <tbody>
                                    {[
                                        { k: `LightGBM · TF-IDF+SVD${star('lightgbm')} · ${L('servis modeli', 'served')}`, m: comp.lightgbm, win: true },
                                        { k: `CatBoost · TF-IDF+SVD${star('catboost_svd')}`, m: comp.catboost_svd },
                                        { k: 'CatBoost · native', m: comp.catboost_native },
                                        { k: L('Emsal medyanı · merdivenli', 'Comparable median · laddered'), m: comp.baseline_model_year, base: true },
                                    ].filter((r) => r.m).map((r) => (
                                        <tr key={r.k} className={r.win ? 'bg-[#eef6f1]' : ''}>
                                            <td className={`border-t border-[#ece9e3] px-3 py-2 text-left ${r.win ? 'font-semibold text-[#065f46]' : r.base ? 'text-[#5f5f5a]' : 'text-[#33332f]'}`}>{r.k}</td>
                                            {[pctFmt(r.m.mape, 2), fmtDec(r.m.r2, 4), fmtN(r.m.mae, loc), fmtN(r.m.medae, loc), fmtN(r.m.rmse, loc)].map((v, i) => (
                                                <td key={i} className="border-t border-[#ece9e3] px-3 py-2 text-right tabular-nums">{v}</td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        {iv?.scale && fwd && (
                            <p className="m-0 px-4 pb-4 pt-3 text-[12.5px] text-[#5f5f5a]">
                                {L(
                                    `★ yalnızca MAPE kriterini kazanır; iki SVD varyantı pratikte başa baştır ve CPU’da deterministik olduğu için LightGBM servis edilir (${d.model.final_trees} ağaç). Araca özel ölçek aralığı kat dışında ilanların ${pctFmt(iv.scale.coverage_pct, 1)} kadarını kapsıyor (emsalsizde ${pctFmt(iv.scale.no_comparable_pct, 1)}, medyan genişlik ${pctFmt(iv.scale.width_median_pct, 1)}); sonradan gelen ${fmtN(fwd.test_n, loc)} yeni ilanda kapsama ${pctFmt(fwd.scale_coverage_pct, 1)} düzeyine düşüyor.`,
                                    `★ wins on MAPE alone; both SVD variants tie in practice, and LightGBM is the served model because it trains deterministically on CPU (${d.model.final_trees} trees). The vehicle-adaptive scale interval reaches ${pctFmt(iv.scale.coverage_pct, 1)} OOF coverage (${pctFmt(iv.scale.no_comparable_pct, 1)} with zero comparables; median width ${pctFmt(iv.scale.width_median_pct, 1)}) and drops to ${pctFmt(fwd.scale_coverage_pct, 1)} on ${fmtN(fwd.test_n, loc)} unseen forward listings.`,
                                )}
                            </p>
                        )}
                    </div>
                </section>
            )}

            {/* ── 03 · findings ── */}
            <section className="mt-12 border-t border-[#e9e7e2] pt-9">
                <div className="mb-2 flex items-baseline gap-3">
                    <span className={S.n}>[03]</span><h2 className={S.h2}>{L('Bulgular', 'Findings')}</h2>
                </div>
                <p className={`${S.lede} mb-5`}>
                    {L('İlan fiyatlarını yorumlarken belirleyici olan temel bulgular.', 'Core findings that change how you read an asking price.')}
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                    {[
                        abl && {
                            n: '01', t: L('Marka tek başına sinyal eklemez', "Brand adds no standalone signal"),
                            d: L(
                                `Seri ve model bilgisinin üstüne marka eklemek ortalama hatayı yalnızca ₺${fmtN(Math.abs(abl.brand_series_model.mae - abl.series_model.mae), loc)} oynatıyor; çünkü marka zaten model adının içinde.`,
                                `Adding brand on top of series+model shifts MAE by just ₺${fmtN(Math.abs(abl.brand_series_model.mae - abl.series_model.mae), loc)}, because the model name already carries the brand.`,
                            ),
                            rows: [
                                { l: L('yalnız marka', 'brand only'), w: 100, c: '#c9c6bf', v: pctFmt(abl.brand_only.mape, 2) },
                                { l: L('seri+model', 'series+model'), w: (abl.series_model.mape / abl.brand_only.mape) * 100, c: '#047857', v: pctFmt(abl.series_model.mape, 2) },
                                { l: L('+ marka', '+ brand'), w: (abl.brand_series_model.mape / abl.brand_only.mape) * 100, c: '#047857', v: pctFmt(abl.brand_series_model.mape, 2) },
                            ],
                            s: L(`Theil's U = ${d.drivers?.association?.theils_series_given_model != null ? fmtDec(d.drivers.association.theils_series_given_model, 3) : ''} · model adı seriyi ve markayı belirler`, `Theil's U = ${d.drivers?.association?.theils_series_given_model != null ? fmtDec(d.drivers.association.theils_series_given_model, 3) : ''} · model determines series & brand`),
                        },
                        hedAge && hedKm && {
                            n: '02', t: L('Aynı araç modelinde km ve yaş', 'Mileage & age within the same model'),
                            d: L(
                                `Tipik bir araçta (${hed.center.age} yaş, ${fmtN(hed.center.km, loc)} km) bir yıl fazlası ${sPct(hedAge.pct)}, 100 bin km fazlası ${sPct(hedKm.pct)} fiyat farkıyla birlikte görülüyor.`,
                                `For a typical car (${hed.center.age} yrs, ${fmtN(hed.center.km, loc)} km), one more year goes with ${sPct(hedAge.pct)} in price and 100k more km with ${sPct(hedKm.pct)}.`,
                            ),
                            rows: [
                                { l: L('km · +100k', 'km · +100k'), w: 100, c: '#e08a1e', v: sPct(hedKm.pct) },
                                { l: L('yaş · +1 yıl', 'age · +1 yr'), w: (Math.abs(hedAge.pct) / Math.abs(hedKm.pct)) * 100, c: '#e08a1e', v: sPct(hedAge.pct) },
                            ],
                            s: L(`hedonik kat dışı R² ${hedR2 != null ? fmtDec(hedR2, 3) : ''} · aynı araç modeli içinde`, `hedonic OOF R² ${hedR2 != null ? fmtDec(hedR2, 3) : ''} · within one car model`),
                        },
                        tierRows.length >= 3 && {
                            n: '03', t: L('Emsal medyanı nadir araçta çöküyor', 'Baseline collapses on rare cars'),
                            d: L(
                                `Emsal medyanı ilanların ${pctFmt(tierRows[0].share_pct, 1)}’inde aynı model ve yılda emsal buluyor; bulamadığında tüm yıllara ya da genel medyana iniyor ve hata katlanıyor.`,
                                `The comparable median matches ${pctFmt(tierRows[0].share_pct, 1)} of listings in its exact cell; stepping down to all-years or global median multiplies the error.`,
                            ),
                            rows: tierRows.map((r: any, i: number) => ({
                                l: [L('model+yıl', 'model+year'), L('tüm yıllar', 'all years'), L('genel med.', 'global')][i],
                                w: (r.mae / tierRows[2].mae) * 100,
                                c: ['#047857', '#e08a1e', '#ef4444'][i],
                                v: r.mae >= 1e6 ? fmtM(r.mae) : fmtK(r.mae, loc),
                            })),
                            s: L(`${pctFmt(tierRows[0].share_pct, 2)} emsalli · ${pctFmt(tierRows[1].share_pct + tierRows[2].share_pct, 2)} emsalsiz düşüş`, `${pctFmt(tierRows[0].share_pct, 2)} matched · ${pctFmt(tierRows[1].share_pct + tierRows[2].share_pct, 2)} fallback`),
                        },
                        iv?.single && iv?.scale && {
                            n: '04', t: L('Ölçek aralığı nadir araç açığını kapatır', 'Scale interval fixes rare-car coverage'),
                            d: L(
                                `Sabit tek pay emsalsiz araçta kapsamayı ${pctFmt(iv.single.no_comparable_pct, 1)} düzeyine düşürürken, araca özel ölçek aralığı ${pctFmt(iv.scale.no_comparable_pct, 1)} ile %90 hedefini korur.`,
                                `The fixed margin drops to ${pctFmt(iv.single.no_comparable_pct, 1)} coverage on cars with no comparables, while the vehicle-adaptive scale interval holds the 90% target at ${pctFmt(iv.scale.no_comparable_pct, 1)}.`,
                            ),
                            rows: [
                                { l: L('tek pay · emsalsiz', 'fixed · no comp.'), w: iv.single.no_comparable_pct, c: '#ef4444', v: pctFmt(iv.single.no_comparable_pct, 1) },
                                { l: L('ölçek · emsalsiz', 'scale · no comp.'), w: iv.scale.no_comparable_pct, c: '#047857', v: pctFmt(iv.scale.no_comparable_pct, 1) },
                            ],
                            s: L(`girdi gruplarında ≥5 puan sapan: tek pay ${iv.single.input_groups_off_5} · ölçek ${iv.scale.input_groups_off_5}`, `input groups off ≥5 pts: fixed ${iv.single.input_groups_off_5} · scale ${iv.scale.input_groups_off_5}`),
                        },
                    ].filter(Boolean).map((f: any) => (
                        <div key={f.n} className={`${S.card} flex flex-col p-4`}>
                            <div className="font-mono text-[11px] font-semibold text-[#9a9a92]">{f.n}</div>
                            <div className="mt-1.5 text-[14.5px] font-semibold tracking-[-0.01em] text-[#1a1a1a]">{f.t}</div>
                            <div className="mt-2 flex-1 text-[12.5px] leading-[1.5] text-[#5f5f5a]">{f.d}</div>
                            <Mini rows={f.rows} />
                            {f.s && <div className="mt-2.5 border-t border-[#ece9e3] pt-2.5 font-mono text-[11.5px] font-semibold text-[#065f46]">{f.s}</div>}
                        </div>
                    ))}
                </div>
            </section>

            {/* ── 04 · data & method ── */}
            <section className="mt-12 border-t border-[#e9e7e2] pt-9">
                <div className="mb-2 flex items-baseline gap-3">
                    <span className={S.n}>[04]</span><h2 className={S.h2}>{L('Veri ve yöntem', 'Data & method')}</h2>
                </div>
                <p className={`${S.lede} mb-5`}>
                    {L(
                        `Gerçek TR plakalı ikinci el ilan sayfaları, ${ov.n_snapshots} tarama (${ov.date_start} – ${ov.date_end}), ilan başına tek kayıt.`,
                        `Real TR-plated used-car detail pages across ${ov.n_snapshots} snapshots (${ov.date_start} – ${ov.date_end}), deduplicated to one row per listing.`,
                    )}
                </p>

                <div className={`${S.card} mb-4 p-4`}>
                    <div className={`${S.cap} mb-3`}>{L('tarama → tekrar temizliği', 'scrape → dedup')}</div>
                    <div className="mb-2 flex items-center gap-3">
                        <div className="flex h-[34px] w-full items-center rounded-[8px] bg-[#c9c6bf] px-3 font-mono text-[12.5px] font-semibold text-white">
                            {fmtN(ov.n_raw, loc)} {L('ham satır', 'raw rows')}
                        </div>
                    </div>
                    <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
                        <div className="flex h-[34px] min-w-[130px] items-center rounded-[8px] bg-[#047857] px-3 font-mono text-[12.5px] font-semibold text-white" style={{ width: `${(ov.n_listings / ov.n_raw) * 100}%` }}>
                            {fmtN(ov.n_listings, loc)} {L('ilan', 'listings')}
                        </div>
                        <span className="shrink-0 font-mono text-[11.5px] text-[#5f5f5a]">{L('ilan numarası başına en güncel kayıt', 'latest record per listing ID')}</span>
                    </div>
                    <p className="mt-3 text-[12.5px] leading-[1.55] text-[#5f5f5a]">
                        {L(
                            `Aradaki ${fmtN(residue, loc)} satır aynı ilanın sonraki taramalardaki tekrarıdır. Tekrar eden kayıtlar 5-fold bölünmeden önce temizlendiği için aynı ilan farklı katlara sızmaz.`,
                            `The ${fmtN(residue, loc)} excluded rows are repeat scrapes of the same ads. Deduplication runs before the 5-fold split so no listing straddles train and validation folds.`,
                        )}
                    </p>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    {[
                        { v: fmtN(ov.n_listings, loc), k: L('tekil ilan', 'unique listings') },
                        { v: fmtN(ov.n_raw, loc), k: L('ham satır', 'raw rows') },
                        { v: `${keptCols} / ${rawCols}`, k: L('öznitelik / ham', 'features / raw') },
                        ov.price && { v: fmtM(ov.price.median), k: L('medyan fiyat', 'median price') },
                        ov.brands && { v: fmtN(ov.brands.bmw, loc), k: 'BMW', en: true },
                        ov.brands && { v: fmtN(ov.brands.audi, loc), k: 'Audi', en: true },
                    ].filter(Boolean).map((p: any) => (
                        <div key={p.k} className={`${S.card} px-[13px] py-[13px]`}>
                            <div className={`${S.mono} text-[19px] font-bold leading-none text-[#1a1a1a]`}>{p.v}</div>
                            <div lang={p.en ? 'en' : undefined} className="mt-[7px] font-mono text-[9.5px] uppercase tracking-[0.04em] text-[#86857e]">{p.k}</div>
                        </div>
                    ))}
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                    {[
                        L('hedef log1p(fiyat)', 'target log1p(price)'),
                        L('5-fold kat dışı · sızıntısız', '5-fold OOF · leak-free'),
                        L('bölünmeden önce tekrar temizliği', 'dedup before split'),
                        ov.price && `P10–P90 ${fmtM(ov.price.p10)} – ${fmtM(ov.price.p90)}`,
                        L('hedonik + LOFO + SHAP', 'hedonic + LOFO + SHAP'),
                        L('ölçek aralığı + ileri test', 'scale interval + forward test'),
                    ].filter(Boolean).map((c: any) => (
                        <span key={c} className="rounded-[8px] border border-[#e4e2dd] bg-[#fdfcf9] px-[10px] py-[6px] font-mono text-[11.5px] text-[#5f5f5a]">{c}</span>
                    ))}
                </div>
            </section>

            {/* ── 05 · stack + deep dives ── */}
            <section className="mt-12 border-t border-[#e9e7e2] pb-2 pt-9">
                <div className="mb-4 flex items-baseline gap-3">
                    <span className={S.n}>[05]</span><h2 className={S.h2}>{L('Teknoloji yığını ve alt sayfalar', 'Stack & pages')}</h2>
                </div>
                <div className="flex flex-wrap gap-2">
                    {['FastAPI', 'uvicorn', 'LightGBM', 'CatBoost', 'TreeSHAP', 'TF-IDF+SVD', 'DuckDB', 'boto3 · S3', 'Railway', 'Next.js'].map((s) => (
                        <span key={s} className="rounded-[8px] border border-[#e4e2dd] bg-[#fdfcf9] px-[11px] py-[6px] font-mono text-[12px] text-[#33332f]">{s}</span>
                    ))}
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {[
                        { href: '/projects/car-price/report', t: L('Karar notu', 'Decision note'), d: L('ne yapmalı, ne kadar para', 'what to do, and what it is worth') },
                        { href: '/projects/car-price/report/technical', t: L('Teknik rapor', 'Technical report'), d: L('protokol, ölçek aralığı ve SHAP', 'protocol, scale interval & SHAP') },
                        { href: '/projects/car-price/predict', t: L('Canlı tahmin', 'Live prediction'), d: L('/api/predict’i dene', 'try /api/predict') },
                        { href: '/projects/car-price/dashboard', t: L('Piyasa panosu', 'Market dashboard'), d: L('sunucu-taraflı BI + TR haritası', 'server-side BI + TR map') },
                    ].map((l) => (
                        <Link key={l.href} href={localize(l.href, lang)} className={`${S.card} block px-[15px] py-3 transition-colors hover:border-[#cfe8dc]`}>
                            <div className="text-[13px] font-semibold text-[#1a1a1a]">{l.t} →</div>
                            <div className="mt-[3px] text-[11.5px] text-[#5f5f5a]">{l.d}</div>
                        </Link>
                    ))}
                </div>
            </section>
        </FinalShell>
    );
}
