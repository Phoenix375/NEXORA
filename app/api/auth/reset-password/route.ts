import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store, max-age=0", Pragma: "no-cache", Expires: "0" };

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) return NextResponse.json({ ok: false }, { status: 403, headers });
  try {
    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > 4096) return NextResponse.json({ ok: false }, { status: 400, headers });
    const body = JSON.parse(rawBody);
    if (typeof body?.password !== "string" || body.password.length < 12 || body.password.length > 256) {
      return NextResponse.json({ ok: false, error: "Use a password with at least 12 characters." }, { status: 400, headers });
    }
    const supabase = await createClient();
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) return NextResponse.json({ ok: false }, { status: 401, headers });
    const { error } = await supabase.auth.updateUser({ password: body.password });
    if (error) return NextResponse.json({ ok: false, error: "Password could not be updated. Request a new recovery link." }, { status: 400, headers });
    const { error: signOutError } = await supabase.auth.signOut({ scope: "local" });
    return NextResponse.json({ ok: true, signedOut: !signOutError }, { headers });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400, headers });
  }
}
