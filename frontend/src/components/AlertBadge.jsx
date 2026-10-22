import React from "react";

const severityMap = {
  high:   { bg: "rgba(239,68,68,0.08)",   border: "rgba(239,68,68,0.25)",   text: "#dc2626", dot: "#ef4444" },
  medium: { bg: "rgba(245,158,11,0.08)",  border: "rgba(245,158,11,0.25)",  text: "#d97706", dot: "#f59e0b" },
  low:    { bg: "rgba(14,165,233,0.08)",  border: "rgba(14,165,233,0.25)",  text: "#0284c7", dot: "#0ea5e9" },
};

export default function AlertBadge({ message, severity = "medium" }) {
  const s = severityMap[severity] || severityMap.medium;
  return (
    <span className="alert-badge" style={{ background: s.bg, borderColor: s.border, color: s.text }}>
      <span style={{ color: s.dot, fontSize: "0.5rem" }}>●</span>
      {message}
    </span>
  );
}
