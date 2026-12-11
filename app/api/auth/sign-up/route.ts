import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { normalizeUsername } from "@/lib/supabase/username-identity";
import { allowLoginAttempt } from "@/lib/supabase/rate-limit";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store, max-age=0", Pragma: "no-cache", Expires: "0" };

function accepted() {
  return NextResponse.json({ ok: true, message: "If the details can be registered, a verification email will be sent." }, { status: 202, headers });
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) return NextResponse.json({ ok: false }, { status: 403, headers });
  if (Number(request.headers.get("content-length") ?? "0") > 8192) return NextResponse.json({ ok: false }, { status: 400, headers });

  let body: unknown;
  try {
    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > 8192) return accepted();
    body = JSON.parse(rawBody);
  } catch { return accepted(); }
  if (!body || typeof body !== "object") return accepted();
  const input = body as Record<string, unknown>;
  const username = normalizeUsername(input.username);
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = input.password;
  const displayName = typeof input.displayName === "string" ? input.displayName.trim().slice(0, 80) : "";

  if (!username || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      typeof password !== "string" || password.length < 12 || password.length > 256 || !displayName) return accepted();

  try {
    const ipAddress = request.headers.get("x-real-ip") ?? "unknown";
    if (!(await allowLoginAttempt(username, ipAddress))) return accepted();
    const supabase = await createClient();
    const { data: currentSession } = await supabase.auth.getUser();
    if (currentSession.user) {
      return NextResponse.json({ ok: false, message: "Sign out before creating another account." }, { status: 409, headers });
    }

    const admin = createAdminClient();
    const { data: existing } = await admin.from("profiles").select("id").eq("username", username).limit(1);
    if (existing?.length) return accepted();

    const { data, error } = await supabase.auth.signUp({
      email, password,
      options: { data: { display_name: displayName }, emailRedirectTo: new URL("/auth/callback?next=/", origin).toString() },
    });
    if (error || !data.user?.id || (data.user.identities?.length ?? 0) === 0) return accepted();

    const { error: profileError } = await admin.from("profiles").update({ username }).eq("id", data.user.id);
    if (profileError) await admin.auth.admin.deleteUser(data.user.id);
    return accepted();
  } catch {
    return accepted();
  }
}
