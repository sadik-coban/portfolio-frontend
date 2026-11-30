// Both English (unprefixed at /) and Turkish (under /tr) are active.
// Set to false to temporarily disable /tr routing (307 back to EN), the EN/TR switch,
// tr hreflang alternates, and /tr sitemap entries.
// (Plain module so proxy.ts — edge runtime — can import it.)
export const I18N_ENABLED = true;

export const ACTIVE_LOCALES: ('en' | 'tr')[] = I18N_ENABLED ? ['en', 'tr'] : ['en'];
