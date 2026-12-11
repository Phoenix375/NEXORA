import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const url = process.env.API_URL;
const serviceRoleKey = process.env.SERVICE_ROLE_KEY;
assert.ok(url && serviceRoleKey, "Missing local Supabase service credentials");
const admin = createClient(url, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});
const hash = (value) => createHmac("sha256", serviceRoleKey).update(value).digest("hex");
const invoke = async (identity, ip) => {
  const { data, error } = await admin.rpc("consume_auth_login_rate_limit", {
    p_identity_hash: hash(identity),
    p_ip_hash: hash(ip),
  });
  if (error) throw error;
  return data;
};

const identity = `identity-${randomUUID()}`;
for (let attempt = 1; attempt <= 8; attempt += 1) {
  assert.equal(await invoke(identity, `ip-identity-${randomUUID()}`), true, `identity attempt ${attempt} should pass`);
}
assert.equal(await invoke(identity, `ip-identity-${randomUUID()}`), false, "ninth attempt for one username must be blocked");

const sharedIp = `ip-${randomUUID()}`;
for (let attempt = 1; attempt <= 8; attempt += 1) {
  assert.equal(await invoke(`identity-ip-${randomUUID()}`, sharedIp), true, `IP attempt ${attempt} should pass`);
}
assert.equal(await invoke(`identity-ip-${randomUUID()}`, sharedIp), false, "ninth attempt from one IP must be blocked");

process.stdout.write("PASS: durable login throttling independently limits normalized identity and source IP.\n");
