import { cache } from 'react';
import { promises as fs } from 'fs';
import path from 'path';

// Server-only reader for public/site_data.json (clean v2 export synced from cardatasys).
// Wrapped in React `cache()` so it is read once per render and kept out of client bundles.
const readSiteData = async (): Promise<any> => {
    const raw = await fs.readFile(path.join(process.cwd(), 'public', 'site_data.json'), 'utf8');
    return JSON.parse(raw);
};

export const getSiteData = cache(readSiteData);
export const getReportData = getSiteData;
