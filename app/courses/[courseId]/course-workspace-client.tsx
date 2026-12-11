"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type Tab = "Overview" | "Topics" | "Materials" | "Assessments" | "Activity";
type Course = { id: string; code: string; title: string; description: string; instructor: string | null; institution: string | null; academicYear: string | null; semester: string | null; isOwner: boolean };
type Topic = { id: string; name: string; description: string; position: number };
type Material = { id: string; title: string; description: string; mime_type: string | null; processing_status: string; created_at: string };
type Attempt = { id: string; title: string; assessment_type: string; status: string; started_at: string; submitted_at: string | null };

export default function CourseWorkspaceClient({ course, topics, materials, assessments, errors }: {
  course: Course; topics: Topic[]; materials: Material[]; assessments: Attempt[];
  errors: { topics: boolean; materials: boolean; assessments: boolean };
}) {
  const [tab, setTab] = useState<Tab>("Overview");
  const [themeMode, setThemeMode] = useState<"light" | "dark" | "auto">("auto");
  const [dark, setDark] = useState(false);
  useEffect(() => { const saved = window.localStorage.getItem("nexora-theme"); if (saved === "light" || saved === "dark" || saved === "auto") setThemeMode(saved); }, []);
  useEffect(() => { window.localStorage.setItem("nexora-theme", themeMode); const media = window.matchMedia("(prefers-color-scheme: dark)"); const apply = () => { const value = themeMode === "dark" || (themeMode === "auto" && media.matches); setDark(value); document.querySelector(".courses-page")?.classList.toggle("dark", value); }; apply(); if (themeMode === "auto") { media.addEventListener("change", apply); return () => media.removeEventListener("change", apply); } }, [themeMode]);
  const [materialSearch, setMaterialSearch] = useState("");
  const visibleMaterials = useMemo(() => materials.filter(item => (item.title + " " + item.description).toLowerCase().includes(materialSearch.trim().toLowerCase())), [materials, materialSearch]);
  const tabs: Tab[] = ["Overview", "Topics", "Materials", "Assessments", "Activity"];
  const date = (value: string) => new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value));

  return <section className="workspace-content">
    <div className="workspace-breadcrumb"><Link href="/courses">My Courses</Link><span>/</span><span>{course.code}</span><button className="course-theme-button workspace-theme-button" onClick={() => setThemeMode(value => value === "light" ? "dark" : value === "dark" ? "auto" : "light")} aria-label={"Change theme, current " + themeMode}>{dark ? "☾" : "☼"} <span>{themeMode === "auto" ? "Auto" : themeMode === "dark" ? "Dark" : "Light"}</span></button></div>
    <div className="workspace-course-heading"><div><span className="courses-eyebrow">{course.code} · COURSE WORKSPACE</span><h1>{course.title}</h1><p>{course.description || "Your course workspace, organised in one place."}</p></div><span className={course.isOwner ? "workspace-role owner" : "workspace-role"}>{course.isOwner ? "Course owner" : "Enrolled student"}</span></div>
    <nav className="workspace-tabs" aria-label="Course sections">{tabs.map(item => <button key={item} className={tab === item ? "active" : ""} aria-current={tab === item ? "page" : undefined} onClick={() => setTab(item)}>{item}</button>)}</nav>

    {tab === "Overview" && <div className="workspace-overview-grid">
      <section className="workspace-panel overview-main"><span className="courses-eyebrow">COURSE OVERVIEW</span><h2>Welcome to {course.code}</h2><p>{course.description || "This is your shared space for course topics, study materials and assessment activity."}</p><div className="overview-meta">{course.instructor && <div><span>Instructor</span><strong>{course.instructor}</strong></div>}{course.institution && <div><span>Institution</span><strong>{course.institution}</strong></div>}{course.academicYear && <div><span>Academic year</span><strong>{course.academicYear}</strong></div>}{course.semester && <div><span>Semester</span><strong>{course.semester}</strong></div>}</div></section>
      <section className="workspace-panel overview-side"><h2>At a glance</h2><div className="overview-stat"><span>Topics</span><strong>{errors.topics ? "—" : topics.length}</strong></div><div className="overview-stat"><span>Study materials</span><strong>{errors.materials ? "—" : materials.length}</strong></div><div className="overview-stat"><span>Your assessments</span><strong>{errors.assessments ? "—" : assessments.length}</strong></div></section>
    </div>}

    {tab === "Topics" && <section className="workspace-panel workspace-list-panel"><div className="workspace-section-head"><div><h2>Course topics</h2><p>Follow the topics in the order set for this course.</p></div></div>{errors.topics ? <WorkspaceEmpty title="Topics couldn&apos;t load" description="Refresh the page to try again."/> : topics.length ? <div className="workspace-topic-list">{topics.map((topic, index) => <article key={topic.id}><span className="topic-number">{String(index + 1).padStart(2,"0")}</span><div><strong>{topic.name}</strong><p>{topic.description || "No topic description has been added."}</p></div></article>)}</div> : <WorkspaceEmpty title="No topics added yet" description="Course topics will appear here when they are added by the course owner."/>}</section>}

    {tab === "Materials" && <section className="workspace-panel workspace-list-panel"><div className="workspace-section-head"><div><h2>Study materials</h2><p>Search the learning resources available in this course.</p></div><label className="materials-search"><span>⌕</span><input value={materialSearch} onChange={event => setMaterialSearch(event.target.value)} placeholder="Search materials..." aria-label="Search course materials"/></label></div>{errors.materials ? <WorkspaceEmpty title="Materials couldn&apos;t load" description="Refresh the page to try again."/> : visibleMaterials.length ? <div className="workspace-material-list">{visibleMaterials.map(item => <article key={item.id}><span className="material-file">▤</span><div><strong>{item.title}</strong><p>{item.description || item.mime_type || "Study resource"}</p></div><span className={"material-status " + item.processing_status}>{item.processing_status}</span></article>)}</div> : <WorkspaceEmpty title={materialSearch ? "No matching materials" : "No study materials yet"} description={materialSearch ? "Try another search term." : "Materials shared with this course will appear here."}/>}</section>}

    {tab === "Assessments" && <section className="workspace-panel workspace-list-panel"><div className="workspace-section-head"><div><h2>Your assessments</h2><p>Your own assessment attempts for this course.</p></div></div>{errors.assessments ? <WorkspaceEmpty title="Assessments couldn&apos;t load" description="Refresh the page to try again."/> : assessments.length ? <div className="workspace-material-list">{assessments.map(item => <article key={item.id}><span className="material-file">✓</span><div><strong>{item.title}</strong><p>{item.assessment_type} assessment · Started {date(item.started_at)}</p></div><span className="material-status">{item.status.replaceAll("_"," ")}</span></article>)}</div> : <WorkspaceEmpty title="No assessment activity yet" description="Your attempts for this course will appear here."/>}</section>}

    {tab === "Activity" && <section className="workspace-panel workspace-list-panel"><div className="workspace-section-head"><div><h2>Your course activity</h2><p>Recent assessment activity associated with this course.</p></div></div>{errors.assessments ? <WorkspaceEmpty title="Activity couldn&apos;t load" description="Refresh the page to try again."/> : assessments.length ? <div className="workspace-material-list">{assessments.map(item => <article key={item.id}><span className="material-file">◷</span><div><strong>{item.title}</strong><p>{item.assessment_type} · {date(item.started_at)}</p></div><span className="material-status">{item.status.replaceAll("_"," ")}</span></article>)}</div> : <WorkspaceEmpty title="No activity yet" description="Your course activity will appear here as you study."/>}</section>}
  </section>;
}

function WorkspaceEmpty({ title, description }: { title: string; description: string }) {
  return <div className="workspace-empty"><strong>{title}</strong><p>{description}</p></div>;
}
