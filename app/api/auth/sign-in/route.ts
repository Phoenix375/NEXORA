import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { normalizeUsername, resolveUsernameEmail } from "@/lib/supabase/username-identity";
import { allowLoginAttempt } from "@/lib/supabase/rate-limit";

export const dynamic = "force-dynamic";

const privateHeaders = {
  "Cache-Control": "private, no-store, max-age=0",
  Pragma: "no-cache",
  Expires: "0",
};

function failure(status = 401) {
  return NextResponse.json({ error: "The username or password is incorrect." }, {
    status,
    headers: privateHeaders,
  });
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== request.nextUrl.origin) {
    if (process.env.NODE_ENV !== "production") {
      return NextResponse.json({
        error: "The username or password is incorrect.",
        debug: { origin, expectedOrigin: request.nextUrl.origin, requestUrl: request.url, host: request.headers.get("host") },
      }, { status: 403, headers: privateHeaders });
    }
    return failure(403);
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > 4096) return failure(413);

  let body: unknown;
  try {
    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > 4096) return failure(413);
    body = JSON.parse(rawBody);
  } catch {
    return failure(400);
  }

  if (
    !body ||
    typeof body !== "object" ||
    !("username" in body) ||
    !("password" in body) ||
    typeof body.username !== "string" ||
    typeof body.password !== "string" ||
    body.password.length < 1 ||
    body.password.length > 256
  ) {
    return failure(400);
  }

  const username = normalizeUsername(body.username);
  if (!username) return failure();

  try {
    const forwardedIp = request.headers.get("x-real-ip") ?? "unknown";
    if (!(await allowLoginAttempt(username, forwardedIp))) return failure(429);

    const supabase = await createClient();
    const { data: currentSession } = await supabase.auth.getUser();
    if (currentSession.user) {
      return NextResponse.json({ error: "Sign out before switching accounts." }, { status: 409, headers: privateHeaders });
    }

    const email = await resolveUsernameEmail(username);
    if (!email) return failure();

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password: body.password,
    });

    if (error) return failure();

    return NextResponse.json({ ok: true }, { headers: privateHeaders });
  } catch {
    return failure(503);
  }
}
