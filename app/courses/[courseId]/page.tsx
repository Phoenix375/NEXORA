import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import CourseWorkspaceClient from "./course-workspace-client";

export const dynamic = "force-dynamic";

export default async function CourseWorkspacePage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (authError || typeof userId !== "string") redirect("/sign-in");

  const [courseResult, topicsResult, materialsResult, attemptsResult, membershipResult] = await Promise.all([
    supabase.from("courses").select("id, code, title, description, instructor, institution, academic_year, semester, color, user_id").eq("id", courseId).maybeSingle(),
    supabase.from("course_topics").select("id, name, description, position").eq("course_id", courseId).order("position", { ascending: true }),
    supabase.from("study_materials").select("id, title, description, mime_type, processing_status, created_at").eq("course_id", courseId).order("created_at", { ascending: false }).limit(100),
    supabase.from("assessment_attempts").select("id, title, assessment_type, status, started_at, submitted_at").eq("course_id", courseId).eq("user_id", userId).order("started_at", { ascending: false }).limit(50),
    supabase.from("course_memberships").select("role").eq("course_id", courseId).eq("member_user_id", userId).maybeSingle(),
  ]);

  if (courseResult.error || !courseResult.data || membershipResult.error || !membershipResult.data) notFound();
  const course = courseResult.data;
  const activity = attemptsResult.data ?? [];
  return (
    <main className="courses-page">
      <header className="courses-topbar"><Link href="/courses" className="courses-brand"><span className="brand-mark">N</span><span>NEXORA</span></Link><Link href="/courses" className="courses-back">← My Courses</Link></header>
      <CourseWorkspaceClient
        course={{ id: course.id, code: course.code, title: course.title, description: course.description, instructor: course.instructor, institution: course.institution, academicYear: course.academic_year, semester: course.semester, isOwner: membershipResult.data.role === "owner" }}
        topics={topicsResult.data ?? []}
        materials={materialsResult.data ?? []}
        assessments={activity}
        errors={{ topics: Boolean(topicsResult.error), materials: Boolean(materialsResult.error), assessments: Boolean(attemptsResult.error) }}
      />
    </main>
  );
}
