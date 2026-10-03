import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { interviewAPI } from "../api/client";
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, Tooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Cell,
} from "recharts";
import Navbar from "../components/Navbar";
import ScoreCard from "../components/ScoreCard";

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="px-3 py-2 rounded-xl text-xs shadow-lg"
      style={{ background: "rgba(255,255,255,0.97)", border: "1px solid rgba(99,102,241,0.2)" }}>
      <p className="text-slate-700 font-semibold mb-1">{label}</p>
      {payload.map((p) => <p key={p.name} style={{ color: p.color }}>{p.name}: {p.value}</p>)}
    </div>
  );
};

export default function FinalReport() {
  const { sessionId } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    interviewAPI.getFinalReport(sessionId)
      .then((r) => setReport(r.data))
      .catch((requestError) => setError(requestError.response?.data?.detail || "Could not load the report for this interview."))
      .finally(() => setLoading(false));
  }, [sessionId]);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center"><div className="spinner mx-auto mb-4" /><p className="text-slate-500 text-sm">Generating final report...</p></div>
    </div>
  );

  if (error || !report) return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center">
      <p role="alert" className="text-slate-700 mb-5">{error || "No report is available for this interview."}</p>
      <Link to="/dashboard" className="btn-primary">Return to dashboard</Link>
    </div>
  );

  const r = report;
  const nlp = r.nlp_analysis || {};
  const srs = nlp.skill_reliability_score || {};
  const srsBreakdown = srs.breakdown || {};
  const radarData = [
    { axis: "Communication",  score: r.scores.communication * 10 },
    { axis: "Confidence",     score: r.scores.confidence * 10 },
    { axis: "Answer Quality", score: r.scores.answer_quality * 10 },
  ];
  const barColors = ["#8b5cf6", "#6366f1", "#10b981"];

  return (
    <div className="min-h-screen pt-24 px-6 pb-16 relative">
      <Navbar />
      <div className="orb orb-purple w-[400px] h-[400px] top-0 right-0 opacity-20 pointer-events-none" />
      <div className="orb orb-cyan w-[300px] h-[300px] bottom-0 left-0 opacity-15 pointer-events-none" style={{ animationDelay: "3s" }} />

      <div className="max-w-5xl mx-auto">

        {/* Header */}
        <div className="flex items-center justify-between mb-8 animate-slide-up">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-2">Final Report</p>
            <h1 className="text-3xl font-bold text-slate-800">{r.session_title}</h1>
            <p className="text-slate-500 text-sm mt-1">{r.total_questions} questions evaluated</p>
          </div>
          <Link to="/dashboard" className="btn-secondary">← Dashboard</Link>
        </div>

        {/* Overall scores */}
        <div className="grid md:grid-cols-3 gap-4 mb-8">
          <ScoreCard label="Communication" score={r.scores.communication} icon="💬" />
          <ScoreCard label="Confidence"    score={r.scores.confidence}    icon="🎯" />
          <ScoreCard label="Answer Quality" score={r.scores.answer_quality} icon="📝" />
        </div>

        {Object.keys(srsBreakdown).length > 0 && (
          <section className="card mb-8" aria-label="Skill Reliability Score">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Skill Reliability Score</p>
                <p className="text-sm text-slate-500 mt-1">Six dimensions from this interview's saved answers</p>
              </div>
              <p className="text-2xl font-bold text-cyan-700">{srs.srs}/10 <span className="text-sm font-medium text-slate-500">{srs.label}</span></p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-6">
              {Object.entries(srsBreakdown).map(([key, value]) => (
                <div key={key} className="mb-3">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-500">{key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}</span>
                    <span className="font-semibold text-slate-700">{value}/10</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-cyan-700" style={{ width: `${Math.max(0, Math.min(100, value * 10))}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {(nlp.contradictions?.length > 0 || nlp.behavioral_consistency) && (
          <section className="card mb-8">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-4">Cross-answer analysis</p>
            {nlp.behavioral_consistency && (
              <div className="mb-4">
                <p className="text-sm text-slate-700">Behavioral consistency: <strong>{nlp.behavioral_consistency.consistency_score}/10</strong></p>
                <p className="text-xs text-slate-500 mt-1">Themes covered: {(nlp.behavioral_consistency.themes_covered || []).join(", ") || "None detected"}</p>
              </div>
            )}
            {nlp.contradictions?.length > 0 && (
              <div>
                <p className="text-sm font-semibold text-slate-700 mb-2">Potential contradictions</p>
                {nlp.contradictions.map((item, index) => (
                  <p key={`${item.question_a}-${item.question_b}-${index}`} className="text-xs text-slate-500 mb-1">
                    Questions {item.question_a} and {item.question_b}: {item.detail}
                  </p>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Score breakdown + Radar */}
        <div className="grid md:grid-cols-2 gap-5 mb-8">
          <div className="card">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-5">Score Breakdown</p>
            <div className="flex flex-col gap-5">
              {[
                r.hr_score > 0 && { label: "HR / Behavioral", score: r.hr_score,        gradient: "linear-gradient(90deg,#8b5cf6,#ec4899)", glow: "rgba(139,92,246,0.2)" },
                r.technical_score > 0 && { label: "Technical", score: r.technical_score, gradient: "linear-gradient(90deg,#6366f1,#10b981)",  glow: "rgba(99,102,241,0.2)"  },
              ].filter(Boolean).map((item) => (
                <div key={item.label}>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-slate-500 font-medium">{item.label}</span>
                    <span className="font-bold text-slate-800">{item.score}<span className="text-slate-400">/10</span></span>
                  </div>
                  <div className="score-bar-track">
                    <div className="score-bar-fill" style={{ width: `${(item.score / 10) * 100}%`, background: item.gradient }} />
                  </div>
                </div>
              ))}
              {(r.hr_score === 0 || r.technical_score === 0) && (
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-slate-500 font-medium">Overall Average</span>
                    <span className="font-bold text-slate-800">
                      {(((r.scores?.communication || 0) + (r.scores?.confidence || 0) + (r.scores?.answer_quality || 0)) / 3).toFixed(1)}
                      <span className="text-slate-400">/10</span>
                    </span>
                  </div>
                  <div className="score-bar-track">
                    <div className="score-bar-fill" style={{
                      width: `${((((r.scores?.communication || 0) + (r.scores?.confidence || 0) + (r.scores?.answer_quality || 0)) / 3) / 10) * 100}%`,
                      background: "linear-gradient(90deg,#6366f1,#8b5cf6)",
                    }} />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-2">Performance Radar</p>
            <ResponsiveContainer width="100%" height={190}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="rgba(99,102,241,0.1)" />
                <PolarAngleAxis dataKey="axis" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
                <Radar dataKey="score" stroke="#8b5cf6" fill="#6366f1" fillOpacity={0.15} dot={{ fill: "#8b5cf6", r: 3 }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Question breakdown chart */}
        <div className="card mb-8">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-5">Question Breakdown</p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={r.question_breakdown} barSize={14} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,102,241,0.06)" vertical={false} />
              <XAxis dataKey="question" tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 10]} tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              {["communication", "confidence", "answer_quality"].map((key, i) => (
                <Bar key={key} dataKey={key} name={key.replace("_", " ")} fill={barColors[i]} radius={[4, 4, 0, 0]} />
              ))}
            </BarChart>
          </ResponsiveContainer>
          <div className="flex gap-4 mt-3 justify-center">
            {[["Communication", barColors[0]], ["Confidence", barColors[1]], ["Answer Quality", barColors[2]]].map(([l, c]) => (
              <span key={l} className="flex items-center gap-1.5 text-xs text-slate-400">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ background: c }} />{l}
              </span>
            ))}
          </div>
        </div>

        {/* Question-by-question comparison */}
        {r.question_comparison?.length > 0 && (
          <div className="card mb-8">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-6">📋 Question-by-Question Review</p>
            <div className="flex flex-col gap-6">
              {r.question_comparison.map((q, i) => {
                const s = q.scores || {};
                const avg = ((s.communication||0)+(s.confidence||0)+(s.answer_quality||0))/3;
                const color = avg >= 7 ? "#059669" : avg >= 4 ? "#d97706" : "#dc2626";
                return (
                  <div key={i} className="rounded-2xl overflow-hidden" style={{ border: "1px solid rgba(99,102,241,0.12)" }}>
                    <div className="flex items-center justify-between px-5 py-3" style={{ background: "rgba(99,102,241,0.05)" }}>
                      <div className="flex items-center gap-3">
                        <span className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black text-white"
                          style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)" }}>{i+1}</span>
                        <p className="text-slate-700 text-sm font-semibold">{q.question}</p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className={q.question_type === "HR" ? "tag tag-hr" : "tag tag-tech"}>{q.question_type}</span>
                        <span className="text-sm font-bold" style={{ color }}>{avg.toFixed(1)}/10</span>
                      </div>
                    </div>
                    <div className="grid md:grid-cols-2 gap-0">
                      <div className="p-5" style={{ borderRight: "1px solid rgba(99,102,241,0.08)" }}>
                        <p className="text-xs font-semibold mb-3 flex items-center gap-2 text-red-500">
                          <span className="w-4 h-4 rounded-full flex items-center justify-center text-xs" style={{ background: "rgba(239,68,68,0.1)" }}>✎</span>
                          Your Answer
                        </p>
                        {q.actual_answer
                          ? <p className="text-slate-600 text-xs leading-relaxed">{q.actual_answer}</p>
                          : <p className="text-slate-400 text-xs italic">No transcript captured.</p>}
                        <div className="flex gap-3 mt-3 pt-3" style={{ borderTop: "1px solid rgba(99,102,241,0.06)" }}>
                          {[["Comm", s.communication, "#8b5cf6"], ["Conf", s.confidence, "#6366f1"], ["Quality", s.answer_quality, "#10b981"]].map(([l, v, c]) => (
                            <div key={l} className="text-center">
                              <p className="text-xs font-bold" style={{ color: c }}>{(v||0).toFixed(1)}</p>
                              <p className="text-xs text-slate-400">{l}</p>
                            </div>
                          ))}
                          {q.wpm > 0 && <div className="text-center"><p className="text-xs font-bold text-slate-500">{q.wpm}</p><p className="text-xs text-slate-400">WPM</p></div>}
                        </div>
                      </div>
                      <div className="p-5">
                        <p className="text-xs font-semibold mb-3 flex items-center gap-2 text-green-600">
                          <span className="w-4 h-4 rounded-full flex items-center justify-center text-xs" style={{ background: "rgba(16,185,129,0.1)" }}>✓</span>
                          Expected Answer
                        </p>
                        <p className="text-slate-600 text-xs leading-relaxed">{q.expected_answer}</p>
                        {q.evaluation_feedback && <p className="text-cyan-800 text-xs leading-relaxed mt-3">{q.evaluation_feedback}</p>}
                        {q.recovery?.recovered && <p className="text-emerald-700 text-xs mt-2">Recovery detected: {q.recovery.recovery_quality}</p>}
                        {q.structure_missing?.length > 0 && (
                          <div className="mt-3 pt-3" style={{ borderTop: "1px solid rgba(99,102,241,0.06)" }}>
                            <p className="text-xs text-slate-400 mb-1">Missing in your answer:</p>
                            <div className="flex flex-wrap gap-1">
                              {q.structure_missing.map((s) => (
                                <span key={s} className="text-xs px-2 py-0.5 rounded-md"
                                  style={{ background: "rgba(239,68,68,0.07)", color: "#dc2626", border: "1px solid rgba(239,68,68,0.15)" }}>{s}</span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Top 3 mistakes */}
        <div className="card mb-8" style={{ borderColor: "rgba(239,68,68,0.12)" }}>
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-5">🔴 Top 3 Critical Mistakes</p>
          <div className="flex flex-col gap-3">
            {(r.top_mistakes?.length > 0 ? r.top_mistakes : ["No critical mistakes detected for this session."]).map((m, i) => (
              <div key={i} className="flex items-start gap-4 p-4 rounded-xl"
                style={{ background: "rgba(239,68,68,0.04)", border: "1px solid rgba(239,68,68,0.1)" }}>
                <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0"
                  style={{ background: "rgba(239,68,68,0.1)", color: "#dc2626", border: "1px solid rgba(239,68,68,0.2)" }}>{i + 1}</div>
                <p className="text-slate-600 text-sm leading-relaxed pt-0.5">{m}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Weakness pattern */}
        <div className="card mb-8" style={{ borderColor: "rgba(245,158,11,0.2)", background: "rgba(245,158,11,0.03)" }}>
          <div className="flex items-start gap-3">
            <span className="text-xl">⚠️</span>
            <div className="flex-1">
              <p className="text-xs font-semibold text-amber-600/70 uppercase tracking-widest mb-2">Detected Patterns</p>
              <ul className="flex flex-col gap-1.5">
                {(r.weakness_pattern || "").split(/(?<=\.) (?=[A-Z])/).filter(Boolean).map((p, i) => (
                  <li key={i} className="text-amber-800 text-sm leading-relaxed flex items-start gap-2">
                    <span className="mt-1 w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />{p}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Roadmap */}
        <div className="card mb-8">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-8">🗺️ Improvement Roadmap</p>
          <div className="relative pl-6">
            <div className="absolute left-2.5 top-0 bottom-0 w-px"
              style={{ background: "linear-gradient(180deg, #6366f1, #8b5cf6, #a78bfa, transparent)" }} />
            <div className="flex flex-col gap-8">
              {r.roadmap.map((step, i) => (
                <div key={i} className="relative flex items-start gap-5">
                  <div className="absolute -left-6 w-5 h-5 rounded-full flex items-center justify-center text-white"
                    style={{ background: "linear-gradient(135deg, #6366f1, #8b5cf6)", boxShadow: "0 0 10px rgba(99,102,241,0.4)", top: "2px" }}>
                    <span className="text-xs font-bold">{i + 1}</span>
                  </div>
                  <div className="flex-1 p-4 rounded-xl transition-all duration-200"
                    style={{ background: "rgba(99,102,241,0.04)", border: "1px solid rgba(99,102,241,0.1)" }}>
                    <span className="text-xs font-bold text-indigo-500 uppercase tracking-widest">{step.stage}</span>
                    <p className="text-slate-600 text-sm mt-1.5 leading-relaxed">{step.action}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Final summary */}
        <div className="card p-8 text-center" style={{ borderColor: "rgba(99,102,241,0.2)", background: "rgba(99,102,241,0.03)" }}>
          <div className="w-12 h-12 rounded-xl mx-auto mb-4 flex items-center justify-center text-xl"
            style={{ background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.2)" }}>📋</div>
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-3">Final Evaluation</p>
          <p className="text-slate-600 leading-relaxed max-w-2xl mx-auto">{r.summary}</p>
        </div>
      </div>
    </div>
  );
}
