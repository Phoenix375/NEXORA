import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";

const url = process.env.API_URL;
const anonKey = process.env.ANON_KEY;
const serviceRoleKey = process.env.SERVICE_ROLE_KEY;

for (const [name, value] of Object.entries({ API_URL: url, ANON_KEY: anonKey, SERVICE_ROLE_KEY: serviceRoleKey })) {
  assert.ok(value, `Missing local Supabase environment variable: ${name}`);
}

const admin = createClient(url, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});

const email = `nexora-ssr-${randomUUID()}@example.test`;
const password = `Nexora-Local-${randomUUID()}-Aa9!`;
let userId;

const cookieJar = new Map();

function createCookieBackedServerClient() {
  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return [...cookieJar].map(([name, value]) => ({ name, value }));
      },
      setAll(cookiesToSet) {
        for (const { name, value, options } of cookiesToSet) {
          if (!value || options?.maxAge === 0) cookieJar.delete(name);
          else cookieJar.set(name, value);
        }
      },
    },
  });
}

try {
  const created = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (created.error) throw created.error;
  userId = created.data.user.id;
  assert.ok(userId, "Local Auth Admin API did not return a user ID");

  const loginClient = createCookieBackedServerClient();
  const login = await loginClient.auth.signInWithPassword({ email, password });
  if (login.error) throw login.error;
  assert.equal(login.data.user?.id, userId, "Password sign-in returned the wrong identity");
  assert.ok(cookieJar.size > 0, "SSR sign-in did not write any session cookies");

  const freshServerClient = createCookieBackedServerClient();
  const verified = await freshServerClient.auth.getUser();
  if (verified.error) throw verified.error;
  assert.equal(verified.data.user?.id, userId, "A new SSR client could not read the cookie-backed session");

  const refreshed = await freshServerClient.auth.refreshSession();
  if (refreshed.error) throw refreshed.error;
  assert.equal(refreshed.data.user?.id, userId, "Session refresh changed the authenticated identity");

  const postRefreshClient = createCookieBackedServerClient();
  const afterRefresh = await postRefreshClient.auth.getUser();
  if (afterRefresh.error) throw afterRefresh.error;
  assert.equal(afterRefresh.data.user?.id, userId, "Refreshed cookies did not restore the same session");

  const logoutClient = createCookieBackedServerClient();
  const logout = await logoutClient.auth.signOut();
  if (logout.error) throw logout.error;
  assert.equal(cookieJar.size, 0, "SSR sign-out did not clear session cookies");

  const anonymousClient = createCookieBackedServerClient();
  const afterLogout = await anonymousClient.auth.getUser();
  assert.equal(afterLogout.data.user, null, "A new SSR client remained authenticated after logout");

  process.stdout.write("PASS: local synthetic account created, SSR cookies written/read, refresh persisted, and logout cleared the session.\n");
} finally {
  cookieJar.clear();
  if (userId) {
    const deleted = await admin.auth.admin.deleteUser(userId);
    if (deleted.error) throw deleted.error;
  }
}
