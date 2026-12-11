import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createClient } from "@supabase/supabase-js";
import { setTimeout as delay } from "node:timers/promises";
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
let courseId;
let taskId;
let server;
const port = 3000;
const cookies = new Map();
const diagnostics = [];
const debug = (message) => { diagnostics.push(message); process.stdout.write(message + "\\n"); };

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
  const response = await fetch(`http://localhost:${port}${pathname}`, {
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

async function emailActionLink(address) {
  const listResponse = await fetch("http://127.0.0.1:54324/api/v1/messages");
  assert.equal(listResponse.status, 200, "Mailpit message list should be available");
  const list = await listResponse.json();
  const message = (list.messages ?? []).find((item) =>
    (item.To ?? []).some((recipient) => recipient.Address?.toLowerCase() === address.toLowerCase())
  );
  assert.ok(message, `Expected a local email for ${address}`);
  const messageId = message.ID ?? message.id;
  const detailResponse = await fetch(`http://127.0.0.1:54324/api/v1/message/${encodeURIComponent(messageId)}`);
  assert.equal(detailResponse.status, 200, "Mailpit should return the full message");
  const detail = await detailResponse.json();
  const body = [detail.HTML, detail.Text].filter(Boolean).join("\\n");
  const match = body.match(/https?:\\/\\/[^\\s"'<>]*\\/auth\\/v1\\/verify[^\\s"'<>]*/i);
  assert.ok(match, "Verification/recovery email should contain a Supabase action link");
  return match[0].replaceAll("&amp;", "&");
}

async function completeEmailAction(address, expectedNext) {
  const actionLink = await emailActionLink(address);
  const verifyResponse = await fetch(actionLink, { redirect: "manual" });
  const location = verifyResponse.headers.get("location");
  assert.ok(location, "Supabase email verification should redirect to the NEXORA callback");
  const callbackUrl = new URL(location);
  assert.equal(callbackUrl.pathname, "/auth/callback");
  if (expectedNext) assert.equal(callbackUrl.searchParams.get("next"), expectedNext);
  const callback = await request(callbackUrl.pathname + callbackUrl.search);
  assert.equal(callback.status, 307, "NEXORA callback should exchange the email code and redirect");
  assert.ok(cookies.size > 0, "Email callback should establish the SSR session");
  return callback;
}

try {
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { display_name: displayName } });
  if (created.error) throw created.error;
  userId = created.data.user.id;
  const updated = await admin.from("profiles").update({ username, display_name: displayName }).eq("id", userId);
  if (updated.error) throw updated.error;
  const course = await admin.from("courses").insert({
    user_id: userId,
    code: "TEST-COURSE",
    title: "NEXORA Live Test Course",
    instructor: "Test Instructor",
    semester: "Test Semester",
  }).select("id").single();
  if (course.error) throw course.error;
  courseId = course.data.id;
  const task = await admin.from("study_tasks").insert({
    user_id: userId,
    course_id: courseId,
    title: "NEXORA Live Test Deadline",
    notes: "Bring the course notes and review the worked examples.",
    due_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  }).select("id").single();
  if (task.error) throw task.error;
  taskId = task.data.id;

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
      const response = await fetch(`http://localhost:${port}/sign-in`);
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
  assert.ok(dashboardHtml.includes("NEXORA Live Test Course"), "Dashboard should render the signed-in user's real course");
  assert.ok(dashboardHtml.includes("NEXORA Live Test Deadline"), "Dashboard should render the signed-in user's real upcoming task");

  const musicPreference = await request("/api/dashboard/audio-preferences", "POST", { musicEnabled: true });
  assert.equal(musicPreference.status, 200, "Music preference should save for the signed-in user");
  const soundPreference = await request("/api/dashboard/audio-preferences", "POST", { soundEffectsEnabled: false });
  assert.equal(soundPreference.status, 200, "Sound-effect preference should save for the signed-in user");
  const { data: storedAudioPreferences, error: storedAudioError } = await admin
    .from("user_preferences").select("preferences").eq("user_id", userId).maybeSingle();
  if (storedAudioError) throw storedAudioError;
  assert.equal(storedAudioPreferences?.preferences?.music_enabled, true, "Music preference should persist");
  const { data: storedProfilePreferences, error: storedProfileError } = await admin
    .from("profiles").select("sound_effects_enabled").eq("id", userId).maybeSingle();
  if (storedProfileError) throw storedProfileError;
  assert.equal(storedProfilePreferences?.sound_effects_enabled, false, "Sound-effect preference should persist");

  const completeTask = await request(`/api/dashboard/tasks/${taskId}/complete`, "POST");
  assert.equal(completeTask.status, 200, "The owner should be able to complete their Dashboard task");
  assert.equal((await completeTask.json()).ok, true);
  const { data: completedTask, error: completedTaskError } = await admin.from("study_tasks").select("completed_at").eq("id", taskId).maybeSingle();
  if (completedTaskError) throw completedTaskError;
  assert.ok(completedTask?.completed_at, "Task completion should persist in Supabase");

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
  const signupVerifierCookies = new Map(cookies);
  const unverifiedLogin = await request("/api/auth/sign-in", "POST", { username: signupUsername, password: signupPassword });
  assert.equal(unverifiedLogin.status, 401, "Unverified recovery email must block sign-in");
  cookies.clear();
  for (const [key, value] of signupVerifierCookies) cookies.set(key, value);

  await completeEmailAction(signupEmail, "/");
  const verifiedDashboard = await request("/");
  assert.equal(verifiedDashboard.status, 200, "Verified registrant should reach the Dashboard");
  assert.ok((await verifiedDashboard.text()).includes("New NEXORA Student"), "Email verification should establish the new account session");
  const { data: confirmedSignup, error: confirmedSignupError } = await admin.auth.admin.getUserById(signupUserId);
  if (confirmedSignupError) throw confirmedSignupError;
  assert.ok(confirmedSignup.user.email_confirmed_at, "Email callback should confirm the registered recovery email");
  const signupLogout = await request("/api/auth/sign-out", "POST");
  assert.equal(signupLogout.status, 200);

  const recovery = await request("/api/auth/recover", "POST", { username });
  const unknownRecovery = await request("/api/auth/recover", "POST", { username: "unknown_user_9382" });
  assert.equal(recovery.status, 200, "Recovery request should return a generic response");
  assert.deepEqual(await recovery.json(), await unknownRecovery.json(), "Known and unknown usernames must receive identical recovery responses");
  await completeEmailAction(email, "/reset-password");
  const reset = await request("/api/auth/reset-password", "POST", { password: "Nexora-Recovered-Password-2026!" });
  assert.equal(reset.status, 200, "Recovery session should allow a password reset");
  assert.equal((await reset.json()).signedOut, true, "Password reset should clear the temporary recovery session");
  const recoveredLogin = await request("/api/auth/sign-in", "POST", { username, password: "Nexora-Recovered-Password-2026!" });
  assert.equal(recoveredLogin.status, 200, "The new password should authenticate after recovery");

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
