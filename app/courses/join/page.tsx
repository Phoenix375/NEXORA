import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import JoinCourseClient from "../join-course-client";

export const dynamic = "force-dynamic";

export default async function JoinCoursePage({ searchParams }: { searchParams: Promise<{ invite?: string }> }) {
  const supabase = await createClient();
  const { data: auth, error } = await supabase.auth.getClaims();
  if (error || typeof auth?.claims?.sub !== "string") {
    const params = new URLSearchParams({ next: "/courses/join" });
    redirect("/sign-in?" + params.toString());
  }
  const { invite } = await searchParams;
  return <JoinCourseClient initialInvite={typeof invite === "string" ? invite : ""} />;
}
