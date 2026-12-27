import {
  encodeGitRefPath,
  githubHeaders,
  isValidFactoryRepo,
  jsonNoStore,
  verifyAdminRequest,
  type Env,
} from './_session';

interface PullInfo {
  node_id: string;
  draft: boolean;
  head: { ref: string };
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!(await verifyAdminRequest(request, env.ADMIN_SESSION_SECRET))) {
    return jsonNoStore({ error: 'Unauthorized' }, { status: 401 });
  }

  const repo = env.FACTORY_REPO?.trim();
  if (!isValidFactoryRepo(repo) || !env.FACTORY_GITHUB_PAT) {
    return jsonNoStore({ error: 'Factory repository credentials are not configured.' }, { status: 500 });
  }

  let body: { pullNumber?: unknown; nodeId?: unknown; branch?: unknown };
  try {
    body = (await request.json()) as { pullNumber?: unknown; nodeId?: unknown; branch?: unknown };
  } catch {
    return jsonNoStore({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const pullNumber = Number(body.pullNumber);
  if (!Number.isInteger(pullNumber) || pullNumber <= 0) {
    return jsonNoStore({ error: 'Invalid pullNumber.' }, { status: 400 });
  }

  const headers = githubHeaders(env.FACTORY_GITHUB_PAT);

  // Verify live PR state on GitHub to guarantee we only merge bot/* PRs and know draft status
  const prRes = await fetch(`https://api.github.com/repos/${repo}/pulls/${pullNumber}`, { headers });
  if (!prRes.ok) {
    return jsonNoStore({ error: `Unable to load PR #${pullNumber} (HTTP ${prRes.status}).` }, { status: 502 });
  }
  const pr = (await prRes.json()) as PullInfo;
  const branch = pr.head?.ref || (typeof body.branch === 'string' ? body.branch : '');
  if (!branch.startsWith('bot/')) {
    return jsonNoStore({ error: 'Refusing to approve a non-bot branch.' }, { status: 403 });
  }

  // 1. Mark Draft PR ready for review via GraphQL
  if (pr.draft) {
    const nodeId = pr.node_id || (typeof body.nodeId === 'string' ? body.nodeId : '');
    if (!nodeId) {
      return jsonNoStore({ error: 'Missing GraphQL node ID for draft PR.' }, { status: 502 });
    }
    const gqlRes = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        query:
          'mutation($id:ID!){ markPullRequestReadyForReview(input:{pullRequestId:$id}){ pullRequest { isDraft } } }',
        variables: { id: nodeId },
      }),
    });
    if (!gqlRes.ok) {
      return jsonNoStore({ error: `Failed to mark PR #${pullNumber} ready (HTTP ${gqlRes.status}).` }, { status: 502 });
    }
    const gqlData = (await gqlRes.json()) as { errors?: { message?: string }[] };
    if (Array.isArray(gqlData.errors) && gqlData.errors.length > 0) {
      return jsonNoStore(
        { error: gqlData.errors[0]?.message || 'GitHub GraphQL error marking PR ready.' },
        { status: 502 },
      );
    }
  }

  // 2. Squash merge into main
  const mergeRes = await fetch(`https://api.github.com/repos/${repo}/pulls/${pullNumber}/merge`, {
    method: 'PUT',
    headers,
    body: JSON.stringify({ merge_method: 'squash' }),
  });
  if (!mergeRes.ok) {
    const errText = await mergeRes.text();
    return jsonNoStore(
      { error: `Merge failed (HTTP ${mergeRes.status}): ${errText.slice(0, 260)}` },
      { status: 502 },
    );
  }

  // 3. Delete bot/* head branch (best-effort)
  let branchDeleted = false;
  if (branch.startsWith('bot/')) {
    const delRes = await fetch(`https://api.github.com/repos/${repo}/git/refs/heads/${encodeGitRefPath(branch)}`, {
      method: 'DELETE',
      headers,
    });
    branchDeleted = delRes.ok;
  }

  // 4. Trigger Cloudflare Pages production rebuild
  let deployTriggered = false;
  if (env.CF_DEPLOY_HOOK_URL) {
    try {
      const hookRes = await fetch(env.CF_DEPLOY_HOOK_URL, { method: 'POST' });
      deployTriggered = hookRes.ok;
    } catch {
      deployTriggered = false;
    }
  }

  return jsonNoStore({
    ok: true,
    merged: pullNumber,
    branch,
    branchDeleted,
    deployTriggered,
  });
};
