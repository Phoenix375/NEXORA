import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createClient } from "@supabase/supabase-js";
import { setTimeout as delay } from "node:timers/promises";
import net from "node:net";
import path from "node:path";
import { writeFile } from "node:fs/promises";

const apiUrl = process.env.API_URL;
const anonKey = process.env.ANON_KEY;
const serviceRoleKey = process.env.SERVICE_ROLE_KEY;
for (const [name, value] of Object.entries({ API_URL: apiUrl, ANON_KEY: anonKey, SERVICE_ROLE_KEY: serviceRoleKey })) {
  assert.ok(value, `Missing local Supabase environment variable: ${name}`);
}

const root = process.cwd();
const nextBin = path.join(root, "node_modules", ".bin", "next");
const admin = createClient(apiUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});
const email = `nexora-auth-route-${crypto.randomUUID()}@example.test`;
const password = `Nexora-Route-${crypto.randomUUID()}-Aa9!`;
const username = `student_${crypto.randomUUID().replaceAll("-", "").slice(0, 12)}`;
const displayName = "NEXORA Test Student";
let userId;
let signupUserId;
let server;
let port;
const cookies = new Map();
const diagnostics = [];
const debug = (message) => { diagnostics.push(message); process.stdout.write(message + "\\n"); };

async function freePort() {
  const listener = net.createServer();
  await new Promise((resolve, reject) => {
    listener.once("error", reject);
    listener.listen(0, "127.0.0.1", resolve);
  });
  const address = listener.address();
  assert.ok(address && typeof address === "object");
  const result = address.port;
  await new Promise((resolve, reject) => listener.close(error => error ? reject(error) : resolve()));
  return result;
}

function storeCookies(response) {
  for (const line of response.headers.getSetCookie()) {
    const [pair, ...attributes] = line.split(";");
    const split = pair.indexOf("=");
    if (split < 1) continue;
    const name = pair.slice(0, split).trim();
    const value = pair.slice(split + 1).trim();
    if (value === "" || attributes.some(item => /^\s*max-age=0\s*$/i.test(item))) cookies.delete(name);
    else cookies.set(name, value);
  }
}

async function request(pathname, method = "GET", body) {
  const response = await fetch(`http://127.0.0.1:${port}${pathname}`, {
    method,
    headers: {
      ...(method === "POST" ? { Origin: `http://localhost:${port}` } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
      "x-real-ip": "127.0.0.1",
      ...(cookies.size ? { Cookie: [...cookies].map(([key, value]) => `${key}=${value}`).join("; ") } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    redirect: "manual",
    cache: "no-store",
  });
  storeCookies(response);
  return response;
}

try {
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { display_name: displayName } });
  if (created.error) throw created.error;
  userId = created.data.user.id;
  const updated = await admin.from("profiles").update({ username, display_name: displayName }).eq("id", userId);
  if (updated.error) throw updated.error;

  port = await freePort();
  server = spawn(process.execPath, [nextBin, "dev", "-p", String(port)], {
    cwd: root,
    env: {
      ...process.env,
      NEXT_PUBLIC_SUPABASE_URL: apiUrl,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: anonKey,
      SUPABASE_SERVICE_ROLE_KEY: serviceRoleKey,
      NEXT_TELEMETRY_DISABLED: "1",
      NODE_ENV: "development",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  server.stdout.on("data", chunk => { output += chunk.toString(); });
  server.stderr.on("data", chunk => { output += chunk.toString(); });

  let ready = false;
  for (let attempt = 0; attempt < 90; attempt += 1) {
    if (server.exitCode !== null) throw new Error(`Next.js exited early:\n${output}`);
    try {
      const response = await fetch(`http://127.0.0.1:${port}/sign-in`);
      if (response.ok) { ready = true; break; }
    } catch {}
    await delay(1000);
  }
  assert.ok(ready, `Next.js did not become ready:\\n${output}`);

  const login = await request("/api/auth/sign-in", "POST", { username: username.toUpperCase(), password });
  debug(`sign-in status=${login.status}; cookie names=${[...cookies.keys()].join(",")}`);
  assert.equal(login.status, 200, "A verified user should sign in by case-insensitive username");
  assert.match(login.headers.get("cache-control") ?? "", /private.*no-store/i);
  assert.ok(cookies.size > 0, "Successful username sign-in must set SSR session cookies");
  const loginBody = await login.json();
  assert.equal(loginBody.ok, true);
  assert.equal(JSON.stringify(loginBody).includes(email), false, "Private recovery email must not be returned");

  const dashboard = await request("/");
  debug(`Dashboard status=${dashboard.status}; location=${dashboard.headers.get("location") ?? "none"}`);
  assert.equal(dashboard.status, 200, "Authenticated user should reach the Dashboard");
  const dashboardHtml = await dashboard.text();
  assert.ok(dashboardHtml.includes(displayName), "Dashboard should display the authenticated profile name");

  const alreadySignedIn = await request("/sign-in");
  debug(`signed-in /sign-in status=${alreadySignedIn.status}; location=${alreadySignedIn.headers.get("location") ?? "none"}`);
  assert.equal(alreadySignedIn.status, 307, "Authenticated users should not remain on the sign-in page");

  const logout = await request("/api/auth/sign-out", "POST");
  debug(`sign-out status=${logout.status}; cookie names after sign-out=${[...cookies.keys()].join(",")}`);
  assert.equal(logout.status, 200);
  assert.equal((await logout.json()).ok, true);
  const protectedAfterLogout = await request("/");
  debug(`Dashboard after logout=${protectedAfterLogout.status}; location=${protectedAfterLogout.headers.get("location") ?? "none"}`);
  assert.equal(protectedAfterLogout.status, 307, "Dashboard must redirect after logout");
  assert.match(protectedAfterLogout.headers.get("location") ?? "", /\/sign-in/);

  const wrongPassword = await request("/api/auth/sign-in", "POST", { username, password: "Wrong-password-123!" });
  const unknownUsername = await request("/api/auth/sign-in", "POST", { username: "unknown_user_9382", password: "Wrong-password-123!" });
  debug(`invalid credential statuses=${wrongPassword.status}/${unknownUsername.status}`);
  assert.equal(wrongPassword.status, 401);
  assert.equal(unknownUsername.status, 401);
  assert.deepEqual(await wrongPassword.json(), await unknownUsername.json(), "Unknown username and wrong password must be indistinguishable");

  const signupEmail = `nexora-signup-${crypto.randomUUID()}@example.test`;
  const signupPassword = `Nexora-Signup-${crypto.randomUUID()}-Aa9!`;
  const signupUsername = `new_${crypto.randomUUID().replaceAll("-", "").slice(0, 12)}`;
  const registration = await request("/api/auth/sign-up", "POST", {
    displayName: "New NEXORA Student",
    username: signupUsername,
    email: signupEmail,
    password: signupPassword,
  });
  debug(`registration status=${registration.status}; cookie names=${[...cookies.keys()].join(",")}`);
  assert.equal(registration.status, 202, "Registration must return a generic accepted response");
  const registrationBody = await registration.json();
  assert.equal(JSON.stringify(registrationBody).includes(signupEmail), false, "Registration response must not reveal private email");
  const { data: signupProfile, error: signupProfileError } = await admin
    .from("profiles").select("id").eq("username", signupUsername).maybeSingle();
  if (signupProfileError) throw signupProfileError;
  debug(`registration profile found=${Boolean(signupProfile?.id)}`);
  assert.ok(signupProfile?.id, "Registration should reserve the username in the profile");
  signupUserId = signupProfile.id;
  const { data: signupAuth, error: signupAuthError } = await admin.auth.admin.getUserById(signupUserId);
  if (signupAuthError) throw signupAuthError;
  assert.ok(!signupAuth.user.email_confirmed_at, "New registration must remain unverified until the email link is used");
  const unverifiedLogin = await request("/api/auth/sign-in", "POST", { username: signupUsername, password: signupPassword });
  assert.equal(unverifiedLogin.status, 401, "Unverified recovery email must block sign-in");

  debug("PASS: actual NEXORA username sign-in and protected Dashboard checks completed.");
} catch (error) {
  const directory = process.env.RUNNER_TEMP ?? "/tmp";
  await writeFile(path.join(directory, "nexora-auth-route-diagnostics.txt"), [...diagnostics, String(error?.stack ?? error)].join("\\n"));
  throw error;
} finally {
  if (server && server.exitCode === null) {
    server.kill("SIGTERM");
    await Promise.race([new Promise(resolve => server.once("exit", resolve)), delay(10000)]);
    if (server.exitCode === null) server.kill("SIGKILL");
  }
  cookies.clear();
  for (const id of [signupUserId, userId]) {
    if (!id) continue;
    const deleted = await admin.auth.admin.deleteUser(id);
    if (deleted.error) throw deleted.error;
  }
}
