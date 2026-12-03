"""
Cognix Advanced Analytics — 15 Modules
All computed from existing AnalysisResult data (no new AI models required at runtime).
"""
from __future__ import annotations
import math


# ── MODULE 1: Interview Success Prediction Engine ──────────────────────────

def predict_selection_probability(results: list[dict]) -> dict:
    return {
        "selection_probability": None,
        "status": "not_estimated",
        "reason": "Hiring outcomes cannot be estimated from interview practice scores alone.",
        "risk_factors": [],
        "top_recommendations": [],
    }


# ── MODULE 5: Multimodal Temporal Analysis ─────────────────────────────────

def temporal_analysis(results: list[dict]) -> list[dict]:
    """Summarize available metrics by question without assuming elapsed time."""
    timeline = []
    for i, r in enumerate(results):
        events = []
        cs = r.get("confidence_score", 0)
        wpm = r.get("wpm", 0)
        pauses = r.get("pause_count", 0)

        if cs < 0.35:
            events.append("low confidence score")
        if r.get("speech_metrics_available") and wpm > 160:
            events.append("speaking rate is above the target range")
        if r.get("pause_count_available") and pauses > 6:
            events.append("frequent pauses detected in audio")
        timeline.append({
            "question_index": i + 1,
            "confidence_score": round(cs, 2),
            "wpm": round(wpm, 1) if r.get("speech_metrics_available") else None,
            "pause_count": pauses if r.get("pause_count_available") else None,
            "events": events,
        })
    return timeline


# ── MODULE 6: Speech Structure Analyzer ────────────────────────────────────

def analyze_speech_structure(results: list[dict]) -> dict:
    all_present, all_missing = [], []
    for r in results:
        all_present.extend(r.get("structure_present", []))
        all_missing.extend(r.get("structure_missing", []))

    components = ["Introduction", "Explanation", "Example", "Conclusion"]
    present_counts = {c: all_present.count(c) for c in components}
    missing_counts = {c: all_missing.count(c) for c in components}
    total = len(results) or 1

    structure_score = round(sum(present_counts.values()) / (len(components) * total) * 10, 1)
    missing_detected = [c for c in components if missing_counts.get(c, 0) > total * 0.5]

    return {
        "structure_score": structure_score,
        "present_counts": present_counts,
        "missing_detected": missing_detected,
        "feedback": [f"missing {c.lower()} section detected in majority of answers" for c in missing_detected],
    }


# ── MODULE 7: Recruiter Expectation Match ──────────────────────────────────

DOMAIN_KEYWORDS = {
    "HR":        ["teamwork", "leadership", "communication", "conflict", "growth", "challenge"],
    "Technical": ["algorithm", "system", "design", "optimize", "debug", "architecture", "complexity"],
    "Product":   ["user", "metric", "roadmap", "stakeholder", "prioritize", "launch", "feedback"],
}

def recruiter_expectation_match(results: list[dict], domain: str = "HR") -> dict:
    keywords = DOMAIN_KEYWORDS.get(domain, DOMAIN_KEYWORDS["HR"])
    matched, total_possible = 0, 0
    for r in results:
        text = (r.get("answer_text") or r.get("transcript") or "").lower()
        total_possible += len(keywords)
        matched += sum(1 for kw in keywords if kw in text)

    score = round((matched / total_possible * 10) if total_possible else 5.0, 1)
    missing_kw = [kw for kw in keywords if not any(
        kw in (r.get("answer_text") or r.get("transcript") or "").lower() for r in results
    )]
    return {
        "expectation_match_score": score,
        "domain": domain,
        "matched_keywords": matched,
        "missing_keywords": missing_kw[:5],
    }


# ── MODULE 8: Multimodal Confidence Index v2 ───────────────────────────────

def confidence_index_v2(results: list[dict]) -> dict:
    def avg_score(key):
        vals = [r.get("scores", {}).get(key, 0) for r in results]
        return sum(vals) / len(vals) if vals else 0

    speech_cl = min(1.0, avg_score("communication") / 10)
    semantic  = min(1.0, avg_score("answer_quality") / 10)
    emotion_scores = []
    for result in results:
        face = result.get("face_emotions") or {}
        voice = result.get("voice_emotions") or {}
        if face or voice:
            emotion_scores.append(max(0.0, min(1.0,
                0.5
                + 0.2 * voice.get("confident", 0)
                + 0.15 * voice.get("calm", 0)
                - 0.15 * voice.get("nervous", 0)
                - 0.1 * face.get("fear", 0)
            )))

    emotion_score = sum(emotion_scores) / len(emotion_scores) if emotion_scores else None
    measured_scores = [speech_cl, semantic]
    if emotion_score is not None:
        measured_scores.append(emotion_score)
    index = sum(measured_scores) / len(measured_scores)
    return {
        "confidence_index_v2": round(index * 10, 1),
        "breakdown": {
            "emotion_analysis": round(emotion_score * 10, 1) if emotion_score is not None else None,
            "eye_contact": None,
            "speech_clarity":    round(speech_cl * 10, 1),
            "semantic_correctness": round(semantic * 10, 1),
        },
    }


# ── MODULE 9: Career Skill Gap Detection ───────────────────────────────────

INDUSTRY_SKILLS = {
    "Software Engineer": ["system design", "algorithms", "data structures", "debugging", "code review"],
    "Data Scientist":    ["statistics", "machine learning", "data pipeline", "visualization", "experimentation"],
    "Embedded Engineer": ["real-time", "sensor", "firmware", "interrupt", "memory management"],
    "Product Manager":   ["roadmap", "stakeholder", "metrics", "user research", "prioritization"],
}

def skill_gap_detection(results: list[dict], domain: str = "Software Engineer") -> dict:
    expected = INDUSTRY_SKILLS.get(domain, INDUSTRY_SKILLS["Software Engineer"])
    all_text = " ".join(
        (r.get("answer_text") or r.get("transcript") or "").lower() for r in results
    )
    missing = [s for s in expected if s not in all_text]
    present = [s for s in expected if s in all_text]
    return {
        "domain": domain,
        "skills_demonstrated": present,
        "missing_skills": missing,
        "gap_score": round(len(missing) / len(expected) * 10, 1) if expected else 0,
    }


# ── MODULE 10: Interview Personality Classifier ────────────────────────────

def classify_personality(results: list[dict]) -> dict:
    return {
        "personality_type": "Not measured",
        "scores": {},
        "reason": "Interview delivery scores do not establish a validated personality assessment.",
    }


# ── MODULE 11: Multi-Attempt Learning Curve ────────────────────────────────

def learning_curve(sessions_data: list[dict]) -> dict:
    """sessions_data: list of per-session aggregated dicts, ordered by date."""
    if len(sessions_data) < 2:
        return {"trend": "insufficient_data", "sessions": len(sessions_data)}

    conf_trend  = [s.get("avg_confidence", 0) for s in sessions_data]
    fluency_trend = [s.get("avg_wpm") for s in sessions_data]
    quality_trend = [s.get("avg_quality", 0) for s in sessions_data]

    def slope(vals):
        vals = [value for value in vals if value is not None]
        n = len(vals)
        if n < 2: return 0
        return round((vals[-1] - vals[0]) / (n - 1), 3)

    conf_slope    = slope(conf_trend)
    fluency_slope = slope(fluency_trend)
    quality_slope = slope(quality_trend)

    # Predict sessions to reach 7/10 quality
    current_q = quality_trend[-1] if quality_trend else 0
    sessions_to_target = (
        math.ceil((7 - current_q) / quality_slope) if quality_slope > 0 and current_q < 7 else 0
    )

    return {
        "confidence_trend":  conf_trend,
        "fluency_trend":     fluency_trend,
        "quality_trend":     quality_trend,
        "confidence_slope":  conf_slope,
        "fluency_slope":     fluency_slope,
        "quality_slope":     quality_slope,
        "improving":         conf_slope > 0 and quality_slope > 0,
        "sessions_to_target_7": max(0, sessions_to_target),
    }


# ── MODULE 13: Stress Detection Engine ────────────────────────────────────

def detect_stress(results: list[dict]) -> dict:
    return {
        "stress_index": None,
        "stress_level": "Not measured",
        "stress_signals": [],
        "reason": "This application does not have a validated stress-detection model.",
    }


# ── MODULE 4: Personalized Weekly Roadmap ─────────────────────────────────

def generate_weekly_roadmap(results: list[dict], domain: str = "Software Engineer") -> list[dict]:
    def avg_score(key):
        vals = [r.get("scores", {}).get(key, 0) for r in results]
        return sum(vals) / len(vals) if vals else 0

    def avg(key):
        vals = [r.get(key, 0) for r in results]
        return sum(vals) / len(vals) if vals else 0

    conf   = avg_score("confidence") / 10
    comm   = avg_score("communication") / 10
    qual   = avg_score("answer_quality") / 10
    filler = avg("filler_words")

    roadmap, week = [], 1
    if conf < 0.5:
        roadmap.append({"week": f"Week {week}", "focus": "Confidence Training",
            "tasks": ["Record 2-min self-intro daily", "Practice power poses before sessions", "Review positive feedback from past sessions"]})
        week += 1
    if filler > 5 or comm < 0.6:
        roadmap.append({"week": f"Week {week}", "focus": "Technical Explanation Clarity",
            "tasks": ["Replace fillers with deliberate pauses", "Practice explaining concepts in 60 seconds", "Use STAR format for every behavioral answer"]})
        week += 1
    if qual < 0.6:
        roadmap.append({"week": f"Week {week}", "focus": "Speech Fluency Optimization",
            "tasks": ["Read aloud 15 min/day at 120-130 WPM", "Record and review 3 answers per day", "Focus on Introduction + Conclusion structure"]})
        week += 1
    roadmap.append({"week": f"Week {week}", "focus": "Mock Interview Simulation",
        "tasks": [f"Complete 3 full {domain} mock sessions", "Compare scores against Week 1 baseline", "Focus on weakest dimension identified"]})
    return roadmap


# ── MODULE 12: Industry-Specific Scoring Weights ──────────────────────────

INDUSTRY_WEIGHTS = {
    "Software Engineer": {"communication": 0.25, "confidence": 0.30, "answer_quality": 0.45},
    "Data Scientist":    {"communication": 0.20, "confidence": 0.25, "answer_quality": 0.55},
    "Embedded Engineer": {"communication": 0.20, "confidence": 0.30, "answer_quality": 0.50},
    "Product Manager":   {"communication": 0.40, "confidence": 0.30, "answer_quality": 0.30},
}

def industry_adjusted_score(results: list[dict], domain: str = "Software Engineer") -> dict:
    weights = INDUSTRY_WEIGHTS.get(domain, INDUSTRY_WEIGHTS["Software Engineer"])

    def avg_score(key):
        vals = [r.get("scores", {}).get(key, 0) for r in results]
        return sum(vals) / len(vals) if vals else 0

    raw = {k: avg_score(k) for k in weights}
    adjusted = round(sum(raw[k] * weights[k] for k in weights), 2)
    return {
        "domain": domain,
        "weights": weights,
        "raw_scores": {k: round(v, 1) for k, v in raw.items()},
        "industry_adjusted_score": adjusted,
    }


# ── MASTER AGGREGATOR ──────────────────────────────────────────────────────

def compute_progress_analytics(
    all_results: list[dict],
    sessions_history: list[dict],
    domain: str = "Software Engineer",
) -> dict:
    if not all_results:
        return {"error": "No analysis data available yet. Complete at least one interview session."}

    return {
        "selection_prediction":    predict_selection_probability(all_results),
        "temporal_analysis":       temporal_analysis(all_results),
        "speech_structure":        analyze_speech_structure(all_results),
        "recruiter_match":         recruiter_expectation_match(all_results, "Technical" if "Engineer" in domain else "HR"),
        "confidence_index_v2":     confidence_index_v2(all_results),
        "skill_gap":               skill_gap_detection(all_results, domain),
        "personality":             classify_personality(all_results),
        "learning_curve":          learning_curve(sessions_history),
        "stress_detection":        detect_stress(all_results),
        "weekly_roadmap":          generate_weekly_roadmap(all_results, domain),
        "industry_score":          industry_adjusted_score(all_results, domain),
    }
