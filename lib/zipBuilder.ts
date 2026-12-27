'use client';

import JSZip from 'jszip';
import {
  getComponentBySlug,
  type FactoryComponent,
  type FactoryTemplate,
} from '@/src/generated/catalog';
import { applyCustomizerOverrides, buildComponentPrompt, buildTemplatePrompt, type CustomizerOverrides } from './codeCustomizer';

const JSDELIVR_BASE = 'https://cdn.jsdelivr.net/gh/siiyad/pixel-kit-factory@main';
const RAW_GITHUB_BASE = 'https://raw.githubusercontent.com/siiyad/pixel-kit-factory/main';

interface RegistryFile {
  path: string;
  content: string;
}

interface RegistryPayload {
  files: RegistryFile[];
}

async function fetchRemoteText(relPath: string): Promise<string | null> {
  const clean = relPath.replace(/^\/+/, '');
  for (const base of [JSDELIVR_BASE, RAW_GITHUB_BASE]) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 2200);
      try {
        const res = await fetch(`${base}/${clean}`, {
          cache: 'force-cache',
          signal: controller.signal,
        });
        if (res.ok) {
          return await res.text();
        }
      } finally {
        clearTimeout(timer);
      }
    } catch {
      // try next mirror or static fallback
    }
  }
  return null;
}

async function fetchLocalRegistry(folderName: string, variant: string): Promise<RegistryPayload | null> {
  try {
    const res = await fetch(`/r/${folderName}-${variant}.json`);
    if (!res.ok) return null;
    return (await res.json()) as RegistryPayload;
  } catch {
    return null;
  }
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function rewriteTemplateImports(code: string, isRootPage: boolean): string {
  const targetPrefix = isRootPage ? './components/' : '../components/';
  return code.replace(
    /['"]@registry\/components\/([^/'"]+)\/([^/'"]+)\/TS-TW\/([^'"]+)['"]/g,
    `'${targetPrefix}$2/$3'`,
  );
}

export async function downloadComponentZip(
  component: FactoryComponent,
  variant = 'TS-TW',
  overrides?: CustomizerOverrides,
): Promise<void> {
  const zip = new JSZip();
  const ext = variant.startsWith('TS') ? 'tsx' : 'jsx';
  const baseRel = `registry/components/${component.factoryCategory}/${component.folderName}/${variant}`;
  const mainName = `${component.folderName}.${ext}`;

  let addedAny = false;
  let primarySource = '';

  // 1. Try jsDelivr -> raw.githubusercontent.com
  const remoteMain = await fetchRemoteText(`${baseRel}/${mainName}`);
  if (remoteMain) {
    primarySource = applyCustomizerOverrides(remoteMain, overrides);
    zip.file(`src/components/${component.folderName}/${mainName}`, primarySource);
    addedAny = true;

    if (variant.endsWith('CSS')) {
      const remoteCss = await fetchRemoteText(`${baseRel}/${component.folderName}.css`);
      if (remoteCss) {
        zip.file(`src/components/${component.folderName}/${component.folderName}.css`, remoteCss);
      }
    }
  }

  // 2. Fallback to static edge JSON (/r/{name}.json) if mirrors unreachable
  if (!addedAny) {
    const local = await fetchLocalRegistry(component.folderName, variant);
    if (local?.files?.length) {
      for (const f of local.files) {
        const content = applyCustomizerOverrides(f.content, overrides);
        if (!primarySource) primarySource = content;
        zip.file(`src/${f.path}`, content);
      }
      addedAny = true;
    }
  }

  if (!addedAny) {
    throw new Error(`Unable to fetch source files for ${component.displayName} (${variant}).`);
  }

  const installDeps = component.dependencies.length
    ? `npm install ${component.dependencies.join(' ')}`
    : 'No extra packages required';

  zip.file(
    'HOW_TO_USE.txt',
    `1. Copy src/components/${component.folderName}/ into your React project.\n` +
      `2. Install dependencies: ${installDeps}\n` +
      `3. Import ${component.folderName} and drop it into any responsive container.\n`,
  );

  zip.file(
    'PROMPT.md',
    buildComponentPrompt(component, { variant, sourceCode: primarySource, overrides }),
  );

  const blob = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(blob, `${component.slug}-${variant}.zip`);
}

export async function downloadTemplateZip(
  template: FactoryTemplate,
  overrides?: CustomizerOverrides,
): Promise<void> {
  const zip = new JSZip();
  const baseRel = `registry/templates/${template.slug}`;

  const deps: Record<string, string> = {
    react: '^19.0.0',
    'react-dom': '^19.0.0',
    motion: '^12.0.0',
    'lucide-react': '^0.475.0',
  };
  for (const dep of template.dependencies) {
    if (!dep || deps[dep]) continue;
    deps[dep] = dep === 'ogl' ? '^1.0.11' : 'latest';
  }

  zip.file(
    'package.json',
    JSON.stringify(
      {
        name: `pixel-kit-${template.slug}`,
        private: true,
        version: '1.0.0',
        type: 'module',
        scripts: {
          dev: 'vite',
          build: 'vite build',
          preview: 'vite preview',
          typecheck: 'tsc --noEmit',
        },
        dependencies: deps,
        devDependencies: {
          '@tailwindcss/vite': '^4.1.0',
          '@types/react': '^19.0.0',
          '@types/react-dom': '^19.0.0',
          '@vitejs/plugin-react': '^4.3.0',
          tailwindcss: '^4.1.0',
          typescript: '^5.8.0',
          vite: '^6.2.0',
        },
      },
      null,
      2,
    ) + '\n',
  );

  zip.file(
    'vite.config.ts',
    `import { defineConfig } from 'vite';\nimport react from '@vitejs/plugin-react';\nimport tailwindcss from '@tailwindcss/vite';\n\nexport default defineConfig({ plugins: [react(), tailwindcss()] });\n`,
  );

  zip.file(
    'index.html',
    `<!doctype html>\n<html lang="en">\n  <head>\n    <meta charset="UTF-8" />\n    <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n    <title>${template.displayName}</title>\n  </head>\n  <body>\n    <div id="root"></div>\n    <script type="module" src="/src/main.tsx"></script>\n  </body>\n</html>\n`,
  );

  zip.file(
    'src/index.css',
    `@import "tailwindcss";\n\nhtml, body {\n  margin: 0;\n  padding: 0;\n  overflow-x: clip;\n}\n`,
  );

  zip.file(
    'src/main.tsx',
    `import { StrictMode } from 'react';\nimport { createRoot } from 'react-dom/client';\nimport { MotionConfig } from 'motion/react';\nimport './index.css';\nimport TemplatePage from './TemplatePage';\n\ncreateRoot(document.getElementById('root')!).render(\n  <StrictMode>\n    <MotionConfig reducedMotion="user">\n      <TemplatePage />\n    </MotionConfig>\n  </StrictMode>,\n);\n`,
  );

  // TemplatePage.tsx (remote CDN -> raw -> generated fallback)
  const remotePage = await fetchRemoteText(`${baseRel}/TemplatePage.tsx`);
  if (remotePage) {
    zip.file(
      'src/TemplatePage.tsx',
      applyCustomizerOverrides(rewriteTemplateImports(remotePage, true), overrides),
    );
  } else {
    const sectionImports = template.sections
      .map((s) => `import { ${s.name} } from './sections/${s.name}';`)
      .join('\n');
    const sectionTags = template.sections.map((s) => `      <${s.name} />`).join('\n');
    zip.file(
      'src/TemplatePage.tsx',
      `${sectionImports}\n\nexport default function TemplatePage() {\n  return (\n    <div className="min-h-screen w-full" style={{ overflowX: 'clip' }}>\n${sectionTags}\n    </div>\n  );\n}\n`,
    );
  }

  // Sections (fetch concurrently with fast fallback to embedded section code)
  await Promise.all(
    template.sections.map(async (sec) => {
      const remoteSec = await fetchRemoteText(`${baseRel}/sections/${sec.name}.tsx`);
      const raw = remoteSec ?? sec.code;
      if (raw) {
        zip.file(
          `src/sections/${sec.name}.tsx`,
          applyCustomizerOverrides(rewriteTemplateImports(raw, false), overrides),
        );
      }
    }),
  );

  // Used components (fetch concurrently with fast fallback to /r/*.json)
  await Promise.all(
    template.usedComponents.map(async (usedSlug) => {
      const comp = getComponentBySlug(usedSlug);
      if (!comp) return;
      const relComp = `registry/components/${comp.factoryCategory}/${comp.folderName}/TS-TW/${comp.folderName}.tsx`;
      const remoteComp = await fetchRemoteText(relComp);
      if (remoteComp) {
        zip.file(
          `src/components/${comp.folderName}/${comp.folderName}.tsx`,
          applyCustomizerOverrides(remoteComp, overrides),
        );
      } else {
        const local = await fetchLocalRegistry(comp.folderName, 'TS-TW');
        for (const f of local?.files ?? []) {
          zip.file(`src/${f.path}`, applyCustomizerOverrides(f.content, overrides));
        }
      }
    }),
  );

  zip.file(
    'HOW_TO_USE.txt',
    `1. Unzip this folder and run: npm install\n` +
      `2. Start the local dev server with: npm run dev\n` +
      `3. Edit src/sections/* or paste PROMPT.md into your coding assistant.\n`,
  );

  zip.file('PROMPT.md', buildTemplatePrompt(template, { overrides }));

  const blob = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(blob, `${template.slug}.zip`);
}
