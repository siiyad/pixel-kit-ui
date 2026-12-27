'use client';

import type { FactoryComponent, FactoryTemplate } from '@/src/generated/catalog';
import { applyCustomizerOverrides, type CustomizerOverrides } from './codeCustomizer';

function submitStackBlitz(title: string, description: string, files: Record<string, string>, deps: Record<string, string>) {
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = 'https://stackblitz.com/run';
  form.target = '_blank';
  form.rel = 'noopener noreferrer';

  const addField = (name: string, value: string) => {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = value;
    form.appendChild(input);
  };

  addField('project[title]', title);
  addField('project[description]', description);
  addField('project[template]', 'node');
  addField('project[dependencies]', JSON.stringify(deps));

  for (const [filePath, content] of Object.entries(files)) {
    addField(`project[files][${filePath}]`, content);
  }

  document.body.appendChild(form);
  form.submit();
  document.body.removeChild(form);
}

export function openComponentSandbox(
  component: FactoryComponent,
  sourceCode: string,
  overrides?: CustomizerOverrides,
) {
  const adjusted = applyCustomizerOverrides(sourceCode, overrides);
  const deps: Record<string, string> = {
    react: '^19.0.0',
    'react-dom': '^19.0.0',
    motion: '^12.0.0',
    'lucide-react': '^0.475.0',
  };
  for (const d of component.dependencies) {
    deps[d] = d === 'ogl' ? '^1.0.11' : 'latest';
  }

  const pkg = JSON.stringify(
    {
      name: `pixel-kit-${component.slug}`,
      private: true,
      type: 'module',
      scripts: { dev: 'vite', build: 'vite build' },
      dependencies: deps,
      devDependencies: {
        '@tailwindcss/vite': '^4.1.0',
        '@vitejs/plugin-react': '^4.3.0',
        tailwindcss: '^4.1.0',
        typescript: '^5.8.0',
        vite: '^6.2.0',
      },
    },
    null,
    2,
  );

  const files: Record<string, string> = {
    'package.json': pkg,
    'vite.config.ts': `import { defineConfig } from 'vite';\nimport react from '@vitejs/plugin-react';\nimport tailwindcss from '@tailwindcss/vite';\nexport default defineConfig({ plugins: [react(), tailwindcss()] });\n`,
    'index.html': `<!doctype html><html><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><title>${component.displayName}</title></head><body style="margin:0;background:#060913"><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>`,
    'src/index.css': `@import "tailwindcss";\nhtml,body,#root{width:100%;height:100%;margin:0;overflow-x:clip;}`,
    [`src/${component.folderName}.tsx`]: adjusted,
    'src/main.tsx': `import { StrictMode } from 'react';\nimport { createRoot } from 'react-dom/client';\nimport './index.css';\nimport Comp from './${component.folderName}';\ncreateRoot(document.getElementById('root')!).render(<StrictMode><div style={{width:'100%',height:'100vh'}}><Comp /></div></StrictMode>);`,
  };

  submitStackBlitz(component.displayName, component.description, files, deps);
}

export function openTemplateSandbox(
  template: FactoryTemplate,
  overrides?: CustomizerOverrides,
) {
  const deps: Record<string, string> = {
    react: '^19.0.0',
    'react-dom': '^19.0.0',
    motion: '^12.0.0',
    'lucide-react': '^0.475.0',
  };
  for (const d of template.dependencies) {
    deps[d] = d === 'ogl' ? '^1.0.11' : 'latest';
  }

  const pkg = JSON.stringify(
    {
      name: `pixel-kit-${template.slug}`,
      private: true,
      type: 'module',
      scripts: { dev: 'vite', build: 'vite build' },
      dependencies: deps,
      devDependencies: {
        '@tailwindcss/vite': '^4.1.0',
        '@vitejs/plugin-react': '^4.3.0',
        tailwindcss: '^4.1.0',
        typescript: '^5.8.0',
        vite: '^6.2.0',
      },
    },
    null,
    2,
  );

  const files: Record<string, string> = {
    'package.json': pkg,
    'vite.config.ts': `import { defineConfig } from 'vite';\nimport react from '@vitejs/plugin-react';\nimport tailwindcss from '@tailwindcss/vite';\nexport default defineConfig({ plugins: [react(), tailwindcss()] });\n`,
    'index.html': `<!doctype html><html><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><title>${template.displayName}</title></head><body style="margin:0;background:#060913"><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>`,
    'src/index.css': `@import "tailwindcss";\nhtml,body{margin:0;overflow-x:clip;}`,
  };

  for (const sec of template.sections) {
    const cleaned = sec.code.replace(
      /['"]@registry\/components\/([^/'"]+)\/([^/'"]+)\/TS-TW\/([^'"]+)['"]/g,
      `'../components/$2/$3'`,
    );
    files[`src/sections/${sec.name}.tsx`] = applyCustomizerOverrides(cleaned, overrides);
  }

  const imports = template.sections.map((s) => `import { ${s.name} } from './sections/${s.name}';`).join('\n');
  const tags = template.sections.map((s) => `      <${s.name} />`).join('\n');
  files['src/App.tsx'] = `${imports}\nexport default function App() {\n  return (\n    <div className="min-h-screen w-full" style={{ overflowX: 'clip' }}>\n${tags}\n    </div>\n  );\n}\n`;
  files['src/main.tsx'] = `import { StrictMode } from 'react';\nimport { createRoot } from 'react-dom/client';\nimport { MotionConfig } from 'motion/react';\nimport './index.css';\nimport App from './App';\ncreateRoot(document.getElementById('root')!).render(<StrictMode><MotionConfig reducedMotion="user"><App /></MotionConfig></StrictMode>);`;

  submitStackBlitz(template.displayName, template.description, files, deps);
}
