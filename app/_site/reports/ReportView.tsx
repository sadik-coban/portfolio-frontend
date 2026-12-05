"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import NotebookShell, { type ReportKey } from './NotebookShell';
import type { Block, ReportLang } from './report-source';
import { useReportFigures, ReportFigure } from './figures';
import { useLang } from '../i18n';
import GlossaryDrawer from './GlossaryDrawer';
import { GLOSSARY_BY_ID, GLOSSARY_CATEGORIES, GLOSSARY_TERMS } from './glossary';

type Doc = {
    blocks: Block[];
    words: number;
    figures: number;
    generated: string;
    usedTerms?: string[];
};

type TooltipState = {
    termId: string;
    left: number;
    top: number;
    placement: 'above' | 'below';
    pinned: boolean;
};

const TOOLTIP_WIDTH = 310;

function computeTooltipPosition(rect: DOMRect): Omit<TooltipState, 'termId' | 'pinned'> {
    const margin = 12;
    const width = Math.min(TOOLTIP_WIDTH, window.innerWidth - margin * 2);
    const left = Math.min(
        Math.max(margin, rect.left + rect.width / 2 - width / 2),
        window.innerWidth - width - margin,
    );
    const placement = rect.top > 185 ? 'above' : 'below';
    // Hover-bridge outer wrapper carries the 8px padding (pb-2 / pt-2), so edge meets trigger rect.
    const top = placement === 'above' ? rect.top : rect.bottom;
    return { left, top, placement };
}

function hasActiveSelection(): boolean {
    const sel = window.getSelection();
    return Boolean(sel && !sel.isCollapsed && sel.toString().length > 0);
}

// Renders one generated report inside the notebook shell the live report pages use — contents
// rail, read progress, drawer on a phone, plus inline glossary tooltips and side drawer.
export default function ReportView({ kind, active, kicker, title, doc }: {
    kind: 'car-price' | 'text-analysis';
    active: ReportKey;
    kicker: string;
    title: string;
    doc: Doc;
}) {
    const lang = useLang().lang as ReportLang;
    const L = (tr: string, en: string) => (lang === 'tr' ? tr : en);
    const [data, setData] = useState<Record<string, unknown> | null>(null);
    const figures = useReportFigures(kind, data, lang);

    const [glossaryOpen, setGlossaryOpen] = useState(false);
    const [focusTermId, setFocusTermId] = useState<string | null>(null);
    const [tooltip, setTooltip] = useState<TooltipState | null>(null);
    const tooltipStateRef = useRef<TooltipState | null>(null);
    tooltipStateRef.current = tooltip;

    const triggerRef = useRef<HTMLElement | null>(null);
    const pendingElRef = useRef<HTMLElement | null>(null);
    const tooltipRef = useRef<HTMLDivElement | null>(null);
    const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const catLabelMap = useMemo(
        () => Object.fromEntries(GLOSSARY_CATEGORIES.map((c) => [c.id, lang === 'tr' ? c.tr : c.en])),
        [lang],
    );

    const clearCloseTimer = useCallback(() => {
        if (closeTimerRef.current) {
            clearTimeout(closeTimerRef.current);
            closeTimerRef.current = null;
        }
    }, []);

    const clearOpenTimer = useCallback(() => {
        if (openTimerRef.current) {
            clearTimeout(openTimerRef.current);
            openTimerRef.current = null;
        }
        pendingElRef.current = null;
    }, []);

    const closeTooltip = useCallback(() => {
        clearCloseTimer();
        clearOpenTimer();
        if (triggerRef.current) {
            triggerRef.current.removeAttribute('data-active');
            triggerRef.current = null;
        }
        setTooltip(null);
    }, [clearCloseTimer, clearOpenTimer]);

    const scheduleClose = useCallback(() => {
        clearCloseTimer();
        closeTimerRef.current = setTimeout(() => {
            setTooltip((prev) => {
                if (prev?.pinned) return prev;
                if (triggerRef.current) {
                    triggerRef.current.removeAttribute('data-active');
                    triggerRef.current = null;
                }
                return null;
            });
        }, 180);
    }, [clearCloseTimer]);

    const showTooltipForButton = useCallback((el: HTMLElement, pinned: boolean) => {
        const termId = el.dataset.term;
        if (!termId || !GLOSSARY_BY_ID[termId]) return;
        clearCloseTimer();
        clearOpenTimer();
        if (triggerRef.current && triggerRef.current !== el) {
            triggerRef.current.removeAttribute('data-active');
        }
        triggerRef.current = el;
        el.setAttribute('data-active', 'true');
        const pos = computeTooltipPosition(el.getBoundingClientRect());
        setTooltip({ termId, ...pos, pinned });
    }, [clearCloseTimer, clearOpenTimer]);

    useEffect(() => {
        return () => {
            clearCloseTimer();
            clearOpenTimer();
        };
    }, [clearCloseTimer, clearOpenTimer]);

    useEffect(() => {
        let alive = true;
        fetch('/site_data.json')
            .then((r) => r.json())
            .then((parsed) => { if (alive) setData(parsed); })
            .catch(() => { /* figures fall back to the generated PNGs */ });
        return () => { alive = false; };
    }, [kind]);

    useEffect(() => {
        closeTooltip();
    }, [lang, closeTooltip]);

    useEffect(() => {
        if (!tooltip) return;
        const onScrollOrResize = () => closeTooltip();
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') closeTooltip();
        };
        const onPointerDown = (e: PointerEvent) => {
            const target = e.target as Node | null;
            if (!target) return;
            if (tooltipRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
            closeTooltip();
        };
        const onSelectionChange = () => {
            if (hasActiveSelection()) closeTooltip();
        };
        window.addEventListener('scroll', onScrollOrResize, { passive: true });
        window.addEventListener('resize', onScrollOrResize);
        window.addEventListener('keydown', onKeyDown);
        document.addEventListener('pointerdown', onPointerDown);
        document.addEventListener('selectionchange', onSelectionChange);
        return () => {
            window.removeEventListener('scroll', onScrollOrResize);
            window.removeEventListener('resize', onScrollOrResize);
            window.removeEventListener('keydown', onKeyDown);
            document.removeEventListener('pointerdown', onPointerDown);
            document.removeEventListener('selectionchange', onSelectionChange);
        };
    }, [tooltip, closeTooltip]);

    const handleOpenGlossary = useCallback((termId: string | null = null) => {
        closeTooltip();
        setFocusTermId(termId);
        setGlossaryOpen(true);
    }, [closeTooltip]);

    const activeTerm = tooltip ? GLOSSARY_BY_ID[tooltip.termId] : null;
    const activeCopy = activeTerm ? activeTerm[lang] : null;

    return (
        <NotebookShell
            active={active}
            lang={lang}
            title={title}
            contentKey={kind + ':' + active + ':' + lang}
            onOpenGlossary={() => handleOpenGlossary(null)}
            glossaryCount={GLOSSARY_TERMS.length}
        >
            <div className="mb-4">
                <div className="mb-2 font-mono text-[12px] font-medium uppercase tracking-[0.14em] text-[#047857]">{kicker}</div>
                <h1 className="text-[28px] font-bold tracking-[-0.041em] text-[#1a1a1a] md:text-[34px]">{title}</h1>
            </div>

            {/* The left padding is the live report's section gutter: the "[01]" of each section
                sits in it, and the chapter bands pull back out across it. */}
            <div
                className="max-w-[860px] sm:pl-14"
                onMouseDown={(e) => {
                    clearOpenTimer();
                    const target = e.target as Node | null;
                    if (tooltipStateRef.current && target && !tooltipRef.current?.contains(target)) {
                        closeTooltip();
                    }
                }}
                onMouseOver={(e) => {
                    if (e.buttons !== 0 || hasActiveSelection()) return;
                    const el = (e.target as HTMLElement | null)?.closest<HTMLElement>('.glossary-term');
                    if (!el) return;
                    const cur = tooltipStateRef.current;
                    if (cur?.pinned && triggerRef.current !== el) return;
                    if (cur && triggerRef.current === el) {
                        clearCloseTimer();
                        return;
                    }
                    if (pendingElRef.current === el) return;
                    clearCloseTimer();
                    clearOpenTimer();
                    pendingElRef.current = el;
                    openTimerRef.current = setTimeout(() => {
                        pendingElRef.current = null;
                        if (!hasActiveSelection()) {
                            showTooltipForButton(el, Boolean(tooltipStateRef.current?.pinned));
                        }
                    }, 100);
                }}
                onMouseOut={(e) => {
                    const el = (e.target as HTMLElement | null)?.closest<HTMLElement>('.glossary-term');
                    if (!el) return;
                    const related = e.relatedTarget as HTMLElement | null;
                    if (related && (el.contains(related) || tooltipRef.current?.contains(related))) return;
                    if (pendingElRef.current === el) clearOpenTimer();
                    if (!tooltipStateRef.current?.pinned) scheduleClose();
                }}
                onFocusCapture={(e) => {
                    if (hasActiveSelection()) return;
                    const el = (e.target as HTMLElement | null)?.closest<HTMLElement>('.glossary-term');
                    if (!el) return;
                    showTooltipForButton(el, false);
                }}
                onBlurCapture={(e) => {
                    const el = (e.target as HTMLElement | null)?.closest<HTMLElement>('.glossary-term');
                    if (!el) return;
                    const related = e.relatedTarget as HTMLElement | null;
                    if (related && tooltipRef.current?.contains(related)) return;
                    if (!tooltipStateRef.current?.pinned) scheduleClose();
                }}
                onClick={(e) => {
                    if (hasActiveSelection()) return;
                    const el = (e.target as HTMLElement | null)?.closest<HTMLElement>('.glossary-term');
                    if (!el) return;
                    e.preventDefault();
                    if (tooltipStateRef.current?.pinned && triggerRef.current === el) {
                        closeTooltip();
                    } else {
                        showTooltipForButton(el, true);
                    }
                }}
                onKeyDown={(e) => {
                    const el = (e.target as HTMLElement | null)?.closest<HTMLElement>('.glossary-term');
                    if (!el) return;
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        if (tooltipStateRef.current?.pinned && triggerRef.current === el) {
                            closeTooltip();
                        } else {
                            showTooltipForButton(el, true);
                        }
                    }
                }}
            >
                {doc.blocks.map((b, i) => (
                    b.type === 'figure'
                        ? <ReportFigure key={i} fig={figures[b.slug]} caption={b.caption} fallback={b.fallback} />
                        : <Prose key={i} html={b.html} lang={lang} />
                ))}
            </div>

            {tooltip && activeTerm && activeCopy && (
                <div
                    ref={tooltipRef}
                    role="dialog"
                    aria-label={activeCopy.title}
                    onMouseEnter={clearCloseTimer}
                    onMouseLeave={() => { if (!tooltipStateRef.current?.pinned) scheduleClose(); }}
                    style={{
                        left: tooltip.left,
                        top: tooltip.top,
                        width: `min(${TOOLTIP_WIDTH}px, calc(100vw - 24px))`,
                        transform: tooltip.placement === 'above' ? 'translateY(-100%)' : undefined,
                    }}
                    className={`fixed z-40 select-none ${tooltip.placement === 'above' ? 'pb-2' : 'pt-2'}`}
                >
                    <div className="rounded-[12px] border border-[#dfddd7] bg-[#fdfcf9] p-3.5 shadow-[0_12px_32px_rgba(26,26,26,0.12)]">
                        <div className="mb-1 flex items-center justify-between gap-2">
                            <span className="font-mono text-[10px] uppercase tracking-[0.09em] text-[#86857e]">
                                {catLabelMap[activeTerm.category]}
                            </span>
                        </div>
                        <div className="text-[14px] font-semibold leading-snug text-[#1a1a1a]">
                            {activeCopy.title}
                            {activeCopy.alias && (
                                <span className="ml-1.5 text-[12px] font-normal text-[#5f5f5a]">
                                    ({activeCopy.alias})
                                </span>
                            )}
                        </div>
                        <p className="mt-1.5 text-[13px] leading-[1.55] text-[#33332f]">
                            {activeCopy.short}
                        </p>
                        <div className="mt-2.5 flex items-center justify-end border-t border-[#ece9e3] pt-2">
                            <button
                                type="button"
                                onClick={() => handleOpenGlossary(activeTerm.id)}
                                className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-[#047857] hover:underline"
                            >
                                {L('Sözlükte aç', 'Open in glossary')}
                                <ArrowRight size={12} />
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <GlossaryDrawer
                open={glossaryOpen}
                onOpenChange={setGlossaryOpen}
                lang={lang}
                focusTermId={focusTermId}
                usedTerms={doc.usedTerms ?? []}
            />
        </NotebookShell>
    );
}

// Memoized so tooltip/drawer state updates never reconcile raw prose DOM (preserving active hovers and text selection).
const Prose = memo(function Prose({ html, lang }: { html: string; lang: ReportLang }) {
    const markup = useMemo(() => ({ __html: html }), [html]);
    return (
        <div
            lang={lang}
            className="prose prose-neutral max-w-none [overflow-wrap:anywhere] [&_table]:[overflow-wrap:normal]
                prose-h1:hidden
                prose-p:max-w-[680px] prose-p:text-[15px] prose-p:leading-[1.7] prose-p:text-[#33332f] sm:prose-p:text-[16px]
                prose-li:max-w-[680px] prose-li:text-[15px] prose-li:leading-[1.65] prose-li:text-[#33332f]
                prose-strong:font-semibold prose-strong:text-[#1a1a1a]
                prose-a:text-[#047857] prose-a:no-underline hover:prose-a:underline
                prose-hr:border-[#e9e7e2]
                [&_td_code]:[font-size:inherit] [&_td_code]:px-1 [&_blockquote_code]:[font-size:inherit] [&_blockquote_code]:px-1
                [&_code]:rounded-[5px] [&_code]:bg-[#f3f1ec] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[13px] [&_code]:text-[#047857]
                [&_code]:before:content-[''] [&_code]:after:content-['']"
            dangerouslySetInnerHTML={markup}
        />
    );
});
