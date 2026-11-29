import { permanentRedirect } from 'next/navigation';
import type { LangParams } from '@/app/_site/seo';

export default async function Page({ params }: LangParams) {
    const { lang } = await params;
    const prefix = lang === 'tr' ? '/tr' : '';
    permanentRedirect(`${prefix}/projects/car-price/report/technical#s-4`);
}
