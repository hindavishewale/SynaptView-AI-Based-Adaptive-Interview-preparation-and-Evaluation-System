import React, { useEffect, useState } from "react";

const tiers = [
  { min: 7, gradient: "linear-gradient(90deg,#10b981,#34d399)", glow: "rgba(16,185,129,0.3)", label: "Strong",  textColor: "#059669" },
  { min: 4, gradient: "linear-gradient(90deg,#f59e0b,#fb923c)", glow: "rgba(245,158,11,0.3)", label: "Average", textColor: "#d97706" },
  { min: 0, gradient: "linear-gradient(90deg,#ef4444,#f43f5e)", glow: "rgba(239,68,68,0.3)",  label: "Weak",    textColor: "#dc2626" },
];

export default function ScoreCard({ label, score, icon }) {
  const safeScore = typeof score === "number" && !isNaN(score) ? score : 0;
  const pct  = Math.round((safeScore / 10) * 100);
  const tier = tiers.find((t) => safeScore >= t.min) || tiers[2];
  const [width, setWidth] = useState(0);

  useEffect(() => {
    setWidth(0);
    const t = setTimeout(() => setWidth(pct), 120);
    return () => clearTimeout(t);
  }, [pct]);

  return (
    <div className="card group">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg"
            style={{ background: tier.glow.replace("0.3", "0.1"), border: `1px solid ${tier.glow.replace("0.3", "0.25")}` }}>
            {icon}
          </div>
          <div>
            <p className="text-slate-800 font-semibold text-sm">{label}</p>
            <p className="text-xs font-medium" style={{ color: tier.textColor }}>{tier.label}</p>
          </div>
        </div>
        <div className="text-right">
          <span className="text-3xl font-black" style={{
            background: tier.gradient,
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
          }}>
            {safeScore.toFixed(1)}
          </span>
          <span className="text-slate-400 text-sm">/10</span>
        </div>
      </div>
      <div className="score-bar-track">
        <div className="score-bar-fill" style={{ width: `${width}%`, background: tier.gradient }} />
      </div>
    </div>
  );
}
