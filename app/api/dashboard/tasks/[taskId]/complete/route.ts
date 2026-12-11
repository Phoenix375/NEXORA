import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store, max-age=0", Pragma: "no-cache", Expires: "0" };

export async function POST(request: NextRequest, context: { params: Promise<{ taskId: string }> }) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== request.nextUrl.origin) {
    return NextResponse.json({ ok: false }, { status: 403, headers });
  }

  const { taskId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(taskId)) {
    return NextResponse.json({ ok: false }, { status: 404, headers });
  }

  try {
    const supabase = await createClient();
    const { data: auth, error: authError } = await supabase.auth.getClaims();
    const userId = auth?.claims?.sub;
    if (authError || typeof userId !== "string") {
      return NextResponse.json({ ok: false }, { status: 401, headers });
    }

    const { data, error } = await supabase
      .from("study_tasks")
      .update({ completed_at: new Date().toISOString() })
      .eq("id", taskId)
      .eq("user_id", userId)
      .is("completed_at", null)
      .select("id")
      .maybeSingle();

    if (error || !data) return NextResponse.json({ ok: false }, { status: 404, headers });
    return NextResponse.json({ ok: true }, { headers });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500, headers });
  }
}
