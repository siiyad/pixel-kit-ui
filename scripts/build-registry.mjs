import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const REGISTRY_DIR = path.join(ROOT, 'src', 'registry');
const GENERATED_DIR = path.join(ROOT, 'src', 'generated');
const PUBLIC_R_DIR = path.join(ROOT, 'public', 'r');
const PUBLIC_DOWNLOADS_DIR = path.join(ROOT, 'public', 'downloads');
const PUBLIC_DIR = path.join(ROOT, 'public');

const SITE_URL = (process.env.SITE_URL || 'https://pixel-kit.pages.dev').replace(/\/+$/, '');
const VARIANTS = ['TS-TW', 'JS-TW', 'TS-CSS', 'JS-CSS'];

const CATEGORIES = [
  { slug: 'backgrounds', factory: 'Backgrounds', label: 'Backgrounds', blurb: 'GPU-accelerated WebGL2 shaders and atmospheric backdrops.' },
  { slug: 'text-animations', factory: 'Text', label: 'Text Animations', blurb: 'Kinetic headlines, reveals, and split-character motion.' },
  { slug: 'animations', factory: 'Animations', label: 'Animations', blurb: 'Physics-driven wrappers, cursors, and spatial transitions.' },
  { slug: 'components', factory: 'Components', label: 'Components', blurb: 'Interactive multi-state UI primitives and layouts.' },
  { slug: 'micro', factory: 'Micro', label: 'Micro', blurb: 'Tactile micro-interactions with crisp spring response.' },
];

const FACTORY_TO_SLUG = new Map(CATEGORIES.map((c) => [c.factory.toLowerCase(), c.slug]));

function toCategorySlug(factoryCategory) {
  const key = String(factoryCategory || '').trim().toLowerCase();
  if (FACTORY_TO_SLUG.has(key)) return FACTORY_TO_SLUG.get(key);
  if (key === 'text-animations') return 'text-animations';
  return 'components';
}

function resetDir(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
}

function readJsonIfExists(filePath, fallback = null) {
  if (!fs.existsSync(filePath)) return fallback;
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function readTextIfExists(filePath, fallback = '') {
  if (!fs.existsSync(filePath)) return fallback;
  return fs.readFileSync(filePath, 'utf8');
}

function listFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isFile())
    .map((d) => d.name)
    .sort();
}

function toSafeIdent(str) {
  return str.replace(/[^a-zA-Z0-9]/g, '_');
}

function toPreviewUrl(relPath) {
  if (!relPath || typeof relPath !== 'string') return '';
  return `/factory-previews/${relPath.replace(/^registry\/previews\//, '').replace(/\\/g, '/')}`;
}

function directoryBytes(dirPath, excludeZip = true) {
  if (!fs.existsSync(dirPath)) return 0;
  let total = 0;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      total += directoryBytes(full, excludeZip);
    } else if (entry.isFile() && (!excludeZip || !entry.name.endsWith('.zip'))) {
      total += fs.statSync(full).size;
    }
  }
  return total;
}

function listLocalPreviews(slug) {
  const dir = path.join(REGISTRY_DIR, 'previews', slug);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((d) => {
      if (!d.isFile()) return false;
      const lower = d.name.toLowerCase();
      return lower.endsWith('.webp') || lower.endsWith('.png');
    })
    .map((d) => d.name)
    .sort()
    .map((name) => `registry/previews/${slug}/${name}`);
}

function scanComponentsFromDisk(indexComponents) {
  const byKey = new Map();
  for (const item of indexComponents) {
    if (item?.category && item?.folderName) {
      byKey.set(`${item.category}/${item.folderName}`, item);
    }
  }

  const componentsRoot = path.join(REGISTRY_DIR, 'components');
  if (!fs.existsSync(componentsRoot)) return indexComponents;

  const discovered = [];
  const categoryDirs = fs
    .readdirSync(componentsRoot, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort((a, b) => a.localeCompare(b));

  for (const factoryCategory of categoryDirs) {
    const catDir = path.join(componentsRoot, factoryCategory);
    const folders = fs
      .readdirSync(catDir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort((a, b) => a.localeCompare(b));

    for (const folderName of folders) {
      const compDir = path.join(catDir, folderName);
      const metaPath = path.join(compDir, 'meta.json');
      const demoPath = path.join(compDir, 'demo.tsx');
      if (!fs.existsSync(metaPath) || !fs.existsSync(demoPath)) continue;

      const meta = readJsonIfExists(metaPath, {}) || {};
      const indexed = byKey.get(`${factoryCategory}/${folderName}`) || {};
      const slug = String(meta.slug || indexed.slug || folderName);
      const tsTwDir = path.join(compDir, 'TS-TW');
      const primaryBytes = fs.existsSync(tsTwDir) ? directoryBytes(tsTwDir) : directoryBytes(compDir);
      const bundleKB =
        typeof meta.bundleKB === 'number' && meta.bundleKB > 0
          ? Number(meta.bundleKB.toFixed(2))
          : typeof indexed.bundleKB === 'number' && indexed.bundleKB > 0
            ? Number(indexed.bundleKB.toFixed(2))
            : Number((primaryBytes / 1024).toFixed(2));
      const diskPreviews = listLocalPreviews(slug);

      discovered.push({
        ...indexed,
        slug,
        folderName,
        displayName: String(meta.displayName || indexed.displayName || folderName),
        category: factoryCategory,
        description: String(meta.description || indexed.description || ''),
        tags: Array.isArray(meta.tags) ? meta.tags : Array.isArray(indexed.tags) ? indexed.tags : [],
        dependencies: Array.isArray(meta.dependencies)
          ? meta.dependencies
          : Array.isArray(indexed.dependencies)
            ? indexed.dependencies
            : [],
        license: String(meta.license || indexed.license || 'MIT'),
        attribution: meta.attribution ?? indexed.attribution ?? null,
        sourceUrl: meta.sourceUrl ?? indexed.sourceUrl ?? null,
        bundleKB,
        propsSchema: Array.isArray(meta.propsSchema)
          ? meta.propsSchema
          : Array.isArray(indexed.propsSchema)
            ? indexed.propsSchema
            : [],
        previews: diskPreviews.length > 0 ? diskPreviews : Array.isArray(indexed.previews) ? indexed.previews : [],
      });
    }
  }

  return discovered.sort((a, b) =>
    a.category === b.category ? a.slug.localeCompare(b.slug) : a.category.localeCompare(b.category),
  );
}

function scanTemplatesFromDisk(indexTemplates) {
  const bySlug = new Map();
  for (const tpl of indexTemplates) {
    if (tpl?.slug) bySlug.set(tpl.slug, tpl);
  }

  const templatesRoot = path.join(REGISTRY_DIR, 'templates');
  if (!fs.existsSync(templatesRoot)) return indexTemplates;

  const discovered = [];
  const folders = fs
    .readdirSync(templatesRoot, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort((a, b) => a.localeCompare(b));

  for (const folderName of folders) {
    const tplDir = path.join(templatesRoot, folderName);
    const metaPath = path.join(tplDir, 'meta.json');
    const pagePath = path.join(tplDir, 'TemplatePage.tsx');
    if (!fs.existsSync(metaPath) || !fs.existsSync(pagePath)) continue;

    const meta = readJsonIfExists(metaPath, {}) || {};
    const slug = String(meta.slug || folderName);
    const indexed = bySlug.get(slug) || bySlug.get(folderName) || {};
    const sectionsDir = path.join(tplDir, 'sections');
    const diskSections = fs.existsSync(sectionsDir)
      ? fs
          .readdirSync(sectionsDir, { withFileTypes: true })
          .filter((d) => d.isFile() && d.name.endsWith('.tsx'))
          .map((d) => d.name.replace(/\.tsx$/, ''))
          .sort()
      : [];
    const bundleKB =
      typeof meta.bundleKB === 'number' && meta.bundleKB > 0
        ? Number(meta.bundleKB.toFixed(2))
        : typeof indexed.bundleKB === 'number' && indexed.bundleKB > 0
          ? Number(indexed.bundleKB.toFixed(2))
          : Number((directoryBytes(tplDir, true) / 1024).toFixed(2));
    const diskPreviews = listLocalPreviews(slug);

    discovered.push({
      ...indexed,
      slug,
      folderName,
      displayName: String(meta.displayName || indexed.displayName || slug),
      style: String(meta.style || indexed.style || ''),
      description: String(meta.description || indexed.description || ''),
      tags: Array.isArray(meta.tags) ? meta.tags : Array.isArray(indexed.tags) ? indexed.tags : [],
      dependencies: Array.isArray(meta.dependencies)
        ? meta.dependencies
        : Array.isArray(indexed.dependencies)
          ? indexed.dependencies
          : [],
      license: String(meta.license || indexed.license || 'MIT'),
      sourceUrl: meta.sourceUrl ?? indexed.sourceUrl ?? null,
      usedComponents: Array.isArray(meta.usedComponents)
        ? meta.usedComponents
        : Array.isArray(indexed.usedComponents)
          ? indexed.usedComponents
          : [],
      sections: diskSections.length > 0 ? diskSections : Array.isArray(indexed.sections) ? indexed.sections : [],
      bundleKB,
      previews: diskPreviews.length > 0 ? diskPreviews : Array.isArray(indexed.previews) ? indexed.previews : [],
    });
  }

  return discovered.sort((a, b) => a.slug.localeCompare(b.slug));
}

async function main() {
  resetDir(GENERATED_DIR);
  resetDir(PUBLIC_R_DIR);
  // Zero binary .zip storage on Cloudflare Pages — ZIP archives are assembled client-side via JSZip.
  fs.rmSync(PUBLIC_DOWNLOADS_DIR, { recursive: true, force: true });

  const indexPath = path.join(REGISTRY_DIR, 'index.json');
  const index = readJsonIfExists(indexPath, { schemaVersion: 1, updatedAt: new Date().toISOString(), components: [], templates: [] });

  const indexedComponents = Array.isArray(index.components) ? index.components : [];
  const indexedTemplates = Array.isArray(index.templates) ? index.templates : [];
  // Scan registry directories directly so deploys triggered immediately on PR merge
  // never race behind sync-index.yml rebuilding registry/index.json.
  const rawComponents = scanComponentsFromDisk(indexedComponents);
  const rawTemplates = scanTemplatesFromDisk(indexedTemplates);

  const components = [];
  const registryItems = [];

  for (const item of rawComponents) {
    const factoryCategory = item.category;
    const category = toCategorySlug(factoryCategory);
    const folderName = item.folderName;
    const compDir = path.join(REGISTRY_DIR, 'components', factoryCategory, folderName);
    const meta = readJsonIfExists(path.join(compDir, 'meta.json'), {}) || {};
    const promptMd = readTextIfExists(path.join(compDir, 'prompt.md'), '');

    const variantFiles = {};
    const availableVariants = [];

    for (const variant of VARIANTS) {
      const vDir = path.join(compDir, variant);
      if (!fs.existsSync(vDir)) continue;
      const names = listFiles(vDir);
      if (names.length === 0) continue;

      availableVariants.push(variant);
      const filesPayload = names.map((fileName) => {
        const content = fs.readFileSync(path.join(vDir, fileName), 'utf8');
        const ext = path.extname(fileName);
        return {
          path: `components/${folderName}/${fileName}`,
          target: `components/${folderName}/${fileName}`,
          type: ext === '.css' ? 'registry:file' : 'registry:component',
          content,
        };
      });
      variantFiles[variant] = filesPayload;

      const registryName = `${folderName}-${variant}`;
      const jsonDoc = {
        $schema: 'https://ui.shadcn.com/schema/registry-item.json',
        name: registryName,
        type: 'registry:ui',
        title: item.displayName || meta.displayName || folderName,
        description: item.description || meta.description || '',
        dependencies: Array.isArray(item.dependencies) ? item.dependencies : [],
        categories: [category],
        meta: {
          slug: item.slug,
          folderName,
          variant,
          license: item.license || meta.license || 'MIT',
          attribution: item.attribution ?? meta.attribution ?? null,
          sourceUrl: item.sourceUrl ?? meta.sourceUrl ?? null,
          bundleKB: item.bundleKB ?? meta.bundleKB ?? 0,
        },
        files: filesPayload,
      };
      fs.writeFileSync(path.join(PUBLIC_R_DIR, `${registryName}.json`), JSON.stringify(jsonDoc, null, 2) + '\n', 'utf8');

      registryItems.push({
        name: registryName,
        type: 'registry:ui',
        title: jsonDoc.title,
        description: jsonDoc.description,
        categories: [category],
        dependencies: jsonDoc.dependencies,
        variant,
        slug: item.slug,
        folderName,
        license: jsonDoc.meta.license,
        url: `/r/${registryName}.json`,
      });
    }

    const demoExists = fs.existsSync(path.join(compDir, 'demo.tsx'));
    const hasTsTw = fs.existsSync(path.join(compDir, 'TS-TW', `${folderName}.tsx`));
    const previews = Array.isArray(item.previews) ? item.previews.map(toPreviewUrl).filter(Boolean) : [];

    components.push({
      slug: item.slug,
      folderName,
      displayName: item.displayName || meta.displayName || folderName,
      category,
      factoryCategory,
      categoryLabel: CATEGORIES.find((c) => c.slug === category)?.label || factoryCategory,
      description: item.description || meta.description || '',
      tags: Array.isArray(item.tags) ? item.tags : Array.isArray(meta.tags) ? meta.tags : [],
      dependencies: Array.isArray(item.dependencies) ? item.dependencies : [],
      license: item.license || meta.license || 'MIT',
      attribution: item.attribution ?? meta.attribution ?? null,
      sourceUrl: item.sourceUrl ?? meta.sourceUrl ?? null,
      bundleKB: Number(item.bundleKB ?? meta.bundleKB ?? 0),
      variants: availableVariants,
      propsSchema: Array.isArray(item.propsSchema) ? item.propsSchema : Array.isArray(meta.propsSchema) ? meta.propsSchema : [],
      previews,
      promptMd,
      hasDemo: demoExists,
      hasTsTw,
      href: `/docs/${category}/${item.slug}`,
      variantFiles,
    });
  }

  const componentsBySlug = new Map(components.map((c) => [c.slug, c]));
  void componentsBySlug;

  const templates = [];
  for (const tpl of rawTemplates) {
    const tplDir = path.join(REGISTRY_DIR, 'templates', tpl.slug);
    const meta = readJsonIfExists(path.join(tplDir, 'meta.json'), {}) || {};
    const xray = readJsonIfExists(path.join(tplDir, 'xray.json'), null);
    const promptMd = readTextIfExists(path.join(tplDir, 'prompt.md'), '');
    const previews = Array.isArray(tpl.previews) ? tpl.previews.map(toPreviewUrl).filter(Boolean) : [];
    const hasTemplatePage = fs.existsSync(path.join(tplDir, 'TemplatePage.tsx'));

    // ZIPs are built in-browser via JSZip from jsDelivr / raw.githubusercontent.com / static catalog.
    const zipSizeBytes = 0;

    const sections = Array.isArray(xray?.sections)
      ? xray.sections.map((s) => ({
          id: s.id,
          name: s.name || s.id,
          filePath: s.filePath || '',
          description: s.description || '',
          usedComponents: Array.isArray(s.usedComponents) ? s.usedComponents : [],
          code: s.code || '',
          aiPrompt: s.aiPrompt || '',
        }))
      : (Array.isArray(tpl.sections) ? tpl.sections : []).map((name) => ({
          id: String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          name: String(name),
          filePath: `registry/templates/${tpl.slug}/sections/${name}.tsx`,
          description: '',
          usedComponents: [],
          code: readTextIfExists(path.join(tplDir, 'sections', `${name}.tsx`), ''),
          aiPrompt: '',
        }));

    templates.push({
      slug: tpl.slug,
      folderName: tpl.folderName || tpl.slug,
      displayName: tpl.displayName || meta.displayName || tpl.slug,
      style: tpl.style || meta.style || '',
      description: tpl.description || meta.description || '',
      tags: Array.isArray(tpl.tags) ? tpl.tags : Array.isArray(meta.tags) ? meta.tags : [],
      dependencies: Array.isArray(tpl.dependencies) ? tpl.dependencies : [],
      license: tpl.license || meta.license || 'MIT',
      attribution: meta.attribution ?? null,
      sourceUrl: tpl.sourceUrl ?? meta.sourceUrl ?? null,
      usedComponents: Array.isArray(tpl.usedComponents) ? tpl.usedComponents : [],
      sectionNames: Array.isArray(tpl.sections) ? tpl.sections : sections.map((s) => s.name),
      sections,
      bundleKB: Number(tpl.bundleKB ?? meta.bundleKB ?? 0),
      previews,
      promptMd,
      hasTemplatePage,
      href: `/templates/${tpl.slug}`,
      previewHref: `/preview/templates/${tpl.slug}`,
      downloadUrl: null,
      zipSizeBytes,
    });
  }

  // 1. Master public/r/registry.json (shadcn + jsrepo compatible)
  const masterRegistry = {
    $schema: 'https://ui.shadcn.com/schema/registry.json',
    name: 'pixel-kit',
    homepage: SITE_URL,
    updatedAt: index.updatedAt || new Date().toISOString(),
    items: registryItems,
    templates: templates.map((t) => ({
      slug: t.slug,
      displayName: t.displayName,
      description: t.description,
      license: t.license,
      dependencies: t.dependencies,
      usedComponents: t.usedComponents,
      bundleKB: t.bundleKB,
      href: t.href,
      previewHref: t.previewHref,
      downloadUrl: t.downloadUrl,
      zipSizeBytes: t.zipSizeBytes,
    })),
  };
  fs.writeFileSync(path.join(PUBLIC_R_DIR, 'registry.json'), JSON.stringify(masterRegistry, null, 2) + '\n', 'utf8');

  // 2. public/search-index.json
  const searchIndex = [
    ...components.map((c) => ({
      type: 'component',
      slug: c.slug,
      title: c.displayName,
      category: c.category,
      categoryLabel: c.categoryLabel,
      description: c.description,
      tags: c.tags,
      dependencies: c.dependencies,
      license: c.license,
      bundleKB: c.bundleKB,
      href: c.href,
      preview: c.previews[0] || null,
    })),
    ...templates.map((t) => ({
      type: 'template',
      slug: t.slug,
      title: t.displayName,
      category: 'templates',
      categoryLabel: 'Templates',
      description: t.description,
      tags: t.tags,
      dependencies: t.dependencies,
      license: t.license,
      bundleKB: t.bundleKB,
      href: t.href,
      preview: t.previews[0] || null,
      downloadUrl: t.downloadUrl,
    })),
  ];
  fs.writeFileSync(path.join(PUBLIC_DIR, 'search-index.json'), JSON.stringify({ updatedAt: masterRegistry.updatedAt, items: searchIndex }, null, 2) + '\n', 'utf8');

  // 3. public/llms.txt
  const compLines = components.length
    ? components.map(
        (c) =>
          `- ${c.displayName} (${c.categoryLabel}, ${c.license}): ${SITE_URL}${c.href} | install: \`npx shadcn@latest add @pixel-kit/${c.folderName}-TS-TW\` | variants: ${c.variants.join(', ')}`,
      )
    : ['- No components published yet.'];
  const tplLines = templates.length
    ? templates.map(
        (t) =>
          `- ${t.displayName} (${t.license}): ${SITE_URL}${t.href} | preview: ${SITE_URL}${t.previewHref}${t.downloadUrl ? ` | zip: ${SITE_URL}${t.downloadUrl}` : ''}`,
      )
    : ['- No templates published yet.'];

  const llmsTxt = [
    '# Pixel Kit',
    '',
    '> Verified animated React components and full-page starter templates synced directly from pixel-kit-factory.',
    '',
    `Homepage: ${SITE_URL}`,
    `Components: ${SITE_URL}/components`,
    `Templates: ${SITE_URL}/templates`,
    `Docs: ${SITE_URL}/docs`,
    `Registry JSON: ${SITE_URL}/r/registry.json`,
    `Search Index: ${SITE_URL}/search-index.json`,
    '',
    '## Registry Configuration (components.json)',
    '```json',
    '{',
    '  "$schema": "https://ui.shadcn.com/schema/registry.json",',
    '  "registries": {',
    `    "@pixel-kit": "${SITE_URL}/r/{name}.json"`,
    '  }',
    '}',
    '```',
    '',
    '## Variants Available Per Component',
    '- `TS-TW` — TypeScript + Tailwind CSS',
    '- `JS-TW` — JavaScript + Tailwind CSS',
    '- `TS-CSS` — TypeScript + standalone CSS',
    '- `JS-CSS` — JavaScript + standalone CSS',
    '',
    `## Components (${components.length})`,
    ...compLines,
    '',
    `## Templates (${templates.length})`,
    ...tplLines,
    '',
  ].join('\n');
  fs.writeFileSync(path.join(PUBLIC_DIR, 'llms.txt'), llmsTxt, 'utf8');

  // 4. src/generated/catalog.ts (metadata only — keeps client bundles lean!)
  const catalogComponents = components.map(({ variantFiles: _unused, ...rest }) => {
    void _unused;
    return rest;
  });
  const catalogTs = `// AUTO-GENERATED by scripts/build-registry.mjs — do not edit manually.
export type CategorySlug = 'backgrounds' | 'text-animations' | 'animations' | 'components' | 'micro';

export interface CategoryMeta {
  slug: CategorySlug;
  factory: string;
  label: string;
  blurb: string;
}

export interface PropSchemaItem {
  name: string;
  label: string;
  type: 'number' | 'color' | 'boolean' | 'string' | 'select';
  defaultValue: string | number | boolean;
  min?: number;
  max?: number;
  step?: number;
  options?: string[];
}

export interface FactoryComponent {
  slug: string;
  folderName: string;
  displayName: string;
  category: CategorySlug;
  factoryCategory: string;
  categoryLabel: string;
  description: string;
  tags: string[];
  dependencies: string[];
  license: string;
  attribution: string | null;
  sourceUrl: string | null;
  bundleKB: number;
  variants: string[];
  propsSchema: PropSchemaItem[];
  previews: string[];
  promptMd: string;
  hasDemo: boolean;
  hasTsTw: boolean;
  href: string;
}

export interface TemplateSection {
  id: string;
  name: string;
  filePath: string;
  description: string;
  usedComponents: string[];
  code: string;
  aiPrompt: string;
}

export interface FactoryTemplate {
  slug: string;
  folderName: string;
  displayName: string;
  style: string;
  description: string;
  tags: string[];
  dependencies: string[];
  license: string;
  attribution: string | null;
  sourceUrl: string | null;
  usedComponents: string[];
  sectionNames: string[];
  sections: TemplateSection[];
  bundleKB: number;
  previews: string[];
  promptMd: string;
  hasTemplatePage: boolean;
  href: string;
  previewHref: string;
  downloadUrl: string | null;
  zipSizeBytes: number;
}

export const SITE_URL = ${JSON.stringify(SITE_URL)};
export const REGISTRY_UPDATED_AT = ${JSON.stringify(masterRegistry.updatedAt)};

export const CATEGORIES: CategoryMeta[] = ${JSON.stringify(CATEGORIES, null, 2)};

export const FACTORY_COMPONENTS: FactoryComponent[] = ${JSON.stringify(catalogComponents, null, 2)};

export const FACTORY_TEMPLATES: FactoryTemplate[] = ${JSON.stringify(templates, null, 2)};

export function getCategoryBySlug(slug: string): CategoryMeta | undefined {
  return CATEGORIES.find((c) => c.slug === slug);
}

export function getComponentsByCategory(slug: string): FactoryComponent[] {
  return FACTORY_COMPONENTS.filter((c) => c.category === slug);
}

export function getComponent(category: string, slug: string): FactoryComponent | undefined {
  return FACTORY_COMPONENTS.find((c) => c.category === category && c.slug === slug);
}

export function getComponentBySlug(slug: string): FactoryComponent | undefined {
  return FACTORY_COMPONENTS.find((c) => c.slug === slug);
}

export function getTemplate(slug: string): FactoryTemplate | undefined {
  return FACTORY_TEMPLATES.find((t) => t.slug === slug);
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return \`\${bytes} B\`;
  if (bytes < 1024 * 1024) return \`\${(bytes / 1024).toFixed(1)} KB\`;
  return \`\${(bytes / (1024 * 1024)).toFixed(2)} MB\`;
}
`;
  fs.writeFileSync(path.join(GENERATED_DIR, 'catalog.ts'), catalogTs, 'utf8');

  // 5. src/generated/component-demos.tsx ('use client' boundary wrapping synced components + demos)
  const demoImports = [];
  const compEntries = [];
  const demoEntries = [];

  for (const c of components) {
    const id = toSafeIdent(c.folderName);
    if (c.hasTsTw) {
      const compPath = path.join(REGISTRY_DIR, 'components', c.factoryCategory, c.folderName, 'TS-TW', `${c.folderName}.tsx`);
      const compSrc = readTextIfExists(compPath, '');
      const hasDefault = /\bexport\s+default\b/.test(compSrc);
      const importLine = hasDefault
        ? `import ${id}_Comp from '@/src/registry/components/${c.factoryCategory}/${c.folderName}/TS-TW/${c.folderName}';`
        : `import { ${c.folderName} as ${id}_Comp } from '@/src/registry/components/${c.factoryCategory}/${c.folderName}/TS-TW/${c.folderName}';`;
      demoImports.push(importLine);
      compEntries.push(`  ${JSON.stringify(c.slug)}: ${id}_Comp as ComponentType<Record<string, unknown>>,`);
    }
    if (c.hasDemo) {
      const demoPath = path.join(REGISTRY_DIR, 'components', c.factoryCategory, c.folderName, 'demo.tsx');
      const demoSrc = readTextIfExists(demoPath, '');
      const hasDefault = /\bexport\s+default\b/.test(demoSrc);
      const importLine = hasDefault
        ? `import ${id}_Demo from '@/src/registry/components/${c.factoryCategory}/${c.folderName}/demo';`
        : `import { ${c.folderName}Demo as ${id}_Demo } from '@/src/registry/components/${c.factoryCategory}/${c.folderName}/demo';`;
      demoImports.push(importLine);
      demoEntries.push(`  ${JSON.stringify(c.slug)}: ${id}_Demo as ComponentType<Record<string, unknown>>,`);
    }
  }

  const componentDemosTsx = `// AUTO-GENERATED by scripts/build-registry.mjs — do not edit manually.
'use client';

import type { ComponentType } from 'react';
${demoImports.join('\n')}

export const COMPONENT_LIVE_MAP: Record<string, ComponentType<Record<string, unknown>>> = {
${compEntries.join('\n')}
};

export const COMPONENT_DEMO_MAP: Record<string, ComponentType<Record<string, unknown>>> = {
${demoEntries.join('\n')}
};
`;
  fs.writeFileSync(path.join(GENERATED_DIR, 'component-demos.tsx'), componentDemosTsx, 'utf8');

  // 6. src/generated/template-pages.tsx ('use client' boundary wrapping synced TemplatePage.tsx)
  const tplImports = [];
  const tplEntries = [];
  for (const t of templates) {
    if (!t.hasTemplatePage) continue;
    const id = toSafeIdent(t.slug);
    tplImports.push(`import ${id}_Page from '@/src/registry/templates/${t.slug}/TemplatePage';`);
    tplEntries.push(`  ${JSON.stringify(t.slug)}: ${id}_Page,`);
  }

  const templatePagesTsx = `// AUTO-GENERATED by scripts/build-registry.mjs — do not edit manually.
'use client';

import type { ComponentType } from 'react';
${tplImports.join('\n')}

export const TEMPLATE_PAGE_MAP: Record<string, ComponentType> = {
${tplEntries.join('\n')}
};
`;
  fs.writeFileSync(path.join(GENERATED_DIR, 'template-pages.tsx'), templatePagesTsx, 'utf8');

  console.log(
    `[build-registry] Built ${components.length} components (${registryItems.length} variant JSONs), ` +
      `${templates.length} templates (client-side JSZip enabled, 0 bytes in public/downloads), ` +
      `public/r/registry.json, public/llms.txt, public/search-index.json.`,
  );
}

main().catch((err) => {
  console.error('[build-registry] ERROR:', err);
  process.exit(1);
});
