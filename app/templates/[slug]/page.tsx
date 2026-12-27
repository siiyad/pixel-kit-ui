import { notFound } from 'next/navigation';
import TemplateWorkbench from '@/components/TemplateWorkbench';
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
    title: tpl.displayName,
    description: tpl.description,
    alternates: { canonical: tpl.href },
  };
}

export default async function TemplateDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const template = getTemplate(slug);
  if (!template) notFound();

  return <TemplateWorkbench template={template} />;
}
