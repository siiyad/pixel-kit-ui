import { notFound } from 'next/navigation';
import TemplatePreviewMount from '@/components/TemplatePreviewMount';
import { FACTORY_TEMPLATES, getTemplate } from '@/src/generated/catalog';

export const dynamicParams = false;

type PageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return FACTORY_TEMPLATES.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  const tpl = getTemplate(slug);
  if (!tpl) return {};
  return {
    title: `${tpl.displayName} Preview`,
    robots: { index: false, follow: false },
  };
}

export default async function TemplatePreviewPage({ params }: PageProps) {
  const { slug } = await params;
  const template = getTemplate(slug);
  if (!template) notFound();

  return <TemplatePreviewMount slug={template.slug} displayName={template.displayName} />;
}
