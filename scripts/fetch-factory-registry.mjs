import fs from 'node:fs';
import path from 'node:path';

const FACTORY_REPO = (process.env.FACTORY_REPO || 'siiyad/pixel-kit-factory').trim();
const FACTORY_REF = (process.env.FACTORY_REF || 'main').trim();
const LOCAL_FACTORY_PATH = process.env.LOCAL_FACTORY_PATH?.trim() || '';

const ROOT = process.cwd();
const REGISTRY_OUT = path.join(ROOT, 'src', 'registry');
const PREVIEWS_OUT = path.join(ROOT, 'public', 'factory-previews');

const RAW_BASE = `https://raw.githubusercontent.com/${FACTORY_REPO}/${FACTORY_REF}`;
const TREE_API = `https://api.github.com/repos/${FACTORY_REPO}/git/trees/${encodeURIComponent(FACTORY_REF)}?recursive=1`;

function assertSafeRelPath(relPath) {
  if (!relPath || typeof relPath !== 'string') {
    throw new Error(`Invalid empty relative path`);
  }
  const normalized = path.posix.normalize(relPath.replace(/\\/g, '/'));
  if (normalized.startsWith('/') || normalized.startsWith('..') || normalized.includes('/../')) {
    throw new Error(`Unsafe relative path rejected: ${relPath}`);
  }
  return normalized;
}

function resetDir(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
}

function copyDirRecursive(srcDir, destDir) {
  if (!fs.existsSync(srcDir)) return 0;
  let count = 0;
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const src = path.join(srcDir, entry.name);
    const dest = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      count += copyDirRecursive(src, dest);
    } else if (entry.isFile()) {
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(src, dest);
      count += 1;
    }
  }
  return count;
}

function syncFromLocal(localRoot) {
  const localRegistry = path.join(localRoot, 'registry');
  const indexPath = path.join(localRegistry, 'index.json');
  if (!fs.existsSync(indexPath)) {
    throw new Error(`LOCAL_FACTORY_PATH set to "${localRoot}", but ${indexPath} does not exist.`);
  }

  let copied = 0;
  fs.copyFileSync(indexPath, path.join(REGISTRY_OUT, 'index.json'));
  copied += 1;

  for (const sub of ['components', 'templates', 'previews']) {
    copied += copyDirRecursive(path.join(localRegistry, sub), path.join(REGISTRY_OUT, sub));
  }
  copyDirRecursive(path.join(localRegistry, 'previews'), PREVIEWS_OUT);

  const index = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
  console.log(
    `[fetch-factory-registry] Synced from LOCAL_FACTORY_PATH (${localRoot}): ` +
      `${index.components?.length ?? 0} components, ${index.templates?.length ?? 0} templates (${copied} files).`,
  );
}

async function fetchWithRetry(url, timeoutMs = 20_000, attempts = 3) {
  let lastErr;
  for (let i = 1; i <= attempts; i++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'pixel-kit-ui-sync/1.0' },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (res.ok) return res;
      if (res.status === 404) return res;
      lastErr = new Error(`HTTP ${res.status} for ${url}`);
    } catch (err) {
      lastErr = err;
    }
    if (i < attempts) {
      await new Promise((r) => setTimeout(r, i * 600));
    }
  }
  throw lastErr;
}

async function listRemoteRegistryFiles(index) {
  // Primary: public GitHub Trees API (single call, captures every file including sections/*.tsx)
  try {
    const res = await fetchWithRetry(TREE_API, 20_000, 2);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.tree)) {
        return data.tree
          .filter(
            (node) =>
              node.type === 'blob' &&
              typeof node.path === 'string' &&
              (node.path.startsWith('registry/components/') ||
                node.path.startsWith('registry/templates/') ||
                node.path.startsWith('registry/previews/')),
          )
          .map((node) => assertSafeRelPath(node.path));
      }
    } else {
      console.warn(`[fetch-factory-registry] Trees API returned HTTP ${res.status}; falling back to index manifest paths.`);
    }
  } catch (err) {
    console.warn(`[fetch-factory-registry] Trees API unavailable (${err.message}); falling back to index manifest paths.`);
  }

  // Fallback when unauthenticated GitHub REST rate limit is hit
  const paths = new Set();
  for (const comp of index.components || []) {
    const folder = comp.folderName;
    const cat = comp.category;
    const base = `registry/components/${cat}/${folder}`;
    paths.add(assertSafeRelPath(`${base}/meta.json`));
    paths.add(assertSafeRelPath(`${base}/demo.tsx`));
    if (comp.hasPrompt !== false) paths.add(assertSafeRelPath(`${base}/prompt.md`));
    paths.add(assertSafeRelPath(`${base}/TS-TW/${folder}.tsx`));
    paths.add(assertSafeRelPath(`${base}/JS-TW/${folder}.jsx`));
    paths.add(assertSafeRelPath(`${base}/TS-CSS/${folder}.tsx`));
    paths.add(assertSafeRelPath(`${base}/TS-CSS/${folder}.css`));
    paths.add(assertSafeRelPath(`${base}/JS-CSS/${folder}.jsx`));
    paths.add(assertSafeRelPath(`${base}/JS-CSS/${folder}.css`));
    for (const preview of comp.previews || []) {
      paths.add(assertSafeRelPath(preview));
    }
  }
  for (const tpl of index.templates || []) {
    const base = `registry/templates/${tpl.slug}`;
    paths.add(assertSafeRelPath(`${base}/meta.json`));
    paths.add(assertSafeRelPath(`${base}/TemplatePage.tsx`));
    if (tpl.hasXray !== false) paths.add(assertSafeRelPath(`${base}/xray.json`));
    if (tpl.hasPrompt !== false) paths.add(assertSafeRelPath(`${base}/prompt.md`));
    for (const sec of tpl.sections || []) {
      paths.add(assertSafeRelPath(`${base}/sections/${sec}.tsx`));
    }
    for (const preview of tpl.previews || []) {
      paths.add(assertSafeRelPath(preview));
    }
  }
  return [...paths];
}

async function downloadInBatches(relPaths, concurrency = 6) {
  let downloaded = 0;
  for (let i = 0; i < relPaths.length; i += concurrency) {
    const batch = relPaths.slice(i, i + concurrency);
    await Promise.all(
      batch.map(async (relPath) => {
        const safe = assertSafeRelPath(relPath);
        const url = `${RAW_BASE}/${safe.split('/').map(encodeURIComponent).join('/')}`;
        const res = await fetchWithRetry(url, 25_000, 3);
        if (res.status === 404) {
          console.warn(`[fetch-factory-registry] Missing optional file (404): ${safe}`);
          return;
        }
        const buf = Buffer.from(await res.arrayBuffer());
        const dest = path.join(REGISTRY_OUT, safe.replace(/^registry\//, ''));
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.writeFileSync(dest, buf);

        if (safe.startsWith('registry/previews/')) {
          const previewDest = path.join(PREVIEWS_OUT, safe.replace(/^registry\/previews\//, ''));
          fs.mkdirSync(path.dirname(previewDest), { recursive: true });
          fs.writeFileSync(previewDest, buf);
        }
        downloaded += 1;
      }),
    );
  }
  return downloaded;
}

async function syncFromGitHub() {
  const indexUrl = `${RAW_BASE}/registry/index.json`;
  const indexRes = await fetchWithRetry(indexUrl, 20_000, 3);
  if (!indexRes.ok) {
    throw new Error(`Failed to fetch ${indexUrl} (HTTP ${indexRes.status})`);
  }
  const index = await indexRes.json();
  fs.writeFileSync(path.join(REGISTRY_OUT, 'index.json'), JSON.stringify(index, null, 2) + '\n', 'utf8');

  const files = await listRemoteRegistryFiles(index);
  const downloaded = await downloadInBatches(files, 6);

  console.log(
    `[fetch-factory-registry] Synced from https://github.com/${FACTORY_REPO} (${FACTORY_REF}): ` +
      `${index.components?.length ?? 0} components, ${index.templates?.length ?? 0} templates (${downloaded} files).`,
  );
}

async function main() {
  resetDir(REGISTRY_OUT);
  resetDir(PREVIEWS_OUT);

  if (LOCAL_FACTORY_PATH) {
    const resolved = path.resolve(LOCAL_FACTORY_PATH);
    if (!fs.existsSync(resolved)) {
      throw new Error(`LOCAL_FACTORY_PATH does not exist: ${resolved}`);
    }
    syncFromLocal(resolved);
    return;
  }

  await syncFromGitHub();
}

main().catch((err) => {
  console.error('[fetch-factory-registry] ERROR:', err);
  process.exit(1);
});
