import React, { useEffect, useRef, useState } from "react";
import avatarImage from "../inter_2.webp";

export default function AIAvatar({ question, questionType, questionNumber, total, speaking, onSpeakEnd }) {
  const [mouthOpen, setMouthOpen] = useState(false);
  const [eyeBlink, setEyeBlink]   = useState(false);
  const [pulse,    setPulse]      = useState(false);
  const utteranceRef = useRef(null);

  // Speak question via Web Speech API
  useEffect(() => {
    if (!question || !speaking) return;
    window.speechSynthesis.cancel();

    const speak = () => {
      const utter = new SpeechSynthesisUtterance(question);
      utter.rate   = 0.92;
      utter.pitch  = 1.05;
      utter.volume = 1;
      const voices = window.speechSynthesis.getVoices();
      const preferred = voices.find((v) =>
        v.name.includes("Google UK English Female") ||
        v.name.includes("Samantha") ||
        v.name.includes("Karen") ||
        v.name.includes("Female")
      );
      if (preferred) utter.voice = preferred;
      utter.onstart = () => { setMouthOpen(true); setPulse(true); };
      utter.onend   = () => { setMouthOpen(false); setPulse(false); if (onSpeakEnd) onSpeakEnd(); };
      utter.onerror = () => { setMouthOpen(false); setPulse(false); if (onSpeakEnd) onSpeakEnd(); };
      utteranceRef.current = utter;
      window.speechSynthesis.speak(utter);
    };

    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      speak();
    } else {
      // Voices not yet loaded — wait for the event
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.onvoiceschanged = null;
        speak();
      };
    }

    return () => { window.speechSynthesis.cancel(); setMouthOpen(false); setPulse(false); };
  }, [question, speaking]);

  // Mouth flicker while speaking
  useEffect(() => {
    if (!mouthOpen) return;
    const id = setInterval(() => setMouthOpen((v) => !v), 180);
    return () => clearInterval(id);
  }, [mouthOpen]);

  // Random eye blink
  useEffect(() => {
    const id = setInterval(() => {
      setEyeBlink(true);
      setTimeout(() => setEyeBlink(false), 120);
    }, 3200 + Math.random() * 2000);
    return () => clearInterval(id);
  }, []);

  const isHR   = questionType === "HR";
  const accent = isHR ? "#8b5cf6" : "#6366f1";
  const accentLight = isHR ? "rgba(139,92,246,0.15)" : "rgba(99,102,241,0.15)";

  return (
    <div className="flex flex-col items-center gap-5 w-full">

      <div className="relative flex items-center justify-center" style={{ width: 220, height: 220 }}>
        <div className="absolute inset-0 rounded-full border-2 border-violet-300/60 bg-gradient-to-br from-violet-100/60 via-indigo-100/40 to-cyan-100/50 shadow-[0_0_24px_rgba(124,58,237,0.18)]" />
        <div className="relative z-10 flex h-[170px] w-[170px] items-center justify-center overflow-hidden rounded-full border-4 border-violet-300/80 bg-white/80 shadow-lg shadow-violet-200/40">
          <img
            src={avatarImage}
            alt="AI Interviewer"
            className="h-full w-full object-cover rounded-full"
          />
        </div>
      </div>

      <div className="px-3 py-1 rounded-full bg-violet-100 text-violet-700 text-xs font-bold tracking-wide border border-violet-200 shadow-sm shadow-violet-200/40">
        AI Interviewer
      </div>

      {/* Question text bubble */}
      <div className="w-full rounded-2xl p-5 relative animate-fade-in"
        style={{
          background: "rgba(255,255,255,0.92)",
          border: `1px solid ${accent}25`,
          boxShadow: `0 4px 20px ${accent}12`,
        }}>
        {/* Bubble tail */}
        <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-5 h-5 rotate-45 rounded-sm"
          style={{ background: "rgba(255,255,255,0.92)", border: `1px solid ${accent}25`, borderBottom: "none", borderRight: "none" }} />

        <div className="flex items-center gap-2 mb-3">
          <span className={`tag ${isHR ? "tag-hr" : "tag-tech"}`}>{questionType}</span>
          <span className="text-xs text-slate-400 font-medium">Question {questionNumber} of {total}</span>
          {pulse && (
            <span className="ml-auto flex items-center gap-1 text-xs font-semibold" style={{ color: accent }}>
              <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: accent }} />
              Speaking...
            </span>
          )}
        </div>
        <p className="text-slate-800 text-base font-medium leading-relaxed">{question}</p>
      </div>

      <style>{`
        @keyframes soundWave {
          from { transform: scaleY(0.4); }
          to   { transform: scaleY(1.2); }
        }
      `}</style>
    </div>
  );
}
