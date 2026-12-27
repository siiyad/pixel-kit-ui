import {
  clearSessionCookie,
  createSessionCookie,
  jsonNoStore,
  sha256Hex,
  timingSafeEqualStrings,
  verifyAdminRequest,
  type Env,
} from './_session';

const FAILURE_DELAY_MS = 650;

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const authenticated = await verifyAdminRequest(request, env.ADMIN_SESSION_SECRET);
  return jsonNoStore({ authenticated });
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const expectedHash = env.ADMIN_PASSWORD_HASH?.trim().toLowerCase();
  const sessionSecret = env.ADMIN_SESSION_SECRET;

  if (!expectedHash || !sessionSecret) {
    return jsonNoStore({ error: 'Admin authentication is not configured on this deployment.' }, { status: 500 });
  }

  let body: { passcode?: unknown; password?: unknown };
  try {
    body = (await request.json()) as { passcode?: unknown; password?: unknown };
  } catch {
    return jsonNoStore({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const submitted =
    typeof body.passcode === 'string'
      ? body.passcode
      : typeof body.password === 'string'
        ? body.password
        : '';

  if (!submitted) {
    await new Promise((resolve) => setTimeout(resolve, FAILURE_DELAY_MS));
    return jsonNoStore({ error: 'Passphrase is required.' }, { status: 400 });
  }

  const submittedHash = (await sha256Hex(submitted)).toLowerCase();
  const valid = timingSafeEqualStrings(submittedHash, expectedHash);

  if (!valid) {
    await new Promise((resolve) => setTimeout(resolve, FAILURE_DELAY_MS));
    return jsonNoStore({ error: 'Invalid passphrase.' }, { status: 401 });
  }

  const cookie = await createSessionCookie(sessionSecret);
  return jsonNoStore(
    { ok: true, authenticated: true },
    { headers: { 'Set-Cookie': cookie } },
  );
};

export const onRequestDelete: PagesFunction<Env> = async () => {
  return jsonNoStore(
    { ok: true, authenticated: false },
    { headers: { 'Set-Cookie': clearSessionCookie() } },
  );
};
