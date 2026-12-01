import { notFound } from 'next/navigation';
// EDA — DEACTIVATED. Source kept in app/_site/FinalEda.tsx and lib/eda-data.json.
// To restore: remove notFound() below, restore the imports/render, re-add the
// FinalShell sidebar entry, and remove '/projects/car-price/eda' from app/sitemap.ts.
// import FinalEda from '@/app/_site/FinalEda';
// import eda from '@/lib/eda-data.json';
import { pageMetadata } from '@/app/_site/seo';

export const generateMetadata = pageMetadata('/projects/car-price/eda');

export default function Page() {
    notFound();
    // return <FinalEda eda={eda} />;
}
