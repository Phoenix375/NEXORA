import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

const USERNAME_PATTERN = /^[a-z0-9_]{3,32}$/;

export function normalizeUsername(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim().toLowerCase();
  return USERNAME_PATTERN.test(normalized) ? normalized : null;
}

/**
 * Resolve a public username to a private Auth email.
 * This module is server-only and callers must never serialize the email.
 */
export async function resolveUsernameEmail(username: string): Promise<string | null> {
  const normalized = normalizeUsername(username);
  if (!normalized) return null;

  const admin = createAdminClient();
  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .select("id")
    .eq("username", normalized)
    .maybeSingle();

  if (profileError || !profile?.id) return null;

  const { data, error } = await admin.auth.admin.getUserById(profile.id);
  if (error || !data.user?.email || !data.user.email_confirmed_at) return null;

  return data.user.email;
}
