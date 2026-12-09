import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createClient } from "@supabase/supabase-js";
import { mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const supabaseUrl = process.env.API_URL;
const anonKey = process.env.ANON_KEY;
const serviceRoleKey = process.env.SERVICE_ROLE_KEY;
for (const [name, value] of Object.entries({
  API_URL: supabaseUrl,
  ANON_KEY: anonKey,
  SERVICE_ROLE_KEY: serviceRoleKey,
})) {
  assert.ok(value, `Missing local Supabase environment variable: ${name}`);
}

const root = process.cwd();
const nextBin = path.join(root, "node_modules", ".bin", "next");
await readFile(nextBin);
const admin = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});

const email = `nexora-next-route-${crypto.randomUUID()}@example.test`;
const password = `Nexora-Next-Route-${crypto.randomUUID()}-Aa9!`;
let userId;
let tempDir;
let server;
let port;
const cookieJar = new Map();

function routeSource() {
  return `import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
const headers = {
  "Cache-Control": "private, no-store, max-age=0",
  Pragma: "no-cache",
  Expires: "0",
};

async function client() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.API_URL!,
    process.env.ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll(); },
        setAll(values) {
          for (const { name, value, options } of values) {
            cookieStore.set(name, value, options);
          }
        },
      },
    },
  );
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (typeof body.email !== "string" || typeof body.password !== "string") {
      return NextResponse.json({ error: "Authentication failed" }, { status: 400, headers });
    }
    const supabase = await client();
    const { error } = await supabase.auth.signInWithPassword({
      email: body.email,
      password: body.password,
    });
    if (error) {
      return NextResponse.json({ error: "Authentication failed" }, { status: 401, headers });
    }
    return NextResponse.json({ ok: true }, { headers });
  } catch {
    return NextResponse.json({ error: "Authentication failed" }, { status: 400, headers });
  }
}

export async function GET() {
  const supabase = await client();
  const { data, error } = await supabase.auth.getUser();
  return NextResponse.json(
    { authenticated: !error && Boolean(data.user), userId: data.user?.id ?? null },
    { headers },
  );
}

export async function PUT() {
  const supabase = await client();
  const { data, error } = await supabase.auth.refreshSession();
  if (error || !data.user) {
    return NextResponse.json({ error: "Authentication failed" }, { status: 401, headers });
  }
  return NextResponse.json({ ok: true, userId: data.user.id }, { headers });
}

export async function DELETE() {
  const supabase = await client();
  const { error } = await supabase.auth.signOut();
  if (error) {
    return NextResponse.json({ error: "Sign-out failed" }, { status: 500, headers });
  }
  return NextResponse.json({ ok: true }, { headers });
}
`;
}

async function getFreePort() {
  const listener = net.createServer();
  await new Promise((resolve, reject) => {
    listener.once("error", reject);
    listener.listen(0, "127.0.0.1", resolve);
  });
  const address = listener.address();
  assert.ok(address && typeof address === "object");
  const selected = address.port;
  await new Promise((resolve, reject) => listener.close((error) => error ? reject(error) : resolve()));
  return selected;
}

function applySetCookies(response) {
  const setCookies = response.headers.getSetCookie();
  for (const line of setCookies) {
    const [pair, ...attributes] = line.split(";");
    const separator = pair.indexOf("=");
    if (separator < 1) continue;
    const name = pair.slice(0, separator).trim();
    const value = pair.slice(separator + 1).trim();
    const expired = attributes.some((attribute) => /^\s*max-age=0\s*$/i.test(attribute));
    if (expired || value === "") cookieJar.delete(name);
    else cookieJar.set(name, value);
  }
  return setCookies;
}

async function request(method, body) {
  const response = await fetch(`http://127.0.0.1:${port}/api/auth-test`, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(cookieJar.size ? { Cookie: [...cookieJar].map(([name, value]) => `${name}=${value}`).join("; ") } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    redirect: "manual",
  });
  const setCookies = applySetCookies(response);
  assert.match(response.headers.get("cache-control") ?? "", /private.*no-store/i);
  assert.equal(response.headers.get("pragma"), "no-cache");
  return { response, setCookies, data: await response.json() };
}

try {
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) throw created.error;
  userId = created.data.user.id;
  assert.ok(userId, "Local Auth Admin API did not return a user ID");

  tempDir = await mkdtemp(path.join(os.tmpdir(), "nexora-next-route-auth-"));
  await symlink(path.join(root, "node_modules"), path.join(tempDir, "node_modules"), "dir");
  await writeFile(path.join(tempDir, "package.json"), JSON.stringify({
    private: true,
    scripts: { dev: "next dev" },
    dependencies: { next: "15.5.29", react: "19.3.1", "react-dom": "19.3.1" },
  }, null, 2));
  await writeFile(path.join(tempDir, "next.config.mjs"), "export default { poweredByHeader: false };\n");
  await writeFile(path.join(tempDir, "tsconfig.json"), JSON.stringify({
    compilerOptions: {
      target: "ES2017", lib: ["dom", "dom.iterable", "esnext"],
      allowJs: true, skipLibCheck: true, strict: false, noEmit: true,
      esModuleInterop: true, module: "esnext", moduleResolution: "bundler",
      resolveJsonModule: true, isolatedModules: true, jsx: "preserve",
      plugins: [{ name: "next" }],
    },
    include: ["next-env.d.ts", ".next/types/**/*.ts", "**/*.ts", "**/*.tsx"],
  }, null, 2));
  const appDir = path.join(tempDir, "app");
  const routeDir = path.join(appDir, "api", "auth-test");
  await import("node:fs/promises").then(({ mkdir }) => mkdir(routeDir, { recursive: true }));
  await writeFile(path.join(appDir, "layout.tsx"), 'export default function RootLayout({ children }: { children: React.ReactNode }) { return <html><body>{children}</body></html>; }\n');
  await writeFile(path.join(appDir, "page.tsx"), 'export default function Page() { return <main>NEXORA isolated auth test</main>; }\n');
  await writeFile(path.join(routeDir, "route.ts"), routeSource());

  port = await getFreePort();
  server = spawn(process.execPath, [nextBin, "dev", tempDir, "-p", String(port)], {
    cwd: root,
    env: {
      ...process.env,
      API_URL: supabaseUrl,
      ANON_KEY: anonKey,
      NEXT_TELEMETRY_DISABLED: "1",
      NODE_ENV: "development",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let serverOutput = "";
  server.stdout.on("data", (chunk) => { serverOutput += chunk.toString(); });
  server.stderr.on("data", (chunk) => { serverOutput += chunk.toString(); });

  let ready = false;
  for (let attempt = 0; attempt < 90; attempt += 1) {
    if (server.exitCode !== null) throw new Error(`Next.js exited early:\n${serverOutput}`);
    try {
      const response = await fetch(`http://127.0.0.1:${port}/`);
      if (response.ok) { ready = true; break; }
    } catch {}
    await delay(1000);
  }
  assert.ok(ready, `Next.js 15.5.29 did not become ready:\n${serverOutput}`);

  const login = await request("POST", { email, password });
  assert.equal(login.response.status, 200, `Route Handler sign-in failed: ${JSON.stringify(login.data)}\n${serverOutput}`);
  assert.ok(login.setCookies.length > 0, "Next.js Route Handler did not emit Set-Cookie headers");
  assert.ok(cookieJar.size > 0, "Browser-style cookie jar did not retain the session cookies");

  const serverRead = await request("GET");
  assert.equal(serverRead.response.status, 200);
  assert.equal(serverRead.data.authenticated, true, "Next.js Route Handler could not read the browser-stored session");
  assert.equal(serverRead.data.userId, userId, "Route Handler resolved a different user identity");

  const refreshed = await request("PUT");
  assert.equal(refreshed.response.status, 200, `Route Handler session refresh failed: ${JSON.stringify(refreshed.data)}`);
  assert.equal(refreshed.data.userId, userId, "Refresh changed the authenticated identity");

  const afterRefresh = await request("GET");
  assert.equal(afterRefresh.data.authenticated, true, "Refreshed cookies did not restore the same session");
  assert.equal(afterRefresh.data.userId, userId);

  const logout = await request("DELETE");
  assert.equal(logout.response.status, 200, `Route Handler logout failed: ${JSON.stringify(logout.data)}`);
  const anonymous = await request("GET");
  assert.equal(anonymous.data.authenticated, false, "Session remained authenticated after Route Handler logout");
  assert.equal(anonymous.data.userId, null);

  process.stdout.write("PASS: Next.js 15.5.29 App Router Route Handler established SSR cookies over HTTP; the next request read the same identity, refresh persisted, logout cleared the session, and auth responses were no-store.\n");
} finally {
  if (server && server.exitCode === null) {
    server.kill("SIGTERM");
    await Promise.race([new Promise((resolve) => server.once("exit", resolve)), delay(10000)]);
    if (server.exitCode === null) server.kill("SIGKILL");
  }
  cookieJar.clear();
  if (tempDir) await rm(tempDir, { recursive: true, force: true });
  if (userId) {
    const deleted = await admin.auth.admin.deleteUser(userId);
    if (deleted.error) throw deleted.error;
  }
}
