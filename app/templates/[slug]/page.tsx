import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Download } from 'lucide-react';
import Footer from '@/components/Footer';
import TemplateDetailClient from '@/components/TemplateDetailClient';
import {
  FACTORY_TEMPLATES,
  formatBytes,
  getComponentBySlug,
  getTemplate,
} from '@/src/generated/catalog';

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

  const used = template.usedComponents
    .map((s) => ({ slug: s, comp: getComponentBySlug(s) }));

  return (
    <>
      <main className="detail">
        <div className="container">
          <div className="crumb">
            <Link href="/templates">Templates</Link>
            <span>/</span>
            <span>{template.displayName}</span>
          </div>

          <div className="detail-head mb-8">
            <div>
              <h1>{template.displayName}</h1>
              <p className="detail-desc">{template.description}</p>
              <div className="detail-tags">
                <span className="badge-soft">{template.license}</span>
                <span className="badge-soft">{template.sectionNames.length} sections</span>
                <span className="badge-soft">{template.bundleKB.toFixed(1)} KB</span>
                {template.dependencies.map((dep) => (
                  <span key={dep} className="badge-soft">
                    {dep}
                  </span>
                ))}
              </div>
            </div>

            {template.downloadUrl && (
              <a href={template.downloadUrl} download className="btn">
                <Download className="h-4 w-4" />
                Download Starter ZIP ({formatBytes(template.zipSizeBytes)})
              </a>
            )}
          </div>

          <TemplateDetailClient template={template} />

          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <div className="panel">
              <div className="panel-head">
                <span>Template Facts</span>
              </div>
              <div className="panel-body">
                <div className="facts">
                  <div>
                    <span>License</span>
                    <b>{template.license}</b>
                  </div>
                  <div>
                    <span>Bundle Size</span>
                    <b>{template.bundleKB.toFixed(2)} KB</b>
                  </div>
                  <div>
                    <span>Starter Archive</span>
                    <b>{template.zipSizeBytes > 0 ? formatBytes(template.zipSizeBytes) : 'Unavailable'}</b>
                  </div>
                  <div>
                    <span>Sections</span>
                    <b>{template.sectionNames.length}</b>
                  </div>
                  <div>
                    <span>Dependencies</span>
                    <b>{template.dependencies.join(', ') || 'None'}</b>
                  </div>
                </div>
              </div>
            </div>

            <div className="panel">
              <div className="panel-head">
                <span>Registry Components Used</span>
              </div>
              <div className="panel-body">
                {used.length > 0 ? (
                  <div className="space-y-2">
                    {used.map(({ slug: compSlug, comp }) =>
                      comp ? (
                        <Link
                          key={compSlug}
                          href={comp.href}
                          className="flex items-center justify-between rounded border border-[var(--line)] px-3 py-2 text-sm hover:border-[var(--line-2)]"
                        >
                          <span>{comp.displayName}</span>
                          <span className="font-mono text-[11px] text-[var(--muted-2)]">
                            {comp.categoryLabel} →
                          </span>
                        </Link>
                      ) : (
                        <div
                          key={compSlug}
                          className="rounded border border-[var(--line)] px-3 py-2 font-mono text-xs text-[var(--muted)]"
                        >
                          {compSlug}
                        </div>
                      ),
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--muted-2)]">No external registry components listed.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
