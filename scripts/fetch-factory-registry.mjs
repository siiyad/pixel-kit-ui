import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const FACTORY_REPO = (process.env.FACTORY_REPO || 'siiyad/pixel-kit-factory').trim();
const FACTORY_REF = (process.env.FACTORY_REF || 'main').trim();
const LOCAL_FACTORY_PATH = process.env.LOCAL_FACTORY_PATH?.trim() || '';

const ROOT = process.cwd();
const REGISTRY_OUT = path.join(ROOT, 'src', 'registry');
const PREVIEWS_OUT = path.join(ROOT, 'public', 'factory-previews');

const TARBALL_URL = `https://github.com/${FACTORY_REPO}/archive/refs/heads/${encodeURIComponent(FACTORY_REF)}.tar.gz`;
const GIT_CLONE_URL = `https://github.com/${FACTORY_REPO}.git`;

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

function hasRegistryLayout(rootDir) {
  const registryDir = path.join(rootDir, 'registry');
  return (
    fs.existsSync(path.join(registryDir, 'index.json')) ||
    fs.existsSync(path.join(registryDir, 'components')) ||
    fs.existsSync(path.join(registryDir, 'templates'))
  );
}

function countSubdirs(dirPath) {
  if (!fs.existsSync(dirPath)) return 0;
  return fs.readdirSync(dirPath, { withFileTypes: true }).filter((d) => d.isDirectory()).length;
}

function countComponentDirs(componentsRoot) {
  if (!fs.existsSync(componentsRoot)) return 0;
  let total = 0;
  for (const cat of fs.readdirSync(componentsRoot, { withFileTypes: true })) {
    if (!cat.isDirectory()) continue;
    total += countSubdirs(path.join(componentsRoot, cat.name));
  }
  return total;
}

function copyRegistryFromRoot(sourceRoot, label) {
  const sourceRegistry = path.join(sourceRoot, 'registry');
  if (!hasRegistryLayout(sourceRoot)) {
    throw new Error(`${label}: expected registry/index.json, registry/components/, or registry/templates/ under ${sourceRegistry}.`);
  }

  let copied = 0;
  const indexPath = path.join(sourceRegistry, 'index.json');
  if (fs.existsSync(indexPath)) {
    fs.copyFileSync(indexPath, path.join(REGISTRY_OUT, 'index.json'));
    copied += 1;
  }

  for (const sub of ['components', 'templates', 'previews']) {
    copied += copyDirRecursive(path.join(sourceRegistry, sub), path.join(REGISTRY_OUT, sub));
  }
  copyDirRecursive(path.join(sourceRegistry, 'previews'), PREVIEWS_OUT);

  const compCount = countComponentDirs(path.join(REGISTRY_OUT, 'components'));
  const tplCount = countSubdirs(path.join(REGISTRY_OUT, 'templates'));
  console.log(
    `[fetch-factory-registry] Synced from ${label}: ` +
      `${compCount} component folder(s), ${tplCount} template folder(s) (${copied} files).`,
  );
}

async function fetchWithRetry(url, timeoutMs = 45_000, attempts = 3) {
  let lastErr;
  for (let i = 1; i <= attempts; i++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'pixel-kit-ui-sync/1.0' },
        redirect: 'follow',
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (res.ok) return res;
      lastErr = new Error(`HTTP ${res.status} for ${url}`);
    } catch (err) {
      lastErr = err;
    }
    if (i < attempts) {
      await new Promise((r) => setTimeout(r, i * 800));
    }
  }
  throw lastErr;
}

function findExtractedRepoRoot(extractDir) {
  if (hasRegistryLayout(extractDir)) {
    return extractDir;
  }
  for (const entry of fs.readdirSync(extractDir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      const candidate = path.join(extractDir, entry.name);
      if (hasRegistryLayout(candidate)) {
        return candidate;
      }
    }
  }
  throw new Error(`Downloaded archive did not contain a valid registry/ directory inside ${extractDir}`);
}

async function syncFromTarball(tempDir) {
  const tarPath = path.join(tempDir, 'factory.tar.gz');
  const extractDir = path.join(tempDir, 'extracted');
  fs.mkdirSync(extractDir, { recursive: true });

  console.log(`[fetch-factory-registry] Downloading tarball ${TARBALL_URL}...`);
  const res = await fetchWithRetry(TARBALL_URL, 45_000, 3);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(tarPath, buf);

  execFileSync('tar', ['-xzf', tarPath, '-C', extractDir], { stdio: 'inherit' });
  const repoRoot = findExtractedRepoRoot(extractDir);
  copyRegistryFromRoot(repoRoot, `tarball ${FACTORY_REPO}@${FACTORY_REF}`);
}

function syncFromGitClone(tempDir) {
  const cloneDir = path.join(tempDir, 'repo');
  console.log(`[fetch-factory-registry] Falling back to git clone --depth 1 ${GIT_CLONE_URL}...`);
  execFileSync(
    'git',
    ['clone', '--depth', '1', '--branch', FACTORY_REF, '--single-branch', GIT_CLONE_URL, cloneDir],
    { stdio: 'inherit' },
  );
  copyRegistryFromRoot(cloneDir, `git ${FACTORY_REPO}@${FACTORY_REF}`);
}

async function syncFromGitHub() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pixel-kit-factory-'));
  try {
    try {
      await syncFromTarball(tempDir);
    } catch (tarErr) {
      console.warn(
        `[fetch-factory-registry] Tarball sync failed (${tarErr.message}); trying git clone --depth 1.`,
      );
      syncFromGitClone(tempDir);
    }
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

async function main() {
  resetDir(REGISTRY_OUT);
  resetDir(PREVIEWS_OUT);

  if (LOCAL_FACTORY_PATH) {
    const resolved = path.resolve(LOCAL_FACTORY_PATH);
    if (!fs.existsSync(resolved)) {
      throw new Error(`LOCAL_FACTORY_PATH does not exist: ${resolved}`);
    }
    copyRegistryFromRoot(resolved, `LOCAL_FACTORY_PATH (${resolved})`);
    return;
  }

  await syncFromGitHub();
}

main().catch((err) => {
  console.error('[fetch-factory-registry] ERROR:', err);
  process.exit(1);
});
