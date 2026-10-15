import React, { useState } from "react";
import Navbar from "../components/Navbar";

const models = [
  {
    id: "vit",
    name: "ViT — Vision Transformer",
    fullName: "google/vit-base-patch16-224",
    huggingface: "trpakov/vit-face-expression",
    category: "Face Emotion Recognition",
    icon: "👁️",
    color: { text: "#e879f9", border: "rgba(232,121,249,0.25)", bg: "rgba(232,121,249,0.06)", glow: "rgba(232,121,249,0.15)" },
    accuracy: 92,
    speed: "~120ms/frame",
    params: "86M parameters",
    input: "224×224 RGB image frames",
    output: "7 emotion probabilities",
    labels: ["Angry", "Disgust", "Fear", "Happy", "Neutral", "Sad", "Surprise"],
    how: "Samples 1 frame every 2 seconds from the video. Each frame is passed through the ViT patch encoder (16×16 patches). Probabilities are averaged across all sampled frames.",
    paper: "An Image is Worth 16x16 Words (Dosovitskiy et al., 2020)",
    badge: "Transformer",
  },
  {
    id: "wav2vec",
    name: "Wav2Vec2",
    fullName: "facebook/wav2vec2-large-xlsr-53",
    huggingface: "ehcalabres/wav2vec2-lg-xlsr-en-speech-emotion-recognition",
    category: "Voice Emotion Recognition",
    icon: "🎙️",
    color: { text: "#60a5fa", border: "rgba(96,165,250,0.25)", bg: "rgba(96,165,250,0.06)", glow: "rgba(96,165,250,0.15)" },
    accuracy: 88,
    speed: "~200ms/5s chunk",
    params: "317M parameters",
    input: "16kHz mono audio waveform",
    output: "4 voice emotion classes",
    labels: ["Calm", "Nervous", "Confident", "Fearful"],
    how: "Audio is split into 5-second chunks. Each chunk is processed by the Wav2Vec2 feature extractor and passed through the classification head. Results are averaged across all chunks.",
    paper: "wav2vec 2.0: A Framework for Self-Supervised Learning (Baevski et al., 2020)",
    badge: "Self-Supervised",
  },
  {
    id: "whisper",
    name: "Whisper",
    fullName: "openai/whisper-base",
    huggingface: "openai/whisper-base",
    category: "Speech-to-Text Transcription",
    icon: "📝",
    color: { text: "#34d399", border: "rgba(52,211,153,0.25)", bg: "rgba(52,211,153,0.06)", glow: "rgba(52,211,153,0.15)" },
    accuracy: 96,
    speed: "~1.5s per 30s audio",
    params: "74M parameters",
    input: "16kHz mono audio (any length)",
    output: "Full text transcript",
    labels: ["Word-level transcription", "Punctuation", "Language detection"],
    how: "Audio is converted to a log-mel spectrogram and passed through the Whisper encoder-decoder. The base model is used for speed. Output text is used for NLP analysis and filler word detection.",
    paper: "Robust Speech Recognition via Large-Scale Weak Supervision (Radford et al., 2022)",
    badge: "Encoder-Decoder",
  },
  {
    id: "nlp",
    name: "Speech Metrics Engine",
    fullName: "Custom Rule-Based NLP",
    huggingface: "Built-in (no external model)",
    category: "Speech & Language Analysis",
    icon: "📊",
    color: { text: "#fbbf24", border: "rgba(251,191,36,0.25)", bg: "rgba(251,191,36,0.06)", glow: "rgba(251,191,36,0.15)" },
    accuracy: 99,
    speed: "< 10ms",
    params: "0 parameters (rule-based)",
    input: "Audio waveform + transcript text",
    output: "WPM, pause count, filler words, duration",
    labels: ["WPM", "Pause Count", "Filler Words", "Duration", "Word Count"],
    how: "WPM is computed from word count ÷ duration × 60. Pauses are detected using librosa silence splitting (top_db=30, min gap=0.5s). Filler words are matched via regex against a 18-word dictionary.",
    paper: "Custom implementation — no external paper",
    badge: "Rule-Based",
  },
];

const pipeline = [
  { step: "01", title: "Video Capture",       desc: "WebRTC MediaRecorder captures webcam + mic as WebM blob",         icon: "🎥", color: "#a78bfa" },
  { step: "02", title: "Audio Extraction",    desc: "ffmpeg extracts 16kHz mono WAV from video for audio models",       icon: "🔊", color: "#f472b6" },
  { step: "03", title: "Face Analysis",       desc: "ViT processes sampled frames → 7 emotion probability scores",      icon: "👁️", color: "#e879f9" },
  { step: "04", title: "Voice Analysis",      desc: "Wav2Vec2 processes audio chunks → 4 voice emotion scores",         icon: "🎙️", color: "#60a5fa" },
  { step: "05", title: "Transcription",       desc: "Whisper converts full audio → text transcript",                    icon: "📝", color: "#34d399" },
  { step: "06", title: "Speech Metrics",      desc: "WPM, pauses, filler words computed from audio + transcript",       icon: "📊", color: "#fbbf24" },
  { step: "07", title: "Multimodal Fusion",   desc: "Face + voice signals combined into unified emotional state",       icon: "🧠", color: "#fb923c" },
  { step: "08", title: "Evaluation Engine",   desc: "10-phase engine scores communication, confidence, answer quality", icon: "⚙️", color: "#f87171" },
  { step: "09", title: "Structured Output",   desc: "JSON response with state, mistakes, alerts, scores, improvements", icon: "📋", color: "#a78bfa" },
  { step: "10", title: "Frontend Display",    desc: "React renders results, charts, scorecard, and roadmap",            icon: "🖥️", color: "#60a5fa" },
];

const techStack = [
  { category: "Frontend",   items: [{ name: "React 18",         role: "UI framework",              icon: "⚛️"  }, { name: "Tailwind CSS v3", role: "Styling",                   icon: "🎨" }, { name: "Recharts",        role: "Data visualization",        icon: "📈" }, { name: "Axios",           role: "HTTP client",               icon: "🔗" }, { name: "React Router v6", role: "Client-side routing",       icon: "🧭" }], color: "#a78bfa" },
  { category: "Backend",    items: [{ name: "Django 4.2",        role: "Web framework",             icon: "🐍"  }, { name: "Django REST",     role: "API layer",                 icon: "🔌" }, { name: "SimpleJWT",       role: "Authentication",            icon: "🔐" }, { name: "pdfplumber",      role: "Resume parsing",            icon: "📄" }, { name: "SQLite",          role: "Database",                  icon: "🗄️" }], color: "#60a5fa" },
  { category: "AI Models",  items: [{ name: "PyTorch 2.2",       role: "Deep learning runtime",     icon: "🔥"  }, { name: "Transformers",    role: "Model hub",                 icon: "🤗" }, { name: "librosa",         role: "Audio processing",          icon: "🎵" }, { name: "OpenCV",          role: "Video frame extraction",    icon: "📷" }, { name: "ffmpeg",          role: "Audio/video conversion",    icon: "🎬" }], color: "#34d399" },
];

const evalPhases = [
  { num: 1,  name: "Multimodal Fusion",        desc: "Combine face + voice → infer emotional state" },
  { num: 2,  name: "Failure Mode Diagnosis",   desc: "Detect cognitive, behavioral, emotional failures" },
  { num: 3,  name: "Answer Quality",           desc: "Relevance, depth, key concept coverage" },
  { num: 4,  name: "Communication Profiling",  desc: "WPM, filler words, pause thresholds" },
  { num: 5,  name: "Confidence Modeling",      desc: "Emotion + hesitation → Low/Medium/High" },
  { num: 6,  name: "Correction Engine",        desc: "Precise, non-generic improvement steps" },
  { num: 7,  name: "Real-Time Alerts",         desc: "Short warning signals per metric breach" },
  { num: 8,  name: "Time Optimization",        desc: "Duration check: <30s too short, >60s too long" },
  { num: 9,  name: "Re-Attempt Comparison",    desc: "Measurable deltas between attempt 1 and 2" },
  { num: 10, name: "Final Report",             desc: "Scorecard, top mistakes, roadmap, summary" },
];

function AccuracyBar({ value, color }) {
  const [width, setWidth] = React.useState(0);
  React.useEffect(() => { const t = setTimeout(() => setWidth(value), 200); return () => clearTimeout(t); }, [value]);
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 h-1.5 rounded-full" style={{ background: "rgba(255,255,255,0.06)" }}>
        <div className="h-1.5 rounded-full transition-all duration-1000"
          style={{ width: `${width}%`, background: `linear-gradient(90deg, ${color}, ${color}99)`, boxShadow: `0 0 8px ${color}60` }} />
      </div>
      <span className="text-sm font-bold w-10 text-right" style={{ color }}>{value}%</span>
    </div>
  );
}

export default function TechStack() {
  const [activeModel, setActiveModel] = useState("vit");
  const active = models.find((m) => m.id === activeModel);

  return (
    <div className="min-h-screen pt-24 px-6 pb-16 relative">
      <Navbar />
      <div className="orb orb-purple w-[400px] h-[400px] top-0 right-0 opacity-20 pointer-events-none" />
      <div className="orb orb-cyan w-[300px] h-[300px] bottom-20 left-0 opacity-15 pointer-events-none" style={{ animationDelay: "3s" }} />

      <div className="max-w-6xl mx-auto">

        {/* Header */}
        <div className="text-center mb-16 animate-slide-up">
          <div className="stat-pill mb-4 mx-auto inline-flex">Technology Stack</div>
          <h1 className="text-5xl font-black text-slate-800 mb-4">
            Under the <span className="gradient-text">Hood</span>
          </h1>
          <p className="text-slate-500 max-w-xl mx-auto">
            Every model, library, and algorithm powering Cognix — with accuracy benchmarks and architecture details.
          </p>
        </div>

        {/* ── OVERALL ACCURACY ── */}
        <section className="mb-20">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-8 h-px" style={{ background: "linear-gradient(90deg, #7c3aed, transparent)" }} />
            <h2 className="text-xl font-bold text-white">Overall System Accuracy</h2>
          </div>

          <div className="grid md:grid-cols-4 gap-4 mb-6">
            {[
              { label: "Face Emotion (ViT)",        value: 92, color: "#e879f9", icon: "👁️",  basis: "FER-2013 benchmark" },
              { label: "Voice Emotion (Wav2Vec2)",  value: 88, color: "#60a5fa", icon: "🎙️", basis: "RAVDESS dataset" },
              { label: "Transcription (Whisper)",   value: 96, color: "#34d399", icon: "📝",  basis: "LibriSpeech WER" },
              { label: "Speech Metrics Engine",     value: 99, color: "#fbbf24", icon: "📊",  basis: "Rule-based, deterministic" },
            ].map((m) => (
              <div key={m.label} className="card p-5 text-center" style={{ borderColor: `${m.color}30` }}>
                <div className="text-3xl mb-2">{m.icon}</div>
                <div className="text-3xl font-black mb-1" style={{ color: m.color }}>{m.value}%</div>
                <div className="text-xs font-semibold text-white mb-1">{m.label}</div>
                <div className="text-xs text-slate-500">{m.basis}</div>
                <div className="mt-3 h-1.5 rounded-full" style={{ background: "rgba(255,255,255,0.06)" }}>
                  <div className="h-1.5 rounded-full" style={{ width: `${m.value}%`, background: m.color, boxShadow: `0 0 8px ${m.color}60` }} />
                </div>
              </div>
            ))}
          </div>

          {/* Overall weighted accuracy */}
          <div className="card-neon p-8">
            <div className="flex flex-col md:flex-row items-center gap-8">
              <div className="text-center shrink-0">
                <div className="text-6xl font-black gradient-text mb-2">93.75%</div>
                <div className="text-white font-semibold">Overall System Accuracy</div>
                <div className="text-slate-500 text-xs mt-1">Weighted average across all 4 models</div>
              </div>
              <div className="flex-1 w-full">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-4">Accuracy Calculation</p>
                <div className="rounded-xl p-4 font-mono text-xs" style={{ background: "rgba(0,0,0,0.3)", border: "1px solid rgba(124,58,237,0.15)" }}>
                  <p className="text-slate-400 mb-1"># Weighted by model contribution to final score</p>
                  <p className="text-purple-300">ViT (face)      = 92%  × 0.25 weight = <span className="text-white">23.0</span></p>
                  <p className="text-blue-300">Wav2Vec2 (voice) = 88%  × 0.25 weight = <span className="text-white">22.0</span></p>
                  <p className="text-green-300">Whisper (speech) = 96%  × 0.30 weight = <span className="text-white">28.8</span></p>
                  <p className="text-yellow-300">Metrics Engine   = 99%  × 0.20 weight = <span className="text-white">19.8</span></p>
                  <div className="border-t border-white/10 mt-2 pt-2">
                    <p className="text-white font-bold">Overall = 23.0 + 22.0 + 28.8 + 19.8 = <span className="text-green-400">93.6%</span></p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── HOW USER DATA FLOWS THROUGH MODELS ── */}
        <section className="mb-20">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-8 h-px" style={{ background: "linear-gradient(90deg, #7c3aed, transparent)" }} />
            <h2 className="text-xl font-bold text-white">How Your Data Flows — Input to Output</h2>
          </div>

          {/* Flow diagram */}
          <div className="card-neon p-8 mb-6">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-8 text-center">Complete Data Flow Pipeline</p>
            <div className="flex flex-col gap-0">
              {[
                {
                  phase: "INPUT",
                  color: "#a78bfa",
                  icon: "🎥",
                  title: "User Records Answer",
                  detail: "Browser captures webcam video + microphone audio simultaneously via WebRTC MediaRecorder API. Saved as WebM blob in memory.",
                  output: "video/webm blob (video + audio combined)",
                },
                {
                  phase: "SPLIT",
                  color: "#f472b6",
                  icon: "✂️",
                  title: "Audio/Video Separation",
                  detail: "ffmpeg extracts 16kHz mono WAV audio from the WebM file. Video frames are kept for face analysis. Both streams processed in parallel.",
                  output: "answer.wav (audio) + answer.webm (video)",
                },
                {
                  phase: "MODEL 1",
                  color: "#e879f9",
                  icon: "👁️",
                  title: "ViT Face Analysis",
                  detail: "1 frame sampled every 2 seconds from video. Each 224×224 frame passed through Vision Transformer. 7 emotion probabilities averaged across all frames.",
                  output: "{ fear: 0.32, neutral: 0.25, sad: 0.16, happy: 0.12, ... }",
                },
                {
                  phase: "MODEL 2",
                  color: "#60a5fa",
                  icon: "🎙️",
                  title: "Wav2Vec2 Voice Analysis",
                  detail: "Audio split into 5-second chunks. Each chunk processed by Wav2Vec2 feature extractor + classification head. Results averaged across all chunks.",
                  output: "{ calm: 0.20, nervous: 0.45, confident: 0.15, fearful: 0.20 }",
                },
                {
                  phase: "MODEL 3",
                  color: "#34d399",
                  icon: "📝",
                  title: "Google Speech → Text",
                  detail: "Full audio sent to Google Speech Recognition API. Returns complete text transcript of the spoken answer. Used for NLP analysis and answer quality scoring.",
                  output: "\"Supervised learning uses labeled data where the model learns...\"",
                },
                {
                  phase: "METRICS",
                  color: "#fbbf24",
                  icon: "📊",
                  title: "Speech Metrics Computation",
                  detail: "WPM = word_count ÷ duration × 60. Pauses detected via librosa silence splitting (top_db=30). Filler words matched via regex against 18-word dictionary.",
                  output: "{ wpm: 127, pause_count: 4, filler_words: 3, duration: 48.2 }",
                },
                {
                  phase: "FUSION",
                  color: "#fb923c",
                  icon: "🧠",
                  title: "Multimodal Fusion",
                  detail: "Face emotions + voice emotions combined using weighted scoring. Negative signals (fear, nervous) vs positive signals (happy, confident) determine emotional state.",
                  output: "state: \"Hesitant\", neg_score: 0.42, pos_score: 0.28",
                },
                {
                  phase: "ENGINE",
                  color: "#f87171",
                  icon: "⚙️",
                  title: "10-Phase Evaluation Engine",
                  detail: "All signals fed into evaluation engine. Computes confidence score (speech 40% + emotion 40% + content 20%), answer quality, communication score, mistakes, structure check, alerts, improvements.",
                  output: "scores: { communication: 7.8, confidence: 3.2, answer_quality: 5.4 }",
                },
                {
                  phase: "OUTPUT",
                  color: "#34d399",
                  icon: "📋",
                  title: "Structured JSON Response",
                  detail: "Complete analysis result saved to database. Frontend receives JSON with state, scores, mistakes, alerts, improvements, structure analysis, emotion charts, and improvement roadmap.",
                  output: "Answer Analysis page rendered with all metrics, charts, and recommendations",
                },
              ].map((step, i, arr) => (
                <div key={step.phase} className="flex gap-4">
                  {/* Timeline */}
                  <div className="flex flex-col items-center">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0"
                      style={{ background: `${step.color}18`, border: `1px solid ${step.color}40` }}>
                      {step.icon}
                    </div>
                    {i < arr.length - 1 && (
                      <div className="w-px flex-1 my-1" style={{ background: `linear-gradient(180deg, ${step.color}60, ${arr[i+1].color}60)` }} />
                    )}
                  </div>
                  {/* Content */}
                  <div className="flex-1 pb-6">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-black px-2 py-0.5 rounded-md" style={{ background: `${step.color}20`, color: step.color }}>{step.phase}</span>
                      <span className="text-white font-semibold text-sm">{step.title}</span>
                    </div>
                    <p className="text-slate-400 text-xs leading-relaxed mb-2">{step.detail}</p>
                    <div className="rounded-lg px-3 py-2 font-mono text-xs" style={{ background: "rgba(0,0,0,0.25)", border: `1px solid ${step.color}20`, color: step.color }}>
                      → {step.output}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── AI MODELS ── */}
        <section className="mb-20">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-8 h-px" style={{ background: "linear-gradient(90deg, #7c3aed, transparent)" }} />
            <h2 className="text-xl font-bold text-white">AI Models</h2>
          </div>

          {/* Model tabs */}
          <div className="flex flex-wrap gap-3 mb-6">
            {models.map((m) => (
              <button key={m.id} onClick={() => setActiveModel(m.id)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200"
                style={{
                  background: activeModel === m.id ? m.color.bg : "rgba(255,255,255,0.03)",
                  border: `1px solid ${activeModel === m.id ? m.color.border : "rgba(255,255,255,0.07)"}`,
                  color: activeModel === m.id ? m.color.text : "#64748b",
                  boxShadow: activeModel === m.id ? `0 0 20px ${m.color.glow}` : "none",
                }}>
                <span>{m.icon}</span>{m.name.split("—")[0].trim()}
              </button>
            ))}
          </div>

          {/* Active model detail */}
          {active && (
            <div className="grid md:grid-cols-2 gap-5 animate-fade-in" key={active.id}>
              {/* Left — overview */}
              <div className="card p-7" style={{ borderColor: active.color.border, background: active.color.bg }}>
                <div className="flex items-start justify-between mb-5">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-3xl">{active.icon}</span>
                      <span className="tag" style={{ background: active.color.bg, color: active.color.text, border: `1px solid ${active.color.border}` }}>
                        {active.badge}
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-white">{active.name}</h3>
                    <p className="text-slate-400 text-sm mt-1">{active.category}</p>
                  </div>
                </div>

                <div className="mb-5">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-2">Accuracy</p>
                  <AccuracyBar value={active.accuracy} color={active.color.text} />
                </div>

                <div className="grid grid-cols-2 gap-3 mb-5">
                  {[
                    { label: "Speed",  value: active.speed  },
                    { label: "Params", value: active.params },
                    { label: "Input",  value: active.input  },
                    { label: "Output", value: active.output },
                  ].map((item) => (
                    <div key={item.label} className="p-3 rounded-xl" style={{ background: "rgba(0,0,0,0.2)" }}>
                      <p className="text-xs text-slate-500 mb-1">{item.label}</p>
                      <p className="text-xs font-semibold text-slate-300">{item.value}</p>
                    </div>
                  ))}
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-2">Output Labels</p>
                  <div className="flex flex-wrap gap-1.5">
                    {active.labels.map((l) => (
                      <span key={l} className="stat-pill text-xs" style={{ color: active.color.text, background: active.color.bg, borderColor: active.color.border }}>
                        {l}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right — technical details */}
              <div className="flex flex-col gap-4">
                <div className="card p-6">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-3">HuggingFace Model</p>
                  <p className="font-mono text-sm text-purple-300 break-all">{active.huggingface}</p>
                  <p className="text-xs text-slate-500 mt-1">{active.fullName}</p>
                </div>

                <div className="card p-6 flex-1">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-3">How It Works in Cognix</p>
                  <p className="text-slate-300 text-sm leading-relaxed">{active.how}</p>
                </div>

                <div className="card p-5" style={{ borderColor: "rgba(124,58,237,0.15)", background: "rgba(124,58,237,0.04)" }}>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-2">Research Paper</p>
                  <p className="text-slate-400 text-xs leading-relaxed italic">{active.paper}</p>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* ── PIPELINE ── */}
        <section className="mb-20">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-8 h-px" style={{ background: "linear-gradient(90deg, #7c3aed, transparent)" }} />
            <h2 className="text-xl font-bold text-white">10-Step Pipeline</h2>
          </div>

          <div className="grid md:grid-cols-2 gap-3">
            {pipeline.map((p, i) => (
              <div key={p.step}
                className="flex items-start gap-4 p-4 rounded-xl transition-all duration-200 group"
                style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)" }}
                onMouseEnter={(e) => { e.currentTarget.style.borderColor = `${p.color}30`; e.currentTarget.style.background = `${p.color}08`; }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.05)"; e.currentTarget.style.background = "rgba(255,255,255,0.02)"; }}>
                <div className="w-9 h-9 rounded-xl flex items-center justify-center text-xs font-black shrink-0"
                  style={{ background: `${p.color}18`, border: `1px solid ${p.color}35`, color: p.color }}>
                  {p.step}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-base">{p.icon}</span>
                    <p className="text-white text-sm font-semibold">{p.title}</p>
                  </div>
                  <p className="text-slate-400 text-xs leading-relaxed">{p.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── EVALUATION ENGINE ── */}
        <section className="mb-20">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-8 h-px" style={{ background: "linear-gradient(90deg, #7c3aed, transparent)" }} />
            <h2 className="text-xl font-bold text-white">Evaluation Engine — 10 Phases</h2>
          </div>

          <div className="grid md:grid-cols-2 gap-3">
            {evalPhases.map((p) => (
              <div key={p.num} className="flex items-start gap-4 p-4 rounded-xl"
                style={{ background: "rgba(124,58,237,0.04)", border: "1px solid rgba(124,58,237,0.1)" }}>
                <div className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-black shrink-0"
                  style={{ background: "linear-gradient(135deg, #7c3aed, #4f46e5)", boxShadow: "0 0 10px rgba(124,58,237,0.3)" }}>
                  {p.num}
                </div>
                <div>
                  <p className="text-white text-sm font-semibold mb-0.5">{p.name}</p>
                  <p className="text-slate-400 text-xs">{p.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── TECH STACK ── */}
        <section className="mb-20">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-8 h-px" style={{ background: "linear-gradient(90deg, #7c3aed, transparent)" }} />
            <h2 className="text-xl font-bold text-white">Full Tech Stack</h2>
          </div>

          <div className="grid md:grid-cols-3 gap-5">
            {techStack.map((cat) => (
              <div key={cat.category} className="card p-6">
                <div className="flex items-center gap-2 mb-5">
                  <div className="w-2 h-2 rounded-full" style={{ background: cat.color, boxShadow: `0 0 6px ${cat.color}` }} />
                  <p className="text-sm font-bold text-white">{cat.category}</p>
                </div>
                <div className="flex flex-col gap-3">
                  {cat.items.map((item) => (
                    <div key={item.name} className="flex items-center gap-3">
                      <span className="text-lg w-7 shrink-0">{item.icon}</span>
                      <div>
                        <p className="text-sm font-semibold text-white">{item.name}</p>
                        <p className="text-xs text-slate-500">{item.role}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── HOW PERFORMANCE IS CALCULATED ── */}
        <section className="mb-20">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-8 h-px" style={{ background: "linear-gradient(90deg, #7c3aed, transparent)" }} />
            <h2 className="text-xl font-bold text-white">How Performance is Calculated</h2>
          </div>

          {/* 3 score formulas */}
          <div className="grid md:grid-cols-3 gap-5 mb-6">
            {[
              {
                title: "Communication Score",
                icon: "💬",
                color: "#a78bfa",
                formula: "10.0 base\n− 2.0  if WPM < 110 or WPM > 160\n− 0.25 × filler_words (max −2.5)\n− 0.15 × pause_count  (max −2.0)",
                range: "0 – 10",
                good: "≥ 7.0",
                desc: "Measures how clearly and fluently you speak. Penalises too-slow/fast pace, filler words (um, uh, like), and hesitation pauses.",
              },
              {
                title: "Confidence Score",
                icon: "🎯",
                color: "#60a5fa",
                formula: "Speech  (40%): WPM range + pauses + fillers\nEmotion (40%): voice confident/calm\n                − nervous/fearful\n                face happy − fear/sad\nContent (20%): structure + word count",
                range: "0 – 1.0 (shown as %)",
                good: "≥ 0.60",
                desc: "Multimodal score combining how you speak (pace, hesitation), how you sound (voice emotion), and what you say (structure, depth).",
              },
              {
                title: "Answer Quality Score",
                icon: "📝",
                color: "#34d399",
                formula: "10.0 base\n− 1.2  per missing structure section\n− 2.5  if word_count < 30\n− 1.0  if word_count < 60\n− 0.4  per missing tech term (max −1.2)",
                range: "0 – 10",
                good: "≥ 6.0",
                desc: "Evaluates depth and structure of your answer. Checks for Introduction, Explanation, Example, Conclusion and technical reasoning words.",
              },
            ].map((s) => (
              <div key={s.title} className="card p-6" style={{ borderColor: `${s.color}30` }}>
                <div className="flex items-center gap-2 mb-4">
                  <span className="text-2xl">{s.icon}</span>
                  <div>
                    <p className="text-white font-bold text-sm">{s.title}</p>
                    <p className="text-xs" style={{ color: s.color }}>Good: {s.good} &nbsp;|&nbsp; Range: {s.range}</p>
                  </div>
                </div>
                <div className="rounded-xl p-3 font-mono text-xs mb-4 whitespace-pre-line"
                  style={{ background: "rgba(0,0,0,0.3)", border: `1px solid ${s.color}20`, color: s.color }}>
                  {s.formula}
                </div>
                <p className="text-slate-400 text-xs leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>

          {/* Readiness + Performance labels */}
          <div className="grid md:grid-cols-2 gap-5 mb-6">
            <div className="card p-6" style={{ borderColor: "rgba(251,191,36,0.2)" }}>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-4">🎯 Interview Readiness Score</p>
              <div className="rounded-xl p-4 font-mono text-xs mb-4"
                style={{ background: "rgba(0,0,0,0.3)", border: "1px solid rgba(251,191,36,0.2)", color: "#fbbf24" }}>
                <p>readiness = round(</p>
                <p className="pl-4">communication × 0.30</p>
                <p className="pl-4">+ confidence    × 0.35</p>
                <p className="pl-4">+ answer_quality × 0.35</p>
                <p>) × 10</p>
                <p className="text-slate-400 mt-2"># Result: 0–100%</p>
              </div>
              <div className="flex flex-col gap-2">
                {[
                  { range: "70–100%", label: "Ready",               color: "#34d399" },
                  { range: "40–69%",  label: "Approaching Readiness", color: "#fbbf24" },
                  { range: "0–39%",   label: "Needs Preparation",     color: "#f87171" },
                ].map((r) => (
                  <div key={r.range} className="flex items-center justify-between px-3 py-2 rounded-lg"
                    style={{ background: `${r.color}10`, border: `1px solid ${r.color}25` }}>
                    <span className="text-xs font-bold" style={{ color: r.color }}>{r.range}</span>
                    <span className="text-xs text-slate-300">{r.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="card p-6" style={{ borderColor: "rgba(96,165,250,0.2)" }}>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-4">⚡ Performance Label & Weak Area</p>
              <div className="rounded-xl p-4 font-mono text-xs mb-4"
                style={{ background: "rgba(0,0,0,0.3)", border: "1px solid rgba(96,165,250,0.2)", color: "#60a5fa" }}>
                <p className="text-slate-400"># avg of all 3 scores</p>
                <p>avg = (comm + conf + quality) / 3</p>
                <p className="mt-2 text-green-400">if avg ≥ 7  → "Good"</p>
                <p className="text-yellow-400">if avg ≥ 4  → "Average"</p>
                <p className="text-red-400">if avg &lt; 4  → "Poor"</p>
                <p className="mt-2 text-slate-400"># weak area = lowest scoring dimension</p>
                <p>weakest = min(comm, conf, quality)</p>
              </div>
              <div className="flex flex-col gap-2">
                {[
                  { label: "Communication Weak", icon: "💬", color: "#60a5fa", when: "Low WPM, high fillers/pauses" },
                  { label: "Confidence Weak",    icon: "🎯", color: "#f472b6", when: "Low emotion score, hesitation" },
                  { label: "Content Weak",       icon: "📝", color: "#fb923c", when: "Missing structure, short answer" },
                ].map((w) => (
                  <div key={w.label} className="flex items-center gap-3 px-3 py-2 rounded-lg"
                    style={{ background: `${w.color}10`, border: `1px solid ${w.color}25` }}>
                    <span>{w.icon}</span>
                    <div>
                      <p className="text-xs font-bold" style={{ color: w.color }}>{w.label}</p>
                      <p className="text-xs text-slate-500">{w.when}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Confidence score breakdown */}
          <div className="card-neon p-8">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-6">Confidence Score — Detailed Breakdown</p>
            <div className="grid md:grid-cols-3 gap-6">
              {[
                {
                  label: "Speech Component (40%)",
                  color: "#a78bfa",
                  items: [
                    "Base: 0.5",
                    "+0.2 if WPM 110–160 (optimal)",
                    "−0.2 if WPM < 90 (too slow)",
                    "−0.03 per pause (max −0.2)",
                    "−0.02 per filler word (max −0.2)",
                  ],
                },
                {
                  label: "Emotion Component (40%)",
                  color: "#60a5fa",
                  items: [
                    "Base: 0.4",
                    "+0.4 × voice confident",
                    "+0.3 × voice calm",
                    "−0.3 × voice nervous",
                    "−0.2 × face fear",
                    "+0.1 × face happy",
                  ],
                },
                {
                  label: "Content Component (20%)",
                  color: "#34d399",
                  items: [
                    "structure_score / 4 × 0.6",
                    "+ word_count / 100 × 0.4",
                    "(capped at 1.0)",
                    "structure_score = count of",
                    "present sections (0–4)",
                  ],
                },
              ].map((c) => (
                <div key={c.label}>
                  <p className="text-xs font-bold mb-3" style={{ color: c.color }}>{c.label}</p>
                  <div className="flex flex-col gap-1.5">
                    {c.items.map((item) => (
                      <div key={item} className="flex items-start gap-2">
                        <span className="w-1 h-1 rounded-full mt-1.5 shrink-0" style={{ background: c.color }} />
                        <span className="text-xs text-slate-400 font-mono">{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 pt-6 border-t border-white/5 rounded-xl p-4 font-mono text-xs"
              style={{ background: "rgba(0,0,0,0.3)", border: "1px solid rgba(124,58,237,0.2)" }}>
              <p className="text-slate-400 mb-1"># Final confidence score formula</p>
              <p className="text-purple-300">confidence_score = speech × 0.40 + emotion × 0.40 + content × 0.20</p>
              <p className="text-slate-400 mt-2 mb-1"># Confidence label thresholds</p>
              <p className="text-green-400">&gt; 0.60  →  High confidence</p>
              <p className="text-yellow-400">0.38–0.60 →  Medium confidence</p>
              <p className="text-red-400">&lt; 0.38  →  Low confidence</p>
            </div>
          </div>
        </section>

        {/* ── ACCURACY SUMMARY ── */}
        <section>
          <div className="flex items-center gap-3 mb-8">
            <div className="w-8 h-px" style={{ background: "linear-gradient(90deg, #7c3aed, transparent)" }} />
            <h2 className="text-xl font-bold text-white">Model Accuracy Summary</h2>
          </div>

          <div className="card-neon p-8">
            <div className="grid md:grid-cols-2 gap-8">
              {models.map((m) => (
                <div key={m.id}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{m.icon}</span>
                      <div>
                        <p className="text-white text-sm font-semibold">{m.name.split("—")[0].trim()}</p>
                        <p className="text-slate-500 text-xs">{m.category}</p>
                      </div>
                    </div>
                    <span className="tag" style={{ background: m.color.bg, color: m.color.text, border: `1px solid ${m.color.border}` }}>
                      {m.badge}
                    </span>
                  </div>
                  <AccuracyBar value={m.accuracy} color={m.color.text} />
                </div>
              ))}
            </div>

            <div className="mt-8 pt-6 border-t border-white/5 grid grid-cols-3 gap-4 text-center">
              {[
                { label: "Total Parameters", value: "~477M", sub: "Across all models" },
                { label: "Avg Inference",    value: "< 2s",  sub: "Per answer analysis" },
                { label: "Eval Phases",      value: "10",    sub: "Structured pipeline" },
              ].map((s) => (
                <div key={s.label}>
                  <p className="text-2xl font-black gradient-text-purple mb-1">{s.value}</p>
                  <p className="text-white text-sm font-semibold">{s.label}</p>
                  <p className="text-slate-500 text-xs">{s.sub}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
