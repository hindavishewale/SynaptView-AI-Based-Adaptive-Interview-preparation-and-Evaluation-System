import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, Tooltip,
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  BarChart, Bar, Cell,
} from "recharts";
import Navbar from "../components/Navbar";
import { interviewAPI } from "../api/client";

const DOMAINS = ["Software Engineer", "Data Scientist", "Embedded Engineer", "Product Manager"];

const Tip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="px-3 py-2 rounded-xl text-xs shadow-lg" style={{ background: "rgba(255,255,255,0.97)", border: "1px solid rgba(99,102,241,0.2)" }}>
      {label && <p className="text-slate-700 font-semibold mb-1">{label}</p>}
      {payload.map((p) => <p key={p.name} style={{ color: p.color || "#6366f1" }}>{p.name}: {typeof p.value === "number" ? p.value.toFixed(1) : p.value}</p>)}
    </div>
  );
};

function ProbGauge({ value }) {
  const pct = Math.round(value * 100);
  const color = pct >= 70 ? "#34d399" : pct >= 45 ? "#fbbf24" : "#f87171";
  const dash = 2 * Math.PI * 54;
  const offset = dash * (1 - value);
  return (
    <div className="flex flex-col items-center">
      <svg width="140" height="140" viewBox="0 0 140 140">
        <circle cx="70" cy="70" r="54" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="12" />
        <circle cx="70" cy="70" r="54" fill="none" stroke={color} strokeWidth="12"
          strokeDasharray={dash} strokeDashoffset={offset}
          strokeLinecap="round" transform="rotate(-90 70 70)"
          style={{ filter: `drop-shadow(0 0 8px ${color}80)`, transition: "stroke-dashoffset 1s ease" }} />
        <text x="70" y="66" textAnchor="middle" fill={color} fontSize="26" fontWeight="bold">{pct}%</text>
        <text x="70" y="84" textAnchor="middle" fill="#64748b" fontSize="10">Selection Prob.</text>
      </svg>
    </div>
  );
}

function Section({ title, icon, children, accent = "rgba(124,58,237,0.2)" }) {
  return (
    <div className="rounded-2xl p-6 mb-6" style={{ background: "rgba(255,255,255,0.75)", border: `1px solid ${accent}` }}>
      <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-5">{icon} {title}</p>
      {children}
    </div>
  );
}

function Badge({ text, color = "#a78bfa" }) {
  return (
    <span className="px-3 py-1 rounded-full text-xs font-semibold mr-2 mb-2 inline-block"
      style={{ background: `${color}20`, border: `1px solid ${color}40`, color }}>
      {text}
    </span>
  );
}

function ScoreBar({ label, value, max = 10, color = "#a78bfa" }) {
  return (
    <div className="mb-3">
      <div className="flex justify-between text-xs mb-1">
        <span className="text-slate-400">{label}</span>
        <span className="font-bold text-white">{typeof value === "number" ? value.toFixed(1) : value}<span className="text-slate-500">/{max}</span></span>
      </div>
      <div className="h-2 rounded-full" style={{ background: "rgba(255,255,255,0.06)" }}>
        <div className="h-2 rounded-full transition-all duration-700"
          style={{ width: `${Math.min(100, (value / max) * 100)}%`, background: color, boxShadow: `0 0 8px ${color}60` }} />
      </div>
    </div>
  );
}

export default function MyProgress() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [domain, setDomain] = useState("Software Engineer");
  const [error, setError] = useState(null);
  // light theme applied

  useEffect(() => {
    setLoading(true);
    interviewAPI.getProgress(domain)
      .then((r) => { setData(r.data); setError(null); })
      .catch((e) => setError(e.response?.data?.error || "Failed to load progress data."))
      .finally(() => setLoading(false));
  }, [domain]);

  return (
    <div className="min-h-screen pt-24 px-6 pb-16 relative">
      <Navbar />
      <div className="orb orb-purple w-[400px] h-[400px] top-0 right-0 opacity-25 pointer-events-none" />
      <div className="orb orb-cyan w-[300px] h-[300px] bottom-0 left-0 opacity-15 pointer-events-none" style={{ animationDelay: "3s" }} />

      <div className="max-w-6xl mx-auto">

        {/* Header */}
        <div className="flex items-start justify-between mb-8 animate-slide-up">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-2">Interview Analytics</p>
            <h1 className="text-3xl font-bold text-slate-800">My <span className="gradient-text">Progress</span></h1>
            <p className="text-slate-500 text-sm mt-1">Review saved answers, skill coverage, and progress across sessions</p>
          </div>
          <div className="flex items-center gap-3">
            <select
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              className="text-sm rounded-xl px-4 py-2 text-white outline-none cursor-pointer"
              style={{ background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.2)" }}
            >
              {DOMAINS.map((d) => <option key={d} value={d} style={{ background: "#0f0a1e" }}>{d}</option>)}
            </select>
            <Link to="/dashboard" className="btn-secondary text-sm">← Dashboard</Link>
          </div>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-32">
            <div className="text-center">
              <div className="spinner mx-auto mb-4" />
              <p className="text-slate-400 text-sm">Running AI analytics...</p>
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-2xl p-8 text-center" style={{ background: "rgba(239,68,68,0.05)", border: "1px solid rgba(239,68,68,0.15)" }}>
            <p className="text-4xl mb-3">📊</p>
            <p className="text-slate-800 font-semibold mb-2">{error}</p>
            <p className="text-slate-400 text-sm">Complete at least one interview session to unlock progress analytics.</p>
            <Link to="/dashboard" className="btn-primary mt-4 inline-block">Start Interview →</Link>
          </div>
        )}

        {!loading && !error && data && (() => {
          const sp   = data.selection_prediction || {};
          const ci   = data.confidence_index_v2 || {};
          const ciB  = ci.breakdown || {};
          const ss   = data.speech_structure || {};
          const rm   = data.recruiter_match || {};
          const sg   = data.skill_gap || {};
          const pers = data.personality || {};
          const lc   = data.learning_curve || {};
          const sd   = data.stress_detection || {};
          const wr   = data.weekly_roadmap || [];
          const ind  = data.industry_score || {};
          const ta   = data.temporal_analysis || [];
          const srs  = data.skill_reliability_score || {};
          const srsBreakdown = srs.breakdown || {};

          const radarData = Object.entries(ciB).filter(([, value]) => value != null).map(([k, v]) => ({
            axis: k.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase()),
            score: v,
          }));

          const lcSessions = (lc.quality_trend || []).map((v, i) => ({
            session: `S${i + 1}`,
            quality: v,
            confidence: (lc.confidence_trend || [])[i] || 0,
            fluency: (lc.fluency_trend || [])[i] == null ? null : Math.min(10, lc.fluency_trend[i] / 15),
          }));

          const persData = Object.entries(pers.scores || {}).map(([k, v]) => ({ name: k, score: v }));
          const persColors = ["#a78bfa", "#60a5fa", "#34d399", "#fbbf24"];

          return (
            <>
              {/* Summary pills */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                {[
                  { label: "Sessions", value: data.total_sessions || 0, icon: "🎙️", color: "#a78bfa" },
                  { label: "Answers", value: data.total_answers || 0, icon: "📝", color: "#60a5fa" },
                  { label: "Confidence v2", value: `${ci.confidence_index_v2 || 0}/10`, icon: "🎯", color: "#34d399" },
                  { label: "Skill Reliability", value: `${srs.srs ?? 0}/10`, icon: "🧭", color: "#0e7490" },
                  { label: "Stress Level", value: sd.stress_level || "—", icon: "🧠", color: sd.stress_level === "High" ? "#f87171" : sd.stress_level === "Moderate" ? "#fbbf24" : "#34d399" },
                ].map((s) => (
                  <div key={s.label} className="rounded-2xl p-5 text-center" style={{ background: "rgba(255,255,255,0.75)", border: `1px solid ${s.color}25` }}>
                    <div className="text-2xl mb-1">{s.icon}</div>
                    <div className="text-xl font-bold" style={{ color: s.color }}>{s.value}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{s.label}</div>
                  </div>
                ))}
              </div>

              {Object.keys(srsBreakdown).length > 0 && (
                <Section title={`Skill Reliability Score · ${srs.label || ""}`} icon="🧭" accent="rgba(14,116,144,0.2)">
                  <div className="grid sm:grid-cols-2 gap-x-8">
                    {Object.entries(srsBreakdown).map(([key, value]) => (
                      <ScoreBar key={key} label={key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())} value={value} color="#0e7490" />
                    ))}
                  </div>
                </Section>
              )}

              {/* MODULE 1 + 8: Selection Probability + Confidence Index v2 */}
              <div className="grid md:grid-cols-2 gap-6 mb-6">
                <Section title="Hiring Outcome Estimate" icon="🏆" accent="rgba(52,211,153,0.2)">
                  <div className="flex items-center gap-6">
                    {sp.selection_probability == null
                      ? <p className="text-sm text-slate-500 max-w-[160px]">No hiring probability is estimated from practice scores.</p>
                      : <ProbGauge value={sp.selection_probability} />}
                    <div className="flex-1">
                      {(sp.risk_factors || []).length > 0 && (
                        <div className="mb-3">
                          <p className="text-xs text-red-400 font-semibold mb-2">Risk Factors</p>
                          {sp.risk_factors.map((r, i) => (
                            <p key={i} className="text-xs text-slate-400 mb-1">⚠ {r}</p>
                          ))}
                        </div>
                      )}
                      {(sp.top_recommendations || []).length > 0 && (
                        <div>
                          <p className="text-xs text-green-400 font-semibold mb-2">Top Recommendations</p>
                          {sp.top_recommendations.map((r, i) => (
                            <p key={i} className="text-xs text-slate-400 mb-1">✓ {r}</p>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </Section>

                <Section title="Multimodal Confidence Index v2" icon="🎯" accent="rgba(124,58,237,0.2)">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="text-4xl font-bold gradient-text">{ci.confidence_index_v2 || 0}</div>
                    <div className="text-slate-500 text-sm">/10</div>
                  </div>
                  {Object.entries(ciB).map(([k, v]) => (
                    <ScoreBar key={k} label={k.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase())} value={v} color="#a78bfa" />
                  ))}
                </Section>
              </div>

              {/* MODULE 11: Learning Curve */}
              {lcSessions.length >= 2 && (
                <Section title="Multi-Attempt Learning Curve" icon="📈" accent="rgba(96,165,250,0.2)">
                  <div className="grid md:grid-cols-3 gap-4 mb-4">
                    {[
                      { label: "Confidence Trend", slope: lc.confidence_slope, color: "#a78bfa" },
                      { label: "Fluency Trend", slope: lc.fluency_slope, color: "#60a5fa" },
                      { label: "Quality Trend", slope: lc.quality_slope, color: "#34d399" },
                    ].map((t) => (
                      <div key={t.label} className="text-center p-3 rounded-xl" style={{ background: "rgba(255,255,255,0.03)" }}>
                        <p className="text-xs text-slate-500 mb-1">{t.label}</p>
                        <p className="font-bold" style={{ color: (t.slope || 0) >= 0 ? "#34d399" : "#f87171" }}>
                          {(t.slope || 0) >= 0 ? "↑" : "↓"} {Math.abs(t.slope || 0).toFixed(2)}/session
                        </p>
                      </div>
                    ))}
                  </div>
                  {lc.sessions_to_target_7 > 0 && (
                    <p className="text-xs text-cyan-400 mb-4">
                      🎯 Estimated <strong>{lc.sessions_to_target_7}</strong> more sessions to reach 7/10 quality score
                    </p>
                  )}
                  <ResponsiveContainer width="100%" height={180}>
                    <LineChart data={lcSessions}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                      <XAxis dataKey="session" tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis domain={[0, 10]} tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
                      <Tooltip content={<Tip />} />
                      <Line type="monotone" dataKey="quality" name="Quality" stroke="#34d399" strokeWidth={2} dot={{ r: 3, fill: "#34d399" }} />
                      <Line type="monotone" dataKey="confidence" name="Confidence" stroke="#a78bfa" strokeWidth={2} dot={{ r: 3, fill: "#a78bfa" }} />
                      <Line type="monotone" dataKey="fluency" name="Fluency" stroke="#60a5fa" strokeWidth={2} dot={{ r: 3, fill: "#60a5fa" }} />
                    </LineChart>
                  </ResponsiveContainer>
                </Section>
              )}

              {/* MODULE 5: Temporal Analysis */}
              {ta.length > 0 && (
                <Section title="Multimodal Temporal Analysis" icon="⏱️" accent="rgba(245,158,11,0.2)">
                  <div className="flex flex-col gap-3">
                    {ta.map((t, i) => (
                      <div key={i} className="flex items-start gap-4 p-3 rounded-xl" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)" }}>
                        <div className="text-xs font-bold text-purple-400 w-16 shrink-0 pt-0.5">Q{t.question_index}</div>
                        <div className="flex-1">
                          <div className="flex gap-4 text-xs text-slate-400 mb-1">
                            <span>Conf: <strong className="text-white">{t.confidence_score}</strong></span>
                            <span>WPM: <strong className="text-white">{t.wpm ?? "—"}</strong></span>
                            <span>Pauses: <strong className="text-white">{t.pause_count ?? "—"}</strong></span>
                          </div>
                          {t.events.map((ev, j) => (
                            <p key={j} className="text-xs text-yellow-400">⚡ {ev}</p>
                          ))}
                          {t.events.length === 0 && <p className="text-xs text-green-400">✓ Stable performance</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                </Section>
              )}

              {/* MODULE 6 + 7: Structure + Recruiter Match */}
              <div className="grid md:grid-cols-2 gap-6 mb-6">
                <Section title="Speech Structure Analyzer" icon="🗂️" accent="rgba(52,211,153,0.15)">
                  <div className="text-center mb-4">
                    <span className="text-4xl font-bold gradient-text">{ss.structure_score || 0}</span>
                    <span className="text-slate-500 text-sm">/10</span>
                  </div>
                  {["Introduction", "Explanation", "Example", "Conclusion"].map((c) => {
                    const present = (ss.present_counts || {})[c] || 0;
                    const missing = (ss.missing_detected || []).includes(c);
                    return (
                      <div key={c} className="flex items-center justify-between py-2 border-b" style={{ borderColor: "rgba(255,255,255,0.04)" }}>
                        <span className="text-sm text-slate-400">{c}</span>
                        <span className={`text-xs font-semibold ${missing ? "text-red-400" : "text-green-400"}`}>
                          {missing ? "⚠ Often Missing" : `✓ ${present}x detected`}
                        </span>
                      </div>
                    );
                  })}
                </Section>

                <Section title="Recruiter Expectation Match" icon="🎯" accent="rgba(96,165,250,0.15)">
                  <div className="text-center mb-4">
                    <span className="text-4xl font-bold" style={{ color: "#60a5fa" }}>{rm.expectation_match_score || 0}</span>
                    <span className="text-slate-500 text-sm">/10</span>
                    <p className="text-xs text-slate-500 mt-1">{rm.domain} interview profile</p>
                  </div>
                  <p className="text-xs text-slate-500 mb-2">Keywords matched: <strong className="text-white">{rm.matched_keywords || 0}</strong></p>
                  {(rm.missing_keywords || []).length > 0 && (
                    <>
                      <p className="text-xs text-red-400 mb-2">Missing keywords:</p>
                      <div className="flex flex-wrap">
                        {rm.missing_keywords.map((kw) => <Badge key={kw} text={kw} color="#f87171" />)}
                      </div>
                    </>
                  )}
                </Section>
              </div>

              {/* MODULE 9 + 10: Skill Gap + Personality */}
              <div className="grid md:grid-cols-2 gap-6 mb-6">
                <Section title="Career Skill Gap Detection" icon="🔍" accent="rgba(239,68,68,0.15)">
                  <p className="text-xs text-slate-500 mb-3">{sg.domain} · Gap Score: <strong className="text-red-400">{sg.gap_score || 0}/10</strong></p>
                  {(sg.skills_demonstrated || []).length > 0 && (
                    <div className="mb-3">
                      <p className="text-xs text-green-400 font-semibold mb-2">Demonstrated</p>
                      <div className="flex flex-wrap">{sg.skills_demonstrated.map((s) => <Badge key={s} text={s} color="#34d399" />)}</div>
                    </div>
                  )}
                  {(sg.missing_skills || []).length > 0 && (
                    <div>
                      <p className="text-xs text-red-400 font-semibold mb-2">Missing</p>
                      <div className="flex flex-wrap">{sg.missing_skills.map((s) => <Badge key={s} text={s} color="#f87171" />)}</div>
                    </div>
                  )}
                </Section>

                <Section title="Interview Personality Classifier" icon="🧬" accent="rgba(251,191,36,0.15)">
                  <div className="text-center mb-4">
                    <p className="text-sm text-slate-500">{pers.reason || "No validated personality assessment is available."}</p>
                  </div>
                  {persData.length > 0 && <ResponsiveContainer width="100%" height={160}>
                    <BarChart data={persData} barSize={20} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" horizontal={false} />
                      <XAxis type="number" domain={[0, 10]} tick={{ fill: "#64748b", fontSize: 10 }} axisLine={false} tickLine={false} />
                      <YAxis type="category" dataKey="name" tick={{ fill: "#64748b", fontSize: 9 }} axisLine={false} tickLine={false} width={130} />
                      <Tooltip content={<Tip />} />
                      <Bar dataKey="score" name="Score" radius={[0, 4, 4, 0]}>
                        {persData.map((_, i) => <Cell key={i} fill={persColors[i % persColors.length]} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>}
                </Section>
              </div>

              {/* MODULE 13: Stress Detection */}
              <Section title="Interview Stress Detection" icon="🧠" accent={sd.stress_level === "High" ? "rgba(239,68,68,0.2)" : "rgba(245,158,11,0.15)"}>
                <div className="flex items-center gap-8">
                  <div className="text-center">
                    <div className="text-4xl font-bold" style={{ color: sd.stress_level === "High" ? "#f87171" : sd.stress_level === "Moderate" ? "#fbbf24" : "#34d399" }}>
                      {sd.stress_index ?? "—"}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">Stress Index /10</div>
                    <div className="mt-2 px-3 py-1 rounded-full text-xs font-bold inline-block"
                      style={{ background: sd.stress_level === "High" ? "rgba(239,68,68,0.15)" : "rgba(245,158,11,0.15)", color: sd.stress_level === "High" ? "#f87171" : "#fbbf24" }}>
                      {sd.stress_level || "Not measured"}
                    </div>
                  </div>
                  <div className="flex-1">
                    <p className="text-xs text-slate-500 mb-2">{sd.reason || "Detected Signals:"}</p>
                    {(sd.stress_signals || []).length > 0
                      ? sd.stress_signals.map((s, i) => <p key={i} className="text-xs text-yellow-400 mb-1">⚡ {s}</p>)
                      : null}
                  </div>
                </div>
              </Section>

              {/* MODULE 12: Industry Score */}
              <Section title="Industry-Specific Scoring" icon="🏭" accent="rgba(96,165,250,0.15)">
                <div className="flex items-center gap-6 mb-4">
                  <div className="text-center">
                    <div className="text-4xl font-bold" style={{ color: "#60a5fa" }}>{(ind.industry_adjusted_score || 0).toFixed(1)}</div>
                    <div className="text-xs text-slate-500 mt-1">{ind.domain} Score /10</div>
                  </div>
                  <div className="flex-1">
                    <p className="text-xs text-slate-500 mb-2">Scoring weights for {ind.domain}:</p>
                    {Object.entries(ind.weights || {}).map(([k, w]) => (
                      <div key={k} className="flex justify-between text-xs mb-1">
                        <span className="text-slate-400">{k.replace(/_/g, " ")}</span>
                        <span className="text-white font-semibold">{Math.round(w * 100)}% weight → {(ind.raw_scores || {})[k] || 0}/10</span>
                      </div>
                    ))}
                  </div>
                </div>
              </Section>

              {/* MODULE 8 Radar */}
              {radarData.length > 0 && (
                <Section title="Confidence Dimension Radar" icon="📡" accent="rgba(124,58,237,0.2)">
                  <ResponsiveContainer width="100%" height={220}>
                    <RadarChart data={radarData}>
                      <PolarGrid stroke="rgba(255,255,255,0.06)" />
                      <PolarAngleAxis dataKey="axis" tick={{ fill: "#64748b", fontSize: 11 }} />
                      <Tooltip content={<Tip />} />
                      <Radar dataKey="score" stroke="#a78bfa" fill="#7c3aed" fillOpacity={0.25} dot={{ fill: "#a78bfa", r: 3 }} />
                    </RadarChart>
                  </ResponsiveContainer>
                </Section>
              )}

              {/* MODULE 4: Weekly Roadmap */}
              {wr.length > 0 && (
                <Section title="Personalized Weekly Improvement Roadmap" icon="🗺️" accent="rgba(124,58,237,0.2)">
                  <div className="relative pl-6">
                    <div className="absolute left-2.5 top-0 bottom-0 w-px"
                      style={{ background: "linear-gradient(180deg, #7c3aed, #4f46e5, #0ea5e9, transparent)" }} />
                    <div className="flex flex-col gap-6">
                      {wr.map((step, i) => (
                        <div key={i} className="relative flex items-start gap-5">
                          <div className="absolute -left-6 w-5 h-5 rounded-full flex items-center justify-center"
                            style={{ background: "linear-gradient(135deg,#7c3aed,#4f46e5)", boxShadow: "0 0 12px rgba(124,58,237,0.5)", top: "2px" }}>
                            <span className="text-white text-xs font-bold">{i + 1}</span>
                          </div>
                          <div className="flex-1 p-4 rounded-xl" style={{ background: "rgba(124,58,237,0.05)", border: "1px solid rgba(124,58,237,0.1)" }}>
                            <div className="flex items-center gap-2 mb-2">
                              <span className="text-xs font-bold text-purple-400 uppercase tracking-widest">{step.week}</span>
                              <span className="text-xs font-semibold text-white">— {step.focus}</span>
                            </div>
                            <ul className="space-y-1">
                              {(step.tasks || []).map((t, j) => (
                                <li key={j} className="text-xs text-slate-400 flex items-start gap-2">
                                  <span className="text-purple-400 mt-0.5">›</span>{t}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </Section>
              )}
            </>
          );
        })()}
      </div>
    </div>
  );
}
