import "server-only";

import { createHmac } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

function fingerprint(value: string): string {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) throw new Error("Supabase server configuration is missing.");
  return createHmac("sha256", secret).update(value).digest("hex");
}

export async function allowLoginAttempt(username: string, ipAddress: string): Promise<boolean> {
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("consume_auth_login_rate_limit", {
    p_identity_hash: fingerprint(`username:${username}`),
    p_ip_hash: fingerprint(`ip:${ipAddress}`),
  });

  if (error || typeof data !== "boolean") {
    // Fail closed: authentication is unavailable if durable abuse controls fail.
    return false;
  }
  return data;
}
