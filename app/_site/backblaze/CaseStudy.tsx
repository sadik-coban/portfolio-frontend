import type { ComponentType } from 'react';
import C1FleetMonthly from '@/app/_site/backblaze/charts/C1FleetMonthly';
import C2SmartSignal from '@/app/_site/backblaze/charts/C2SmartSignal';
import C3Ranking from '@/app/_site/backblaze/charts/C3Ranking';
import C4Calibration from '@/app/_site/backblaze/charts/C4Calibration';
import C5OperatingPoints from '@/app/_site/backblaze/charts/C5OperatingPoints';
import C6BacktestFolds from '@/app/_site/backblaze/charts/C6BacktestFolds';
import TopKExplorer from '@/app/_site/backblaze/TopKExplorer';
import CaseStudyShell from './CaseStudyShell';
import KpiStrip from './KpiStrip';
import Timeline from './Timeline';
import type { CaseStudyDoc } from './source';
import type { BacktestFoldRow, ChartProps, ChartSlot, Lang, MetaRow, SlotName } from './types';

// The Backblaze case study page body. Server component: the prose arrives as pre-rendered HTML
// blocks (source.ts), the two text slots (KPI strip, timeline) render here on the server, and the
// six charts and the explorer are client components that fetch their own JSON (useBackblazeJson).
//
// DOM contract read by e2e/backblaze.spec.ts: one <article data-bb-article> holds the whole
// template output; every slot is a <div data-bb-slot="NAME">. No digit is typed in this file — the
// section numbers are a CSS counter, every number comes from JSON through a data-num span.

const CHARTS: Record<ChartSlot, ComponentType<ChartProps>> = {
    c1: C1FleetMonthly,
    c2: C2SmartSignal,
    c3: C3Ranking,
    c4: C4Calibration,
    c5: C5OperatingPoints,
    c6: C6BacktestFolds,
};

const KICKER: Record<Lang, string> = {
    tr: 'Vaka çalışması',
    en: 'Case study',
};

/**
 * Body typography for the html blocks: the blog's editorial paper style (ArticleShell) with the
 * report's narrower measure for running text. Headings, the lead, captions, notes and tables carry
 * their own classes from source.ts (`not-prose`).
 */
const PROSE = [
    'prose prose-neutral max-w-none min-w-0 [overflow-wrap:break-word]',
    'prose-p:max-w-[680px] prose-p:text-[16px] prose-p:leading-[1.75] prose-p:text-[#33332f] sm:prose-p:text-[17px]',
    'prose-ul:max-w-[680px] prose-li:text-[16px] prose-li:leading-[1.7] prose-li:text-[#33332f] sm:prose-li:text-[17px] prose-li:marker:text-[#047857]',
    'prose-strong:font-semibold prose-strong:text-[#1a1a1a]',
    'prose-a:text-[#047857] prose-a:no-underline hover:prose-a:underline',
    '[&_:not(pre)>code]:rounded-[5px] [&_:not(pre)>code]:bg-[#f3f1ec] [&_:not(pre)>code]:px-1.5 [&_:not(pre)>code]:py-0.5 [&_:not(pre)>code]:font-mono [&_:not(pre)>code]:text-[0.84em] [&_:not(pre)>code]:font-normal [&_:not(pre)>code]:text-[#047857]',
    // Long formulas in running text may break anywhere on a phone; code in a table cell must not
    // (the table scrolls instead, and a column squeezed by a breakable word looks broken).
    '[&_p>code]:[overflow-wrap:anywhere] [&_li>code]:[overflow-wrap:anywhere]',
    '[&_code]:before:content-none [&_code]:after:content-none',
    '[&_pre]:max-w-full [&_pre]:overflow-x-auto [&_pre]:rounded-[10px] [&_pre]:border [&_pre]:border-[#e4e2dd] [&_pre]:bg-[#fbfaf7] [&_pre]:px-4 [&_pre]:py-3.5 [&_pre]:text-[13px] [&_pre]:leading-[1.7] [&_pre]:text-[#33332f] [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:font-mono [&_pre_code]:text-[13px]',
    '[&_[data-num]]:tabular-nums [&_[data-num]]:whitespace-nowrap',
].join(' ');

interface Props {
    lang: Lang;
    doc: CaseStudyDoc;
    /** meta.json's row (timeline). */
    meta: MetaRow;
    /** backtest_folds.json rows (timeline). */
    folds: BacktestFoldRow[];
}

export default function CaseStudy({ lang, doc, meta, folds }: Props) {
    const slot = (name: SlotName) => {
        if (name === 'kpis') return <KpiStrip kpis={doc.kpis} />;
        if (name === 'timeline') return <Timeline lang={lang} meta={meta} folds={folds} />;
        if (name === 'explorer') return <TopKExplorer lang={lang} />;
        const Chart = CHARTS[name];
        return <Chart lang={lang} />;
    };

    return (
        <CaseStudyShell lang={lang} title={doc.title} usedTerms={doc.usedTerms}>
            <article data-bb-article="" className="w-full min-w-0 max-w-[820px] pb-16 [counter-reset:bb-sec]">
                <p className="mb-5 font-mono text-[12px] font-medium uppercase tracking-[0.14em] text-[#047857]">
                    {KICKER[lang]} <span aria-hidden="true" className="text-[#c4c2bb]">·</span>{' '}
                    <span lang="en">Backblaze Drive Stats</span>
                </p>
                {doc.blocks.map((b, i) =>
                    b.type === 'html' ? (
                        <div key={`html-${i}`} className={PROSE} dangerouslySetInnerHTML={{ __html: b.html }} />
                    ) : (
                        <div key={b.name} id={`bb-${b.name}`} data-bb-slot={b.name} className="mb-5 mt-10 min-w-0 scroll-mt-[84px]">
                            {slot(b.name)}
                        </div>
                    ),
                )}
            </article>
        </CaseStudyShell>
    );
}
