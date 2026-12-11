import { randomBytes, createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store, max-age=0", Pragma: "no-cache" };

export async function POST(request: Request, context: { params: Promise<{ courseId: string }> }) {
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return NextResponse.json({ ok: false }, { status: 403, headers });
  }
  const { courseId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(courseId)) return NextResponse.json({ ok: false }, { status: 400, headers });

  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) return NextResponse.json({ ok: false }, { status: 401, headers });

  const { data: course, error: courseError } = await supabase.from("courses")
    .select("id").eq("id", courseId).eq("user_id", auth.user.id).maybeSingle();
  if (courseError || !course) return NextResponse.json({ ok: false, error: "Only the course owner can create invitations." }, { status: 404, headers });

  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const { error } = await supabase.from("course_invitations").insert({
    course_id: courseId, created_by: auth.user.id, token_hash: tokenHash, expires_at: expiresAt, max_uses: 25,
  });
  if (error) return NextResponse.json({ ok: false, error: "An invitation link could not be created." }, { status: 503, headers });

  const inviteUrl = new URL("/courses/join", request.url);
  inviteUrl.searchParams.set("invite", token);
  return NextResponse.json({ ok: true, inviteUrl: inviteUrl.toString(), expiresAt, maxUses: 25 }, { headers });
}
