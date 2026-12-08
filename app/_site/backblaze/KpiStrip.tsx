import { JsonText } from './Num';
import type { ResolvedKpi } from './source';
import type { Segment } from './tokens';

// Slot `kpis`: the four headline numbers of meta.kpis as a flat value + label strip (the site's
// editorial style: hairlines, no boxed cards). Server component.
//
// Nothing here holds a number. The value is the KPI's token and the label may carry tokens of its
// own; both were resolved at build time by source.ts with the same resolver as the prose, and every
// resolved run is printed through JsonText, so it carries `data-num` and the `data-src` of the row
// it came from.

function Runs({ segments }: { segments: Segment[] }) {
    return (
        <>
            {segments.map((s, i) =>
                s.src === undefined ? <span key={i}>{s.text}</span> : <JsonText key={i} src={s.src}>{s.text}</JsonText>,
            )}
        </>
    );
}

export default function KpiStrip({ kpis }: { kpis: ResolvedKpi[] }) {
    return (
        <dl className="grid grid-cols-2 gap-x-5 gap-y-7 border-y border-[#e9e7e2] py-7 sm:gap-x-8 lg:grid-cols-4 lg:gap-x-0">
            {kpis.map((k) => (
                <div
                    key={k.id}
                    data-bb-kpi={k.id}
                    className="flex min-w-0 flex-col-reverse justify-end gap-2 lg:border-l lg:border-[#e9e7e2] lg:px-6 lg:first:border-l-0 lg:first:pl-0 lg:last:pr-0"
                >
                    <dt className="text-[13px] leading-[1.5] text-[#5f5f5a] sm:text-[14px]">
                        <Runs segments={k.label} />
                    </dt>
                    <dd className="text-[22px] font-semibold leading-none tracking-[-0.035em] text-[#1a1a1a] tabular-nums [overflow-wrap:anywhere] sm:text-[30px]">
                        <Runs segments={k.value} />
                    </dd>
                </div>
            ))}
        </dl>
    );
}
