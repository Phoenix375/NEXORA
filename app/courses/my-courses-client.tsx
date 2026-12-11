"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

type Course = {
  id: string; code: string; title: string; description: string; instructor: string | null;
  institution: string | null; academicYear: string | null; semester: string | null;
  color: string; joinCode: string | null; role: string; updatedAt: string;
};

export default function MyCoursesClient({ displayName, courses, loadError }: {
  displayName: string; courses: Course[]; loadError: boolean;
}) {
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [modal, setModal] = useState<"create" | "join" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [invite, setInvite] = useState("");
  const [form, setForm] = useState({ title: "", code: "", instructor: "", institution: "", academicYear: "", semester: "", description: "" });

  const filtered = useMemo(() => courses.filter(course =>
    [course.title, course.code, course.instructor ?? "", course.institution ?? ""].join(" ").toLowerCase().includes(query.trim().toLowerCase())
  ), [courses, query]);

  async function createCourse(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/courses", { method: "POST", credentials: "same-origin", cache: "no-store", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const result = await response.json();
      if (!response.ok || !result.ok) { setError(result.error ?? "Course creation failed."); return; }
      window.location.assign("/courses/" + result.course.id);
    } catch { setError("We couldn't create that course. Check your connection and try again."); }
    finally { setBusy(false); }
  }

  async function joinCourse(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return;
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/courses/join", { method: "POST", credentials: "same-origin", cache: "no-store", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: invite }) });
      const result = await response.json();
      if (!response.ok || !result.ok) { setError(result.error ?? "We couldn't join that course."); return; }
      window.location.assign("/courses/" + result.courseId);
    } catch { setError("We couldn't join that course. Check your connection and try again."); }
    finally { setBusy(false); }
  }

  async function createInvitation(courseId: string) {
    setError(""); setNotice("");
    try {
      const response = await fetch("/api/courses/" + courseId + "/invitations", { method: "POST", credentials: "same-origin", cache: "no-store" });
      const result = await response.json();
      if (!response.ok || !result.ok) { setError(result.error ?? "Invitation could not be created."); return; }
      await navigator.clipboard.writeText(result.inviteUrl);
      setNotice("Invitation link copied. It expires in 7 days and can be used up to 25 times.");
    } catch { setError("The invitation link could not be copied. Please try again."); }
  }

  return (
    <section className="courses-content">
      <div className="courses-welcome">
        <div><span className="courses-eyebrow">YOUR LEARNING SPACE</span><h1>My Courses</h1><p>Welcome back, {displayName}. Keep your learning organised.</p></div>
        <div className="courses-actions"><button className="course-button secondary" onClick={() => { setModal("join"); setError(""); }}>Join a course</button><button className="course-button primary" onClick={() => { setModal("create"); setError(""); }}>＋ Create course</button></div>
      </div>

      <div className="courses-toolbar">
        <label className="courses-search"><span aria-hidden="true">⌕</span><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search your courses..." aria-label="Search your courses"/></label>
        <div className="courses-view-toggle" aria-label="Course display">
          <button className={view === "grid" ? "selected" : ""} aria-pressed={view === "grid"} onClick={() => setView("grid")}>▦ Grid</button>
          <button className={view === "list" ? "selected" : ""} aria-pressed={view === "list"} onClick={() => setView("list")}>☷ List</button>
        </div>
      </div>

      {loadError ? <div className="courses-empty"><strong>Courses couldn't load</strong><p>Your courses are safe. Refresh to try again.</p><button className="course-button secondary" onClick={() => window.location.reload()}>Try again</button></div> :
        filtered.length ? <div className={view === "grid" ? "course-card-grid" : "course-card-list"}>
          {filtered.map(course => <article className={"course-card accent-" + (["slate","indigo","blue","violet","teal","rose"].includes(course.color) ? course.color : "indigo")} key={course.id}>
            <Link href={"/courses/" + course.id} className="course-card-main">
              <div className="course-card-top"><span className="course-code">{course.code}</span><span className="course-role">{course.role === "owner" ? "Owner" : "Joined"}</span></div>
              <h2>{course.title}</h2>
              <p className="course-card-description">{course.description || "Your course workspace is ready."}</p>
              <div className="course-card-meta">{course.instructor && <span>{course.instructor}</span>}{course.institution && <span>{course.institution}</span>}{course.semester && <span>{course.semester}</span>}</div>
              <span className="course-open-link">Open course <span aria-hidden="true">→</span></span>
            </Link>
            {course.role === "owner" && <div className="course-card-footer"><span>Join code: <strong>{course.joinCode ?? "—"}</strong></span><button onClick={() => createInvitation(course.id)}>Copy invite link</button></div>}
          </article>)}
        </div> : <div className="courses-empty">
          <div className="courses-empty-icon">▤</div>
          <strong>{query.trim() ? "No matching courses" : "Your course space is ready"}</strong>
          <p>{query.trim() ? "Try another course title, code, instructor or institution." : "Create your first course or join one using a course code or invitation link."}</p>
          {!query.trim() && <div className="courses-empty-actions"><button className="course-button secondary" onClick={() => setModal("join")}>Join a course</button><button className="course-button primary" onClick={() => setModal("create")}>Create course</button></div>}
        </div>}

      {(error || notice) && <div className={error ? "courses-alert error" : "courses-alert"} role="status">{error || notice}<button onClick={() => { setError(""); setNotice(""); }} aria-label="Dismiss">×</button></div>}

      {modal && <div className="course-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setModal(null); }}>
        <section className="course-modal" role="dialog" aria-modal="true" aria-labelledby="course-modal-title">
          <div className="course-modal-head"><div><span className="courses-eyebrow">{modal === "create" ? "NEW WORKSPACE" : "JOIN A WORKSPACE"}</span><h2 id="course-modal-title">{modal === "create" ? "Create a course" : "Join a course"}</h2></div><button className="course-modal-close" onClick={() => setModal(null)} aria-label="Close">×</button></div>
          {modal === "create" ? <form onSubmit={createCourse} className="course-form">
            <label>Course title<input required minLength={2} maxLength={120} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Introduction to Economics"/></label>
            <label>Course code<input required minLength={2} maxLength={20} value={form.code} onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="e.g. ECO 101"/></label>
            <div className="course-form-two"><label>Instructor (optional)<input maxLength={100} value={form.instructor} onChange={e => setForm({ ...form, instructor: e.target.value })} placeholder="Instructor name"/></label><label>Institution (optional)<input maxLength={120} value={form.institution} onChange={e => setForm({ ...form, institution: e.target.value })} placeholder="University"/></label></div>
            <div className="course-form-two"><label>Academic year<input maxLength={24} value={form.academicYear} onChange={e => setForm({ ...form, academicYear: e.target.value })} placeholder="e.g. 2026/2027"/></label><label>Semester<input maxLength={40} value={form.semester} onChange={e => setForm({ ...form, semester: e.target.value })} placeholder="e.g. First Semester"/></label></div>
            <label>Description (optional)<textarea maxLength={1200} rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="A short description of this course"/></label>
            {error && <p className="course-form-error" role="alert">{error}</p>}
            <button className="course-button primary full" disabled={busy}>{busy ? "Creating…" : "Create course"}</button>
          </form> : <form onSubmit={joinCourse} className="course-form">
            <p className="course-modal-description">Enter the 8-character join code shared by the course owner. You can also open a full invitation link to join directly.</p>
            <label>Course join code<input required minLength={8} maxLength={8} autoCapitalize="characters" value={invite} onChange={e => setInvite(e.target.value.toUpperCase())} placeholder="e.g. 8F2A91BC"/></label>
            {error && <p className="course-form-error" role="alert">{error}</p>}
            <button className="course-button primary full" disabled={busy || invite.trim().length !== 8}>{busy ? "Joining…" : "Join course"}</button>
          </form>}
        </section>
      </div>}
    </section>
  );
}
