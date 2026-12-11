import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import DashboardClient from "./dashboard-client";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;

  if (authError || typeof userId !== "string") redirect("/sign-in");

  const [profileResult, preferencesResult, coursesResult, deadlinesResult, activityResult, materialsResult, topicsResult] = await Promise.all([
    supabase.from("profiles").select("display_name, username, sound_effects_enabled").eq("id", userId).maybeSingle(),
    supabase.from("user_preferences").select("preferences").eq("user_id", userId).maybeSingle(),
    supabase.from("courses").select("id, code, title, instructor, semester").eq("user_id", userId).eq("archived", false).order("updated_at", { ascending: false }).limit(12),
    supabase.from("study_tasks").select("id, title, notes, due_at, category, courses!study_tasks_course_owner_fk(title, code)").eq("user_id", userId).is("completed_at", null).not("due_at", "is", null).gte("due_at", new Date().toISOString()).order("due_at", { ascending: true }).limit(12),
    supabase.from("assessment_attempts").select("id, title, assessment_type, status, started_at").eq("user_id", userId).order("started_at", { ascending: false }).limit(5),
    supabase.from("study_materials").select("id, title, course_id").eq("user_id", userId).order("created_at", { ascending: false }).limit(30),
    supabase.from("course_topics").select("id, name, course_id").eq("user_id", userId).order("position", { ascending: true }).limit(30),
  ]);

  const profile = {
    displayName: profileResult.data?.display_name ?? "",
    username: profileResult.data?.username ?? "",
    soundEffectsEnabled: profileResult.data?.sound_effects_enabled ?? true,
  };
  const storedPreferences = preferencesResult.data?.preferences;
  const musicEnabled = storedPreferences && typeof storedPreferences === "object" && !Array.isArray(storedPreferences)
    ? (storedPreferences as Record<string, unknown>).music_enabled === true
    : false;
  const courses = (coursesResult.data ?? []).map((course) => ({
    id: course.id,
    code: course.code,
    title: course.title,
    instructor: course.instructor,
    semester: course.semester,
  }));
  const deadlines = (deadlinesResult.data ?? []).map((task) => {
    const courseRelation = task.courses;
    const course = Array.isArray(courseRelation) ? courseRelation[0] : courseRelation;
    return {
      id: task.id,
      title: task.title,
      notes: task.notes ?? "",
      dueAt: task.due_at ?? "",
      category: task.category,
      courseTitle: course?.title ?? course?.code ?? null,
    };
  });
  const activity = (activityResult.data ?? []).map((item) => ({
    id: item.id,
    title: item.title,
    assessmentType: item.assessment_type,
    status: item.status,
    startedAt: item.started_at,
  }));
  const materials = (materialsResult.data ?? []).map((item) => ({
    id: item.id,
    title: item.title,
  }));
  const topics = (topicsResult.data ?? []).map((item) => ({
    id: item.id,
    name: item.name,
  }));

  return (
    <DashboardClient
      profile={profile}
      musicEnabled={musicEnabled}
      courses={courses}
      deadlines={deadlines}
      activity={activity}
      materials={materials}
      topics={topics}
      loadErrors={{
        courses: Boolean(coursesResult.error),
        deadlines: Boolean(deadlinesResult.error),
        activity: Boolean(activityResult.error),
        materials: Boolean(materialsResult.error),
        topics: Boolean(topicsResult.error),
      }}
    />
  );
}
