import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store, max-age=0", Pragma: "no-cache" };

function json(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, { status, headers });
}

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return json({ ok: false }, 403);
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > 8192) return json({ ok: false, error: "Course details are too large." }, 413);
    const body = JSON.parse(raw) as Record<string, unknown>;
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const instructor = typeof body.instructor === "string" ? body.instructor.trim() : "";
    const institution = typeof body.institution === "string" ? body.institution.trim() : "";
    const academicYear = typeof body.academicYear === "string" ? body.academicYear.trim() : "";
    const semester = typeof body.semester === "string" ? body.semester.trim() : "";
    const color = typeof body.color === "string" && ["slate", "indigo", "blue", "violet", "teal", "rose"].includes(body.color) ? body.color : "indigo";

    if (title.length < 2 || title.length > 120 || !/^[A-Z0-9][A-Z0-9 ._-]{1,19}$/.test(code)
      || description.length > 1200 || instructor.length > 100 || institution.length > 120
      || academicYear.length > 24 || semester.length > 40) {
      return json({ ok: false, error: "Check the course title, course code, and optional details." }, 400);
    }

    const supabase = await createClient();
    const { data: auth, error: authError } = await supabase.auth.getUser();
    if (authError || !auth.user) return json({ ok: false }, 401);

    const { data, error } = await supabase.from("courses").insert({
      user_id: auth.user.id, title, code, description,
      instructor: instructor || null, institution: institution || null,
      academic_year: academicYear || null, semester: semester || null, color,
    }).select("id, code, title, description, instructor, institution, academic_year, semester, join_code, archived, created_at, updated_at").single();

    if (error) {
      if (error.code === "23505") return json({ ok: false, error: "You already have a course with that course code." }, 409);
      return json({ ok: false, error: "The course could not be created. Please try again." }, 503);
    }
    return json({ ok: true, course: data }, 201);
  } catch {
    return json({ ok: false, error: "The request could not be processed." }, 400);
  }
}
