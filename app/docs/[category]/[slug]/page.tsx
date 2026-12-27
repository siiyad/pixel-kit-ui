import { notFound } from 'next/navigation';
import ComponentWorkbench from '@/components/ComponentWorkbench';
import {
  FACTORY_COMPONENTS,
  getComponent,
} from '@/src/generated/catalog';

export const dynamicParams = false;

type PageProps = { params: Promise<{ category: string; slug: string }> };

export function generateStaticParams() {
  return FACTORY_COMPONENTS.map((c) => ({ category: c.category, slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps) {
  const { category, slug } = await params;
  const component = getComponent(category, slug);
  if (!component) return {};
  return {
    title: component.displayName,
    description: component.description,
    alternates: { canonical: component.href },
  };
}

export default async function ComponentDocsPage({ params }: PageProps) {
  const { category, slug } = await params;
  const component = getComponent(category, slug);
  if (!component) notFound();

  return <ComponentWorkbench component={component} />;
}
