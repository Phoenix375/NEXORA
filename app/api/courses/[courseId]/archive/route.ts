import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store, max-age=0", Pragma: "no-cache" };

export async function POST(request: Request, context: { params: Promise<{ courseId: string }> }) {
  const fail = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status, headers });
  if (request.headers.get("origin") !== new URL(request.url).origin) return fail(403, "This request could not be verified.");
  const { courseId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(courseId)) return fail(400, "Invalid course.");
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > 1024) return fail(413, "Request too large.");
    const body = JSON.parse(raw) as { archived?: unknown };
    if (typeof body.archived !== "boolean") return fail(400, "Invalid archive action.");
    const supabase = await createClient();
    const { data: auth, error: authError } = await supabase.auth.getUser();
    if (authError || !auth.user) return fail(401, "Please sign in.");
    const { data, error } = await supabase.from("courses").update({ archived: body.archived })
      .eq("id", courseId).eq("user_id", auth.user.id).select("id").maybeSingle();
    if (error) return fail(503, "The course could not be updated.");
    if (!data) return fail(404, "Course not found or you do not own it.");
    return NextResponse.json({ ok: true }, { headers });
  } catch {
    return fail(400, "The request could not be processed.");
  }
}
