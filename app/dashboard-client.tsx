"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";

type IconName = "home" | "book" | "materials" | "objective" | "theory" | "reports" | "solutions" | "music" | "settings" | "help" | "search" | "sun" | "moon" | "cloud" | "chevron" | "arrow" | "close" | "calendar" | "clock" | "send" | "play" | "menu" | "activity" | "sparkle" | "user";

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true as const };
  const paths: Record<IconName, React.ReactNode> = {
    home: <><path d="m3 10 9-7 9 7"/><path d="M5 9v11h14V9M9 20v-7h6v7"/></>,
    book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22z"/><path d="M4 5.5V22M8 7h8"/></>,
    materials: <><path d="M5 4h14v16H5z"/><path d="M8 8h8M8 12h8M8 16h5"/></>,
    objective: <><circle cx="12" cy="12" r="8.5"/><path d="m9 12 2 2 4-4"/></>,
    theory: <><path d="M5 5h14M5 10h14M5 15h9M5 20h14"/></>,
    reports: <><path d="M4 19V5M4 19h16"/><path d="m7 15 4-4 3 2 5-6"/></>,
    solutions: <><path d="M12 3a7 7 0 0 0-4 12.75V19h8v-3.25A7 7 0 0 0 12 3Z"/><path d="M9 22h6M9 17h6"/></>,
    music: <><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.2 2-2 2-2-1.2-.2.1-1 .4-.5 2.3h-3l-.5-2.3-1-.4-.2-.1-2 1.2-2-2 1.2-2-.1-.2-.4-1L3.7 13v-3l2.3-.5.4-1-.1-.2-1.2-2 2-2 2 1.2.2-.1 1-.4.5-2.3h3l.5 2.3 1 .4.2.1 2-1.2 2 2-1.2 2 .1.2.4 1 2.3.5v3l-2.3.5-.4 1Z"/></>,
    help: <><circle cx="12" cy="12" r="9"/><path d="M9.7 9a2.4 2.4 0 1 1 4.1 1.7c-1.2 1.2-1.8 1.4-1.8 3M12 17.5h.01"/></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></>,
    sun: <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></>,
    moon: <path d="M20.5 15.5A8.5 8.5 0 0 1 8.5 3.5 8.5 8.5 0 1 0 20.5 15.5Z"/>,
    cloud: <><path d="M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 9.5 4.3 4.3 0 0 0 7 18Z"/><path d="m9 14 3 3 3-3"/></>,
    chevron: <path d="m9 18 6-6-6-6"/>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>,
    close: <><path d="m6 6 12 12M18 6 6 18"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    send: <><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></>,
    play: <path d="m8 5 12 7-12 7z" fill="currentColor" stroke="none"/>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16"/></>,
    activity: <><path d="M3 12h4l3-8 4 16 3-8h4"/></>,
    sparkle: <><path d="m12 3 1.5 6.5L20 11l-6.5 1.5L12 19l-1.5-6.5L4 11l6.5-1.5Z"/><path d="m19 16 .7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7Z"/></>,
    user: <><circle cx="12" cy="8" r="3.5"/><path d="M5 21a7 7 0 0 1 14 0"/></>,
  };
  return <svg {...common}>{paths[name]}</svg>;
}

const navGroups: { label?: string; items: { label: string; icon: IconName; active?: boolean }[] }[] = [
  { items: [{ label: "Dashboard", icon: "home", active: true }, { label: "My Courses", icon: "book" }, { label: "Study Materials", icon: "materials" }, { label: "Objective Test", icon: "objective" }, { label: "Theory Test", icon: "theory" }, { label: "Review & Reports", icon: "reports" }, { label: "Solutions & Explanations", icon: "solutions" }, { label: "Music Library", icon: "music" }] },
  { items: [{ label: "Settings", icon: "settings" }, { label: "Help & Support", icon: "help" }] },
];

type DashboardProps = {
  profile: { displayName: string; username: string; soundEffectsEnabled: boolean };
  musicEnabled: boolean;
  courses: { id: string; code: string; title: string; instructor: string | null; semester: string | null }[];
  deadlines: { id: string; title: string; notes: string; dueAt: string; category: string; courseTitle: string | null }[];
  activity: { id: string; title: string; assessmentType: string; status: string; startedAt: string }[];
  materials: { id: string; title: string }[];
  topics: { id: string; name: string }[];
  loadErrors: { courses: boolean; deadlines: boolean; activity: boolean; materials: boolean; topics: boolean };
};

export default function DashboardPage({ profile, musicEnabled, courses, deadlines, activity, materials, topics, loadErrors }: DashboardProps) {
  type ThemeMode = "light" | "dark" | "auto";
  const [themeMode, setThemeMode] = useState<ThemeMode>("auto");
  const [themeReady, setThemeReady] = useState(false);
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const savedTheme = window.localStorage.getItem("nexora-theme");
    if (savedTheme === "light" || savedTheme === "dark" || savedTheme === "auto") setThemeMode(savedTheme);
    setThemeReady(true);
  }, []);
  useEffect(() => {
    if (!themeReady) return;
    window.localStorage.setItem("nexora-theme", themeMode);
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const applyTheme = () => setDark(themeMode === "dark" || (themeMode === "auto" && media.matches));
    applyTheme();
    if (themeMode === "auto") {
      media.addEventListener("change", applyTheme);
      return () => media.removeEventListener("change", applyTheme);
    }
  }, [themeMode, themeReady]);
  const toggleTheme = () => setThemeMode(current => current === "light" ? "dark" : current === "dark" ? "auto" : "light");
  const [deadlineOpen, setDeadlineOpen] = useState(false);
  const [completingTaskId, setCompletingTaskId] = useState<string | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [audioOpen, setAudioOpen] = useState(false);
  const [musicPreference, setMusicPreference] = useState(musicEnabled);
  const [soundEffectsEnabled, setSoundEffectsEnabled] = useState(profile.soundEffectsEnabled);
  const [savingAudio, setSavingAudio] = useState(false);
  const [search, setSearch] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [question, setQuestion] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);
  const today = useMemo(() => new Intl.DateTimeFormat("en", { weekday: "long", day: "numeric", month: "long" }).format(new Date()), []);
  const greeting = useMemo(() => { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"; }, []);
  const navClick = (label: string) => { if (label === "Dashboard") return; if (label === "My Courses") { window.location.assign("/courses"); return; } setNotice(label + " will open in its own approved milestone."); };
  const matchingCourses = courses.filter(course => (course.title + " " + course.code).toLowerCase().includes(search.trim().toLowerCase()));
  const matchingMaterials = materials.filter(material => material.title.toLowerCase().includes(search.trim().toLowerCase()));
  const matchingTopics = topics.filter(topic => topic.name.toLowerCase().includes(search.trim().toLowerCase()));
  const signOut = async () => {
    try {
      const response = await fetch("/api/auth/sign-out", { method: "POST", credentials: "same-origin", cache: "no-store" });
      if (response.ok) window.location.assign("/sign-in");
      else setNotice("We couldn't sign you out. Please try again.");
    } catch {
      setNotice("We couldn't sign you out. Please try again.");
    }
  };
  const updateAudioPreference = async (key: "musicEnabled" | "soundEffectsEnabled", value: boolean) => {
    const previous = key === "musicEnabled" ? musicPreference : soundEffectsEnabled;
    if (key === "musicEnabled") setMusicPreference(value);
    else setSoundEffectsEnabled(value);
    setSavingAudio(true);
    try {
      const response = await fetch("/api/dashboard/audio-preferences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({ [key]: value }),
      });
      if (!response.ok) throw new Error("Preference update failed");
      setNotice(key === "musicEnabled"
        ? "Music preference saved. Playback will be available when the Music Library is connected."
        : "Interface sound preference saved for the NEXORA sound system.");
    } catch {
      if (key === "musicEnabled") setMusicPreference(previous);
      else setSoundEffectsEnabled(previous);
      setNotice("We couldn't save that audio preference. Please try again.");
    } finally {
      setSavingAudio(false);
    }
  };
  const completeTask = async (taskId: string) => {
    if (completingTaskId) return;
    setCompletingTaskId(taskId);
    try {
      const response = await fetch(`/api/dashboard/tasks/${taskId}/complete`, { method: "POST", credentials: "same-origin", cache: "no-store" });
      if (response.ok) window.location.reload();
      else setNotice("That task could not be marked complete. Refresh and try again.");
    } catch {
      setNotice("That task could not be marked complete. Check your connection and try again.");
    } finally {
      setCompletingTaskId(null);
    }
  };
  const displayName = profile.displayName || profile.username || "student";
  const initials = displayName.slice(0, 1).toUpperCase();
  const formatDate = (value: string) => new Intl.DateTimeFormat("en", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(value));

  return (
    <main className={dark ? "app dark" : "app"}>
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark">N</span><span>NEXORA</span></div>
        <nav className="nav">
          {navGroups.map((group, i) => <div className="nav-group" key={i}>{group.items.map(item => <button key={item.label} className={item.active ? "nav-item active" : "nav-item"} onClick={() => navClick(item.label)}><Icon name={item.icon}/><span>{item.label}</span></button>)}</div>)}
        </nav>
        <div className="sidebar-note"><strong>Study with purpose</strong><span>Your academic workspace, organized.</span></div>
        <div className="sidebar-foot">A calmer way to learn.</div>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <label className="searchbox"><Icon name="search" size={17}/><input ref={searchInputRef} aria-label="Search courses, topics, or study materials" placeholder="Search courses, topics, or study materials..." value={search} onChange={e => setSearch(e.target.value)}/><kbd>Ctrl K</kbd></label>
          <div className="top-actions">
            <button className="theme-switch" aria-label={`Change theme, current ${themeMode}`} aria-pressed={themeMode === "dark"} onClick={toggleTheme}><Icon name="sun" size={16}/><Icon name="moon" size={16}/><span>{themeMode === "auto" ? "Auto" : themeMode === "dark" ? "Dark" : "Light"}</span></button>
            <div className="audio-control-wrap">
              <button className="icon-button" aria-label="Audio preferences" aria-expanded={audioOpen} onClick={() => setAudioOpen(value => !value)}><Icon name="music"/></button>
              {audioOpen && <div className="audio-menu" role="dialog" aria-label="Audio preferences">
                <div className="audio-menu-head"><strong>Audio preferences</strong><button type="button" onClick={() => setAudioOpen(false)} aria-label="Close audio preferences"><Icon name="close" size={15}/></button></div>
                <div className="audio-setting"><div className="audio-setting-copy"><strong>Music</strong><span>Playback is not connected yet.</span></div><button type="button" className="audio-toggle" aria-pressed={musicPreference} disabled={savingAudio} onClick={() => updateAudioPreference("musicEnabled", !musicPreference)}>{musicPreference ? "On" : "Off"}</button></div>
                <div className="audio-setting"><div className="audio-setting-copy"><strong>Interface sound effects</strong><span>Saved for the NEXORA sound system.</span></div><button type="button" className="audio-toggle" aria-pressed={soundEffectsEnabled} disabled={savingAudio} onClick={() => updateAudioPreference("soundEffectsEnabled", !soundEffectsEnabled)}>{soundEffectsEnabled ? "On" : "Off"}</button></div>
                <p className="audio-note">These preferences are saved to your account. Music playback and interface sounds will activate when their audio services are connected.</p>
              </div>}
            </div>
            <button className="icon-button" aria-label="Notifications" onClick={() => setNotice("Notifications are not connected yet.")}><Icon name="cloud"/></button>
            <div className="profile-wrap"><button className="avatar" aria-label="Open profile menu" onClick={() => setProfileOpen(v => !v)}>{initials}</button><button className="profile-chevron" onClick={() => setProfileOpen(v => !v)} aria-label="Toggle profile menu"><Icon name="chevron" size={14}/></button>{profileOpen && <div className="profile-menu"><strong>{displayName}</strong><span>{profile.username ? "@" + profile.username : "Your NEXORA account"}</span><button onClick={signOut}>Switch account</button><button onClick={signOut}>Sign out</button></div>}</div>
          </div>
        </header>

        <div className="dashboard">
          <div className="welcome-row"><div><h1>{greeting}, {displayName}.</h1><p>Your learning space, organised around your courses.</p></div><span className="today"><Icon name="clock" size={14}/>{today}</span></div>
          {search.trim() && <section className="search-feedback" aria-live="polite">
            <strong>Search results</strong>
            {loadErrors.courses || loadErrors.materials || loadErrors.topics ? <><p>Some results could not be loaded.</p><button className="retry-link" onClick={() => window.location.reload()}>Try again</button></> : <>
              {matchingCourses.map(course => <p key={course.id}><b>{course.code}</b> · {course.title}</p>)}
              {matchingMaterials.map(material => <p key={material.id}>Material · {material.title}</p>)}
              {matchingTopics.map(topic => <p key={topic.id}>Topic · {topic.name}</p>)}
              {!matchingCourses.length && !matchingMaterials.length && !matchingTopics.length && <p>No matching courses or materials were found.</p>}
            </>}
          </section>}

          <div className="dashboard-grid">
            <div className="main-column">
              <section className="hero" aria-label="Your learning space">
                <Image className="hero-artwork" src={dark ? "/dashboard-hero-dark.png" : "/dashboard-hero-light.png"} alt="" aria-hidden="true" fill priority sizes="(max-width: 1100px) 100vw, 800px"/>
                <div className="hero-copy">
                  <span className="hero-eyebrow">YOUR LEARNING SPACE</span>
                  <h2>Your learning journey</h2>
                  <p>Courses, resources and next steps — all in one place.</p>
                  <button type="button" className="hero-link" onClick={() => navClick("My Courses")}>Explore my courses <Icon name="arrow" size={14}/></button>
                </div>
              </section>

              <section className="panel courses-panel">
                <div className="panel-head"><h2>Your Courses</h2><button className="text-link" onClick={() => navClick("My Courses")}>View all courses <Icon name="arrow" size={14}/></button></div>
                {loadErrors.courses ? <div className="empty-state compact"><strong>Courses couldn&apos;t load</strong><p>Please refresh to try again.</p><button className="retry-link" onClick={() => window.location.reload()}>Try again</button></div> : courses.length ? <div className="dashboard-course-list">{courses.map(course => <article className="dashboard-course-row" key={course.id}><div className="course-monogram">{course.code.slice(0,2).toUpperCase()}</div><div className="dashboard-course-copy"><strong>{course.title}</strong><span>{course.code}{course.instructor ? " · " + course.instructor : ""}</span></div><Icon name="chevron" size={16}/></article>)}</div> : <div className="empty-state compact"><span className="empty-icon"><Icon name="book" size={21}/></span><strong>Your courses will appear here</strong><p>Once you create or join a course, it will appear here.</p></div>}
              </section>

              <section className="panel activity-panel">
                <div className="panel-head"><h2>Recent Activity</h2><span className="muted-action">Latest updates</span></div>
                {loadErrors.activity ? <div className="empty-state compact"><strong>Activity couldn&apos;t load</strong><p>Please refresh to try again.</p><button className="retry-link" onClick={() => window.location.reload()}>Try again</button></div> : activity.length ? <div className="dashboard-activity-list">{activity.slice(0,5).map(item => <article className="dashboard-activity-row" key={item.id}><span className="activity-dot"><Icon name="activity" size={15}/></span><div><strong>{item.title}</strong><span>{item.assessmentType} assessment · {item.status.replace("_"," ")}</span></div><time>{formatDate(item.startedAt)}</time></article>)}</div> : <div className="empty-state compact"><span className="empty-icon"><Icon name="activity" size={21}/></span><strong>No recent activity yet</strong><p>Your assessment activity will appear here as you use NEXORA.</p></div>}
              </section>
            </div>

            <div className="side-column">
              <section className="panel deadlines-panel">
                <div className="panel-head"><h2>Upcoming Deadlines</h2><button className="text-link" onClick={() => setDeadlineOpen(true)}>View all <Icon name="arrow" size={14}/></button></div>
                {loadErrors.deadlines ? <div className="empty-state compact"><strong>Deadlines couldn&apos;t load</strong><p>Please refresh to try again.</p><button className="retry-link" onClick={() => window.location.reload()}>Try again</button></div> : deadlines.length ? <div className="dashboard-deadline-list">{deadlines.map(item => <article className="dashboard-deadline-row" key={item.id}><span className="deadline-date">{new Intl.DateTimeFormat("en",{day:"numeric",month:"short"}).format(new Date(item.dueAt))}</span><div><strong>{item.title}</strong><span>{item.courseTitle ?? item.category}</span></div></article>)}</div> : <div className="empty-state compact"><span className="empty-icon"><Icon name="calendar" size={21}/></span><strong>You&apos;re all caught up</strong><p>Upcoming tasks and assessments will show here.</p></div>}
              </section>

              <section className="panel tutor-panel">
                <div className="panel-head"><h2>AI Tutor</h2><span className="status-pill"><i/>Not connected</span></div>
                <div className="tutor-body"><div className="tutor-copy"><h3>What can I help you learn today?</h3><p>Ask about your courses or study materials.</p></div><div className="tutor-robot"><Icon name="sparkle" size={31}/></div></div>
                <form className="tutor-input" onSubmit={e => { e.preventDefault(); setNotice("AI Tutor is not connected yet. Your question has not been sent or stored."); }}><input value={question} onChange={e => setQuestion(e.target.value)} placeholder="Ask your tutor anything..." aria-label="Ask your tutor anything"/><button aria-label="Send question" disabled={!question.trim()}><Icon name="send" size={17}/></button></form>
                <div className="prompt-chips"><button onClick={() => setQuestion("Explain a topic from my course")}>Explain a topic</button><button onClick={() => setQuestion("Give me a practice question")}>Practice</button><button onClick={() => setQuestion("Summarise my study notes")}>Summarise notes</button></div>
              </section>

              <section className="panel quick-panel"><div className="panel-head"><h2>Quick Access</h2></div><div className="quick-grid">{[{label:"Objective",icon:"objective" as const},{label:"Theory",icon:"theory" as const},{label:"Reports",icon:"reports" as const},{label:"Music",icon:"music" as const}].map(item => <button className="quick-tile" key={item.label} onClick={() => navClick(item.label === "Objective" ? "Objective Test" : item.label === "Theory" ? "Theory Test" : item.label === "Reports" ? "Review & Reports" : "Music Library")}><Icon name={item.icon} size={20}/><span>{item.label}</span></button>)}</div></section>
            </div>
          </div>
        </div>
      </section>

      {deadlineOpen && <div className="scrim" onMouseDown={e => { if (e.target === e.currentTarget) setDeadlineOpen(false); }}><aside className="deadline-drawer" role="dialog" aria-modal="true" aria-labelledby="deadline-title"><div className="drawer-head"><div><span className="drawer-kicker">DASHBOARD</span><h2 id="deadline-title">Upcoming Deadlines</h2></div><button className="icon-button" onClick={() => setDeadlineOpen(false)} aria-label="Close panel"><Icon name="close"/></button></div>{deadlines.length ? <div className="drawer-deadline-list">{deadlines.map(item => <article className="drawer-task-row" key={item.id}><div className="drawer-task-copy"><span className="task-status">Upcoming</span><strong>{item.title}</strong><span>{item.courseTitle ?? item.category} · Due {formatDate(item.dueAt)}</span>{item.notes && <p>{item.notes}</p>}</div><button className="complete-task-button" disabled={Boolean(completingTaskId)} onClick={() => completeTask(item.id)}>{completingTaskId === item.id ? "Saving…" : "Mark complete"}</button></article>)}</div> : <div className="drawer-empty"><span className="empty-icon"><Icon name="calendar" size={22}/></span><strong>No upcoming deadlines</strong><p>When you add due dates to your study tasks, they will appear here.</p></div>}</aside></div>}

      {notice && <div className="notice" role="status"><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Dismiss message"><Icon name="close" size={15}/></button></div>}
    </main>
  );
}
