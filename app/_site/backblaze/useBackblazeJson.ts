'use client';

// FROZEN CONTRACT. Client-side access to the six Backblaze JSON files.
//
// The charts and the explorer read their data with a plain same-origin static GET (the files sit
// in public/backblaze/data/). The cache lives at module level, so each file is requested at most
// once per page load no matter how many components ask for it — e2e/backblaze.spec.ts counts the
// requests. Nothing else may fetch these files: go through this module.

import { useEffect, useState } from 'react';
import { backblazeDataUrl, type BackblazeFileName, type BackblazeFiles } from './types';

const pending = new Map<BackblazeFileName, Promise<unknown>>();
const resolved = new Map<BackblazeFileName, unknown>();

/** Fetch one file (or return the request already in flight / already answered). */
export function loadBackblazeJson<K extends BackblazeFileName>(name: K): Promise<BackblazeFiles[K]> {
    let p = pending.get(name);
    if (!p) {
        p = fetch(backblazeDataUrl(name))
            .then((r) => {
                if (!r.ok) throw new Error(`${backblazeDataUrl(name)} answered ${r.status}`);
                return r.json();
            })
            .then((json) => {
                resolved.set(name, json);
                return json;
            })
            .catch((err: unknown) => {
                // Do not pin a failed request: a later mount may try again.
                pending.delete(name);
                throw err;
            });
        pending.set(name, p);
    }
    return p as Promise<BackblazeFiles[K]>;
}

export interface BackblazeJsonState<K extends BackblazeFileName> {
    /** null until the file has arrived (and on the server render). */
    data: BackblazeFiles[K] | null;
    error: Error | null;
}

/**
 * `const { data } = useBackblazeJson('fleet_monthly')` → `data.rows` once loaded.
 * Call it once per file a component needs; a second file (usually `meta`, for labels) is a
 * second call and shares the same cache.
 */
export function useBackblazeJson<K extends BackblazeFileName>(name: K): BackblazeJsonState<K> {
    const [state, setState] = useState<BackblazeJsonState<K>>(() => ({
        data: (resolved.get(name) as BackblazeFiles[K] | undefined) ?? null,
        error: null,
    }));

    useEffect(() => {
        let alive = true;
        loadBackblazeJson(name).then(
            (data) => {
                if (alive) setState((prev) => (prev.data === data ? prev : { data, error: null }));
            },
            (err: unknown) => {
                if (alive) setState({ data: null, error: err instanceof Error ? err : new Error(String(err)) });
            },
        );
        return () => {
            alive = false;
        };
    }, [name]);

    return state;
}
