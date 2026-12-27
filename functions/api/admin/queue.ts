import {
  githubHeaders,
  isValidFactoryRepo,
  jsonNoStore,
  parsePixelKitMeta,
  verifyAdminRequest,
  type Env,
} from './_session';

interface GitHubPullRequest {
  number: number;
  node_id: string;
  title: string;
  body: string | null;
  draft: boolean;
  html_url: string;
  created_at: string;
  updated_at: string;
  head: {
    ref: string;
    sha: string;
  };
  user?: {
    login?: string;
  };
}

function resolveScreenshotUrl(repo: string, branch: string, rawPath: string): string {
  const trimmed = rawPath.trim();
  if (/^https:\/\/raw\.githubusercontent\.com\//i.test(trimmed)) return trimmed;
  const safePath = trimmed.replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/');
  const safeBranch = branch.split('/').map(encodeURIComponent).join('/');
  return `https://raw.githubusercontent.com/${repo}/${safeBranch}/${safePath}`;
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  if (!(await verifyAdminRequest(request, env.ADMIN_SESSION_SECRET))) {
    return jsonNoStore({ error: 'Unauthorized' }, { status: 401 });
  }

  const repo = env.FACTORY_REPO?.trim();
  if (!isValidFactoryRepo(repo) || !env.FACTORY_GITHUB_PAT) {
    return jsonNoStore({ error: 'Factory repository credentials are not configured.' }, { status: 500 });
  }

  const res = await fetch(
    `https://api.github.com/repos/${repo}/pulls?state=open&sort=updated&direction=desc&per_page=50`,
    { headers: githubHeaders(env.FACTORY_GITHUB_PAT) },
  );

  if (!res.ok) {
    return jsonNoStore(
      { error: `GitHub API returned HTTP ${res.status} while loading PR queue.` },
      { status: 502 },
    );
  }

  const prs = (await res.json()) as GitHubPullRequest[];
  const queue = prs
    .filter((pr) => pr.head?.ref?.startsWith('bot/'))
    .map((pr) => {
      const meta = parsePixelKitMeta(pr.body);
      const rawShots = Array.isArray(meta?.screenshots) ? (meta.screenshots as unknown[]) : [];
      const screenshots = rawShots
        .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        .map((s) => resolveScreenshotUrl(repo, pr.head.ref, s));

      const verification =
        meta?.verification && typeof meta.verification === 'object'
          ? (meta.verification as Record<string, unknown>)
          : null;

      return {
        pullNumber: pr.number,
        nodeId: pr.node_id,
        title: pr.title,
        branch: pr.head.ref,
        headSha: pr.head.sha,
        draft: Boolean(pr.draft),
        htmlUrl: pr.html_url,
        createdAt: pr.created_at,
        updatedAt: pr.updated_at,
        displayName: typeof meta?.displayName === 'string' ? meta.displayName : pr.title,
        type: typeof meta?.type === 'string' ? meta.type : 'unknown',
        category: typeof meta?.category === 'string' ? meta.category : 'general',
        slug: typeof meta?.slug === 'string' ? meta.slug : pr.head.ref.replace(/^bot\//, ''),
        license: typeof meta?.license === 'string' ? meta.license : 'UNKNOWN',
        origin: typeof meta?.origin === 'string' ? meta.origin : 'unknown',
        sourceUrl: typeof meta?.sourceUrl === 'string' ? meta.sourceUrl : null,
        bundleKB: typeof meta?.bundleKB === 'number' ? meta.bundleKB : null,
        dependencies: Array.isArray(meta?.dependencies)
          ? (meta.dependencies as unknown[]).filter((d): d is string => typeof d === 'string')
          : [],
        screenshots,
        verification,
        meta,
      };
    });

  return jsonNoStore({ queue, repo, checkedAt: new Date().toISOString() });
};
