import type { CSSProperties } from 'react';
import { Num } from './Num';
import type { BacktestFoldRow, Lang, MetaRow } from './types';

// Slot `timeline`: the temporal split. Server component, no client JS.
//
// Top: the Fold-N showcase split from meta.split.showcase (inner training, validation month,
// embargo gap, test window), then the five expanding folds of the retrained model from
// backtest_folds.json (training end, the embargo gap actually observed — meta.derived.fold_gap_days
// — and test window). Below: the showcase in words and the folds as a table, which is what a screen
// reader gets; the bars themselves are decorative and aria-hidden.
//
// Every date and count on screen is a JSON value printed through <Num>, whose data-src names the
// exact row and field. Bar positions are computed from those dates (inline styles, not text).

const DAY_MS = 86_400_000;
const ms = (iso: string) => Date.parse(`${iso}T00:00:00Z`);

const COPY = {
    tr: {
        heading: 'Zamansal bölme ve ambargo',
        showcase: 'vitrin',
        showcaseSplit: 'Vitrin bölmesi',
        fold: 'Fold',
        train: 'Eğitim',
        innerFit: 'iç eğitim',
        valid: 'Doğrulama ayı',
        validNote: 'erken durdurma',
        embargo: 'Ambargo boşluğu',
        test: 'Test penceresi',
        days: 'gün',
        atLeast: 'en az',
        foldsNote: 'Genişleyen pencereler · yeniden eğitilen model',
        thFold: 'Fold',
        thTrainEnd: 'Eğitim bitişi (yeniden eğitilen)',
        thGap: 'Ambargo (gün)',
        thTest: 'Test penceresi',
    },
    en: {
        heading: 'Temporal split and embargo',
        showcase: 'showcase',
        showcaseSplit: 'Showcase split',
        fold: 'Fold',
        train: 'Training',
        innerFit: 'inner fit',
        valid: 'Validation month',
        validNote: 'early stopping',
        embargo: 'Embargo gap',
        test: 'Test window',
        days: 'days',
        atLeast: 'at least',
        foldsNote: 'Expanding windows · retrained model',
        thFold: 'Fold',
        thTrainEnd: 'Training end (retrained)',
        thGap: 'Embargo (days)',
        thTest: 'Test window',
    },
} as const;

const TRAIN = 'bg-[#047857]/25';
const VALID = 'bg-[#d39b2a]';
const EMBARGO = 'bg-[#f7f6f3] bg-[repeating-linear-gradient(135deg,#a8a69f_0px,#a8a69f_1.5px,transparent_1.5px,transparent_5px)]';
const TEST = 'bg-[#047857]';

const MONO_LABEL = 'font-mono text-[10.5px] font-medium uppercase tracking-[0.12em]';
const TH = 'px-2 py-2.5 align-bottom font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-[#86857e] first:pl-3 last:pr-3 sm:px-3 sm:text-[11px] sm:first:pl-4 sm:last:pr-4';
const TD = 'px-2 py-3 align-top text-[#33332f] first:pl-3 last:pr-3 sm:px-3 sm:first:pl-4 sm:last:pr-4';

interface Props {
    lang: Lang;
    meta: MetaRow;
    /** All of backtest_folds.json; the retrained family is picked here. */
    folds: BacktestFoldRow[];
}

function Swatch({ className }: { className: string }) {
    return <span aria-hidden="true" className={`mt-[5px] inline-block h-2.5 w-4 shrink-0 rounded-[2px] ${className}`} />;
}

export default function Timeline({ lang, meta, folds }: Props) {
    const t = COPY[lang];
    const sc = meta.split.showcase;
    const gaps = meta.derived.fold_gap_days;
    const trainStart = meta.split.slices.train.start;
    const rows = folds.filter((r) => r.model_id === 'r2_retrained').sort((a, b) => a.fold - b.fold);
    if (rows.length === 0) throw new Error('backblaze timeline: no retrained rows in backtest_folds.json');
    if (rows.length !== gaps.length) {
        throw new Error(`backblaze timeline: ${rows.length} folds but ${gaps.length} entries in meta.derived.fold_gap_days`);
    }

    const rowSrc = (r: BacktestFoldRow) => `backtest_folds[model_id=${r.model_id},fold=${r.fold}]`;
    /** Same lookup as the export script: fold_gap_days[fold − 1]. */
    const gapSrc = (fold: number) => `meta.derived.fold_gap_days.${fold - 1}`;
    const gapOf = (fold: number) => gaps[fold - 1];

    // Shared time axis: the earliest training day to the day after the last test day.
    const axisStart = [
        { iso: sc.warmup_start, src: 'meta.split.showcase.warmup_start' },
        { iso: trainStart, src: 'meta.split.slices.train.start' },
    ].sort((a, b) => ms(a.iso) - ms(b.iso))[0];
    const lastRow = rows.reduce((a, b) => (ms(b.test_end) > ms(a.test_end) ? b : a));
    const d0 = ms(axisStart.iso);
    const d1 = Math.max(ms(lastRow.test_end), ms(sc.test_end)) + DAY_MS;
    const at = (x: number) => ((x - d0) / (d1 - d0)) * 100;
    /** [from, to) in epoch ms → a positioned block on the track. */
    const bar = (from: number, to: number, className: string) => {
        const style: CSSProperties = { left: `${at(from)}%`, width: `${Math.max(at(to) - at(from), 0)}%` };
        return <span className={`absolute inset-y-0 ${className}`} style={style} />;
    };

    const foldLabel = (fold: number, src: string) => (
        <>
            {t.fold} <Num value={fold} fmt="int" lang={lang} src={src} />
        </>
    );

    return (
        <figure className="m-0">
            <figcaption className="mb-5 text-[15px] font-semibold tracking-[-0.01em] text-[#1a1a1a]">{t.heading}</figcaption>

            {/* Bars: decorative. Everything they show is in the legend and the table below. */}
            <div aria-hidden="true" className="grid grid-cols-[60px_minmax(0,1fr)] items-center gap-x-3 gap-y-2.5 sm:grid-cols-[88px_minmax(0,1fr)]">
                {/* The showcase split */}
                <div className="font-mono text-[11px] leading-tight text-[#1a1a1a]">
                    <div className="font-semibold">{foldLabel(sc.fold, 'meta.split.showcase.fold')}</div>
                    <div className={`${MONO_LABEL} text-[9.5px] text-[#047857]`}>{t.showcase}</div>
                </div>
                <div className="relative h-5 overflow-hidden rounded-[3px] bg-[#f1efe9]">
                    {bar(ms(sc.warmup_start), ms(sc.inner_fit_end) + DAY_MS, TRAIN)}
                    {bar(ms(sc.valid_start), ms(sc.valid_end) + DAY_MS, VALID)}
                    {bar(ms(sc.train_end) + DAY_MS, ms(sc.test_start), EMBARGO)}
                    {bar(ms(sc.test_start), ms(sc.test_end) + DAY_MS, TEST)}
                </div>

                {/* The expanding folds */}
                <div />
                <div className={`mt-3 border-t border-dashed border-[#e4e2dd] pt-3 text-[#86857e] ${MONO_LABEL}`}>{t.foldsNote}</div>
                {rows.map((r) => (
                    <div key={r.fold} className="contents">
                        <div className={`font-mono text-[11px] leading-tight ${r.fold === sc.fold ? 'font-semibold text-[#1a1a1a]' : 'text-[#5f5f5a]'}`}>
                            {foldLabel(r.fold, `${rowSrc(r)}.fold`)}
                        </div>
                        <div className="relative h-3 overflow-hidden rounded-[3px] bg-[#f1efe9]">
                            {bar(ms(trainStart), ms(r.train_end) + DAY_MS, TRAIN)}
                            {bar(ms(r.train_end) + DAY_MS, ms(r.test_start), EMBARGO)}
                            {bar(ms(r.test_start), ms(r.test_end) + DAY_MS, TEST)}
                        </div>
                    </div>
                ))}

                {/* Axis ends */}
                <div />
                <div className="flex justify-between gap-3 font-mono text-[10.5px] text-[#86857e]">
                    <Num value={axisStart.iso} fmt="month" lang={lang} src={axisStart.src} />
                    <Num value={lastRow.test_end} fmt="month" lang={lang} src={`${rowSrc(lastRow)}.test_end`} />
                </div>
            </div>

            {/* Legend: the colours, and the showcase split in words */}
            <p className={`mb-2.5 mt-7 text-[#047857] ${MONO_LABEL}`}>
                {t.showcaseSplit} · {foldLabel(sc.fold, 'meta.split.showcase.fold')}
            </p>
            <ul className="grid gap-x-8 gap-y-2.5 text-[13.5px] leading-[1.5] text-[#5f5f5a] sm:grid-cols-2">
                <li className="flex gap-2.5">
                    <Swatch className={TRAIN} />
                    <span>
                        <span className="font-medium text-[#1a1a1a]">{t.train}</span> · {t.innerFit}{' '}
                        <Num value={sc.warmup_start} fmt="date" lang={lang} src="meta.split.showcase.warmup_start" />
                        {' – '}
                        <Num value={sc.inner_fit_end} fmt="date" lang={lang} src="meta.split.showcase.inner_fit_end" />
                    </span>
                </li>
                <li className="flex gap-2.5">
                    <Swatch className={VALID} />
                    <span>
                        <span className="font-medium text-[#1a1a1a]">{t.valid}</span>{' '}
                        <Num value={sc.valid_start} fmt="month" lang={lang} src="meta.split.showcase.valid_start" />
                        {` · ${t.validNote}`}
                    </span>
                </li>
                <li className="flex gap-2.5">
                    <Swatch className={EMBARGO} />
                    <span>
                        <span className="font-medium text-[#1a1a1a]">{t.embargo}</span>{' '}
                        <Num value={gapOf(sc.fold)} fmt="int" lang={lang} src={gapSrc(sc.fold)} /> {t.days}
                        {` (${t.atLeast} `}
                        <Num value={sc.embargo_days} fmt="int" lang={lang} src="meta.split.showcase.embargo_days" />
                        {')'}
                    </span>
                </li>
                <li className="flex gap-2.5">
                    <Swatch className={TEST} />
                    <span>
                        <span className="font-medium text-[#1a1a1a]">{t.test}</span>{' '}
                        <Num value={sc.test_start} fmt="date" lang={lang} src="meta.split.showcase.test_start" />
                        {' – '}
                        <Num value={sc.test_end} fmt="date" lang={lang} src="meta.split.showcase.test_end" />
                        {' ('}
                        <Num value={meta.split.showcase_test.n_days} fmt="int" lang={lang} src="meta.split.showcase_test.n_days" /> {t.days}
                        {')'}
                    </span>
                </li>
            </ul>

            {/* The folds as data. Fits a phone without scrolling; the scroll box is a safety net. */}
            <div tabIndex={0} className="mt-7 max-w-full overflow-x-auto rounded-[12px] border border-[#e4e2dd] bg-[#fdfcf9]">
                <table className="w-full border-collapse text-left text-[13px] leading-[1.5] tabular-nums sm:text-[14px]">
                    <thead>
                        <tr className="bg-[#f1efe9]">
                            <th scope="col" className={TH}>{t.thFold}</th>
                            <th scope="col" className={TH}>{t.thTrainEnd}</th>
                            <th scope="col" className={`${TH} text-right`}>{t.thGap}</th>
                            <th scope="col" className={TH}>{t.thTest}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((r) => (
                            <tr key={r.fold} className="border-t border-[#ece9e3]">
                                <th scope="row" className={`${TD} whitespace-nowrap font-medium text-[#1a1a1a]`}>
                                    {foldLabel(r.fold, `${rowSrc(r)}.fold`)}
                                </th>
                                <td className={`${TD} sm:whitespace-nowrap`}>
                                    <Num value={r.train_end} fmt="date" lang={lang} src={`${rowSrc(r)}.train_end`} />
                                </td>
                                <td className={`${TD} text-right`}>
                                    <Num value={gapOf(r.fold)} fmt="int" lang={lang} src={gapSrc(r.fold)} />
                                </td>
                                <td className={`${TD} sm:whitespace-nowrap`}>
                                    <Num value={r.test_start} fmt="date" lang={lang} src={`${rowSrc(r)}.test_start`} />
                                    {' – '}
                                    <Num value={r.test_end} fmt="date" lang={lang} src={`${rowSrc(r)}.test_end`} />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </figure>
    );
}
