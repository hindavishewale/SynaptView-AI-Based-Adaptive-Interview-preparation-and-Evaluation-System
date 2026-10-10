import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { interviewAPI } from "../api/client";
import Navbar from "../components/Navbar";
import InterviewSetup from "../components/InterviewSetup";

const actionCards = [
  {
    icon: "🎙️",
    title: "Start Interview",
    desc: "Begin a live AI-powered session",
    gradient: "linear-gradient(135deg, rgba(99,102,241,0.1), rgba(139,92,246,0.06))",
    border: "rgba(99,102,241,0.25)",
    glow: "rgba(99,102,241,0.15)",
    action: "start",
  },
  {
    icon: "📈",
    title: "My Progress",
    desc: "Track improvement over time",
    gradient: "linear-gradient(135deg, rgba(6,182,212,0.08), rgba(14,165,233,0.04))",
    border: "rgba(6,182,212,0.2)",
    glow: "rgba(6,182,212,0.12)",
    action: "progress",
    to: "/progress",
  },
];

export default function Dashboard() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("cognix_user") || "{}");
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showSetup, setShowSetup] = useState(false);

  useEffect(() => {
    interviewAPI.getSessions()
      .then((r) => setSessions(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleStart = () => setShowSetup(true);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <div className="min-h-screen pt-24 px-6 pb-16 relative">
      <Navbar />
      {showSetup && <InterviewSetup onClose={() => setShowSetup(false)} />}

      <div className="orb orb-purple w-[400px] h-[400px] top-0 right-0 opacity-30 pointer-events-none" />
      <div className="orb orb-cyan w-[300px] h-[300px] bottom-20 left-0 opacity-20 pointer-events-none" style={{ animationDelay: "3s" }} />

      <div className="max-w-6xl mx-auto">

        {/* Header */}
        <div className="mb-10 animate-slide-up">
          <p className="text-slate-500 text-sm font-medium mb-1">{greeting} 👋</p>
          <h1 className="text-4xl font-bold text-slate-800">
            {user.name || "Candidate"}{" "}
            <span className="gradient-text">Dashboard</span>
          </h1>
          <p className="text-slate-500 mt-2 text-sm">
            {sessions.length > 0
              ? `${sessions.length} session${sessions.length > 1 ? "s" : ""} completed · Keep improving`
              : "Ready to start your first interview session?"}
          </p>
        </div>

        {/* Action cards */}
        <div className="grid md:grid-cols-2 gap-5 mb-12 max-w-2xl">
          {actionCards.map((c) => (
            c.to ? (
              <Link key={c.title} to={c.to}
                className="text-left p-6 rounded-2xl transition-all duration-300 group cursor-pointer block"
                style={{ background: c.gradient, border: `1px solid ${c.border}`, boxShadow: "0 4px 20px rgba(0,0,0,0.06)" }}
                onMouseEnter={(e) => { e.currentTarget.style.boxShadow = `0 12px 36px rgba(0,0,0,0.1), 0 0 20px ${c.glow}`; e.currentTarget.style.transform = "translateY(-4px)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.boxShadow = "0 4px 20px rgba(0,0,0,0.06)"; e.currentTarget.style.transform = "translateY(0)"; }}
              >
                <div className="text-4xl mb-4 transition-transform duration-300 group-hover:scale-110 inline-block">{c.icon}</div>
                <h3 className="text-lg font-bold text-slate-800 mb-1">{c.title}</h3>
                <p className="text-slate-500 text-sm">{c.desc}</p>
              </Link>
            ) : (
              <button key={c.title} onClick={c.action === "start" ? handleStart : undefined}
                className="text-left p-6 rounded-2xl transition-all duration-300 group cursor-pointer"
                style={{ background: c.gradient, border: `1px solid ${c.border}`, boxShadow: "0 4px 20px rgba(0,0,0,0.06)" }}
                onMouseEnter={(e) => { e.currentTarget.style.boxShadow = `0 12px 36px rgba(0,0,0,0.1), 0 0 20px ${c.glow}`; e.currentTarget.style.transform = "translateY(-4px)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.boxShadow = "0 4px 20px rgba(0,0,0,0.06)"; e.currentTarget.style.transform = "translateY(0)"; }}
              >
                <div className="text-4xl mb-4 transition-transform duration-300 group-hover:scale-110 inline-block">{c.icon}</div>
                <h3 className="text-lg font-bold text-slate-800 mb-1">{c.title}</h3>
                <p className="text-slate-500 text-sm">{c.desc}</p>
              </button>
            )
          ))}
        </div>

        {/* Sessions */}
        <div>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-slate-800">Past Sessions</h2>
            {sessions.length > 0 && <span className="stat-pill">{sessions.length} total</span>}
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20"><div className="spinner" /></div>
          ) : sessions.length === 0 ? (
            <div className="card-neon text-center py-16">
              <div className="text-6xl mb-4">🎯</div>
              <p className="text-slate-800 font-semibold text-lg mb-2">No sessions yet</p>
              <p className="text-slate-500 text-sm mb-6">Start your first AI interview to see results here</p>
              <button onClick={handleStart} className="btn-primary">Start Interview →</button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {sessions.map((s, i) => (
                <div key={s.id}
                  className="flex items-center justify-between p-5 rounded-2xl transition-all duration-200"
                  style={{ background: "rgba(255,255,255,0.75)", border: "1px solid rgba(99,102,241,0.1)" }}
                  onMouseEnter={(e) => { e.currentTarget.style.borderColor = "rgba(99,102,241,0.25)"; e.currentTarget.style.background = "rgba(99,102,241,0.04)"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = "rgba(99,102,241,0.1)"; e.currentTarget.style.background = "rgba(255,255,255,0.75)"; }}
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold text-indigo-600"
                      style={{ background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.2)" }}>
                      #{i + 1}
                    </div>
                    <div>
                      <p className="text-slate-800 font-semibold text-sm">{s.title || `Interview Session #${s.id}`}</p>
                      <p className="text-slate-500 text-xs mt-0.5">
                        {new Date(s.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                        {" · "}{s.question_count || 0} questions
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="hidden md:flex items-center gap-2">
                      <span className="text-xs text-slate-500">Comm</span>
                      <span className="text-sm font-bold" style={{
                        color: (s.avg_communication || 0) >= 7 ? "#059669" : (s.avg_communication || 0) >= 4 ? "#d97706" : "#dc2626"
                      }}>
                        {s.avg_communication || "—"}/10
                      </span>
                    </div>
                    <span className="stat-pill" style={{
                      color: s.status === "completed" ? "#059669" : "#d97706",
                      background: s.status === "completed" ? "rgba(16,185,129,0.08)" : "rgba(245,158,11,0.08)",
                      borderColor: s.status === "completed" ? "rgba(16,185,129,0.2)" : "rgba(245,158,11,0.2)",
                    }}>
                      {s.status}
                    </span>
                    <Link to={`/report/${s.id}`} className="btn-primary text-xs px-4 py-2">Report →</Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
