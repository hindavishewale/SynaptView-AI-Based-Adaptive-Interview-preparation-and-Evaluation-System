import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { interviewAPI } from "../api/client";
import Navbar from "../components/Navbar";
import ScoreCard from "../components/ScoreCard";
import AlertBadge from "../components/AlertBadge";
import EmotionChart from "../components/EmotionChart";

const STRUCTURE_ALL = ["Introduction", "Explanation", "Example", "Conclusion"];

const stateColors = {
  "Not measured":       { color: "#64748b", bg: "rgba(100,116,139,0.07)", border: "rgba(100,116,139,0.2)" },
  "Confident":           { color: "#059669", bg: "rgba(16,185,129,0.07)",  border: "rgba(16,185,129,0.2)"  },
  "Neutral":             { color: "#2563eb", bg: "rgba(37,99,235,0.07)",   border: "rgba(37,99,235,0.2)"   },
  "Hesitant":            { color: "#d97706", bg: "rgba(245,158,11,0.07)",  border: "rgba(245,158,11,0.2)"  },
  "Nervous":             { color: "#dc2626", bg: "rgba(239,68,68,0.07)",   border: "rgba(239,68,68,0.2)"   },
  "Nervous + Uncertain": { color: "#dc2626", bg: "rgba(239,68,68,0.07)",   border: "rgba(239,68,68,0.2)"   },
};
const confColors = {
  High:   { color: "#059669", bg: "rgba(16,185,129,0.07)",  border: "rgba(16,185,129,0.2)"  },
  Medium: { color: "#d97706", bg: "rgba(245,158,11,0.07)",  border: "rgba(245,158,11,0.2)"  },
  Low:    { color: "#dc2626", bg: "rgba(239,68,68,0.07)",   border: "rgba(239,68,68,0.2)"   },
};
const perfColors = {
  Good:    { color: "#059669", bg: "rgba(16,185,129,0.07)",  border: "rgba(16,185,129,0.2)"  },
  Average: { color: "#d97706", bg: "rgba(245,158,11,0.07)",  border: "rgba(245,158,11,0.2)"  },
  Poor:    { color: "#dc2626", bg: "rgba(239,68,68,0.07)",   border: "rgba(239,68,68,0.2)"   },
  "—":     { color: "#64748b", bg: "rgba(100,116,139,0.07)", border: "rgba(100,116,139,0.2)" },
};
const weakColors = {
  "Communication Weak": { color: "#2563eb", icon: "💬" },
  "Confidence Weak":    { color: "#7c3aed", icon: "🎯" },
  "Content Weak":       { color: "#d97706", icon: "📝" },
  "—":                  { color: "#6366f1", icon: "📊" },
};

const scoreDot = (val) => val >= 7 ? "#059669" : val >= 4 ? "#d97706" : "#dc2626";

export default function Results() {
  const { sessionId } = useParams();
  const [allResults, setAllResults] = useState([]);
  const [activeIdx,  setActiveIdx]  = useState(0);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState(false);

  useEffect(() => {
    if (!sessionId) { setError(true); setLoading(false); return; }
    const t = setTimeout(() => {
      interviewAPI.getResults(sessionId)
        .then((res) => {
          const data = res.data;
          if (data?.all_answers?.length) { setAllResults(data.all_answers); setActiveIdx(data.all_answers.length - 1); }
          else if (data?.state) { setAllResults([data]); setActiveIdx(0); }
          else setError(true);
        })
        .catch(() => setError(true))
        .finally(() => setLoading(false));
    }, 800);
    return () => clearTimeout(t);
  }, [sessionId]);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center"><div className="spinner mx-auto mb-4" /><p className="text-slate-500 text-sm">Loading results...</p></div>
    </div>
  );

  if (error || !allResults.length) return (
    <div className="min-h-screen flex items-center justify-center">
      <Navbar />
      <div className="card-neon text-center p-12 max-w-md">
        <div className="text-5xl mb-4">⚠️</div>
        <p className="text-slate-800 font-semibold text-lg mb-2">No results yet</p>
        <p className="text-slate-500 text-sm mb-6">Complete an interview session to see your analysis here.</p>
        <Link to="/dashboard" className="btn-primary">← Dashboard</Link>
      </div>
    </div>
  );

  const r = allResults[activeIdx] || allResults[0];

  const getStateColor = (state) => {
    if (!state) return stateColors["Not measured"];
    if (stateColors[state]) return stateColors[state];
    const s = state.toLowerCase();
    if (s.includes("confident")) return stateColors["Confident"];
    if (s.includes("nervous") || s.includes("uncertain")) return stateColors["Nervous"];
    if (s.includes("hesitant")) return stateColors["Hesitant"];
    return stateColors["Neutral"];
  };

  const displayState = r.state || "Not measured";
  const sc = getStateColor(displayState);
  const cc = confColors[r.confidence]  || confColors["Low"];
  const pc = perfColors[r.performance] || perfColors["—"];
  const wc = weakColors[r.weak_area]   || weakColors["—"];
  const scores     = r.scores              || { communication: 0, confidence: 0, answer_quality: 0 };
  const alerts     = r.alerts              || [];
  const mistakes   = r.mistakes            || [];
  const missing    = r.structure_missing   || [];
  const commIssues = r.communication_issues || [];
  const improvements = r.improvements     || [];
  const faceEmo    = r.face_emotions       || {};
  const voiceEmo   = r.voice_emotions      || {};
  const readiness  = typeof r.readiness_score === "number"
    ? r.readiness_score
    : Math.round((scores.communication * 0.3 + scores.confidence * 0.35 + scores.answer_quality * 0.35) * 10);

  return (
    <div className="min-h-screen pt-24 px-6 pb-16 relative">
      <Navbar />
      <div className="orb orb-purple w-[350px] h-[350px] top-0 right-0 opacity-20 pointer-events-none" />

      <div className="max-w-5xl mx-auto" key={activeIdx}>

        {/* Header */}
        <div className="flex items-center justify-between mb-6 animate-slide-up">
          <div>
            <h1 className="text-3xl font-bold text-slate-800 mb-1">Answer Analysis</h1>
            <p className="text-slate-500 text-sm">
              {allResults.length} question{allResults.length > 1 ? "s" : ""} evaluated
              {r.ml_models_used && <span className="ml-2 text-green-600 text-xs">· 🤖 ML Active</span>}
            </p>
          </div>
          <Link to={`/report/${sessionId}`} className="btn-primary">Full Report →</Link>
        </div>

        {/* Question tabs */}
        {allResults.length > 1 && (
          <div className="flex flex-wrap gap-2 mb-5">
            {allResults.map((ans, i) => {
              const s = ans.scores || {};
              const avg = ((s.communication || 0) + (s.confidence || 0) + (s.answer_quality || 0)) / 3;
              return (
                <button key={i} onClick={() => setActiveIdx(i)}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200"
                  style={{
                    background: activeIdx === i ? "rgba(99,102,241,0.1)" : "rgba(248,250,252,0.9)",
                    border: `1px solid ${activeIdx === i ? "rgba(99,102,241,0.35)" : "rgba(99,102,241,0.12)"}`,
                    color: activeIdx === i ? "#4f46e5" : "#64748b",
                  }}>
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ background: scoreDot(avg) }} />
                  Q{i + 1}
                </button>
              );
            })}
          </div>
        )}

        {/* Current question */}
        {r.question && (
          <div className="card-neon mb-5 animate-fade-in" key={activeIdx}>
            <div className="flex items-center gap-2 mb-2">
              <span className={r.question_type === "HR" ? "tag tag-hr" : "tag tag-tech"}>{r.question_type || "HR"}</span>
              <p className="text-xs text-slate-400">Question {activeIdx + 1} of {allResults.length}</p>
            </div>
            <p className="text-slate-800 font-medium text-lg leading-relaxed">{r.question}</p>
          </div>
        )}

        {/* State / Confidence / Performance / Weak Area */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
          <div className="rounded-2xl p-4" style={{ background: sc.bg, border: `1px solid ${sc.border}` }}>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-1">State</p>
            <p className="text-base font-black leading-tight" style={{ color: sc.color }}>{displayState}</p>
            <p className="text-xs text-slate-400 mt-1 leading-tight">{r.state_justification?.split(".")[0] || ""}</p>
          </div>
          <div className="rounded-2xl p-4" style={{ background: cc.bg, border: `1px solid ${cc.border}` }}>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-1">Confidence</p>
            <p className="text-base font-black" style={{ color: cc.color }}>{r.confidence || "—"}</p>
            <p className="text-xs text-slate-400 mt-1">Score: {r.confidence_score != null ? (r.confidence_score * 100).toFixed(0) + "%" : "—"}</p>
          </div>
          <div className="rounded-2xl p-4" style={{ background: pc.bg, border: `1px solid ${pc.border}` }}>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-1">Performance</p>
            <p className="text-base font-black" style={{ color: pc.color }}>{r.performance || "—"}</p>
            <p className="text-xs text-slate-400 mt-1">{r.ml_models_used ? "ML model prediction" : "Rule-based assessment"}</p>
          </div>
          <div className="rounded-2xl p-4" style={{ background: `${wc.color}0d`, border: `1px solid ${wc.color}25` }}>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-1">Weak Area</p>
            <p className="text-sm font-bold" style={{ color: wc.color }}>{wc.icon} {r.weak_area || "—"}</p>
            <p className="text-xs text-slate-400 mt-1">Focus here first</p>
          </div>
        </div>

        {/* Readiness bar */}
        <div className="card-neon mb-5 p-5">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest">🎯 Interview Readiness</p>
            <span className="text-2xl font-black gradient-text-purple">{readiness}%</span>
          </div>
          <div className="w-full h-2.5 rounded-full" style={{ background: "rgba(99,102,241,0.1)" }}>
            <div className="h-2.5 rounded-full transition-all duration-1000"
              style={{
                width: `${readiness}%`,
                background: readiness >= 70 ? "linear-gradient(90deg,#10b981,#34d399)" : readiness >= 40 ? "linear-gradient(90deg,#f59e0b,#fbbf24)" : "linear-gradient(90deg,#ef4444,#f87171)",
              }} />
          </div>
          <p className="text-xs text-slate-400 mt-1.5">
            {readiness >= 70 ? "Ready — maintain consistency." : readiness >= 40 ? "Approaching readiness — address identified weak areas." : "Needs preparation — follow the improvement roadmap."}
          </p>
        </div>

        {/* Score cards */}
        <div className="grid md:grid-cols-3 gap-4 mb-5">
          <ScoreCard label="Communication" score={scores.communication}  icon="💬" />
          <ScoreCard label="Confidence"    score={scores.confidence}     icon="🎯" />
          <ScoreCard label="Answer Quality" score={scores.answer_quality} icon="📝" />
        </div>

        {/* Alerts */}
        {alerts.length > 0 && (
          <div className="card mb-5">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-3">⚡ Real-Time Alerts</p>
            <div className="flex flex-wrap gap-2">
              {alerts.map((a, i) => <AlertBadge key={i} message={a.message} severity={a.severity} />)}
            </div>
          </div>
        )}

        {/* Mistakes + Structure */}
        <div className="grid md:grid-cols-2 gap-5 mb-5">
          <div className="card" style={{ borderColor: "rgba(239,68,68,0.12)" }}>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-3">❌ What Went Wrong</p>
            {mistakes.length === 0
              ? <p className="text-green-600 text-sm">✓ No major issues detected</p>
              : <ul className="flex flex-col gap-2">
                  {mistakes.map((m, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm">
                      <span className="w-5 h-5 rounded-full flex items-center justify-center text-xs shrink-0 mt-0.5"
                        style={{ background: "rgba(239,68,68,0.1)", color: "#dc2626" }}>✕</span>
                      <span className="text-slate-600 leading-relaxed">{m}</span>
                    </li>
                  ))}
                </ul>
            }
          </div>
          <div className="card">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-3">🏗️ Answer Structure</p>
            <div className="flex flex-col gap-2">
              {STRUCTURE_ALL.map((s) => {
                const isMissing = missing.includes(s);
                return (
                  <div key={s} className="flex items-center justify-between p-2.5 rounded-xl"
                    style={{ background: isMissing ? "rgba(239,68,68,0.04)" : "rgba(16,185,129,0.04)" }}>
                    <span className="text-slate-600 text-sm">{s}</span>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-lg"
                      style={{
                        color: isMissing ? "#dc2626" : "#059669",
                        background: isMissing ? "rgba(239,68,68,0.08)" : "rgba(16,185,129,0.08)",
                        border: `1px solid ${isMissing ? "rgba(239,68,68,0.2)" : "rgba(16,185,129,0.2)"}`,
                      }}>
                      {isMissing ? "Missing" : "✓ Present"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Communication metrics */}
        {commIssues.length > 0 && (
          <div className="card mb-5">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-3">📊 Communication Metrics</p>
            <div className="grid md:grid-cols-2 gap-3">
              {commIssues.map((c, i) => {
                const isOk = ["Optimal", "Normal", "Acceptable"].includes(c.status);
                return (
                  <div key={i} className="flex items-center justify-between p-3 rounded-xl"
                    style={{
                      background: isOk ? "rgba(16,185,129,0.04)" : "rgba(239,68,68,0.04)",
                      border: `1px solid ${isOk ? "rgba(16,185,129,0.12)" : "rgba(239,68,68,0.12)"}`,
                    }}>
                    <span className="text-slate-500 text-sm font-medium">{c.metric}</span>
                    <div className="text-right">
                      <span className="text-slate-800 font-bold text-sm">{c.value}</span>
                      <p className="text-xs mt-0.5" style={{ color: isOk ? "#059669" : "#dc2626" }}>{c.status}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Emotion chart */}
        <div className="mb-5"><EmotionChart faceEmotions={faceEmo} voiceEmotions={voiceEmo} /></div>

        {/* Improvements */}
        {improvements.length > 0 && (
          <div className="card mb-5" style={{ borderColor: "rgba(99,102,241,0.15)" }}>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-4">🚀 Improvement Steps</p>
            <ol className="flex flex-col gap-3">
              {improvements.map((imp, i) => (
                <li key={i} className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 text-white"
                    style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)" }}>{i + 1}</div>
                  <p className="text-slate-600 text-sm leading-relaxed pt-0.5">{imp}</p>
                </li>
              ))}
            </ol>
          </div>
        )}

        {/* Answer Comparison */}
        <div className="card mb-5" style={{ borderColor: "rgba(16,185,129,0.12)" }}>
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-5">🔍 Answer Comparison</p>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="rounded-2xl p-4" style={{ background: "rgba(37,99,235,0.04)", border: "1px solid rgba(37,99,235,0.12)" }}>
              <div className="flex items-center gap-2 mb-3">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ background: r.actual_answer?.trim().length > 10 ? "#2563eb" : "#94a3b8" }} />
                <p className="text-xs font-bold text-blue-600/70 uppercase tracking-widest">Your Answer</p>
                {r.wpm > 0 && (
                  <span className="ml-auto text-xs px-2 py-0.5 rounded-full"
                    style={{ background: "rgba(37,99,235,0.08)", color: "#2563eb", border: "1px solid rgba(37,99,235,0.15)" }}>
                    {Math.round(r.wpm)} WPM
                  </span>
                )}
              </div>
              {r.actual_answer?.trim().length > 0 ? (
                <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">{r.actual_answer.trim()}</p>
              ) : (
                <div className="flex flex-col items-center py-6 gap-2">
                  <span className="text-3xl">🎙️</span>
                  <p className="text-xs text-slate-400 text-center leading-relaxed">
                    Transcript not captured.<br /><span className="text-amber-600">Use Chrome</span> + allow mic for live transcript.
                  </p>
                </div>
              )}
            </div>
            <div className="rounded-2xl p-4" style={{ background: "rgba(16,185,129,0.04)", border: "1px solid rgba(16,185,129,0.12)" }}>
              <div className="flex items-center gap-2 mb-3">
                <span className="w-2 h-2 rounded-full shrink-0 bg-green-500" />
                <p className="text-xs font-bold text-emerald-600/70 uppercase tracking-widest">Expected Answer</p>
                <span className="ml-auto text-xs px-2 py-0.5 rounded-full"
                  style={{ background: "rgba(16,185,129,0.08)", color: "#059669", border: "1px solid rgba(16,185,129,0.15)" }}>
                  {r.question_type === "Technical" ? "Technical" : "Behavioral"}
                </span>
              </div>
              {r.expected_answer
                ? <p className="text-sm text-slate-600 leading-relaxed">{r.expected_answer}</p>
                : <p className="text-xs text-slate-400 italic">Expected answer not available.</p>}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 mt-4">
            {[["Communication", scores.communication, "#8b5cf6"], ["Confidence", scores.confidence, "#6366f1"], ["Answer Quality", scores.answer_quality, "#10b981"]].map(([label, val, color]) => (
              <div key={label} className="rounded-xl p-3 text-center"
                style={{ background: "rgba(248,250,252,0.9)", border: "1px solid rgba(99,102,241,0.08)" }}>
                <div className="text-xl font-bold" style={{ color }}>{val ?? 0}</div>
                <div className="text-xs text-slate-400 mt-0.5">{label}</div>
                <div className="h-1.5 rounded-full mt-2" style={{ background: "rgba(99,102,241,0.08)" }}>
                  <div className="h-1.5 rounded-full transition-all duration-700"
                    style={{ width: `${((val ?? 0) / 10) * 100}%`, background: color }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* All questions summary */}
        {allResults.length > 1 && (
          <div className="card" style={{ borderColor: "rgba(99,102,241,0.12)" }}>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-4">📋 All Questions Summary</p>
            <div className="flex flex-col gap-2">
              {allResults.map((ans, i) => {
                const s = ans.scores || {};
                const avg = ((s.communication || 0) + (s.confidence || 0) + (s.answer_quality || 0)) / 3;
                const isActive = activeIdx === i;
                return (
                  <button key={i} onClick={() => setActiveIdx(i)}
                    className="flex items-center justify-between p-3 rounded-xl text-left transition-all duration-200"
                    style={{
                      background: isActive ? "rgba(99,102,241,0.07)" : "rgba(248,250,252,0.9)",
                      border: `1px solid ${isActive ? "rgba(99,102,241,0.25)" : "rgba(99,102,241,0.08)"}`,
                    }}>
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold shrink-0"
                        style={{ background: "rgba(99,102,241,0.1)", color: "#4f46e5" }}>{i + 1}</span>
                      <p className="text-slate-600 text-sm truncate">{ans.question || `Question ${i + 1}`}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 ml-3">
                      <div className="hidden md:flex gap-2 text-xs text-slate-400">
                        <span>C:{(s.communication||0).toFixed(1)}</span>
                        <span>Cf:{(s.confidence||0).toFixed(1)}</span>
                        <span>Q:{(s.answer_quality||0).toFixed(1)}</span>
                      </div>
                      <span className="text-sm font-bold" style={{ color: scoreDot(avg) }}>{avg.toFixed(1)}/10</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
