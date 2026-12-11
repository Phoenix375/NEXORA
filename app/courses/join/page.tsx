import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import JoinCourseClient from "../join-course-client";

export const dynamic = "force-dynamic";

export default async function JoinCoursePage({ searchParams }: { searchParams: Promise<{ invite?: string }> }) {
  const { invite } = await searchParams;
  const supabase = await createClient();
  const { data: auth, error } = await supabase.auth.getClaims();
  if (error || typeof auth?.claims?.sub !== "string") {
    const nextPath = invite && invite.length <= 128
      ? "/courses/join?invite=" + encodeURIComponent(invite)
      : "/courses/join";
    redirect("/sign-in?" + new URLSearchParams({ next: nextPath }).toString());
  }
  return <JoinCourseClient initialInvite={typeof invite === "string" ? invite : ""} />;
}
