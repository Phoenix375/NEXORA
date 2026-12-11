import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const headers = {
  "Cache-Control": "private, no-store, max-age=0",
  Pragma: "no-cache",
  Expires: "0",
};

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: auth, error: authError } = await supabase.auth.getUser();
    if (authError || !auth.user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401, headers });
    }

    const userId = auth.user.id;
    const now = new Date().toISOString();
    const [profileResult, coursesResult, deadlinesResult, attemptsResult] = await Promise.all([
      supabase.from("profiles")
        .select("username, display_name, avatar_path, theme, sound_effects_enabled")
        .eq("id", userId)
        .maybeSingle(),
      supabase.from("courses")
        .select("id, code, title, color, updated_at")
        .eq("user_id", userId)
        .eq("archived", false)
        .order("updated_at", { ascending: false })
        .limit(3),
      supabase.from("study_tasks")
        .select("id, title, category, due_at, course_id")
        .eq("user_id", userId)
        .is("completed_at", null)
        .not("due_at", "is", null)
        .gte("due_at", now)
        .order("due_at", { ascending: true })
        .limit(50),
      supabase.from("assessment_attempts")
        .select("id, title, assessment_type, status, started_at, submitted_at, course_id")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(5),
    ]);

    if (profileResult.error || coursesResult.error || deadlinesResult.error || attemptsResult.error) {
      return NextResponse.json({ error: "Dashboard data is temporarily unavailable." }, { status: 503, headers });
    }

    const courseRows = coursesResult.data ?? [];
    const courseIds = [...new Set([
      ...(deadlinesResult.data ?? []).map((task) => task.course_id).filter((id): id is string => Boolean(id)),
      ...(attemptsResult.data ?? []).map((attempt) => attempt.course_id),
    ])];
    let relatedCourses: { id: string; code: string; title: string }[] = [];
    if (courseIds.length) {
      const { data, error } = await supabase.from("courses")
        .select("id, code, title")
        .eq("user_id", userId)
        .in("id", courseIds);
      if (error) return NextResponse.json({ error: "Dashboard data is temporarily unavailable." }, { status: 503, headers });
      relatedCourses = data ?? [];
    }

    const courseNames = new Map(relatedCourses.map((course) => [course.id, course]));
    return NextResponse.json({
      profile: profileResult.data ?? null,
      courses: courseRows,
      deadlines: (deadlinesResult.data ?? []).map((task) => ({
        ...task,
        course: task.course_id ? courseNames.get(task.course_id) ?? null : null,
      })),
      activity: (attemptsResult.data ?? []).map((attempt) => ({
        ...attempt,
        course: courseNames.get(attempt.course_id) ?? null,
      })),
    }, { headers });
  } catch {
    return NextResponse.json({ error: "Dashboard data is temporarily unavailable." }, { status: 503, headers });
  }
}
