"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import NotebookShell from '../reports/NotebookShell';
import GlossaryDrawer from '../reports/GlossaryDrawer';
import {
    BACKBLAZE_GLOSSARY_BY_ID,
    BACKBLAZE_GLOSSARY_CATEGORIES,
    BACKBLAZE_GLOSSARY_TERMS,
} from './glossary';
import type { Lang } from './types';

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
    const top = placement === 'above' ? rect.top : rect.bottom;
    return { left, top, placement };
}

function hasActiveSelection(): boolean {
    const sel = window.getSelection();
    return Boolean(sel && !sel.isCollapsed && sel.toString().length > 0);
}

/**
 * Client shell for the Backblaze case study: wraps the server-rendered `<article data-bb-article>`
 * inside NotebookShell (sticky contents rail, reading progress bar, mobile drawer) and provides
 * inline glossary tooltips + the right-hand GlossaryDrawer without ever reconciling children.
 */
export default function CaseStudyShell({
    lang,
    title,
    usedTerms,
    children,
}: {
    lang: Lang;
    title: string;
    usedTerms: string[];
    children: React.ReactNode;
}) {
    const L = (tr: string, en: string) => (lang === 'tr' ? tr : en);
    const [glossaryOpen, setGlossaryOpen] = useState(false);
    const [focusTermId, setFocusTermId] = useState<string | null>(null);
    const [tooltip, setTooltip] = useState<TooltipState | null>(null);
    const tooltipStateRef = useRef<TooltipState | null>(null);
    tooltipStateRef.current = tooltip;

    const triggerRef = useRef<HTMLElement | null>(null);
    const returnFocusRef = useRef<HTMLElement | null>(null);
    const pendingElRef = useRef<HTMLElement | null>(null);
    const tooltipRef = useRef<HTMLDivElement | null>(null);
    const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const catLabelMap = useMemo(
        () => Object.fromEntries(BACKBLAZE_GLOSSARY_CATEGORIES.map((c) => [c.id, lang === 'tr' ? c.tr : c.en])),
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
        if (!termId || !BACKBLAZE_GLOSSARY_BY_ID[termId]) return;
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

    useEffect(() => () => {
        clearCloseTimer();
        clearOpenTimer();
    }, [clearCloseTimer, clearOpenTimer]);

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
        returnFocusRef.current = triggerRef.current ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
        closeTooltip();
        setFocusTermId(termId);
        setGlossaryOpen(true);
    }, [closeTooltip]);

    const activeTerm = tooltip ? BACKBLAZE_GLOSSARY_BY_ID[tooltip.termId] : null;
    const activeCopy = activeTerm ? activeTerm[lang] : null;

    return (
        <NotebookShell
            lang={lang}
            title={title}
            contentKey={`backblaze:${lang}`}
            backHref="/#work"
            backLabel={{ tr: 'Çalışmalar', en: 'Work' }}
            showSiblings={false}
            onOpenGlossary={() => handleOpenGlossary(null)}
            glossaryCount={BACKBLAZE_GLOSSARY_TERMS.length}
        >
            <div
                onMouseDown={(e) => {
                    clearOpenTimer();
                    const target = e.target as Node | null;
                    if (
                        tooltipStateRef.current &&
                        target &&
                        !tooltipRef.current?.contains(target) &&
                        !triggerRef.current?.contains(target)
                    ) {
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
                {children}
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
                usedTerms={usedTerms}
                terms={BACKBLAZE_GLOSSARY_TERMS}
                categories={BACKBLAZE_GLOSSARY_CATEGORIES}
                inDocLabel={{ tr: 'Bu çalışmada', en: 'In study' }}
                returnFocusTo={returnFocusRef}
            />
        </NotebookShell>
    );
}
