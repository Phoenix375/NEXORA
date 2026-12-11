import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store, max-age=0", Pragma: "no-cache" };

export async function POST(request: Request) {
  const fail = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status, headers });
  if (request.headers.get("origin") !== new URL(request.url).origin) return fail(403, "This request could not be verified.");

  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > 4096) return fail(413, "The join request is too large.");
    const body = JSON.parse(raw) as Record<string, unknown>;
    const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
    const token = typeof body.inviteToken === "string" ? body.inviteToken.trim() : "";
    if ((!code && !token) || (code && token) || code.length > 8 || token.length > 128) {
      return fail(400, "Enter a valid course code or invitation link.");
    }

    const supabase = await createClient();
    const { data: auth, error: authError } = await supabase.auth.getUser();
    if (authError || !auth.user) return fail(401, "Please sign in to join a course.");

    const rpc = code
      ? await supabase.rpc("join_course_by_code", { p_join_code: code })
      : await supabase.rpc("join_course_by_invite", { p_token_hash: createHash("sha256").update(token).digest("hex") });

    if (rpc.error || typeof rpc.data !== "string") {
      return fail(400, "That course code or invitation is invalid, expired, or no longer available.");
    }
    return NextResponse.json({ ok: true, courseId: rpc.data }, { headers });
  } catch {
    return fail(400, "The join request could not be processed.");
  }
}
