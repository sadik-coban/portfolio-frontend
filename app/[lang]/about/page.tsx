import { redirect } from 'next/navigation';
import { pageMetadata, type LangParams } from '@/app/_site/seo';

export const generateMetadata = pageMetadata('/about');

export default async function Page({ params }: LangParams) {
    const { lang } = await params;
    redirect(lang === 'tr' ? '/tr#about' : '/#about');
}
