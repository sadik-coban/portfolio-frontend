"use client";

import { useEffect, useMemo, useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { BookOpen, Search, X } from 'lucide-react';
import {
    GLOSSARY_CATEGORIES,
    GLOSSARY_TERMS,
    type GlossaryCopy,
} from './glossary';

export interface GlossaryCategoryDef {
    id: string;
    tr: string;
    en: string;
}

export interface GlossaryTermDef {
    id: string;
    category: string;
    tr: GlossaryCopy;
    en: GlossaryCopy;
}

export default function GlossaryDrawer({
    open,
    onOpenChange,
    lang,
    focusTermId,
    usedTerms,
    terms = GLOSSARY_TERMS,
    categories = GLOSSARY_CATEGORIES,
    inDocLabel = { tr: 'Bu raporda', en: 'In report' },
    returnFocusTo,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    lang: 'tr' | 'en';
    focusTermId: string | null;
    usedTerms: string[];
    terms?: GlossaryTermDef[];
    categories?: GlossaryCategoryDef[];
    inDocLabel?: { tr: string; en: string };
    returnFocusTo?: React.RefObject<HTMLElement | null>;
}) {
    const L = (tr: string, en: string) => (lang === 'tr' ? tr : en);
    const [query, setQuery] = useState('');
    const [category, setCategory] = useState<string>('all');
    const [highlightedId, setHighlightedId] = useState<string | null>(null);
    const bodyRef = useRef<HTMLDivElement>(null);

    const usedSet = useMemo(() => new Set(usedTerms), [usedTerms]);

    const catLabelMap = useMemo(
        () =>
            Object.fromEntries(
                categories.map((c) => [c.id, lang === 'tr' ? c.tr : c.en]),
            ) as Record<string, string>,
        [lang, categories],
    );

    useEffect(() => {
        if (!open || !focusTermId) return;
        setQuery('');
        setCategory('all');
        setHighlightedId(focusTermId);

        let clearTimer: ReturnType<typeof setTimeout> | null = null;
        const scrollTimer = setTimeout(() => {
            const container = bodyRef.current;
            if (!container) return;
            const target = container.querySelector<HTMLElement>(
                `[data-glossary-card="${focusTermId}"]`,
            );
            target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            clearTimer = setTimeout(() => {
                setHighlightedId((prev) => (prev === focusTermId ? null : prev));
            }, 2600);
        }, 60);

        return () => {
            clearTimeout(scrollTimer);
            if (clearTimer) clearTimeout(clearTimer);
        };
    }, [open, focusTermId]);

    const filtered = useMemo(() => {
        const norm = (s: string) =>
            lang === 'tr' ? s.toLocaleLowerCase('tr') : s.toLowerCase();
        const q = norm(query.trim());

        return terms.filter((term) => {
            if (category !== 'all' && term.category !== category) return false;
            if (!q) return true;
            const copy = term[lang];
            const hay = [copy.title, copy.alias ?? '', copy.short, copy.detail, copy.inReport ?? '']
                .join(' ');
            return norm(hay).includes(q);
        });
    }, [lang, query, category, terms]);

    return (
        <Dialog.Root open={open} onOpenChange={onOpenChange}>
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-50 bg-black/25 backdrop-blur-[1px]" />
                <Dialog.Content
                    lang={lang}
                    aria-describedby={undefined}
                    onCloseAutoFocus={(e) => {
                        if (returnFocusTo?.current) {
                            e.preventDefault();
                            returnFocusTo.current.focus();
                        }
                    }}
                    className="fixed inset-y-0 right-0 z-50 flex w-[92%] max-w-[390px] flex-col border-l border-[#e9e7e2] bg-[#fdfcf9] shadow-2xl focus:outline-none"
                >
                    <div className="shrink-0 border-b border-[#ece9e3] px-5 pb-4 pt-5">
                        <div className="mb-3 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <BookOpen size={15} className="text-[#047857]" />
                                <Dialog.Title className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5f5f5a]">
                                    {L('Teknik Sözlük', 'Technical Glossary')}
                                </Dialog.Title>
                                <span className="rounded-full bg-[#e7f3ec] px-2 py-0.5 font-mono text-[10px] font-medium text-[#047857]">
                                    {terms.length}
                                </span>
                            </div>
                            <Dialog.Close asChild>
                                <button
                                    type="button"
                                    aria-label={L('Kapat', 'Close')}
                                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[#5f5f5a] transition-colors hover:bg-[#f1efe9] hover:text-[#1a1a1a]"
                                >
                                    <X size={18} />
                                </button>
                            </Dialog.Close>
                        </div>

                        <div className="relative">
                            <Search
                                size={14}
                                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#86857e]"
                            />
                            <input
                                type="text"
                                value={query}
                                onChange={(e) => {
                                    setQuery(e.target.value);
                                    setHighlightedId(null);
                                }}
                                placeholder={L('Terim veya kavram ara...', 'Search terms or concepts...')}
                                aria-label={L('Terim ara', 'Search terms')}
                                className="w-full rounded-[8px] border border-[#e4e2dd] bg-[#fbfbf9] py-2 pl-8 pr-8 text-[13px] text-[#1a1a1a] placeholder:text-[#86857e] focus:border-[#047857] focus:outline-none"
                            />
                            {query && (
                                <button
                                    type="button"
                                    onClick={() => setQuery('')}
                                    aria-label={L('Aramayı temizle', 'Clear search')}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#86857e] hover:text-[#1a1a1a]"
                                >
                                    <X size={14} />
                                </button>
                            )}
                        </div>

                        <div className="mt-3 flex flex-wrap gap-1.5">
                            <button
                                type="button"
                                onClick={() => {
                                    setCategory('all');
                                    setHighlightedId(null);
                                }}
                                className={`rounded-full px-2.5 py-1 font-mono text-[10px] transition-colors ${
                                    category === 'all'
                                        ? 'bg-[#047857] font-medium text-white'
                                        : 'bg-[#f1efe9] text-[#5f5f5a] hover:bg-[#e7e4dc]'
                                }`}
                            >
                                {L('Tümü', 'All')}
                            </button>
                            {categories.map((cat) => (
                                <button
                                    key={cat.id}
                                    type="button"
                                    onClick={() => {
                                        setCategory(cat.id);
                                        setHighlightedId(null);
                                    }}
                                    className={`rounded-full px-2.5 py-1 font-mono text-[10px] transition-colors ${
                                        category === cat.id
                                            ? 'bg-[#047857] font-medium text-white'
                                            : 'bg-[#f1efe9] text-[#5f5f5a] hover:bg-[#e7e4dc]'
                                    }`}
                                >
                                    {lang === 'tr' ? cat.tr : cat.en}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div ref={bodyRef} className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
                        {filtered.length === 0 ? (
                            <div className="rounded-[10px] border border-[#ece9e3] bg-[#fbfbf9] p-4 text-center text-[13px] text-[#5f5f5a]">
                                {L('Eşleşen terim bulunamadı.', 'No matching terms found.')}
                            </div>
                        ) : (
                            filtered.map((term) => {
                                const copy = term[lang];
                                const isHighlighted = highlightedId === term.id;
                                const isUsed = usedSet.has(term.id);
                                return (
                                    <article
                                        key={term.id}
                                        data-glossary-card={term.id}
                                        className={`rounded-[10px] border p-3.5 transition-all ${
                                            isHighlighted
                                                ? 'border-[#047857] bg-[#e7f3ec]/55 ring-1 ring-[#047857]/25'
                                                : 'border-[#e9e7e2] bg-[#fbfbf9]'
                                        }`}
                                    >
                                        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                                            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#86857e]">
                                                {catLabelMap[term.category]}
                                            </span>
                                            {isUsed && (
                                                <span className="rounded bg-[#e7f3ec] px-1.5 py-0.5 font-mono text-[10px] text-[#047857]">
                                                    {L(inDocLabel.tr, inDocLabel.en)}
                                                </span>
                                            )}
                                        </div>
                                        <h3 className="text-[14px] font-semibold leading-snug text-[#1a1a1a]">
                                            {copy.title}
                                            {copy.alias && (
                                                <span className="ml-1.5 text-[12px] font-normal text-[#5f5f5a]">
                                                    ({copy.alias})
                                                </span>
                                            )}
                                        </h3>
                                        <p className="mt-1.5 text-[13px] leading-[1.6] text-[#33332f]">
                                            {copy.detail}
                                        </p>
                                        {copy.inReport && (
                                            <p className="mt-2 rounded-[6px] bg-[#f3f1ec] px-2.5 py-1.5 font-mono text-[11px] leading-[1.55] text-[#5f5f5a]">
                                                <span className="text-[#047857]">// </span>
                                                {copy.inReport}
                                            </p>
                                        )}
                                    </article>
                                );
                            })
                        )}
                    </div>
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
