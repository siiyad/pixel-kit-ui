import {
  encodeGitRefPath,
  githubHeaders,
  isValidFactoryRepo,
  jsonNoStore,
  verifyAdminRequest,
  type Env,
} from './_session';

interface PullInfo {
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

  let body: { pullNumber?: unknown; branch?: unknown; reason?: unknown };
  try {
    body = (await request.json()) as { pullNumber?: unknown; branch?: unknown; reason?: unknown };
  } catch {
    return jsonNoStore({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const pullNumber = Number(body.pullNumber);
  if (!Number.isInteger(pullNumber) || pullNumber <= 0) {
    return jsonNoStore({ error: 'Invalid pullNumber.' }, { status: 400 });
  }

  const headers = githubHeaders(env.FACTORY_GITHUB_PAT);

  const prRes = await fetch(`https://api.github.com/repos/${repo}/pulls/${pullNumber}`, { headers });
  if (!prRes.ok) {
    return jsonNoStore({ error: `Unable to load PR #${pullNumber} (HTTP ${prRes.status}).` }, { status: 502 });
  }
  const pr = (await prRes.json()) as PullInfo;
  const branch = pr.head?.ref || (typeof body.branch === 'string' ? body.branch : '');
  if (!branch.startsWith('bot/')) {
    return jsonNoStore({ error: 'Refusing to reject a non-bot branch.' }, { status: 403 });
  }

  const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 1000) : '';
  if (reason) {
    await fetch(`https://api.github.com/repos/${repo}/issues/${pullNumber}/comments`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ body: `Rejected via Pixel Kit Super Admin Drawer:\n\n> ${reason}` }),
    });
  }

  const closeRes = await fetch(`https://api.github.com/repos/${repo}/pulls/${pullNumber}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ state: 'closed' }),
  });
  if (!closeRes.ok) {
    return jsonNoStore({ error: `Failed to close PR #${pullNumber} (HTTP ${closeRes.status}).` }, { status: 502 });
  }

  let branchDeleted = false;
  if (branch.startsWith('bot/')) {
    const delRes = await fetch(`https://api.github.com/repos/${repo}/git/refs/heads/${encodeGitRefPath(branch)}`, {
      method: 'DELETE',
      headers,
    });
    branchDeleted = delRes.ok;
  }

  return jsonNoStore({
    ok: true,
    rejected: pullNumber,
    branch,
    branchDeleted,
  });
};
