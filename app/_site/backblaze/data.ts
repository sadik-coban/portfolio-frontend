import { cache } from 'react';
import { promises as fs } from 'fs';
import path from 'path';
import { BACKBLAZE_FILES, type BackblazeFileName, type BackblazeFiles, type MetaRow } from './types';

// Server-only reader for the six Backblaze JSON files in public/backblaze/data/ (copied there
// byte-for-byte by `export_site_json.py --sync-to`). Same pattern as app/_site/report/site-data.ts:
// fs at build time, wrapped in React `cache()` so each file is read once per render and none of it
// reaches a client bundle. The browser gets the very same files as static GETs
// (useBackblazeJson.ts) — one source, two readers.
//
// The shape is checked just enough to fail the build loudly on a broken sync (missing file,
// wrong envelope, meta not a single row); the field-level contract is types.ts, which mirrors the
// export script.

const DATA_DIR = path.join(process.cwd(), 'public', 'backblaze', 'data');

const isRecord = (v: unknown): v is Record<string, unknown> =>
    typeof v === 'object' && v !== null && !Array.isArray(v);

const readOne = cache(async (name: BackblazeFileName): Promise<unknown> => {
    const file = path.join(DATA_DIR, `${name}.json`);
    const json: unknown = JSON.parse(await fs.readFile(file, 'utf8'));
    if (!isRecord(json) || !isRecord(json.meta) || !Array.isArray(json.rows)) {
        throw new Error(`backblaze: ${name}.json is not a { meta, rows } envelope`);
    }
    if (json.rows.length === 0) throw new Error(`backblaze: ${name}.json has no rows`);
    return json;
});

/** One file, typed by name. */
export async function getBackblazeFile<K extends BackblazeFileName>(name: K): Promise<BackblazeFiles[K]> {
    return (await readOne(name)) as BackblazeFiles[K];
}

/** All six files, keyed like the token prefixes (`docs.meta.rows[0]`, `docs.topk_explorer.rows`, …). */
export const getBackblazeData = cache(async (): Promise<BackblazeFiles> => {
    const entries = await Promise.all(BACKBLAZE_FILES.map(async (name) => [name, await readOne(name)] as const));
    const docs = Object.fromEntries(entries) as unknown as BackblazeFiles;
    if (docs.meta.rows.length !== 1) throw new Error(`backblaze: meta.json must hold exactly one row (${docs.meta.rows.length})`);
    return docs;
});

/** `meta.json`'s single object. */
export async function getBackblazeMeta(): Promise<MetaRow> {
    return (await getBackblazeData()).meta.rows[0];
}
