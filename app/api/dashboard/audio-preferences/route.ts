import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store, max-age=0", Pragma: "no-cache", Expires: "0" };

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) {
    return NextResponse.json({ ok: false }, { status: 403, headers });
  }

  try {
    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > 2048) {
      return NextResponse.json({ ok: false }, { status: 400, headers });
    }
    const body = JSON.parse(rawBody) as Record<string, unknown>;
    const hasMusic = typeof body.musicEnabled === "boolean";
    const hasSoundEffects = typeof body.soundEffectsEnabled === "boolean";
    if (!hasMusic && !hasSoundEffects) {
      return NextResponse.json({ ok: false }, { status: 400, headers });
    }

    const supabase = await createClient();
    const { data: auth, error: authError } = await supabase.auth.getUser();
    if (authError || !auth.user) return NextResponse.json({ ok: false }, { status: 401, headers });

    if (hasSoundEffects) {
      const { error } = await supabase.from("profiles")
        .update({ sound_effects_enabled: body.soundEffectsEnabled })
        .eq("id", auth.user.id);
      if (error) return NextResponse.json({ ok: false }, { status: 503, headers });
    }

    if (hasMusic) {
      const { data: existing, error: readError } = await supabase.from("user_preferences")
        .select("preferences")
        .eq("user_id", auth.user.id)
        .maybeSingle();
      if (readError) return NextResponse.json({ ok: false }, { status: 503, headers });

      const stored = existing?.preferences;
      const preferences = stored && typeof stored === "object" && !Array.isArray(stored)
        ? stored as Record<string, unknown>
        : {};
      const { error } = await supabase.from("user_preferences")
        .update({
          preferences: { ...preferences, music_enabled: body.musicEnabled },
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", auth.user.id);
      if (error) return NextResponse.json({ ok: false }, { status: 503, headers });
    }

    return NextResponse.json({
      ok: true,
      ...(hasMusic ? { musicEnabled: body.musicEnabled } : {}),
      ...(hasSoundEffects ? { soundEffectsEnabled: body.soundEffectsEnabled } : {}),
    }, { headers });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400, headers });
  }
}
