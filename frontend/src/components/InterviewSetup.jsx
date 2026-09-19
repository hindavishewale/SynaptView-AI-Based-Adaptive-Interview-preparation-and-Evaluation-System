import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import ReactDOM from "react-dom";
import { interviewAPI } from "../api/client";

const DOMAIN_SKILLS = {
  "Web Development":              ["React", "Node.js", "JavaScript", "TypeScript", "HTML/CSS", "REST APIs", "Next.js", "MongoDB"],
  "AI / ML":                      ["Python", "Machine Learning", "Deep Learning", "NLP", "TensorFlow", "PyTorch", "Computer Vision", "Data Analysis"],
  "Data Structures & Algorithms": ["Arrays", "Linked Lists", "Trees", "Graphs", "Dynamic Programming", "Sorting", "Recursion", "Complexity Analysis"],
  "Core Computer Science":        ["Operating Systems", "DBMS", "Computer Networks", "OOP", "System Design", "Compiler Design", "OOPS Concepts"],
  "HR / Behavioral":              ["Communication", "Leadership", "Teamwork", "Problem Solving", "Time Management", "Conflict Resolution", "Adaptability"],
};

const DOMAINS = Object.keys(DOMAIN_SKILLS);
const DIFFICULTIES = ["Easy", "Medium", "Hard"];
const INTERVIEW_TYPES = [
  ["mixed", "Mixed"],
  ["technical", "Technical"],
  ["hr", "Behavioral"],
];

const diffColors = {
  Easy:   { bg: "rgba(16,185,129,0.08)",  border: "rgba(16,185,129,0.25)",  text: "#059669" },
  Medium: { bg: "rgba(245,158,11,0.08)",  border: "rgba(245,158,11,0.25)",  text: "#d97706" },
  Hard:   { bg: "rgba(239,68,68,0.08)",   border: "rgba(239,68,68,0.25)",   text: "#dc2626" },
};

export default function InterviewSetup({ onClose }) {
  const navigate   = useNavigate();
  const overlayRef = useRef(null);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  const [domain,      setDomain]      = useState("");
  const [skills,      setSkills]      = useState([]);
  const [difficulty,  setDifficulty]  = useState("Medium");
  const [interviewType, setInterviewType] = useState("mixed");
  const [customSkill, setCustomSkill] = useState("");
  const [loading,     setLoading]     = useState(false);
  const [errors,      setErrors]      = useState({});
  const [step,        setStep]        = useState(1);

  const profileSkills = (() => {
    try {
      const p = JSON.parse(localStorage.getItem("cognix_profile") || "{}");
      return (p.skills || "").split(/[,;·|]+/).map((s) => s.trim()).filter(Boolean);
    } catch { return []; }
  })();

  const suggestedSkills = DOMAIN_SKILLS[domain] || [];

  useEffect(() => {
    if (!domain) return;
    const matched = profileSkills.filter((s) =>
      suggestedSkills.some((ds) => ds.toLowerCase().includes(s.toLowerCase()) || s.toLowerCase().includes(ds.toLowerCase()))
    );
    setSkills((prev) => [...new Set([...prev, ...matched])]);
  }, [domain]);

  const toggleSkill = (skill) => {
    setSkills((prev) => prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]);
    setErrors((e) => ({ ...e, skills: "" }));
  };

  const addCustomSkill = () => {
    const s = customSkill.trim();
    if (s && !skills.includes(s)) { setSkills((prev) => [...prev, s]); setCustomSkill(""); }
  };

  const removeSkill = (skill) => setSkills((prev) => prev.filter((s) => s !== skill));

  const validate = () => {
    const e = {};
    if (!domain)        e.domain = "Please select a domain.";
    if (!skills.length) e.skills = "Select at least one skill or topic.";
    setErrors(e);
    return !Object.keys(e).length;
  };

  const handleStart = async () => {
    if (!validate()) return;
    setLoading(true);
    setStep(2);
    sessionStorage.setItem("cognix_interview_setup", JSON.stringify({ domain, skills, difficulty, interviewType }));
    try {
      const user = JSON.parse(localStorage.getItem("cognix_user") || "{}");
      const res  = await interviewAPI.startSession({ domain, skills, difficulty, interview_type: interviewType, user_id: user.id, mode: "live", title: `${domain} — ${difficulty}` });
      navigate(`/interview?session=${res.data.session_id}`);
    } catch (error) {
      setErrors((current) => ({
        ...current,
        start: error.response?.data?.detail || "Could not start the interview. Check your connection and try again.",
      }));
      setStep(1);
    } finally {
      setLoading(false);
    }
  };

  const handleOverlayClick = (e) => { if (e.target === overlayRef.current) onClose(); };

  return ReactDOM.createPortal(
    <div ref={overlayRef} onClick={handleOverlayClick} className="fixed inset-0 flex items-center justify-center px-4"
      style={{ background: "rgba(15,23,42,0.45)", backdropFilter: "blur(8px)", zIndex: 9999 }}>
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl animate-slide-up"
        style={{ background: "rgba(255,255,255,0.98)", border: "1px solid rgba(99,102,241,0.2)", boxShadow: "0 8px 40px rgba(99,102,241,0.15), 0 24px 80px rgba(0,0,0,0.12)" }}>

        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b" style={{ borderColor: "rgba(99,102,241,0.1)" }}>
          <div>
            <p className="text-xs font-semibold text-indigo-500 uppercase tracking-widest mb-1">Step {step} of 2</p>
            <h2 className="text-2xl font-bold text-slate-800">
              {step === 1 ? "Customize Your Interview" : "Setting Up..."}
            </h2>
            <p className="text-slate-500 text-sm mt-1">
              {step === 1 ? "Choose your domain and topics for personalized questions" : "Generating your personalized interview questions"}
            </p>
          </div>
          <button onClick={onClose}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 transition-colors"
            style={{ background: "rgba(99,102,241,0.06)", border: "1px solid rgba(99,102,241,0.15)" }}>✕</button>
        </div>

        {step === 2 ? (
          <div className="flex flex-col items-center justify-center py-20 px-6">
            <div className="relative mb-6">
              <div className="w-16 h-16 rounded-full border-2 border-indigo-200 border-t-indigo-500 animate-spin" />
              <div className="absolute inset-2 rounded-full border-2 border-violet-200 border-b-violet-500 animate-spin" style={{ animationDirection: "reverse", animationDuration: "0.6s" }} />
            </div>
            <p className="text-slate-800 font-semibold text-lg mb-2">Preparing your interview</p>
            <p className="text-slate-500 text-sm text-center max-w-xs">
              Generating {difficulty.toLowerCase()} questions for <span className="text-indigo-600">{domain}</span>
            </p>
            <div className="flex flex-wrap gap-2 mt-4 justify-center">
              {skills.map((s) => <span key={s} className="stat-pill text-xs">{s}</span>)}
            </div>
          </div>
        ) : (
          <div className="p-6 flex flex-col gap-7">

            {/* Domain */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-3">Domain <span className="text-red-500">*</span></label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {DOMAINS.map((d) => (
                  <button key={d} onClick={() => { setDomain(d); setSkills([]); setErrors((e) => ({ ...e, domain: "" })); }}
                    className="flex items-center gap-3 p-3.5 rounded-xl text-left transition-all duration-200"
                    style={{
                      background: domain === d ? "rgba(99,102,241,0.08)" : "rgba(248,250,252,0.9)",
                      border: `1px solid ${domain === d ? "rgba(99,102,241,0.35)" : "rgba(99,102,241,0.1)"}`,
                      boxShadow: domain === d ? "0 0 16px rgba(99,102,241,0.1)" : "none",
                    }}>
                    <span className="text-xl">
                      {d === "Web Development" ? "🌐" : d === "AI / ML" ? "🤖" : d === "Data Structures & Algorithms" ? "🧮" : d === "Core Computer Science" ? "💻" : "🤝"}
                    </span>
                    <span className="text-sm font-medium" style={{ color: domain === d ? "#4f46e5" : "#64748b" }}>{d}</span>
                    {domain === d && <span className="ml-auto text-indigo-500 text-xs">✓</span>}
                  </button>
                ))}
              </div>
              {errors.domain && <p className="text-red-500 text-xs mt-2 flex items-center gap-1">⚠ {errors.domain}</p>}
            </div>

            {/* Skills */}
            {domain && (
              <div className="animate-fade-in">
                <label className="block text-sm font-semibold text-slate-700 mb-1">Skills / Topics <span className="text-red-500">*</span></label>
                <p className="text-slate-400 text-xs mb-3">Click to select. Add custom topics below.</p>
                <div className="flex flex-wrap gap-2 mb-4">
                  {suggestedSkills.map((s) => (
                    <button key={s} onClick={() => toggleSkill(s)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150"
                      style={{
                        background: skills.includes(s) ? "rgba(99,102,241,0.1)" : "rgba(248,250,252,0.9)",
                        border: `1px solid ${skills.includes(s) ? "rgba(99,102,241,0.35)" : "rgba(99,102,241,0.12)"}`,
                        color: skills.includes(s) ? "#4f46e5" : "#64748b",
                        transform: skills.includes(s) ? "scale(1.05)" : "scale(1)",
                      }}>
                      {skills.includes(s) ? "✓ " : ""}{s}
                    </button>
                  ))}
                </div>

                {profileSkills.length > 0 && (
                  <div className="mb-4 p-3 rounded-xl" style={{ background: "rgba(6,182,212,0.05)", border: "1px solid rgba(6,182,212,0.15)" }}>
                    <p className="text-xs font-semibold text-cyan-600 mb-2">📄 From your resume</p>
                    <div className="flex flex-wrap gap-2">
                      {profileSkills.map((s) => (
                        <button key={s} onClick={() => toggleSkill(s)}
                          className="px-3 py-1 rounded-lg text-xs font-medium transition-all duration-150"
                          style={{
                            background: skills.includes(s) ? "rgba(6,182,212,0.12)" : "rgba(6,182,212,0.04)",
                            border: `1px solid ${skills.includes(s) ? "rgba(6,182,212,0.35)" : "rgba(6,182,212,0.15)"}`,
                            color: skills.includes(s) ? "#0891b2" : "#64748b",
                          }}>
                          {skills.includes(s) ? "✓ " : ""}{s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex gap-2">
                  <input className="input-field text-sm flex-1" placeholder="Add custom topic..."
                    value={customSkill} onChange={(e) => setCustomSkill(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addCustomSkill()} />
                  <button onClick={addCustomSkill}
                    className="px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200"
                    style={{ background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.2)", color: "#6366f1" }}>
                    + Add
                  </button>
                </div>

                {skills.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {skills.map((s) => (
                      <span key={s} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold"
                        style={{ background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.2)", color: "#4f46e5" }}>
                        {s}
                        <button onClick={() => removeSkill(s)} className="text-indigo-400 hover:text-red-500 transition-colors">×</button>
                      </span>
                    ))}
                  </div>
                )}
                {errors.skills && <p className="text-red-500 text-xs mt-2 flex items-center gap-1">⚠ {errors.skills}</p>}
              </div>
            )}

            {/* Difficulty */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-3">Interview Type</label>
              <div className="grid grid-cols-3 gap-2" role="group" aria-label="Interview type">
                {INTERVIEW_TYPES.map(([value, label]) => (
                  <button key={value} type="button" aria-pressed={interviewType === value}
                    onClick={() => setInterviewType(value)}
                    className="py-3 rounded-xl text-sm font-semibold transition-colors"
                    style={{
                      background: interviewType === value ? "rgba(6,182,212,0.1)" : "rgba(248,250,252,0.9)",
                      border: `1px solid ${interviewType === value ? "rgba(6,182,212,0.35)" : "rgba(99,102,241,0.1)"}`,
                      color: interviewType === value ? "#0e7490" : "#64748b",
                    }}>
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Difficulty */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-3">
                Difficulty Level <span className="text-slate-400 text-xs font-normal">(optional)</span>
              </label>
              <div className="flex gap-3">
                {DIFFICULTIES.map((d) => {
                  const c = diffColors[d];
                  return (
                    <button key={d} onClick={() => setDifficulty(d)}
                      className="flex-1 py-3 rounded-xl text-sm font-bold transition-all duration-200"
                      style={{
                        background: difficulty === d ? c.bg : "rgba(248,250,252,0.9)",
                        border: `1px solid ${difficulty === d ? c.border : "rgba(99,102,241,0.1)"}`,
                        color: difficulty === d ? c.text : "#94a3b8",
                      }}>
                      {d === "Easy" ? "🟢" : d === "Medium" ? "🟡" : "🔴"} {d}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Preview */}
            {domain && skills.length > 0 && (
              <div className="p-4 rounded-xl animate-fade-in" style={{ background: "rgba(99,102,241,0.05)", border: "1px solid rgba(99,102,241,0.15)" }}>
                <p className="text-xs font-semibold text-indigo-500 uppercase tracking-widest mb-3">Interview Preview</p>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div>
                    <p className="text-slate-500 text-xs mb-1">Domain</p>
                    <p className="text-slate-800 text-xs font-semibold">{domain}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 text-xs mb-1">Topics</p>
                    <p className="text-slate-800 text-xs font-semibold">{skills.length} selected</p>
                  </div>
                  <div>
                    <p className="text-slate-500 text-xs mb-1">Difficulty</p>
                    <p className="text-xs font-bold" style={{ color: diffColors[difficulty].text }}>{difficulty}</p>
                  </div>
                </div>
              </div>
            )}

            {/* CTA */}
            {errors.start && <p role="alert" className="text-red-600 text-sm">{errors.start}</p>}
            <div className="flex gap-3 pt-2">
              <button onClick={onClose} className="btn-secondary flex-1 py-4">Cancel</button>
              <button onClick={handleStart} disabled={loading} className="btn-primary flex-1 py-4 flex items-center justify-center gap-2">
                {loading ? (
                  <><span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />Starting...</>
                ) : <>🎙️ Start Interview</>}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
