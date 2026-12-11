"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function JoinCourseClient({ initialInvite }: { initialInvite: string }) {
  const [status, setStatus] = useState("Joining your course…");
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    async function join() {
      if (!initialInvite || initialInvite.length > 128) {
        if (active) { setStatus("This invitation link is invalid."); setError(true); }
        return;
      }
      try {
        const response = await fetch("/api/courses/join", {
          method: "POST", credentials: "same-origin", cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ inviteToken: initialInvite }),
        });
        const result = await response.json();
        if (!response.ok || !result.ok) throw new Error("Invitation unavailable");
        if (active) window.location.replace("/courses/" + result.courseId);
      } catch {
        if (active) { setStatus("This invitation is invalid, expired, revoked, or has reached its use limit."); setError(true); }
      }
    }
    void join();
    return () => { active = false; };
  }, [initialInvite]);

  return <main className="course-invite-page"><section className="course-invite-card"><span className="brand-mark">N</span><h1>{error ? "Invitation unavailable" : "Joining your course"}</h1><p>{status}</p>{error && <Link className="course-button primary" href="/courses">Back to My Courses</Link>}</section></main>;
}
