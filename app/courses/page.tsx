import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import MyCoursesClient from "./my-courses-client";

export const dynamic = "force-dynamic";

export default async function MyCoursesPage() {
  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (authError || typeof userId !== "string") redirect("/sign-in");

  const [profileResult, coursesResult, membershipsResult] = await Promise.all([
    supabase.from("profiles").select("display_name, username").eq("id", userId).maybeSingle(),
    supabase.from("courses")
      .select("id, code, title, description, instructor, institution, academic_year, semester, color, join_code, archived, updated_at, user_id")
      .order("updated_at", { ascending: false }).limit(100),
    supabase.from("course_memberships").select("course_id, role").eq("member_user_id", userId),
  ]);

  const roles = new Map((membershipsResult.data ?? []).map(item => [item.course_id, item.role]));
  const courses = (coursesResult.data ?? []).map(course => ({
    id: course.id, code: course.code, title: course.title, description: course.description,
    instructor: course.instructor, institution: course.institution, academicYear: course.academic_year,
    semester: course.semester, color: course.color, joinCode: course.user_id === userId ? course.join_code : null,
    role: roles.get(course.id) ?? (course.user_id === userId ? "owner" : "student"),
    updatedAt: course.updated_at, archived: course.archived,
  }));

  return (
    <main className="courses-page">
      <header className="courses-topbar">
        <Link href="/" className="courses-brand"><span className="brand-mark">N</span><span>NEXORA</span></Link>
        <Link href="/" className="courses-back">← Dashboard</Link>
      </header>
      <MyCoursesClient
        displayName={profileResult.data?.display_name || profileResult.data?.username || "Student"}
        courses={courses}
        loadError={Boolean(coursesResult.error || membershipsResult.error)}
      />
    </main>
  );
}
