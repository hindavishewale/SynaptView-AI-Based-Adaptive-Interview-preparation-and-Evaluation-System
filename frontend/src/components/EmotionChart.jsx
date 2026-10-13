import React from "react";
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, Tooltip } from "recharts";

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="px-3 py-2 rounded-xl text-xs shadow-lg"
      style={{ background: "rgba(255,255,255,0.97)", border: "1px solid rgba(99,102,241,0.2)" }}>
      <p className="text-slate-700 font-semibold mb-1">{label}</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color }}>{p.name}: {p.value}%</p>
      ))}
    </div>
  );
};

export default function EmotionChart({ faceEmotions, voiceEmotions }) {
  const keys = [...new Set([
    ...Object.keys(faceEmotions || {}),
    ...Object.keys(voiceEmotions || {}),
  ])];
  const data = keys.map((key) => ({
    emotion: key.charAt(0).toUpperCase() + key.slice(1),
    Face:  Math.round((faceEmotions?.[key]  || 0) * 100),
    Voice: Math.round((voiceEmotions?.[key] || 0) * 100),
  }));

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Emotion Analysis</p>
        <div className="flex gap-4">
          <span className="flex items-center gap-1.5 text-xs text-slate-500">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: "#8b5cf6" }} />Face
          </span>
          <span className="flex items-center gap-1.5 text-xs text-slate-500">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: "#6366f1" }} />Voice
          </span>
        </div>
      </div>
      {data.length ? (
        <ResponsiveContainer width="100%" height={260}>
          <RadarChart data={data} margin={{ top: 10, right: 20, bottom: 10, left: 20 }}>
            <PolarGrid stroke="rgba(99,102,241,0.1)" />
            <PolarAngleAxis dataKey="emotion" tick={{ fill: "#64748b", fontSize: 11, fontWeight: 500 }} />
            <Tooltip content={<CustomTooltip />} />
            {Object.keys(faceEmotions || {}).length > 0 && <Radar name="Face" dataKey="Face" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.15} dot={{ fill: "#8b5cf6", r: 3 }} />}
            {Object.keys(voiceEmotions || {}).length > 0 && <Radar name="Voice" dataKey="Voice" stroke="#6366f1" fill="#6366f1" fillOpacity={0.1} dot={{ fill: "#6366f1", r: 3 }} />}
          </RadarChart>
        </ResponsiveContainer>
      ) : (
        <p className="py-12 text-center text-sm text-slate-500">Emotion models did not return results for this recording.</p>
      )}
      {Object.keys(faceEmotions || {}).length > 0 && (
        <div className="mt-4 pt-4 border-t flex flex-wrap gap-2" style={{ borderColor: "rgba(99,102,241,0.1)" }}>
          {Object.entries(faceEmotions).sort(([, a], [, b]) => b - a).slice(0, 4).map(([key, val]) => (
            <span key={key} className="stat-pill text-xs">{key}: {Math.round(val * 100)}%</span>
          ))}
        </div>
      )}
    </div>
  );
}
