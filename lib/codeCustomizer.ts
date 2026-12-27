import type { FactoryComponent, FactoryTemplate, TemplateSection } from '@/src/generated/catalog';

export interface CustomizerOverrides {
  accentColor?: string;
  cornerRadius?: number;
}

export function applyCustomizerOverrides(code: string, overrides?: CustomizerOverrides): string {
  if (!code || !overrides) return code;
  let out = code;
  if (overrides.accentColor && /^#[0-9a-fA-F]{6}$/.test(overrides.accentColor)) {
    const accent = overrides.accentColor;
    out = out
      .replace(/primaryColor\s*=\s*['"]#[0-9a-fA-F]{3,6}['"]/g, `primaryColor='${accent}'`)
      .replace(/primaryColor\s*=\s*\{['"]#[0-9a-fA-F]{3,6}['"]\}/g, `primaryColor="${accent}"`)
      .replace(/#38f2c8/gi, accent);
  }
  if (typeof overrides.cornerRadius === 'number' && Number.isFinite(overrides.cornerRadius)) {
    const r = Math.max(0, Math.min(32, Math.round(overrides.cornerRadius)));
    out = out.replace(/borderRadius\s*:\s*['"]?\d+px['"]?/g, `borderRadius: '${r}px'`);
  }
  return out;
}

export function buildComponentPrompt(
  component: FactoryComponent,
  options?: {
    concise?: boolean;
    variant?: string;
    sourceCode?: string;
    overrides?: CustomizerOverrides;
  },
): string {
  const variant = options?.variant || 'TS-TW';
  const deps = component.dependencies.length ? component.dependencies.join(', ') : 'none';
  const accent = options?.overrides?.accentColor || '';
  const radius = options?.overrides?.cornerRadius;

  if (options?.concise) {
    const customLine =
      accent || typeof radius === 'number'
        ? `\n- Overrides: ${accent ? `accent ${accent}` : ''}${accent && typeof radius === 'number' ? ', ' : ''}${typeof radius === 'number' ? `radius ${radius}px` : ''}`
        : '';
    return `Build "${component.displayName}" (${component.categoryLabel}) in React 19 + TypeScript (${variant}).\n- Install: ${component.dependencies.length ? `npm install ${component.dependencies.join(' ')}` : 'no extra packages'}\n- Description: ${component.description}${customLine}\n- Requirements: respect prefers-reduced-motion, clean unmount disposal, keyboard focus-visible states, zero layout-shift animations.`;
  }

  const parts: string[] = [
    `# ${component.displayName} — Complete Build Prompt`,
    '',
    component.promptMd.trim() || component.description,
    '',
    '## File Tree',
    '```text',
    `src/components/${component.folderName}/${component.folderName}.${variant.startsWith('TS') ? 'tsx' : 'jsx'}`,
    ...(variant.endsWith('CSS') ? [`src/components/${component.folderName}/${component.folderName}.css`] : []),
    '```',
    '',
    '## Dependencies',
    component.dependencies.length
      ? `\`\`\`bash\nnpm install ${component.dependencies.join(' ')}\n\`\`\``
      : 'No additional dependencies required beyond React 19.',
    '',
    '## Design Tokens & Responsive Rules',
    `- Variant: \`${variant}\``,
    `- License: ${component.license}${component.attribution ? ` (${component.attribution})` : ''}`,
    `- Dependencies: ${deps}`,
    ...(accent ? [`- Primary Accent Override: \`${accent}\``] : []),
    ...(typeof radius === 'number' ? [`- Corner Radius Override: \`${radius}px\``] : []),
    '- Animate only `transform` and `opacity`; honor `prefers-reduced-motion: reduce`.',
    '- Ensure full responsiveness across mobile (`390px`), tablet (`768px`), and desktop (`1440px`) with zero horizontal overflow (`overflow-x: clip`).',
    '- Clean up any animation frames, ResizeObservers, event listeners, and WebGL contexts on unmount.',
  ];

  if (options?.sourceCode) {
    const adjusted = applyCustomizerOverrides(options.sourceCode, options?.overrides);
    parts.push(
      '',
      '## Reference Implementation',
      `\`\`\`${variant.startsWith('TS') ? 'tsx' : 'jsx'}`,
      adjusted.trim(),
      '```',
    );
  }

  return parts.join('\n') + '\n';
}

export function buildTemplatePrompt(
  template: FactoryTemplate,
  options?: {
    concise?: boolean;
    section?: TemplateSection | null;
    overrides?: CustomizerOverrides;
  },
): string {
  const accent = options?.overrides?.accentColor || '';
  const radius = options?.overrides?.cornerRadius;

  if (options?.section) {
    const sec = options.section;
    const code = applyCustomizerOverrides(sec.code, options.overrides);
    return [
      `# ${template.displayName} — ${sec.name} Section Prompt`,
      '',
      sec.aiPrompt || sec.description || `Build the ${sec.name} section for ${template.displayName}.`,
      '',
      '## Section File',
      `\`${sec.filePath || `src/sections/${sec.name}.tsx`}\``,
      ...(accent ? [`- Accent Override: \`${accent}\``] : []),
      ...(typeof radius === 'number' ? [`- Corner Radius Override: \`${radius}px\``] : []),
      '- Keep responsive layout clean from 390px mobile to 1440px desktop with `overflow-x: clip`.',
      '- Respect `prefers-reduced-motion: reduce` and preserve keyboard accessibility.',
      '',
      '## Reference Code',
      '```tsx',
      code.trim(),
      '```',
      '',
    ].join('\n');
  }

  if (options?.concise) {
    return `Build the "${template.displayName}" responsive site in React 19 + TypeScript + Tailwind v4.\n- Sections: ${template.sectionNames.join(', ')}\n- Dependencies: ${template.dependencies.join(', ') || 'React 19'}\n- CLI: npx giget@latest gh:siiyad/pixel-kit-factory/registry/templates/${template.slug} my-app`;
  }

  const fileTree = [
    'src/TemplatePage.tsx',
    ...template.sections.map((s) => `src/sections/${s.name}.tsx`),
  ];

  return [
    `# ${template.displayName} — Full-Site Build Prompt`,
    '',
    template.promptMd.trim() || template.description,
    '',
    '## File Tree',
    '```text',
    ...fileTree,
    '```',
    '',
    '## Dependencies',
    template.dependencies.length
      ? `\`\`\`bash\nnpm install ${template.dependencies.join(' ')}\n\`\`\``
      : 'React 19 + Tailwind CSS v4.',
    '',
    '## Customizer & Responsive Requirements',
    ...(accent ? [`- Accent Override: \`${accent}\``] : []),
    ...(typeof radius === 'number' ? [`- Corner Radius Override: \`${radius}px\``] : []),
    '- Responsive breakpoints: Desktop `1440px`, Tablet `768px`, Mobile `390px` with `overflow-x: clip`.',
    '- Respect `prefers-reduced-motion: reduce` and use semantic landmarks with `:focus-visible` states.',
    '',
    '## Direct Pull via CLI',
    '```bash',
    `npx giget@latest gh:siiyad/pixel-kit-factory/registry/templates/${template.slug} my-app`,
    '```',
    '',
  ].join('\n');
}
