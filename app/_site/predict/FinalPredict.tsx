"use client";

import React, { useState, useEffect, useRef } from 'react';
import { Car, Zap, Award, TriangleAlert, LoaderCircle } from 'lucide-react';
import { carService } from '@/lib/services/car-service';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import FinalShell from '../FinalShell';
import * as LBL from '@/lib/labels';
import { useLang } from '../i18n';
import ShapBreakdown, { type ShapExplanation, type ShapValues } from './ShapBreakdown';
// Five real listings picked for the demo (not heavy-damaged, common trims, the model within ±3% of
// their price out of fold). `input` is the exact /api/predict body; `year` + `panels` are what this
// form holds, and buildPayload() turns them back into that same body.
import EXAMPLES from './examples.json';

const FIELD = "w-full h-12 bg-[#f7f6f3] border-[#d8d6d0] rounded-[10px] px-2.5 gap-1.5 text-[13.5px] text-[#1a1a1a] focus:border-[#047857]";
const CURRENT_YEAR = 2026;

// Training vocabularies (the model's cat_maps use these exact Turkish values).
const BRANDS = [{ v: 'bmw', label: 'BMW' }, { v: 'audi', label: 'Audi' }];
const BODY = ['Sedan', 'Hatchback/5', 'Hatchback/3', 'Station wagon', 'Coupe', 'Cabrio', 'MPV'];
const DRIVE = ['Arkadan İtiş', 'Önden Çekiş', '4WD (Sürekli)', 'AWD (Elektronik)'];
const TRANS = ['Otomatik', 'Düz', 'Yarı Otomatik'];
const FUEL = ['Benzin', 'Dizel', 'LPG & Benzin', 'Hibrit'];
const SEG = ['B', 'C', 'D', 'E', 'F', 'S'];
// Canonical segment derivation matching cardatasys/notebooks/lib/data.py and api/app/services/segments.py.
const SEGMENT_MAP: Record<string, string> = {
    '1 Serisi': 'C', '2 Serisi': 'C', '3 Serisi': 'D', '4 Serisi': 'D',
    '5 Serisi': 'E', '6 Serisi': 'E', '7 Serisi': 'F', 'Z Serisi': 'S',
    'A1': 'B', 'A3': 'C', 'A4': 'D', 'A5': 'D',
    'A6': 'E', 'A7': 'E', 'A8': 'F', 'TT': 'S', 'TTS': 'S', 'R8': 'S',
};
const PERF_BASE: Record<string, (d: string) => string> = {
    'M Serisi': (d) => `${d} Serisi`,
    'S': (d) => `A${d}`,
    'RS': (d) => `A${d}`,
};
const MODEL_SEG: Record<string, Record<string, string>> = {
    'i Serisi': { i8: 'S' },
    'M Serisi': { 'Z4 M': 'S' },
};
const PERF_RE = /^(?:M|S|RS)\s?(\d)/i;

function resolveSegment(series: string, model: string): string | null {
    const s = series.trim();
    const m = model.trim();
    const mLow = m.toLowerCase();
    const overrides = MODEL_SEG[s];
    if (overrides) {
        for (const [prefix, seg] of Object.entries(overrides)) {
            if (mLow.startsWith(prefix.toLowerCase())) return seg;
        }
    }
    if (s in SEGMENT_MAP) return SEGMENT_MAP[s];
    if (s in PERF_BASE) {
        const match = PERF_RE.exec(m);
        const base = match ? PERF_BASE[s](match[1]) : null;
        if (base && base in SEGMENT_MAP) return SEGMENT_MAP[base];
    }
    return null;
}
// Panel damage vocabulary — mirrors the served bundle's cat_maps (roof/hood/trunk_state)
// and the group count columns (door/fender/bumper × changed·painted·local).
// `tally` is the wording after a count ("2 boyalı", "1 locally painted").
const PANEL_STATES = [
    { v: 'original', tr: 'Orijinal', en: 'Original', tally: { tr: 'orijinal', en: 'original' } },
    { v: 'local', tr: 'Lokal boyalı', en: 'Local paint', tally: { tr: 'lokal boyalı', en: 'locally painted' } },
    { v: 'painted', tr: 'Boyalı', en: 'Painted', tally: { tr: 'boyalı', en: 'painted' } },
    { v: 'changed', tr: 'Değişen', en: 'Changed', tally: { tr: 'değişen', en: 'changed' } },
];
// The 13 physical panels a Turkish listing reports. The user marks each one; the model's
// inputs are DERIVED from them exactly the way training did it (single panels → state,
// group panels → per-operation counts), so the form never asks "how many fenders are painted".
type PanelState = 'original' | 'local' | 'painted' | 'changed';
const DOORS = ['door_fl', 'door_fr', 'door_rl', 'door_rr'] as const;
const FENDERS = ['fender_fl', 'fender_fr', 'fender_rl', 'fender_rr'] as const;
const BUMPERS = ['bumper_front', 'bumper_rear'] as const;
const PANEL_LABELS: Record<string, { tr: string; en: string }> = {
    hood: { tr: 'Kaput', en: 'Hood' }, roof: { tr: 'Tavan', en: 'Roof' }, trunk: { tr: 'Bagaj', en: 'Trunk' },
    door_fl: { tr: 'Sol ön kapı', en: 'Front-left door' }, door_fr: { tr: 'Sağ ön kapı', en: 'Front-right door' },
    door_rl: { tr: 'Sol arka kapı', en: 'Rear-left door' }, door_rr: { tr: 'Sağ arka kapı', en: 'Rear-right door' },
    fender_fl: { tr: 'Sol ön çamurluk', en: 'Front-left fender' }, fender_fr: { tr: 'Sağ ön çamurluk', en: 'Front-right fender' },
    fender_rl: { tr: 'Sol arka çamurluk', en: 'Rear-left fender' }, fender_rr: { tr: 'Sağ arka çamurluk', en: 'Rear-right fender' },
    bumper_front: { tr: 'Ön tampon', en: 'Front bumper' }, bumper_rear: { tr: 'Arka tampon', en: 'Rear bumper' },
};
const PANEL_STYLE: Record<PanelState, string> = {
    original: 'bg-[#f3f1ec] border-[#e4e2dd] text-[#5f5f5a]',
    local: 'bg-[#fdf3dd] border-[#e8cf9a] text-[#8a6516]',
    painted: 'bg-[#fbe6c8] border-[#e08a1e] text-[#a4640f]',
    changed: 'bg-[#fde2e2] border-[#ef4444] text-[#b91c1c]',
};
const emptyPanels = (): Record<string, PanelState> =>
    Object.fromEntries(Object.keys(PANEL_LABELS).map((k) => [k, 'original'])) as Record<string, PanelState>;
const countBy = (panels: Record<string, PanelState>, keys: readonly string[], s: PanelState) =>
    keys.reduce((n, k) => n + (panels[k] === s ? 1 : 0), 0);

type Example = (typeof EXAMPLES.examples)[number];

const DEFAULT_FORM = {
    brand: 'bmw', series: '', model: '',
    kb_body_type: 'Sedan', kb_drivetrain: 'Arkadan İtiş', segment: 'D',
    kb_transmission: 'Otomatik', kb_fuel: 'Benzin',
    year: 2020, gb_mileage: 50000, power_hp_val: 170, engine_cc_val: 1598,
    is_heavy_damaged: 0,
};
type Form = typeof DEFAULT_FORM;

// The /api/predict body, from what the form holds.
const buildPayload = (form: Form, panels: Record<string, PanelState>) => ({
    brand: form.brand, series: form.series, model: form.model,
    kb_body_type: form.kb_body_type, kb_drivetrain: form.kb_drivetrain,
    segment: resolveSegment(form.series, form.model) ?? form.segment,
    kb_transmission: form.kb_transmission, kb_fuel: form.kb_fuel,
    vehicle_age: Math.max(0, CURRENT_YEAR - Number(form.year)),
    gb_mileage: Number(form.gb_mileage), power_hp_val: Number(form.power_hp_val),
    engine_cc_val: Number(form.engine_cc_val),
    // Single panels pass their state through; group panels collapse to per-operation
    // counts — the same derivation the training pipeline used.
    roof_state: panels.roof, hood_state: panels.hood, trunk_state: panels.trunk,
    door_changed: countBy(panels, DOORS, 'changed'), door_painted: countBy(panels, DOORS, 'painted'), door_local: countBy(panels, DOORS, 'local'),
    fender_changed: countBy(panels, FENDERS, 'changed'), fender_painted: countBy(panels, FENDERS, 'painted'), fender_local: countBy(panels, FENDERS, 'local'),
    bumper_changed: countBy(panels, BUMPERS, 'changed'), bumper_painted: countBy(panels, BUMPERS, 'painted'), bumper_local: countBy(panels, BUMPERS, 'local'),
    is_heavy_damaged: form.is_heavy_damaged,
});

// The car that was actually priced: the request body and the panels behind it, frozen when the
// request goes out. The explanation describes this car, so later form edits must not relabel it.
type Priced = { payload: ReturnType<typeof buildPayload>; panels: Record<string, PanelState> };

export default function FinalPredict() {
    const { t, lang } = useLang();
    const L = (tr: string, en: string) => (lang === 'tr' ? tr : en);
    const loc = lang === 'tr' ? 'tr-TR' : 'en-US';
    const dec = (n: number, digits = 1) => n.toLocaleString(loc, { minimumFractionDigits: digits, maximumFractionDigits: digits });
    const pct = (n: number, digits = 1) => (lang === 'tr' ? `%${dec(n, digits)}` : `${dec(n, digits)}%`);
    const [loading, setLoading] = useState(false);
    // /api/predict response (backend: LightGBM · TF-IDF+SVD). price_range uses the vehicle-adaptive
    // 90% scale conformal interval (CONFORMAL_K · s), falling back to fixed CONFORMAL_Q on legacy bundles.
    const [result, setResult] = useState<{
        price: number;
        price_range?: { min: number; max: number; coverage_percent: number; lower_percent: number; upper_percent: number };
        confidence?: { within_percent: number; probability_percent: number; shown: number; comparables?: number; interval_kind?: 'scale' | 'single' };
        model?: string;
        // Per-prediction TreeSHAP breakdown; absent on older backend deployments.
        explanation?: ShapExplanation | null;
    } | null>(null);
    // Set together with `result`, from the inputs that produced it.
    const [priced, setPriced] = useState<Priced | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [seriesDict, setSeriesDict] = useState<{ b: number; name: string }[]>([]);

    const [form, setForm] = useState<Form>(DEFAULT_FORM);
    // Damage is held per physical panel; the model's fields are derived from this on submit.
    const [panels, setPanels] = useState<Record<string, PanelState>>(emptyPanels);
    // The example the form currently holds, untouched. Any edit clears it: the listing price is only
    // a fair comparison for that exact car.
    const [activeEx, setActiveEx] = useState<Example | null>(null);
    const cyclePanel = (k: string) => {
        setActiveEx(null);
        setPanels((p) => {
            const order: PanelState[] = ['original', 'local', 'painted', 'changed'];
            return { ...p, [k]: order[(order.indexOf(p[k]) + 1) % order.length] };
        });
    };
    const damagedCount = Object.values(panels).filter((s) => s !== 'original').length;
    const derivedSegment = resolveSegment(form.series, form.model);
    const set = (patch: Partial<Form>) => {
        setActiveEx(null);
        setForm((p) => {
            const next = { ...p, ...patch };
            const autoSeg = resolveSegment(next.series, next.model);
            if (autoSeg) next.segment = autoSeg;
            return next;
        });
    };

    useEffect(() => { carService.getBiMeta().then((m) => setSeriesDict(m.dict.series)).catch(() => {}); }, []);
    const bIdx = form.brand === 'bmw' ? 0 : 1;
    // The chosen series is always an option, so an example's series shows even before (or without)
    // the series list arriving from the API.
    const seriesOptions = [...new Set([...seriesDict.filter((s) => s.b === bIdx).map((s) => s.name), ...(form.series ? [form.series] : [])])]
        .sort((a, b) => a.localeCompare(b, 'tr'));

    const resultRef = useRef<HTMLDivElement>(null);
    const errorRef = useRef<HTMLDivElement>(null);
    // Only the newest request may write the result: tapping a second example while the first is
    // still in flight must not end with the first car's price.
    const reqRef = useRef(0);

    const runPredict = async (f: Form, p: Record<string, PanelState>, fromExample = false) => {
        setError(null);
        if (!f.series || !f.model) { setError(t('pr.errFields')); return; }
        const req = ++reqRef.current;
        setLoading(true); setResult(null);
        const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const payload = buildPayload(f, p);
        const snapshot: Priced = { payload, panels: { ...p } };
        try {
            const res = await carService.predictBest(payload);
            if (req !== reqRef.current) return;
            setResult(res); setPriced(snapshot);
            // On a phone the result sits below the whole form; bring it up after an example tap.
            if (fromExample && window.matchMedia('(max-width: 1279px)').matches) {
                requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' }));
            }
        } catch {
            if (req !== reqRef.current) return;
            setError(t('pr.errFail'));
            if (fromExample) requestAnimationFrame(() => errorRef.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'center' }));
        } finally {
            if (req === reqRef.current) setLoading(false);
        }
    };
    const handlePredict = () => runPredict(form, panels);

    const applyExample = (ex: Example) => {
        const i = ex.input;
        const f: Form = {
            brand: i.brand, series: i.series, model: i.model,
            kb_body_type: i.kb_body_type, kb_drivetrain: i.kb_drivetrain, segment: i.segment,
            kb_transmission: i.kb_transmission, kb_fuel: i.kb_fuel,
            year: ex.year, gb_mileage: i.gb_mileage, power_hp_val: i.power_hp_val, engine_cc_val: i.engine_cc_val,
            is_heavy_damaged: i.is_heavy_damaged,
        };
        const p = { ...emptyPanels(), ...(ex.panels as Record<string, PanelState>) };
        setForm(f); setPanels(p); setActiveEx(ex);
        runPredict(f, p, true);
    };
    const exDiff = activeEx && result?.price ? ((result.price - activeEx.reference.listing_price) / activeEx.reference.listing_price) * 100 : null;

    const Section = ({ title, icon: Icon, danger }: any) => (
        <h3 className={cn("text-base font-semibold mb-5 flex items-center gap-2 border-b border-[#e9e7e2] pb-3 text-[#1a1a1a]", danger ? 'text-amber-600' : '')}>
            <Icon size={18} className={danger ? 'text-amber-500' : 'text-[#047857]'} /> {title}
        </h3>
    );
    // Any of the four categorical vocabularies can flow through <Opt>; try each.
    const optLabel = (o: string) => LBL.label(LBL.fuel, LBL.label(LBL.transmission, LBL.label(LBL.drivetrain, LBL.label(LBL.bodyType, o, lang), lang), lang), lang);
    const Opt = ({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: string[] }) => (
        <Select value={value} onValueChange={onChange}>
            <SelectTrigger className={FIELD}><SelectValue /></SelectTrigger>
            {/* value stays the Turkish wire token the API expects — only the label translates. */}
            <SelectContent>{options.map((o) => <SelectItem key={o} value={o}>{optLabel(o)}</SelectItem>)}</SelectContent>
        </Select>
    );
    // The priced car in words, one entry per explanation group. Reads the snapshot, never the live form.
    const describePriced = ({ payload: q, panels: p }: Priced): ShapValues => {
        const num = (n: number) => n.toLocaleString(loc);
        const marks = PANEL_STATES.filter((s) => s.v !== 'original')
            .map((s) => ({ s, n: Object.values(p).filter((v) => v === s.v).length }))
            .filter((x) => x.n > 0)
            .map(({ s, n }) => `${num(n)} ${L(s.tally.tr, s.tally.en)}`);
        const damage = [...(q.is_heavy_damaged ? [L('Ağır hasarlı', 'Heavy damage record')] : []), ...marks].join(', ');
        return {
            vehicle_age: L(`${num(q.vehicle_age)} yıl`, `${num(q.vehicle_age)} ${q.vehicle_age === 1 ? 'year' : 'years'}`),
            gb_mileage: `${num(q.gb_mileage)} km`,
            engine: `${num(q.power_hp_val)} hp, ${num(q.engine_cc_val)} cc`,
            damage: damage || L('Hasarsız', 'No damage'),
            model_series: q.model.trim() || LBL.seriesName(q.series, lang),
            segment: q.segment,
            kb_body_type: optLabel(q.kb_body_type),
            kb_drivetrain: optLabel(q.kb_drivetrain),
            kb_transmission: optLabel(q.kb_transmission),
            kb_fuel: optLabel(q.kb_fuel),
            brand: BRANDS.find((b) => b.v === q.brand)?.label ?? q.brand,
        };
    };

    return (
        <FinalShell active="predict" kicker={t('pr.kicker')} title={t('pr.title')}>
            <p className="mb-6 max-w-[580px] text-[15px] leading-[1.6] text-[#5f5f5a]">{t('pr.desc')}</p>

            {/* EXAMPLES — a swipeable row on a phone, a grid from sm up */}
            <section aria-labelledby="pr-examples" className="mb-6">
                <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <h2 id="pr-examples" className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#86857e]">{L('Örnek araçlar', 'Example cars')}</h2>
                    <p className="text-[12px] text-[#9a9a92]">{L('Birine dokun: form dolar, tahmin hemen çalışır.', 'Tap one: the form fills in and the prediction runs.')}</p>
                </div>
                <div className="flex snap-x gap-3 overflow-x-auto pb-2 sm:grid sm:grid-cols-2 sm:overflow-visible sm:pb-0 lg:grid-cols-3 2xl:grid-cols-5">
                    {EXAMPLES.examples.map((ex) => {
                        const on = activeEx?.id === ex.id;
                        return (
                            <button
                                key={ex.id}
                                type="button"
                                onClick={() => applyExample(ex)}
                                aria-pressed={on}
                                className={cn(
                                    'flex w-[240px] shrink-0 snap-start flex-col rounded-[12px] border p-4 text-left transition-colors sm:w-auto',
                                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] focus-visible:ring-offset-1',
                                    on ? 'border-[#047857] bg-[#f1f8f4]' : 'border-[#e4e2dd] bg-[#fdfcf9] hover:border-[#b9d9c8]',
                                )}
                            >
                                {/* not CSS-uppercased: these are Turkish trim names on a page that is lang="en" in
                                    English, which would turn "Serisi" into "SERISI" */}
                                <span className="font-mono text-[11px] text-[#86857e]">{LBL.seriesName(ex.input.series, lang)} · {L('segment', 'segment')} {ex.input.segment}</span>
                                <span className="mt-1 text-[14px] font-semibold leading-snug text-[#1a1a1a]">{ex.title}</span>
                                <span className="mt-1 font-mono text-[11px] text-[#5f5f5a]">{L(ex.subtitle.tr, ex.subtitle.en)}</span>
                                <span className="mb-3 mt-2 line-clamp-2 text-[12px] leading-[1.45] text-[#86857e]">{L(ex.why.tr, ex.why.en)}</span>
                                <span className="mt-auto flex items-center justify-between gap-2 border-t border-[#ece9e3] pt-2.5 font-mono text-[11px]">
                                    <span className="text-[#86857e]">{L('ilan fiyatı', 'listing price')}</span>
                                    <span className="flex items-center gap-1.5 font-semibold tabular-nums text-[#1a1a1a]">
                                        {on && loading && <LoaderCircle size={12} className="animate-spin text-[#047857]" />}
                                        {ex.reference.listing_price.toLocaleString(loc)}
                                    </span>
                                </span>
                            </button>
                        );
                    })}
                </div>
            </section>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                {/* FORM */}
                <div className="xl:col-span-8">
                    <div className="rounded-[14px] border border-[#e4e2dd] bg-[#fdfcf9] p-6 md:p-8 shadow-[0_1px_3px_rgba(40,40,30,0.05)]">
                        <Section title={t('pr.s1')} icon={Car} />
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 mb-8">
                            <Field label={t('pr.brand')}>
                                <Select value={form.brand} onValueChange={(v) => set({ brand: v, series: '' })}>
                                    <SelectTrigger className={FIELD}><SelectValue /></SelectTrigger>
                                    <SelectContent>{BRANDS.map((b) => <SelectItem key={b.v} value={b.v}>{b.label}</SelectItem>)}</SelectContent>
                                </Select>
                            </Field>
                            <Field label={t('pr.series')}>
                                <Select value={form.series} onValueChange={(v) => set({ series: v })} disabled={!seriesOptions.length}>
                                    <SelectTrigger className={FIELD}><SelectValue placeholder={t('pr.select')} /></SelectTrigger>
                                    <SelectContent>{seriesOptions.map((s) => <SelectItem key={s} value={s}>{LBL.seriesName(s, lang)}</SelectItem>)}</SelectContent>
                                </Select>
                            </Field>
                            <Field label={t('pr.model')}>
                                <Input value={form.model} onChange={(e) => set({ model: e.target.value })} className={FIELD} placeholder="520i Executive M Sport" />
                            </Field>
                            <Field label={t('pr.year')}><Input type="number" value={form.year} onChange={(e) => set({ year: Number(e.target.value) })} className={FIELD} /></Field>
                            <Field label={t('pr.mileage')}><Input type="number" value={form.gb_mileage} onChange={(e) => set({ gb_mileage: Number(e.target.value) })} className={FIELD} /></Field>
                            <Field label={t('pr.segment')}>
                                {derivedSegment ? (
                                    <div
                                        className={cn(FIELD, "flex items-center justify-between border border-[#d8d6d0] bg-[#f1efe9] text-[#454540] cursor-default select-none")}
                                        title={L('Seri ve modele göre otomatik belirlenir', 'Automatically derived from series and model')}
                                    >
                                        <span className="font-medium text-[#1a1a1a]">{derivedSegment}</span>
                                        <span className="font-mono text-[11px] text-[#7a7972]">{L('Otomatik', 'Auto')}</span>
                                    </div>
                                ) : (
                                    <Opt value={form.segment} onChange={(v) => set({ segment: v })} options={SEG} />
                                )}
                            </Field>
                        </div>

                        <Section title={t('pr.s2')} icon={Zap} />
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 mb-8">
                            <Field label={t('pr.fuel')}><Opt value={form.kb_fuel} onChange={(v) => set({ kb_fuel: v })} options={FUEL} /></Field>
                            <Field label={t('pr.transmission')}><Opt value={form.kb_transmission} onChange={(v) => set({ kb_transmission: v })} options={TRANS} /></Field>
                            <Field label={t('pr.body')}><Opt value={form.kb_body_type} onChange={(v) => set({ kb_body_type: v })} options={BODY} /></Field>
                            <Field label={t('pr.drivetrain')}><Opt value={form.kb_drivetrain} onChange={(v) => set({ kb_drivetrain: v })} options={DRIVE} /></Field>
                            <Field label={t('pr.power')}><Input type="number" value={form.power_hp_val} onChange={(e) => set({ power_hp_val: Number(e.target.value) })} className={FIELD} /></Field>
                            <Field label={t('pr.engine')}><Input type="number" value={form.engine_cc_val} onChange={(e) => set({ engine_cc_val: Number(e.target.value) })} className={FIELD} /></Field>
                        </div>

                        <Section title={t('pr.s3')} icon={TriangleAlert} danger />
                        <div className="rounded-[14px] bg-amber-500/[0.06] border border-amber-500/20 p-6">
                            {/* Top-down car schematic: tap a panel to cycle its state. This is how a
                                Turkish listing reports damage, and it's what the model was trained on —
                                the 12 model fields are derived from these 13 panels on submit. */}
                            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-6">
                                <div className="mx-auto w-full max-w-[300px] select-none">
                                    <div className="grid grid-cols-[1fr_1.25fr_1fr] gap-1.5">
                                        <Panel k="bumper_front" className="col-span-3" panels={panels} onCycle={cyclePanel} L={L} />
                                        <Panel k="fender_fl" panels={panels} onCycle={cyclePanel} L={L} />
                                        <Panel k="hood" panels={panels} onCycle={cyclePanel} L={L} />
                                        <Panel k="fender_fr" panels={panels} onCycle={cyclePanel} L={L} />
                                        <Panel k="door_fl" panels={panels} onCycle={cyclePanel} L={L} />
                                        <Panel k="roof" className="row-span-2 h-full" panels={panels} onCycle={cyclePanel} L={L} />
                                        <Panel k="door_fr" panels={panels} onCycle={cyclePanel} L={L} />
                                        <Panel k="door_rl" panels={panels} onCycle={cyclePanel} L={L} />
                                        <Panel k="door_rr" panels={panels} onCycle={cyclePanel} L={L} />
                                        <Panel k="fender_rl" panels={panels} onCycle={cyclePanel} L={L} />
                                        <Panel k="trunk" panels={panels} onCycle={cyclePanel} L={L} />
                                        <Panel k="fender_rr" panels={panels} onCycle={cyclePanel} L={L} />
                                        <Panel k="bumper_rear" className="col-span-3" panels={panels} onCycle={cyclePanel} L={L} />
                                    </div>
                                    <p className="mt-2 text-center text-[11px] text-[#9a9a92]">{L('Durumunu değiştirmek için panele dokun', 'Tap a panel to cycle its state')}</p>
                                </div>

                                <div className="flex-1">
                                    <div className="flex flex-wrap gap-2">
                                        {PANEL_STATES.map((s) => (
                                            <span key={s.v} className={cn('rounded-[8px] border px-2.5 py-1 text-[11px] font-medium', PANEL_STYLE[s.v as PanelState])}>
                                                {L(s.tr, s.en)}
                                            </span>
                                        ))}
                                    </div>
                                    <div className="mt-4 flex items-center gap-3">
                                        <span className="font-mono text-[13px] text-[#5f5f5a]">
                                            {damagedCount > 0
                                                ? L(`${damagedCount} panel işaretli`, `${damagedCount} panel${damagedCount > 1 ? 's' : ''} marked`)
                                                : L('Tüm paneller orijinal', 'All panels original')}
                                        </span>
                                        {damagedCount > 0 && (
                                            <button type="button" onClick={() => { setActiveEx(null); setPanels(emptyPanels()); }} className="text-[12px] font-medium text-[#047857] hover:underline">
                                                {L('sıfırla', 'reset')}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                            <button onClick={() => set({ is_heavy_damaged: form.is_heavy_damaged ? 0 : 1 })} className={cn("mt-6 w-full flex items-center justify-center gap-3 rounded-[10px] border h-12 text-sm font-medium transition-all", form.is_heavy_damaged ? "bg-[#ef4444]/10 border-[#ef4444]/30 text-[#ef4444]" : "bg-[#f7f6f3] border-[#e4e2dd] text-[#5f5f5a]")}>
                                <span className={cn("w-5 h-5 rounded-md border grid place-items-center", form.is_heavy_damaged ? "bg-[#ef4444] border-[#ef4444]" : "border-[#c4c2bb]")}>
                                    {form.is_heavy_damaged === 1 && <span className="w-2 h-2 bg-white rounded-full" />}
                                </span>
                                {t('pr.heavy')}
                            </button>
                        </div>

                        <Button onClick={handlePredict} disabled={loading} className="w-full mt-8 h-14 text-lg font-semibold bg-[#047857] hover:bg-[#065f46] text-white rounded-[10px]">
                            {loading ? <><LoaderCircle className="animate-spin mr-2 w-5 h-5" /> {t('pr.calculating')}</> : <><Zap className="mr-2 w-5 h-5" /> {t('pr.calculate')}</>}
                        </Button>
                        {error && (
                            <div ref={errorRef} className="mt-4 p-3 bg-[#ef4444]/10 text-[#ef4444] text-sm text-center rounded-xl flex items-center justify-center gap-2">
                                <TriangleAlert size={16} /> {error}
                            </div>
                        )}
                    </div>
                </div>

                {/* RESULT */}
                <div ref={resultRef} className="scroll-mt-20 xl:col-span-4">
                    <div className="sticky top-6">
                        <div className={cn("rounded-[14px] border border-[#e4e2dd] bg-[#fdfcf9] p-8 transition-all shadow-[0_1px_3px_rgba(40,40,30,0.05)]", result ? "opacity-100" : "opacity-70")}>
                            <div className="text-center">
                                <div className="inline-flex items-center justify-center w-16 h-16 bg-emerald-500/10 text-emerald-600 rounded-[14px] mb-5"><Award size={32} /></div>
                                <h3 className="text-xs font-semibold text-[#5f5f5a] uppercase tracking-wider mb-3">{t('pr.result')}</h3>
                                {result ? (
                                    <>
                                        <div className="font-mono text-5xl font-bold tracking-[-0.03em] tabular-nums text-[#047857] mb-1">{result.price?.toLocaleString(loc)}</div>
                                        <span className="text-[#86857e] block mb-6">{t('pr.liras')}</span>
                                        <div className="grid grid-cols-2 gap-3 mb-4">
                                            <div className="bg-[#f3f1ec] p-3 rounded-xl"><span className="text-[10px] font-medium text-[#86857e] uppercase block mb-1">{t('pr.min')}</span><span className="font-semibold tabular-nums">{result.price_range?.min?.toLocaleString(loc)}</span></div>
                                            <div className="bg-[#f3f1ec] p-3 rounded-xl"><span className="text-[10px] font-medium text-[#86857e] uppercase block mb-1">{t('pr.max')}</span><span className="font-semibold tabular-nums">{result.price_range?.max?.toLocaleString(loc)}</span></div>
                                        </div>
                                        <div className="bg-[#f1f8f4] border border-[#cfe8dc] p-3 rounded-[12px] text-left">
                                            <div className="font-mono text-[11px] text-[#047857] font-semibold">{result.model}</div>
                                            {/* guarded: during a deploy this page can briefly meet the old backend, whose price_range has no percent fields */}
                                            {result.price_range?.lower_percent != null && result.price_range.upper_percent != null && (() => {
                                                const r = result.price_range;
                                                const lo = dec(Math.abs(r.lower_percent), 1), hi = dec(r.upper_percent, 1);
                                                const adaptive = result.confidence?.interval_kind === 'scale';
                                                return (
                                                    <div className="font-mono text-[11px] text-[#5f5f5a] mt-0.5">
                                                        {L(
                                                            `−%${lo} / +%${hi} · %${r.coverage_percent} ${adaptive ? 'araca özel ölçek aralığı' : 'sabit pay aralığı'}`,
                                                            `−${lo}% / +${hi}% · ${r.coverage_percent}% ${adaptive ? 'vehicle-adaptive scale interval' : 'fixed-margin interval'}`,
                                                        )}
                                                    </div>
                                                );
                                            })()}
                                            {result.confidence && (
                                                <div className="mt-2 border-t border-[#d8ebe1] pt-2 font-mono text-[11px] text-[#065f46]">
                                                    <div>
                                                        {L(
                                                            `İsabet: 10’da ${result.confidence.shown} (fiyatın ±%${result.confidence.within_percent} içinde kalma olasılığı %${result.confidence.probability_percent.toFixed(0)})`,
                                                            `Hit: ${result.confidence.shown} out of 10 (${result.confidence.probability_percent.toFixed(0)}% chance the price lands within ±${result.confidence.within_percent}%)`,
                                                        )}
                                                    </div>
                                                    {result.confidence.comparables != null && (
                                                        <div className="mt-0.5 text-[#5f5f5a]">
                                                            {result.confidence.comparables > 0
                                                                ? L(
                                                                      `Emsal: ${result.confidence.comparables} benzer ilan`,
                                                                      `Comparables: ${result.confidence.comparables} similar listings`,
                                                                  )
                                                                : L(
                                                                      'Emsal: 0 benzer ilan (aralık genişletildi)',
                                                                      'Comparables: 0 similar listings (interval widened)',
                                                                  )}
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                        {activeEx && exDiff != null && (
                                            <div className="mt-3 rounded-[12px] border border-[#e4e2dd] bg-[#f7f6f3] p-3 text-left">
                                                <div className="flex items-baseline justify-between gap-3 font-mono text-[11px]">
                                                    <span className="text-[#86857e]">{L('Gerçek ilan fiyatı', 'Actual listing price')}</span>
                                                    <span className="font-semibold tabular-nums text-[#1a1a1a]">{activeEx.reference.listing_price.toLocaleString(loc)}</span>
                                                </div>
                                                <div className="mt-1 flex items-baseline justify-between gap-3 font-mono text-[11px]">
                                                    <span className="text-[#86857e]">{L('Tahmin farkı', 'Prediction off by')}</span>
                                                    {/* green when the listing price sits inside the quoted interval */}
                                                    <span className={cn('font-semibold tabular-nums', result.price_range && activeEx.reference.listing_price >= result.price_range.min && activeEx.reference.listing_price <= result.price_range.max ? 'text-[#047857]' : 'text-[#b45309]')}>
                                                        {exDiff >= 0 ? '+' : '−'}{pct(Math.abs(exDiff), 1)}
                                                    </span>
                                                </div>
                                                <p className="mt-2 text-[11px] leading-snug text-[#86857e]">
                                                    {L(`${activeEx.title}, veri setindeki gerçek bir ilan.`, `${activeEx.title} is a real listing from the data set.`)}
                                                </p>
                                            </div>
                                        )}
                                    </>
                                ) : (
                                    <div className="h-36 flex flex-col items-center justify-center text-[#9a9a92] gap-3 border-2 border-dashed border-[#e4e2dd] rounded-[14px]">
                                        <Car size={28} className="opacity-30" /><span className="text-sm">{t('pr.placeholder')}</span>
                                    </div>
                                )}
                            </div>
                        </div>
                        {result?.explanation?.groups?.length && priced ? (
                            <ShapBreakdown className="mt-4" explanation={result.explanation} price={result.price} values={describePriced(priced)} />
                        ) : null}
                    </div>
                </div>
            </div>
        </FinalShell>
    );
}

function Panel({ k, panels, onCycle, L, className }: {
    k: string; panels: Record<string, PanelState>; onCycle: (k: string) => void;
    L: (tr: string, en: string) => string; className?: string;
}) {
    const state = panels[k];
    const label = L(PANEL_LABELS[k].tr, PANEL_LABELS[k].en);
    const stateLabel = (() => { const s = PANEL_STATES.find((x) => x.v === state)!; return L(s.tr, s.en); })();
    return (
        <button
            type="button"
            onClick={() => onCycle(k)}
            title={`${label}: ${stateLabel}`}
            aria-label={`${label}: ${stateLabel}`}
            className={cn(
                'flex min-h-[42px] items-center justify-center rounded-[8px] border px-1 py-1.5 text-center text-[10px] font-medium leading-tight transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] focus-visible:ring-offset-1',
                PANEL_STYLE[state], className,
            )}
        >
            {label}
        </button>
    );
}

function Field({ label, children }: { label: React.ReactNode; children: React.ReactNode }) {
    return (
        <div className="space-y-2">
            <Label className="text-sm font-medium text-[#5f5f5a]">{label}</Label>
            {children}
        </div>
    );
}
