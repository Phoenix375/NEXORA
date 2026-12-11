import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { allowLoginAttempt } from "@/lib/supabase/rate-limit";
import { normalizeUsername } from "@/lib/supabase/username-identity";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store, max-age=0", Pragma: "no-cache", Expires: "0" };

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const generic = { ok: true, message: "If an account matches that username, recovery instructions will be sent to its verified email." };
  if (!origin || origin !== new URL(request.url).origin) return NextResponse.json({ ok: false }, { status: 403, headers });

  try {
    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > 4096) return NextResponse.json(generic, { headers });
    const body = JSON.parse(rawBody);
    const username = normalizeUsername(body?.username);
    if (username) {
      const ipAddress = request.headers.get("x-real-ip") ?? "unknown";
      if (!(await allowLoginAttempt(username, ipAddress))) return NextResponse.json(generic, { headers });
      const admin = createAdminClient();
      const { data: profile } = await admin.from("profiles").select("id").eq("username", username).maybeSingle();
      if (profile?.id) {
        const { data } = await admin.auth.admin.getUserById(profile.id);
        const email = data.user?.email;
        if (email && data.user?.email_confirmed_at) {
          const supabase = await createClient();
          await supabase.auth.resetPasswordForEmail(email, { redirectTo: new URL("/auth/callback?next=/reset-password", origin).toString() });
        }
      }
    }
  } catch {
    // Unknown usernames and malformed requests receive the same public response.
  }
  return NextResponse.json(generic, { headers });
}
