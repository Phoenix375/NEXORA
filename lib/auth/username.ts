import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

const USERNAME_PATTERN = /^[a-z0-9_]{3,32}$/;

export function normalizeUsername(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const username = value.trim().toLowerCase();
  return USERNAME_PATTERN.test(username) ? username : null;
}

export type UsernameIdentity =
  | { ok: true; userId: string; email: string }
  | { ok: false };

/**
 * Resolve a public username to its private Auth email.
 * Server-only: never return this result to a browser, log it, or send it to analytics.
 */
export async function resolveUsernameIdentity(username: string): Promise<UsernameIdentity> {
  try {
    const admin = createAdminClient();
    const { data: profiles, error } = await admin
      .from("profiles")
      .select("id")
      .eq("username", username)
      .limit(2);

    if (error || !profiles || profiles.length !== 1) return { ok: false };

    const userId = profiles[0].id;
    const { data, error: userError } = await admin.auth.admin.getUserById(userId);
    const user = data.user;

    if (userError || !user?.email || !user.email_confirmed_at) return { ok: false };

    return { ok: true, userId, email: user.email };
  } catch {
    return { ok: false };
  }
}
