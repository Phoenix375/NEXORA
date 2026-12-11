import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const url = process.env.API_URL;
const anonKey = process.env.ANON_KEY;
const serviceRoleKey = process.env.SERVICE_ROLE_KEY;

for (const [name, value] of Object.entries({
  API_URL: url,
  ANON_KEY: anonKey,
  SERVICE_ROLE_KEY: serviceRoleKey,
})) {
  assert.ok(value, `Missing local Supabase environment variable: ${name}`);
}

const admin = createClient(url, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});

const password = `Nexora-Username-Policy-${randomUUID()}-Aa9!`;
const createdUsers = [];
const clients = [];

async function createAuthenticatedTestUser(label) {
  const email = `nexora-username-${label}-${randomUUID()}@example.test`;
  const created = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (created.error) throw created.error;

  const userId = created.data.user.id;
  createdUsers.push(userId);

  const client = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  clients.push(client);

  const signedIn = await client.auth.signInWithPassword({ email, password });
  if (signedIn.error) throw signedIn.error;
  assert.equal(signedIn.data.user?.id, userId);

  // The existing auth.users trigger creates the profile automatically.
  const profile = await client.from("profiles")
    .select("id, username")
    .eq("id", userId)
    .single();
  if (profile.error) throw profile.error;
  assert.equal(profile.data.id, userId);
  assert.equal(profile.data.username, null);

  return { client, userId };
}

async function updateUsername(client, userId, username) {
  return client.from("profiles")
    .update({ username })
    .eq("id", userId)
    .select("id")
    .single();
}

try {
  const primary = await createAuthenticatedTestUser("primary");

  const invalidUsernames = [
    "Abc",
    "ab",
    "a".repeat(33),
    "bad-name",
    "has space",
    "éclair",
    " leading",
    "trailing ",
    "tab\\tname",
    "dot.name",
  ];

  for (const username of invalidUsernames) {
    const result = await updateUsername(primary.client, primary.userId, username);
    assert.ok(result.error, `Invalid username was accepted: ${JSON.stringify(username)}`);
    assert.equal(
      result.error.code,
      "23514",
      `Unexpected error code for invalid username ${JSON.stringify(username)}: ${result.error.code}`,
    );
  }

  const assigned = await updateUsername(primary.client, primary.userId, "abc");
  if (assigned.error) throw assigned.error;
  assert.equal(assigned.data.id, primary.userId, "A valid 3-character username must be accepted");

  const profileUpdate = await primary.client.from("profiles")
    .update({ display_name: "NEXORA Local Test" })
    .eq("id", primary.userId)
    .select("id")
    .single();
  if (profileUpdate.error) throw profileUpdate.error;
  assert.equal(profileUpdate.data.id, primary.userId, "Non-username profile fields must remain editable");

  for (const replacement of ["other_name", null]) {
    const result = await updateUsername(primary.client, primary.userId, replacement);
    assert.ok(result.error, `Assigned username was mutable: ${JSON.stringify(replacement)}`);
    assert.equal(result.error.code, "23514");
    assert.match(result.error.message, /cannot be changed after assignment/i);
  }

  const secondary = await createAuthenticatedTestUser("secondary");
  const duplicate = await updateUsername(secondary.client, secondary.userId, "abc");
  assert.ok(duplicate.error, "A duplicate username must be rejected");
  assert.equal(duplicate.error.code, "23505", "Duplicate username must fail the unique index");

  const maxLengthUsername = "a".repeat(32);
  const maxLength = await updateUsername(secondary.client, secondary.userId, maxLengthUsername);
  if (maxLength.error) throw maxLength.error;
  assert.equal(maxLength.data.id, secondary.userId, "A valid 32-character username must be accepted");

  process.stdout.write("Username policy tests passed: ASCII/lowercase/length checks, valid boundaries, uniqueness, immutable assignment, and editable non-username profile fields.\\n");
} finally {
  await Promise.all(clients.map((client) => client.auth.signOut().catch(() => undefined)));
  for (const userId of createdUsers) {
    const deleted = await admin.auth.admin.deleteUser(userId);
    if (deleted.error) throw deleted.error;
  }
}
