"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type Course = {
  id: string; code: string; title: string; description: string; instructor: string | null;
  institution: string | null; academicYear: string | null; semester: string | null;
  color: string; joinCode: string | null; role: string; updatedAt: string; archived: boolean;
};

export default function MyCoursesClient({ displayName, courses: initialCourses, loadError }: {
  displayName: string; courses: Course[]; loadError: boolean;
}) {
  const [courses, setCourses] = useState(initialCourses);
  const [query, setQuery] = useState("");
  const [themeMode, setThemeMode] = useState<"light" | "dark" | "auto">("auto");
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const saved = window.localStorage.getItem("nexora-theme");
    if (saved === "light" || saved === "dark" || saved === "auto") setThemeMode(saved);
  }, []);
  useEffect(() => {
    window.localStorage.setItem("nexora-theme", themeMode);
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => { const value = themeMode === "dark" || (themeMode === "auto" && media.matches); setDark(value); document.querySelector(".courses-page")?.classList.toggle("dark", value); };
    apply();
    if (themeMode === "auto") { media.addEventListener("change", apply); return () => media.removeEventListener("change", apply); }
  }, [themeMode]);
  const [view, setView] = useState<"grid" | "list">("grid");
  const [scope, setScope] = useState<"active" | "archived">("active");
  const [modal, setModal] = useState<"create" | "join" | "invite" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [inviteLink, setInviteLink] = useState("");
  const [inviteUrl, setInviteUrl] = useState("");
  const [joinValue, setJoinValue] = useState("");
  const [form, setForm] = useState({ title: "", code: "", instructor: "", institution: "", academicYear: "", semester: "", description: "", color: "indigo" });

  const filtered = useMemo(() => courses.filter(course =>
    course.archived === (scope === "archived") &&
    [course.title, course.code, course.instructor ?? "", course.institution ?? ""].join(" ").toLowerCase().includes(query.trim().toLowerCase())
  ), [courses, query, scope]);

  async function createCourse(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/courses", { method: "POST", credentials: "same-origin", cache: "no-store", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error ?? "Course creation failed.");
      window.location.assign("/courses/" + result.course.id);
    } catch (e) { setError(e instanceof Error ? e.message : "We could not create that course."); }
    finally { setBusy(false); }
  }

  async function joinCourse(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return;
    setBusy(true); setError("");
    const value = joinValue.trim();
    const token = value.match(/[?&]invite=([A-Za-z0-9_-]{20,})/)?.[1];
    try {
      const response = await fetch("/api/courses/join", { method: "POST", credentials: "same-origin", cache: "no-store", headers: { "Content-Type": "application/json" }, body: JSON.stringify(token ? { inviteToken: token } : { code: value.toUpperCase() }) });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error ?? "We could not join that course.");
      window.location.assign("/courses/" + result.courseId);
    } catch (e) { setError(e instanceof Error ? e.message : "We could not join that course."); }
    finally { setBusy(false); }
  }

  async function createInvitation(courseId: string) {
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/courses/" + courseId + "/invitations", { method: "POST", credentials: "same-origin", cache: "no-store" });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error ?? "Invitation could not be created.");
      setInviteUrl(result.inviteUrl); setModal("invite");
    } catch (e) { setError(e instanceof Error ? e.message : "Invitation could not be created."); }
    finally { setBusy(false); }
  }

  async function archiveCourse(course: Course) {
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/courses/" + course.id + "/archive", { method: "POST", credentials: "same-origin", cache: "no-store", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ archived: !course.archived }) });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error ?? "Course update failed.");
      setCourses(current => current.map(item => item.id === course.id ? { ...item, archived: !course.archived } : item));
      setNotice(course.archived ? "Course restored to your active courses." : "Course moved to your archive.");
    } catch (e) { setError(e instanceof Error ? e.message : "Course update failed."); }
    finally { setBusy(false); }
  }

  async function copy(value: string) {
    try { await navigator.clipboard.writeText(value); setNotice("Copied to clipboard."); }
    catch { setNotice("Clipboard access is unavailable. Select and copy the text manually."); }
  }

  const activeCount = courses.filter(c => !c.archived).length;
  const archivedCount = courses.filter(c => c.archived).length;

  return (
    <section className="courses-content">
      <div className="courses-welcome">
        <div><span className="courses-eyebrow">YOUR LEARNING SPACE</span><h1>My Courses</h1><p>Welcome back, {displayName}. Keep your learning organised.</p></div>
        <div className="courses-actions"><button className="course-theme-button" onClick={() => setThemeMode(value => value === "light" ? "dark" : value === "dark" ? "auto" : "light")} aria-label={"Change theme, current " + themeMode}>{dark ? "☾" : "☼"} <span>{themeMode === "auto" ? "Auto" : themeMode === "dark" ? "Dark" : "Light"}</span></button><button className="course-button secondary" onClick={() => { setModal("join"); setError(""); }}>Join a course</button><button className="course-button primary" onClick={() => { setModal("create"); setError(""); }}>＋ Create course</button></div>
      </div>
      <div className="courses-toolbar">
        <label className="courses-search"><span aria-hidden="true">⌕</span><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search by course, code, instructor..." aria-label="Search your courses"/></label>
        <div className="courses-toolbar-actions">
          <div className="courses-scope" aria-label="Course collection"><button className={scope === "active" ? "selected" : ""} onClick={() => setScope("active")}>Active <span>{activeCount}</span></button><button className={scope === "archived" ? "selected" : ""} onClick={() => setScope("archived")}>Archived <span>{archivedCount}</span></button></div>
          <div className="courses-view-toggle" aria-label="Course display"><button className={view === "grid" ? "selected" : ""} aria-pressed={view === "grid"} onClick={() => setView("grid")} aria-label="Grid view">▦</button><button className={view === "list" ? "selected" : ""} aria-pressed={view === "list"} onClick={() => setView("list")} aria-label="List view">☷</button></div>
        </div>
      </div>
      {(error || notice) && <div className={error ? "courses-alert error" : "courses-alert"} role={error ? "alert" : "status"}>{error || notice}<button onClick={() => { setError(""); setNotice(""); }} aria-label="Dismiss">×</button></div>}
      {loadError ? <div className="courses-empty"><strong>Courses couldn&apos;t load</strong><p>Your courses are safe. Refresh to try again.</p><button className="course-button secondary" onClick={() => window.location.reload()}>Try again</button></div> :
        filtered.length ? <div className={view === "grid" ? "course-card-grid" : "course-card-list"}>
          {filtered.map(course => <article className={"course-card accent-" + (["slate","indigo","blue","violet","teal","rose"].includes(course.color) ? course.color : "indigo")} key={course.id}>
            <Link href={"/courses/" + course.id} className="course-card-main">
              <div className="course-card-top"><span className="course-code">{course.code}</span><span className="course-role">{course.role === "owner" ? "Owner" : "Joined"}</span></div>
              <h2>{course.title}</h2><p className="course-card-description">{course.description || "Your course workspace is ready."}</p>
              <div className="course-card-meta">{course.instructor && <span>{course.instructor}</span>}{course.institution && <span>{course.institution}</span>}{(course.academicYear || course.semester) && <span>{[course.academicYear, course.semester].filter(Boolean).join(" · ")}</span>}</div>
              <span className="course-open-link">Open course <span aria-hidden="true">→</span></span>
            </Link>
            {course.role === "owner" && <div className="course-card-footer"><span>Join code <strong>{course.joinCode ?? "—"}</strong></span><div><button onClick={() => course.joinCode && copy(course.joinCode)} disabled={!course.joinCode}>Copy code</button><button onClick={() => createInvitation(course.id)} disabled={busy}>Invite</button><button onClick={() => archiveCourse(course)} disabled={busy}>{course.archived ? "Restore" : "Archive"}</button></div></div>}
          </article>)}
        </div> : <div className="courses-empty"><div className="courses-empty-icon">▤</div><strong>{query.trim() ? "No matching courses" : scope === "archived" ? "No archived courses" : "Your course space is ready"}</strong><p>{query.trim() ? "Try another course title, code, instructor or institution." : scope === "archived" ? "Courses you archive will appear here." : "Create your first course or join one using a course code or invitation link."}</p>{!query.trim() && scope === "active" && <div className="courses-empty-actions"><button className="course-button secondary" onClick={() => setModal("join")}>Join a course</button><button className="course-button primary" onClick={() => setModal("create")}>Create course</button></div>}</div>}

      {modal && <div className="course-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !busy) setModal(null); }}>
        <section className="course-modal" role="dialog" aria-modal="true" aria-labelledby="course-modal-title">
          <div className="course-modal-head"><div><span className="courses-eyebrow">{modal === "create" ? "NEW WORKSPACE" : modal === "join" ? "JOIN A WORKSPACE" : "COURSE INVITATION"}</span><h2 id="course-modal-title">{modal === "create" ? "Create a course" : modal === "join" ? "Join a course" : "Share this invitation"}</h2></div><button className="course-modal-close" onClick={() => setModal(null)} aria-label="Close">×</button></div>
          {modal === "create" ? <form onSubmit={createCourse} className="course-form">
            <label>Course title *<input required minLength={2} maxLength={120} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Introduction to Economics"/></label>
            <label>Course code *<input required minLength={2} maxLength={20} value={form.code} onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="e.g. ECO 101"/></label>
            <div className="course-form-two"><label>Instructor<input maxLength={100} value={form.instructor} onChange={e => setForm({ ...form, instructor: e.target.value })} placeholder="Instructor name"/></label><label>Institution<input maxLength={120} value={form.institution} onChange={e => setForm({ ...form, institution: e.target.value })} placeholder="University"/></label></div>
            <div className="course-form-two"><label>Academic year<input maxLength={24} value={form.academicYear} onChange={e => setForm({ ...form, academicYear: e.target.value })} placeholder="e.g. 2026/2027"/></label><label>Semester<input maxLength={40} value={form.semester} onChange={e => setForm({ ...form, semester: e.target.value })} placeholder="e.g. First Semester"/></label></div>
            <label>Description<textarea maxLength={1200} rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="A short description of this course"/></label>
            <label>Course accent<select value={form.color} onChange={e => setForm({ ...form, color: e.target.value })}><option value="indigo">Electric Indigo</option><option value="blue">Blue</option><option value="violet">Violet</option><option value="teal">Teal</option><option value="rose">Rose</option><option value="slate">Slate</option></select></label>
            {error && <p className="course-form-error" role="alert">{error}</p>}<button className="course-button primary full" disabled={busy}>{busy ? "Creating…" : "Create course"}</button>
          </form> : modal === "join" ? <form onSubmit={joinCourse} className="course-form"><p className="course-modal-description">Enter the 8-character join code or paste an invitation link from the course owner.</p><label>Course code or invitation link<input required value={joinValue} onChange={e => setJoinValue(e.target.value)} placeholder="8-character code or invitation URL" autoComplete="off"/></label>{error && <p className="course-form-error" role="alert">{error}</p>}<button className="course-button primary full" disabled={busy}>{busy ? "Joining…" : "Join course"}</button></form> : <div className="course-form"><p className="course-modal-description">This invitation expires in 7 days and can be used by up to 25 students.</p><input className="course-invite-url" readOnly value={inviteUrl} onFocus={e => e.currentTarget.select()}/><button className="course-button primary full" onClick={() => copy(inviteUrl)}>Copy invitation link</button></div>}
        </section>
      </div>}
    </section>
  );
}
