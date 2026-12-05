import React, { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import { profileAPI } from "../api/client";

const initials = (name = "") => name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2) || "?";

const Skeleton = ({ className }) => (
  <div className={`rounded-xl animate-pulse ${className}`} style={{ background: "rgba(99,102,241,0.08)" }} />
);

const StatCard = ({ icon, label, value, color }) => (
  <div className="text-center p-4 rounded-xl" style={{ background: `${color}0d`, border: `1px solid ${color}20` }}>
    <div className="text-2xl mb-1">{icon}</div>
    <p className="text-xl font-black" style={{ color }}>{value ?? "—"}</p>
    <p className="text-slate-500 text-xs mt-0.5">{label}</p>
  </div>
);

const Tag = ({ text, color = "#6366f1" }) => (
  <span className="inline-flex items-center px-3 py-1 rounded-lg text-xs font-semibold"
    style={{ background: `${color}10`, border: `1px solid ${color}25`, color }}>
    {text}
  </span>
);

const SECTION_PATTERNS = {
  contact:        /^(contact|personal info|personal details)/i,
  summary:        /^(summary|objective|profile|about)/i,
  education:      /^(education|academic|qualification)/i,
  experience:     /^(experience|work experience|employment|work history|professional experience)/i,
  skills:         /^(skills|technical skills|core competencies|competencies|technologies)/i,
  projects:       /^(projects|personal projects|academic projects|key projects)/i,
  certifications: /^(certif|certification|licenses|courses|training)/i,
  achievements:   /^(achievements|awards|honors|accomplishments)/i,
  languages:      /^(languages)/i,
  interests:      /^(interests|hobbies|activities)/i,
};

function parseResume(text) {
  if (!text) return {};
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const sections = {};
  let currentKey = "header";
  let buffer = [];
  const flush = () => { if (buffer.length) sections[currentKey] = [...(sections[currentKey] || []), ...buffer]; buffer = []; };
  for (const line of lines) {
    const matchedKey = Object.entries(SECTION_PATTERNS).find(([, re]) => re.test(line))?.[0];
    if (matchedKey) { flush(); currentKey = matchedKey; } else { buffer.push(line); }
  }
  flush();
  return sections;
}

const SECTION_META = {
  header:         { icon: "👤", label: "Contact Info",   color: "#6366f1" },
  contact:        { icon: "📬", label: "Contact",        color: "#6366f1" },
  summary:        { icon: "💡", label: "Summary",        color: "#2563eb" },
  education:      { icon: "🎓", label: "Education",      color: "#059669" },
  experience:     { icon: "💼", label: "Experience",     color: "#d97706" },
  skills:         { icon: "⚡", label: "Skills",         color: "#7c3aed" },
  projects:       { icon: "🚀", label: "Projects",       color: "#db2777" },
  certifications: { icon: "🏆", label: "Certifications", color: "#d97706" },
  achievements:   { icon: "🌟", label: "Achievements",   color: "#d97706" },
  languages:      { icon: "🌐", label: "Languages",      color: "#0891b2" },
  interests:      { icon: "🎯", label: "Interests",      color: "#059669" },
};

function renderSkills(lines, color) {
  const all = lines.flatMap((l) => l.split(/[,·|•\t]+/)).map((s) => s.trim()).filter((s) => s.length > 1 && s.length < 40);
  if (!all.length) return <p className="text-slate-500 text-sm">{lines.join(" ")}</p>;
  return <div className="flex flex-wrap gap-2">{all.map((s, i) => <Tag key={i} text={s} color={color} />)}</div>;
}

function renderBullets(lines, color) {
  const items = lines.map((l) => l.replace(/^[•\-–*]\s*/, "").trim()).filter(Boolean);
  return (
    <ul className="flex flex-col gap-2">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-2 text-sm text-slate-600">
          <span className="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0" style={{ background: color }} />{item}
        </li>
      ))}
    </ul>
  );
}

function renderProjects(lines, color) {
  const projects = [];
  let current = null;
  for (const line of lines) {
    const isBullet = /^[•\-–*]/.test(line);
    if (!isBullet && line.length > 2) { if (current) projects.push(current); current = { name: line.replace(/^[•\-–*]\s*/, ""), details: [] }; }
    else if (current) current.details.push(line.replace(/^[•\-–*]\s*/, "").trim());
  }
  if (current) projects.push(current);
  if (!projects.length) return renderBullets(lines, color);
  return (
    <div className="flex flex-col gap-4">
      {projects.map((p, i) => (
        <div key={i} className="p-4 rounded-xl" style={{ background: `${color}08`, border: `1px solid ${color}18` }}>
          <p className="text-slate-800 font-semibold text-sm mb-2 flex items-center gap-2">
            <span style={{ color }}>▸</span> {p.name}
          </p>
          {p.details.length > 0 && (
            <ul className="flex flex-col gap-1">
              {p.details.map((d, j) => (
                <li key={j} className="text-slate-500 text-xs flex items-start gap-2">
                  <span className="mt-1 w-1 h-1 rounded-full shrink-0" style={{ background: color }} />{d}
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}

function renderCertifications(lines, color) {
  return (
    <div className="flex flex-col gap-3">
      {lines.map((line, i) => (
        <div key={i} className="flex items-center gap-3 p-3 rounded-xl" style={{ background: `${color}08`, border: `1px solid ${color}18` }}>
          <span className="text-lg shrink-0">🏆</span>
          <p className="text-slate-700 text-sm">{line.replace(/^[•\-–*]\s*/, "")}</p>
        </div>
      ))}
    </div>
  );
}

function renderExperience(lines, color) {
  const jobs = [];
  let current = null;
  for (const line of lines) {
    const isBullet = /^[•\-–*]/.test(line);
    if (!isBullet && line.length > 2) { if (current) jobs.push(current); current = { title: line, bullets: [] }; }
    else if (current) current.bullets.push(line.replace(/^[•\-–*]\s*/, "").trim());
  }
  if (current) jobs.push(current);
  if (!jobs.length) return renderBullets(lines, color);
  return (
    <div className="flex flex-col gap-5">
      {jobs.map((job, i) => (
        <div key={i} className="relative pl-5" style={{ borderLeft: `2px solid ${color}30` }}>
          <div className="absolute -left-1.5 top-1 w-3 h-3 rounded-full" style={{ background: color }} />
          <p className="text-slate-800 font-semibold text-sm mb-2">{job.title}</p>
          {job.bullets.length > 0 && (
            <ul className="flex flex-col gap-1.5">
              {job.bullets.map((b, j) => (
                <li key={j} className="text-slate-500 text-xs flex items-start gap-2">
                  <span className="mt-1 w-1 h-1 rounded-full shrink-0" style={{ background: color }} />{b}
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}

function renderSection(key, lines, color) {
  if (!lines?.length) return null;
  if (key === "skills") return renderSkills(lines, color);
  if (key === "projects") return renderProjects(lines, color);
  if (key === "certifications" || key === "achievements") return renderCertifications(lines, color);
  if (key === "experience") return renderExperience(lines, color);
  return renderBullets(lines, color);
}

function ResumeSection({ sectionKey, lines }) {
  const meta = SECTION_META[sectionKey] || { icon: "📌", label: sectionKey, color: "#6366f1" };
  const content = renderSection(sectionKey, lines, meta.color);
  if (!content) return null;
  return (
    <div className="card p-6" style={{ borderColor: `${meta.color}18` }}>
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center text-base"
          style={{ background: `${meta.color}10`, border: `1px solid ${meta.color}20` }}>{meta.icon}</div>
        <p className="text-sm font-bold text-slate-800">{meta.label}</p>
        <div className="flex-1 h-px ml-2" style={{ background: `linear-gradient(90deg, ${meta.color}25, transparent)` }} />
      </div>
      {content}
    </div>
  );
}

export default function Profile() {
  const [profile, setProfile] = useState(null);
  const [status,  setStatus]  = useState("loading");
  const [editing, setEditing] = useState(false);
  const [saving,  setSaving]  = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [form,    setForm]    = useState({});

  useEffect(() => { fetchProfile(); }, []);

  const fetchProfile = async () => {
    setStatus("loading");
    const cached = localStorage.getItem("cognix_profile");
    if (cached) {
      try {
        const p = JSON.parse(cached);
        const user = JSON.parse(localStorage.getItem("cognix_user") || "{}");
        const merged = { ...p, name: user.name || p.name, email: user.email || p.email };
        setProfile(merged);
        setForm({ name: merged.name || "", education: merged.education || "", skills: merged.skills || "", experience: merged.experience || "" });
        setStatus("ready");
      } catch { }
    }
    try {
      const res = await profileAPI.getProfile();
      const fresh = res.data;
      setProfile(fresh);
      setForm({ name: fresh.name || "", education: fresh.education || "", skills: fresh.skills || "", experience: fresh.experience || "" });
      localStorage.setItem("cognix_profile", JSON.stringify(fresh));
      setStatus("ready");
    } catch (error) {
      if (!cached) {
        setLoadError(error.response?.data?.detail || "Could not load your profile.");
        setStatus("error");
      }
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveError("");
    try {
      await profileAPI.updateProfile(form);
      const updated = { ...profile, ...form };
      setProfile(updated);
      localStorage.setItem("cognix_profile", JSON.stringify(updated));
      const user = JSON.parse(localStorage.getItem("cognix_user") || "{}");
      localStorage.setItem("cognix_user", JSON.stringify({ ...user, name: form.name }));
      setEditing(false);
      setSaveMsg("saved");
      setTimeout(() => setSaveMsg(""), 3000);
    } catch (error) {
      setSaveError(error.response?.data?.detail || "Profile changes could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const skillList = (profile?.skills || "").split(/[,;·|]+/).map((s) => s.trim()).filter(Boolean);
  const parsed    = parseResume(profile?.resume_text);
  const sectionOrder = ["summary", "education", "experience", "projects", "skills", "certifications", "achievements", "languages", "interests"];
  const activeSections = sectionOrder.filter((k) => parsed[k]?.length);

  if (status === "loading") return (
    <div className="min-h-screen pt-24 px-6 pb-16">
      <Navbar />
      <div className="max-w-4xl mx-auto space-y-4">
        <Skeleton className="h-8 w-48" /><Skeleton className="h-36" />
        <div className="grid md:grid-cols-2 gap-4"><Skeleton className="h-48" /><Skeleton className="h-48" /></div>
        <Skeleton className="h-64" />
      </div>
    </div>
  );
  if (status === "error") return (
    <div className="min-h-screen pt-24 px-6 text-center">
      <Navbar />
      <p role="alert" className="text-slate-700">{loadError}</p>
    </div>
  );

  return (
    <div className="min-h-screen pt-24 px-6 pb-16 relative">
      <Navbar />
      <div className="orb orb-purple w-[400px] h-[400px] top-0 right-0 opacity-20 pointer-events-none" />
      <div className="orb orb-pink w-[250px] h-[250px] bottom-20 left-0 opacity-15 pointer-events-none" style={{ animationDelay: "3s" }} />

      <div className="max-w-4xl mx-auto">

        {/* Header */}
        <div className="flex items-center justify-between mb-8 animate-slide-up">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-1">Account</p>
            <h1 className="text-3xl font-bold text-slate-800">My <span className="gradient-text">Profile</span></h1>
          </div>
          {saveError && <p role="alert" className="mb-4 text-sm text-red-600">{saveError}</p>}
          <div className="flex items-center gap-3">
            {saveMsg === "saved" && <span className="text-xs font-semibold text-green-600 animate-fade-in">✓ Saved</span>}
            {editing ? (
              <>
                <button onClick={() => setEditing(false)} className="btn-secondary text-sm px-4 py-2">Cancel</button>
                <button onClick={handleSave} className="btn-primary text-sm px-4 py-2" disabled={saving}>
                  {saving ? <span className="flex items-center gap-2"><span className="w-3 h-3 border-2 border-white/40 border-t-white rounded-full animate-spin" />Saving...</span> : "Save Changes"}
                </button>
              </>
            ) : (
              <button onClick={() => setEditing(true)} className="btn-secondary text-sm px-4 py-2">✏️ Edit</button>
            )}
          </div>
        </div>

        {/* Avatar card */}
        <div className="card-neon p-7 mb-5 animate-fade-in">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            <div className="relative shrink-0">
              <div className="w-20 h-20 rounded-2xl flex items-center justify-center text-2xl font-black text-white"
                style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)", boxShadow: "0 4px 20px rgba(99,102,241,0.35)" }}>
                {initials(profile?.name)}
              </div>
              <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-green-500"
                style={{ border: "2px solid white" }} />
            </div>
            <div className="flex-1 min-w-0">
              {editing
                ? <input className="input-field text-xl font-bold mb-2" value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Full name" />
                : <h2 className="text-2xl font-bold text-slate-800 mb-1">{profile?.name || "—"}</h2>}
              <p className="text-slate-500 text-sm">✉️ {profile?.email || "—"}</p>
              <div className="flex flex-wrap gap-2 mt-3">
                <span className="stat-pill">🗓️ Joined {profile?.joined || "—"}</span>
                <span className="stat-pill" style={{ color: "#059669", background: "rgba(16,185,129,0.08)", borderColor: "rgba(16,185,129,0.2)" }}>● Active</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 shrink-0">
              <StatCard icon="🎙️" label="Sessions"   value={profile?.sessions_count ?? 0} color="#6366f1" />
              <StatCard icon="📊" label="Avg Score"  value={profile?.avg_score ?? "—"}    color="#059669" />
              <StatCard icon="💬" label="Comm"       value={profile?.avg_comm  ?? "—"}    color="#2563eb" />
              <StatCard icon="🎯" label="Confidence" value={profile?.avg_conf  ?? "—"}    color="#7c3aed" />
            </div>
          </div>
        </div>

        {/* Education & Skills */}
        <div className="grid md:grid-cols-2 gap-5 mb-5">
          <div className="card p-6 flex flex-col gap-5">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest">🎓 Education & Skills</p>
            <div>
              <p className="text-xs text-slate-400 uppercase tracking-widest mb-2">Education</p>
              {editing
                ? <input className="input-field text-sm" value={form.education}
                    onChange={(e) => setForm((f) => ({ ...f, education: e.target.value }))} placeholder="e.g. B.Tech CS" />
                : (() => {
                    const resumeEdu = parsed?.education;
                    if (resumeEdu?.length) return (
                      <div className="flex flex-col gap-2">
                        {resumeEdu.map((line, i) => {
                          const clean = line.replace(/^[•\-–*]\s*/, "").trim();
                          if (!clean) return null;
                          const isDegree = /b\.?tech|b\.?sc|m\.?tech|m\.?sc|bachelor|master|phd|diploma|gpa|cgpa|university|college|institute/i.test(clean);
                          return isDegree
                            ? <p key={i} className="text-slate-800 text-sm font-semibold">{clean}</p>
                            : <p key={i} className="text-slate-500 text-xs">{clean}</p>;
                        })}
                      </div>
                    );
                    return <p className="text-slate-700 text-sm leading-relaxed">{profile?.education || "Not provided"}</p>;
                  })()
              }
            </div>
            <div>
              <p className="text-xs text-slate-400 uppercase tracking-widest mb-2">Skills</p>
              {editing
                ? <input className="input-field text-sm" value={form.skills}
                    onChange={(e) => setForm((f) => ({ ...f, skills: e.target.value }))} placeholder="Python, React, ML" />
                : (() => {
                    const resumeSkills = (parsed?.skills || []).flatMap((l) => l.split(/[,·|•\t]+/)).map((s) => s.trim()).filter((s) => s.length > 1 && s.length < 40);
                    const merged = [...new Set([...resumeSkills, ...skillList])];
                    return merged.length > 0
                      ? <div className="flex flex-wrap gap-2">{merged.map((s) => <Tag key={s} text={s} />)}</div>
                      : <p className="text-slate-400 text-sm">Not provided</p>;
                  })()
              }
            </div>
          </div>

          <div className="card p-6 flex flex-col gap-4">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest">💼 Experience</p>
            {editing
              ? <textarea className="input-field text-sm resize-none flex-1" rows={7} value={form.experience}
                  onChange={(e) => setForm((f) => ({ ...f, experience: e.target.value }))} placeholder="Work experience..." />
              : (() => {
                  const resumeExp = parsed?.experience;
                  if (resumeExp?.length) return renderExperience(resumeExp, "#d97706");
                  return <p className="text-slate-700 text-sm leading-relaxed whitespace-pre-line">{profile?.experience || "Not provided"}</p>;
                })()
            }
          </div>
        </div>

        {/* Resume sections */}
        {activeSections.length > 0 ? (
          <div className="mb-5">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-8 h-px" style={{ background: "linear-gradient(90deg,#6366f1,transparent)" }} />
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest">📄 Resume Breakdown</p>
              <span className="stat-pill" style={{ color: "#059669", background: "rgba(16,185,129,0.08)", borderColor: "rgba(16,185,129,0.2)" }}>
                ✓ {activeSections.length} sections detected
              </span>
            </div>
            <div className="grid md:grid-cols-2 gap-5">
              {activeSections.map((key) => <ResumeSection key={key} sectionKey={key} lines={parsed[key]} />)}
            </div>
          </div>
        ) : profile?.resume_text ? (
          <div className="card p-6 mb-5">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-4">📄 Resume</p>
            <div className="overflow-y-auto rounded-xl p-4 font-mono text-xs text-slate-600 leading-relaxed whitespace-pre-wrap"
              style={{ maxHeight: 260, background: "rgba(248,250,252,0.9)", border: "1px solid rgba(99,102,241,0.1)" }}>
              {profile.resume_text}
            </div>
          </div>
        ) : (
          <div className="card p-6 mb-5">
            <div className="flex flex-col items-center py-10 rounded-xl"
              style={{ background: "rgba(248,250,252,0.9)", border: "2px dashed rgba(99,102,241,0.15)" }}>
              <span className="text-4xl mb-3">📄</span>
              <p className="text-slate-500 text-sm">No resume uploaded yet</p>
              <p className="text-slate-400 text-xs mt-1">Upload a PDF during registration to see parsed sections here</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
