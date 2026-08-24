import React from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import logo from "../logo.jpeg";

const features = [
  {
    icon: "⚡",
    title: "Real-Time Feedback",
    desc: "Detect mistakes and improve instantly during your interview session with live AI signals.",
    color: { border: "rgba(236,72,153,0.2)", bg: "rgba(236,72,153,0.06)", text: "#db2777", glow: "rgba(236,72,153,0.08)" },
    stat: "< 2s latency",
  },
  {
    icon: "🧠",
    title: "Answer Analysis",
    desc: "Evaluate structure, relevance, and depth of every response using NLP and multimodal fusion.",
    color: { border: "rgba(99,102,241,0.2)", bg: "rgba(99,102,241,0.06)", text: "#6366f1", glow: "rgba(99,102,241,0.08)" },
    stat: "10-phase engine",
  },
  {
    icon: "📊",
    title: "Confidence Tracking",
    desc: "Monitor confidence levels using ViT face signals and Wav2Vec2 voice emotion detection.",
    color: { border: "rgba(6,182,212,0.2)", bg: "rgba(6,182,212,0.06)", text: "#0891b2", glow: "rgba(6,182,212,0.08)" },
    stat: "3 AI models",
  },
];

const stats = [
  { value: "3",    label: "AI Models",   sub: "ViT · Wav2Vec2 · Whisper" },
  { value: "10",   label: "Eval Phases", sub: "Fusion to Final Report" },
  { value: "98%",  label: "Accuracy",    sub: "Emotion Detection" },
  { value: "< 2s", label: "Feedback",    sub: "Real-Time Analysis" },
];

export default function Landing() {
  return (
    <div className="min-h-screen relative">
      <Navbar />

      {/* ── HERO ── */}
      <section className="relative flex flex-col items-center justify-center min-h-screen text-center px-6 pt-20 overflow-hidden">
        <div className="orb orb-purple w-[500px] h-[500px] -top-40 -left-40 opacity-50" />
        <div className="orb orb-pink w-[350px] h-[350px] top-20 right-0 opacity-35" style={{ animationDelay: "2s" }} />
        <div className="orb orb-cyan w-[280px] h-[280px] bottom-0 left-1/3 opacity-25" style={{ animationDelay: "4s" }} />

        {/* Badge */}
        <div className="relative mb-8 animate-fade-in">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-strong"
            style={{ border: "1px solid rgba(99,102,241,0.2)" }}>
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse-slow" />
            <span className="text-xs font-semibold text-indigo-600 tracking-widest uppercase">
              AI Interview Coach · Live
            </span>
          </div>
        </div>

        {/* Logo + Title */}
        <div className="relative mb-6 animate-slide-up flex flex-col items-center gap-4">
          <img src={logo} alt="SynaptView" className="w-20 h-20 rounded-2xl object-contain"
            style={{ boxShadow: "0 8px 32px rgba(99,102,241,0.3)" }} />
          <h1 className="text-7xl md:text-8xl font-black tracking-tight gradient-text leading-none">
            SynaptView
          </h1>
        </div>

        <p className="relative text-2xl md:text-3xl font-light text-slate-600 mb-4 max-w-2xl animate-slide-up" style={{ animationDelay: "0.1s" }}>
          Analyze.{" "}
          <span className="gradient-text-pink font-semibold">Improve.</span>{" "}
          Succeed in Every Interview.
        </p>

        <p className="text-slate-500 mb-12 max-w-lg text-base leading-relaxed animate-fade-in" style={{ animationDelay: "0.2s" }}>
          Multimodal AI coaching using face emotion, voice analysis, and speech transcription
          — delivering actionable feedback in real time.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 animate-fade-in" style={{ animationDelay: "0.3s" }}>
          <Link to="/register" className="btn-primary text-base px-10 py-4">Start Free →</Link>
          <Link to="/login" className="btn-secondary text-base px-10 py-4">Sign In</Link>
        </div>

        {/* Stats */}
        <div className="relative mt-20 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl w-full animate-fade-in" style={{ animationDelay: "0.4s" }}>
          {stats.map((s) => (
            <div key={s.label} className="card-neon text-center py-4 px-3">
              <div className="text-3xl font-black gradient-text-purple mb-1">{s.value}</div>
              <div className="text-slate-800 text-sm font-semibold">{s.label}</div>
              <div className="text-slate-400 text-xs mt-0.5">{s.sub}</div>
            </div>
          ))}
        </div>

        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 opacity-40">
          <span className="text-xs text-slate-400 tracking-widest uppercase">Scroll</span>
          <div className="w-px h-8 bg-gradient-to-b from-indigo-400 to-transparent" />
        </div>
      </section>

      <div className="section-divider mx-8" />

      {/* ── FEATURES ── */}
      <section className="max-w-6xl mx-auto px-6 py-28">
        <div className="text-center mb-16">
          <div className="stat-pill mb-4">Features</div>
          <h2 className="text-4xl md:text-5xl font-bold text-slate-800 mb-4">
            Why <span className="gradient-text">SynaptView</span>?
          </h2>
          <p className="text-slate-500 max-w-xl mx-auto">
            Three pillars of AI-driven interview mastery, powered by state-of-the-art models.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {features.map((f) => (
            <div key={f.title} className="card group cursor-default"
              style={{ borderColor: f.color.border, boxShadow: `0 4px 24px ${f.color.glow}` }}>
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl mb-5 transition-transform duration-300 group-hover:scale-110"
                style={{ background: f.color.bg, border: `1px solid ${f.color.border}` }}>
                {f.icon}
              </div>
              <div className="stat-pill mb-3" style={{ color: f.color.text, background: f.color.bg, borderColor: f.color.border }}>
                {f.stat}
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-3">{f.title}</h3>
              <p className="text-slate-500 text-sm leading-relaxed">{f.desc}</p>
              <div className="mt-6 h-px w-full rounded-full" style={{ background: `linear-gradient(90deg, ${f.color.text}30, transparent)` }} />
            </div>
          ))}
        </div>
      </section>

      {/* ── PIPELINE ── */}
      <section className="max-w-5xl mx-auto px-6 py-16">
        <div className="card-neon p-10">
          <div className="text-center mb-10">
            <div className="stat-pill mb-4">AI Pipeline</div>
            <h2 className="text-3xl font-bold text-slate-800">How It Works</h2>
          </div>
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            {[
              { icon: "🎥", label: "Video Input",    color: "#8b5cf6" },
              { icon: "👁️", label: "ViT Face",       color: "#ec4899" },
              { icon: "🎙️", label: "Wav2Vec2 Voice", color: "#6366f1" },
              { icon: "📝", label: "Whisper STT",    color: "#10b981" },
              { icon: "🧠", label: "AI Evaluation",  color: "#f59e0b" },
              { icon: "📊", label: "Report",         color: "#06b6d4" },
            ].map((step, i, arr) => (
              <React.Fragment key={step.label}>
                <div className="flex flex-col items-center gap-2 text-center">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center text-xl"
                    style={{ background: `${step.color}12`, border: `1px solid ${step.color}30` }}>
                    {step.icon}
                  </div>
                  <span className="text-xs font-medium text-slate-500">{step.label}</span>
                </div>
                {i < arr.length - 1 && (
                  <div className="hidden md:block flex-1 h-px"
                    style={{ background: `linear-gradient(90deg, ${step.color}40, ${arr[i+1].color}40)` }} />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </section>

      {/* ── ABOUT ── */}
      <section className="max-w-3xl mx-auto px-6 py-16 text-center">
        <div className="card-neon p-10">
          <img src={logo} alt="SynaptView" className="w-16 h-16 rounded-2xl object-contain mx-auto mb-6"
            style={{ boxShadow: "0 4px 20px rgba(99,102,241,0.2)" }} />
          <h2 className="text-2xl font-bold text-slate-800 mb-4">About SynaptView</h2>
          <p className="text-slate-600 leading-relaxed">
            SynaptView is an AI-powered interview coach that analyzes performance using Vision Transformers,
            Wav2Vec2 voice analysis, and Whisper speech transcription — providing actionable,
            measurable feedback for real improvement.
          </p>
          <div className="mt-8 flex justify-center gap-3 flex-wrap">
            {["ViT", "Wav2Vec2", "Whisper", "Django", "React", "Tailwind"].map((t) => (
              <span key={t} className="stat-pill">{t}</span>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t py-8 text-center" style={{ borderColor: "rgba(99,102,241,0.1)" }}>
        <p className="text-slate-400 text-sm">© 2024 SynaptView · AI Interview Coaching Platform</p>
      </footer>
    </div>
  );
}
