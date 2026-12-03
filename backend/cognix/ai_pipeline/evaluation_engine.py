"""
Cognix Evaluation Engine
"""
from __future__ import annotations
import json
import re

from .ollama_client import generate


def fuse_emotions(face: dict, voice: dict) -> dict:
    if not face and not voice:
        return {
            "state": "Not measured",
            "justification": "Facial and voice emotion analysis were unavailable for this answer.",
            "neg_score": None, "pos_score": None,
        }
    negative_face  = face.get("fear", 0) + face.get("sad", 0) + face.get("angry", 0)
    positive_face  = face.get("happy", 0) + face.get("neutral", 0) * 0.5
    negative_voice = voice.get("nervous", 0) + voice.get("fearful", 0)
    positive_voice = voice.get("confident", 0) + voice.get("calm", 0) * 0.5
    mods = int(bool(face)) + int(bool(voice))
    neg_score = (negative_face + negative_voice) / mods
    pos_score = (positive_face + positive_voice) / mods
    if neg_score > 0.55:
        state = "Nervous + Uncertain" if face.get("fear", 0) > 0.25 else "Nervous"
    elif neg_score > 0.35:
        state = "Hesitant"
    elif pos_score > 0.45:
        state = "Confident"
    else:
        state = "Neutral"
    obs = []
    if face:
        obs.append(f"Face: fear={face.get('fear',0):.2f}, sad={face.get('sad',0):.2f}, neutral={face.get('neutral',0):.2f}.")
    if voice:
        obs.append(f"Voice: nervous={voice.get('nervous',0):.2f}, confident={voice.get('confident',0):.2f}.")
    return {"state": state, "justification": " ".join(obs), "neg_score": neg_score, "pos_score": pos_score}


def diagnose_failures(answer_text, wpm, pause_count, filler_words, duration, question_type, word_count=0):
    mistakes = []
    text_lower = answer_text.lower().strip() if answer_text else ""

    # ── Trivial / no-answer detection (highest priority) ──────────────────
    trivial_phrases = [
        "i don't know", "i dont know", "don't know", "dont know",
        "no idea", "not sure", "i have no idea", "i'm not sure",
        "sorry", "i don't understand", "i cannot answer",
        "thank you", "thanks", "what happened",
    ]
    is_trivial = word_count <= 5 or any(text_lower == p or text_lower.startswith(p) for p in trivial_phrases)
    if is_trivial and word_count <= 5:
        mistakes.append(f"No meaningful answer provided ('{answer_text.strip()}') — question was left unanswered.")
        mistakes.append("Answer too brief — insufficient depth for the question asked.")
        if question_type == "Technical":
            mistakes.append("No technical content detected — explain the concept, give an example, and discuss trade-offs.")
        else:
            mistakes.append("No behavioral content detected — use STAR format: Situation, Task, Action, Result.")
        return mistakes

    if filler_words > 10:
        mistakes.append(f"Filler words ({filler_words}) severely disrupt fluency — exceeds threshold of 10.")
    elif filler_words > 5:
        mistakes.append(f"Moderate filler word usage ({filler_words}) — needs reduction.")
    if pause_count > 7:
        mistakes.append(f"High hesitation — {pause_count} pauses detected, indicating active cognitive struggle.")
    elif pause_count > 4:
        mistakes.append(f"Moderate hesitation — {pause_count} pauses detected.")
    elif pause_count > 0:
        mistakes.append(f"Some hesitation detected — {pause_count} pauses noted.")
    if wpm > 0:
        if wpm < 110:
            mistakes.append(f"Speaking too slow ({wpm} WPM) — signals low confidence to evaluators.")
        elif wpm > 160:
            mistakes.append(f"Speaking too fast ({wpm} WPM) — reduces clarity and comprehension.")
    if word_count > 0 and word_count < 50:
        mistakes.append(f"Answer too brief ({word_count} words) — insufficient depth for the question asked.")
    if text_lower:
        uncertainty = ["i think", "i guess", "maybe", "kind of", "sort of", "i believe"]
        found = [p for p in uncertainty if p in text_lower]
        if found:
            mistakes.append(f"Uncertainty language detected: {', '.join(found[:3])} — replace with assertive statements.")
        if question_type == "Technical":
            tech = ["because", "therefore", "which means", "as a result", "this caused"]
            if not any(t in text_lower for t in tech):
                mistakes.append("No causal reasoning detected — technical answers require cause-effect explanation.")
    return mistakes


STRUCTURE_PATTERNS = {
    "Introduction": [r"\b(i am|my name|i have|i work|i've been|in my|at my)\b", r"\b(let me|to answer|regarding|when it comes)\b"],
    "Explanation":  [r"\b(because|therefore|the reason|this means|which caused|as a result)\b", r"\b(first|second|then|next|after that|finally)\b"],
    "Example":      [r"\b(for example|for instance|such as|specifically|in one case|once i|there was)\b", r"\b(at my previous|in my last|during my|when i was working)\b"],
    "Conclusion":   [r"\b(as a result|ultimately|in the end|this led to|we achieved|the outcome)\b", r"\b(i learned|this taught me|the result was|we successfully)\b"],
}


def check_structure(answer_text):
    if not answer_text:
        return {"present": [], "missing": list(STRUCTURE_PATTERNS.keys())}
    text = answer_text.lower()
    present, missing = [], []
    for component, patterns in STRUCTURE_PATTERNS.items():
        (present if any(re.search(p, text) for p in patterns) else missing).append(component)
    return {"present": present, "missing": missing}


def analyze_communication(wpm, pause_count, filler_words, duration,
                           speech_metrics_available=True, pause_count_available=True):
    issues = []
    if not speech_metrics_available or wpm <= 0:
        issues.append({"metric": "WPM", "value": None, "status": "Not measured (no audio)"})
    elif wpm < 110:
        issues.append({"metric": "WPM", "value": wpm, "status": "Too slow (threshold: 120–150)"})
    elif wpm > 160:
        issues.append({"metric": "WPM", "value": wpm, "status": "Too fast (threshold: 120–150)"})
    else:
        issues.append({"metric": "WPM", "value": wpm, "status": "Optimal"})
    issues.append({"metric": "Filler Words", "value": filler_words,
                   "status": "Poor fluency (>10)" if filler_words > 10 else "Acceptable"})
    issues.append({"metric": "Pause Count",
                   "value": pause_count if pause_count_available else None,
                   "status": ("High hesitation" if pause_count > 7 else "Moderate" if pause_count > 4 else "Normal")
                             if pause_count_available else "Not measured"})
    if not speech_metrics_available or duration <= 0:
        issues.append({"metric": "Duration", "value": None, "status": "Not measured"})
    elif duration < 30:
        issues.append({"metric": "Duration", "value": duration, "status": "Too short (<30s)"})
    elif duration > 60:
        issues.append({"metric": "Duration", "value": duration, "status": "Too long (>60s)"})
    else:
        issues.append({"metric": "Duration", "value": duration, "status": "Optimal"})
    return issues


def compute_confidence_score(face, voice, wpm, pause_count, filler_words, duration, structure_score, word_count):
    speech = 0.5
    if wpm > 0:
        if 110 <= wpm <= 160: speech += 0.2
        elif wpm < 90:        speech -= 0.2
        elif wpm > 170:       speech -= 0.1
    speech -= min(pause_count * 0.03, 0.2)
    speech -= min(filler_words * 0.02, 0.2)
    speech = max(0.1, min(1.0, speech))
    emotion = 0.5 if not face and not voice else (
        voice.get("confident", 0) * 0.4 + voice.get("calm", 0) * 0.3
        - voice.get("nervous", 0) * 0.3 - voice.get("fearful", 0) * 0.2
        - face.get("fear", 0) * 0.2 - face.get("sad", 0) * 0.1
        + face.get("happy", 0) * 0.1 + 0.4
    )
    emotion  = max(0.1, min(1.0, emotion))
    content  = max(0.1, min(1.0, structure_score / 4 * 0.6 + min(word_count / 100, 1.0) * 0.4))
    return round(max(0.05, min(0.95, speech * 0.40 + emotion * 0.40 + content * 0.20)), 3)


def generate_alerts(wpm, pause_count, filler_words, duration, structure_missing, confidence, proctoring=None):
    alerts = []
    if confidence == "Low":
        alerts.append({"message": "Low confidence detected", "severity": "high"})
    if pause_count > 7:
        alerts.append({"message": f"High hesitation — {pause_count} pauses", "severity": "high"})
    if filler_words > 10:
        alerts.append({"message": f"Poor fluency — {filler_words} filler words", "severity": "high"})
    if wpm > 0:
        if wpm < 110:  alerts.append({"message": f"Speaking too slow — {wpm} WPM", "severity": "medium"})
        elif wpm > 160: alerts.append({"message": f"Speaking too fast — {wpm} WPM", "severity": "medium"})
    if 0 < duration < 30:
        alerts.append({"message": "Answer too short — under 30 seconds", "severity": "high"})
    elif duration > 60:
        alerts.append({"message": "Answer too long — over 60 seconds", "severity": "low"})
    if len(structure_missing) >= 3:
        alerts.append({"message": "Answer lacks structure — use STAR format", "severity": "medium"})
    # ── Proctoring alerts ──────────────────────────────────────────────────
    if proctoring and proctoring.get("proctoring_available"):
        for v in proctoring.get("violations", []):
            alerts.append({"message": v["message"], "severity": v["severity"], "type": "proctoring"})
    return alerts


def compute_scores(wpm, pause_count, filler_words, face, voice, structure_missing,
                   answer_text, question_type, conf_score, word_count=0):
    # ── Trivial answer: cap all scores low ─────────────────────────────────
    text_lower = answer_text.lower().strip() if answer_text else ""
    trivial_phrases = [
        "i don't know", "i dont know", "don't know", "dont know",
        "no idea", "sorry", "thank you", "thanks", "what happened",
        "i cannot answer", "i have no idea",
    ]
    is_trivial = word_count <= 5 or any(text_lower == p or text_lower.startswith(p) for p in trivial_phrases)
    if is_trivial:
        comm = max(0, round(min(3.0, wpm / 50 if wpm > 0 else 1.0), 1))
        conf = max(0, min(3.0, round(conf_score * 10, 1)))
        return {"communication": comm, "confidence": conf, "answer_quality": 0.0}

    # ── Normal scoring ────────────────────────────────────────────────
    comm = 10.0
    if wpm > 0 and (wpm < 110 or wpm > 160): comm -= 2.0
    comm -= min(filler_words * 0.25, 2.5)
    comm -= min(pause_count * 0.15, 2.0)
    # Penalise very short answers in communication too
    if word_count > 0 and word_count < 30:  comm -= 3.0
    elif word_count > 0 and word_count < 60: comm -= 1.5
    comm = max(0, round(comm, 1))

    conf = max(0, min(10, round(conf_score * 10, 1)))

    quality = 10.0
    quality -= len(structure_missing) * 1.2
    if word_count < 30:   quality -= 3.0
    elif word_count < 60: quality -= 1.5
    if answer_text and question_type == "Technical":
        tech_terms = ["because", "therefore", "which", "result", "caused", "solution", "approach"]
        found = sum(1 for t in tech_terms if t in answer_text.lower())
        quality -= max(0, (3 - found) * 0.4)
    quality = max(0, round(quality, 1))
    return {"communication": comm, "confidence": conf, "answer_quality": quality}


def evaluate_with_ollama(question, question_type, answer_text, expected_answer=""):
    """Return a bounded local-model content score and concise feedback, if available."""
    if not answer_text.strip():
        return None
    prompt = (
        "Evaluate this interview answer for correctness, reasoning, relevant evidence, and clarity. "
        "Use the expected-answer notes as guidance, not as a required exact wording. "
        "Return only JSON with answer_quality (number 0-10), feedback (one sentence), "
        "and improvements (array of at most 3 short strings).\n"
        f"Question type: {question_type}\nQuestion: {question}\n"
        f"Expected-answer notes: {expected_answer[:1200]}\nCandidate answer: {answer_text[:3000]}"
    )
    raw = generate(prompt, temperature=0.1, num_predict=220)
    if not raw:
        return None
    try:
        text = raw.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip()
        result = json.loads(text)
        score = max(0.0, min(10.0, float(result["answer_quality"])))
        feedback = str(result.get("feedback", "")).strip()[:500]
        improvements = result.get("improvements", [])
        if not isinstance(improvements, list):
            improvements = []
        improvements = [str(item).strip()[:240] for item in improvements[:3] if str(item).strip()]
        if not feedback and not improvements:
            return None
        return {"answer_quality": score, "feedback": feedback, "improvements": improvements}
    except (KeyError, TypeError, ValueError, json.JSONDecodeError):
        return None


def generate_improvements(answer_text, wpm, filler_words, pause_count, structure_missing,
                           question_type, duration, word_count=0):
    improvements = []
    if "Introduction" in structure_missing:
        improvements.append("Start with a direct context statement: state your role, company, and timeframe in the first sentence.")
    if "Example" in structure_missing:
        improvements.append("Add a specific example with a named project, tool, or metric — avoid generic descriptions.")
    if "Conclusion" in structure_missing:
        improvements.append("End with a concrete outcome: state what was achieved, measured, or learned.")
    if filler_words > 5:
        improvements.append(f"Reduce filler words ({filler_words} detected) — replace each with a 1-second silent pause.")
    if wpm > 0 and wpm < 110:
        improvements.append(f"Increase speaking pace from {wpm} WPM to 120–130 WPM — practice reading aloud at target speed for 10 minutes daily.")
    elif wpm > 160:
        improvements.append(f"Reduce speaking pace from {wpm} WPM to 120–150 WPM — insert deliberate pauses after each key point.")
    if 0 < duration < 30:
        improvements.append(f"Extend answer from {duration}s to 45–55 seconds — add Situation context, specific Action taken, and measurable Result.")
    if answer_text:
        found = [p for p in ["i think", "i guess", "maybe", "i'm not sure"] if p in answer_text.lower()]
        if found:
            improvements.append(f"Remove uncertainty language ({', '.join(found[:2])}) — replace with direct factual statements.")
    if not improvements:
        improvements.append("Good delivery overall. Focus on adding concrete metrics and outcomes to strengthen your answers.")
    return improvements


# ---------------------------------------------------------------------------
# MAIN EVALUATION ENTRY POINT
# ---------------------------------------------------------------------------

def evaluate(payload: dict) -> dict:
    question      = payload.get("question", "")
    question_type = payload.get("question_type", "HR")
    answer_text   = payload.get("answer_text", "")
    expected_answer = payload.get("expected_answer", "")
    face          = payload.get("face_emotions", {})
    voice         = payload.get("voice_emotions", {})
    wpm           = float(payload.get("wpm", 0))
    pause_count   = int(payload.get("pause_count") or 0)
    speech_metrics_available = bool(payload.get("speech_metrics_available", False))
    pause_count_available    = bool(payload.get("pause_count_available", False))
    filler_words  = int(payload.get("filler_words", 0))
    duration      = float(payload.get("duration", 0))

    word_count      = len(answer_text.split()) if answer_text else (int((wpm / 60) * duration) if wpm > 0 else 0)
    structure       = check_structure(answer_text)
    structure_score = len(structure["present"])
    fusion          = fuse_emotions(face, voice)
    conf_score      = compute_confidence_score(face, voice, wpm, pause_count, filler_words, duration, structure_score, word_count)

    confidence  = "High" if conf_score > 0.60 else "Medium" if conf_score > 0.38 else "Low"

    mistakes     = diagnose_failures(answer_text, wpm, pause_count, filler_words, duration, question_type, word_count)
    comm_issues  = analyze_communication(wpm, pause_count, filler_words, duration, speech_metrics_available, pause_count_available)
    alerts       = generate_alerts(wpm, pause_count, filler_words, duration, structure["missing"], confidence,
                                   proctoring=payload.get("proctoring"))
    scores       = compute_scores(wpm, pause_count, filler_words, face, voice,
                                  structure["missing"], answer_text, question_type, conf_score, word_count)
    improvements = generate_improvements(answer_text, wpm, filler_words, pause_count,
                                         structure["missing"], question_type, duration, word_count)
    # ── Semantic evaluation ──
    semantic = {"semantic_score": 0.0, "semantic_label": "Not evaluated", "similarity": 0.0}
    if expected_answer and answer_text:
        try:
            from .nlp_analysis import evaluate_semantic_quality
            semantic = evaluate_semantic_quality(answer_text, expected_answer)
            scores["answer_quality"] = round(scores["answer_quality"] * 0.6 + semantic["semantic_score"] * 0.4, 1)
        except Exception:
            pass

    llm_evaluation = evaluate_with_ollama(
        question, question_type, answer_text, expected_answer,
    )
    evaluation_feedback = ""
    if llm_evaluation:
        scores["answer_quality"] = round(
            (scores["answer_quality"] + llm_evaluation["answer_quality"]) / 2, 1,
        )
        evaluation_feedback = llm_evaluation["feedback"]
        improvements = list(dict.fromkeys([
            *llm_evaluation["improvements"], *improvements,
        ]))

    average = sum(scores.values()) / len(scores)
    performance = "Good" if average >= 7 else "Average" if average >= 4 else "Poor"
    weakest = min(scores, key=scores.get)
    weak_area = {"communication": "Communication Weak", "confidence": "Confidence Weak",
                 "answer_quality": "Content Weak"}[weakest]
    readiness = round(
        scores["communication"] * 0.30
        + scores["confidence"] * 0.35
        + scores["answer_quality"] * 0.35
    ) * 10

    # ── Recovery detection ──
    recovery = {"recovered": False, "recovery_quality": "None", "evidence": []}
    try:
        from .nlp_analysis import detect_recovery
        recovery = detect_recovery(answer_text)
    except Exception:
        pass

    return {
        "question":              question,
        "question_type":         question_type,
        "state":                 fusion["state"],
        "state_justification":   fusion["justification"],
        "mistakes":              mistakes,
        "structure_present":     structure["present"],
        "structure_missing":     structure["missing"],
        "communication_issues":  comm_issues,
        "confidence":            confidence,
        "confidence_score":      conf_score,
        "performance":           performance,
        "weak_area":             weak_area,
        "ml_models_used":        False,
        "alerts":                alerts,
        "improvements":          improvements,
        "scores":                scores,
        "readiness_score":       readiness,
        "face_emotions":         face,
        "voice_emotions":        voice,
        "wpm":                   wpm,
        "pause_count":           pause_count if pause_count_available else None,
        "pause_count_available": pause_count_available,
        "filler_words":          filler_words,
        "duration":              duration,
        "semantic_score":        semantic["semantic_score"],
        "semantic_label":        semantic["semantic_label"],
        "recovery":              recovery,
        "evaluation_feedback":   evaluation_feedback,
        "proctoring":            payload.get("proctoring", {"proctoring_available": False, "violations": [], "severity": "none", "clean": True, "stats": {}, "frame_events": []}),
    }


def compare_attempts(attempt1: dict, attempt2: dict) -> dict:
    s1, s2 = attempt1.get("scores", {}), attempt2.get("scores", {})
    deltas = {k: {"before": s1.get(k, 0), "after": s2.get(k, 0), "delta": round(s2.get(k, 0) - s1.get(k, 0), 1)}
              for k in ["communication", "confidence", "answer_quality"]}
    return {
        "filler_words": {"before": attempt1.get("filler_words", 0), "after": attempt2.get("filler_words", 0),
                         "delta": attempt2.get("filler_words", 0) - attempt1.get("filler_words", 0)},
        "wpm": {"before": attempt1.get("wpm", 0), "after": attempt2.get("wpm", 0),
                "delta": round(attempt2.get("wpm", 0) - attempt1.get("wpm", 0), 1)},
        "confidence": {"before": attempt1.get("confidence", ""), "after": attempt2.get("confidence", "")},
        "scores": deltas,
        "structure_improvement": {"before_missing": attempt1.get("structure_missing", []),
                                  "after_missing": attempt2.get("structure_missing", [])},
    }


def generate_final_report(session_results: list[dict], session_title: str = "") -> dict:
    if not session_results:
        return {}

    hr_results   = [r for r in session_results if r.get("question_type") == "HR"]
    tech_results = [r for r in session_results if r.get("question_type") == "Technical"]

    def avg_score(results, key):
        vals = [r.get("scores", {}).get(key, 0) for r in results]
        return round(sum(vals) / len(vals), 1) if vals else 0

    overall_scores = {
        "communication":  avg_score(session_results, "communication"),
        "confidence":     avg_score(session_results, "confidence"),
        "answer_quality": avg_score(session_results, "answer_quality"),
    }

    all_mistakes = []
    for r in session_results:
        all_mistakes.extend(r.get("mistakes", []))
    # Count full mistake messages, pick top 3 most frequent
    mistake_freq = {}
    for m in all_mistakes:
        mistake_freq[m] = mistake_freq.get(m, 0) + 1
    top_mistakes = [m for m, _ in sorted(mistake_freq.items(), key=lambda x: x[1], reverse=True)[:3]]
    # If fewer than 3 real mistakes, derive from scores
    if len(top_mistakes) < 3:
        comm  = overall_scores["communication"]
        conf  = overall_scores["confidence"]
        qual  = overall_scores["answer_quality"]
        extra = []
        if comm < 6 and "Communication" not in " ".join(top_mistakes):
            extra.append(f"Communication score {comm}/10 — work on WPM, filler words, and pause reduction.")
        if conf < 6 and "Confidence" not in " ".join(top_mistakes):
            extra.append(f"Confidence score {conf}/10 — practice assertive language and steady delivery.")
        if qual < 6 and "Content" not in " ".join(top_mistakes):
            extra.append(f"Answer quality score {qual}/10 — add specific examples and cause-effect reasoning.")
        top_mistakes = (top_mistakes + extra)[:3]

    def measured_avg(key):
        vals = [r[key] for r in session_results if r.get(key) is not None and r.get(key) != 0]
        return round(sum(vals) / len(vals), 1) if vals else 0

    avg_filler = measured_avg("filler_words")
    avg_pause  = measured_avg("pause_count")
    avg_wpm    = measured_avg("wpm")
    avg_dur    = measured_avg("duration")

    # ── NLP session analysis ──
    nlp_analysis = {}
    try:
        from .nlp_analysis import analyze_session
        from ..utils import get_expected_answer
        answers       = [r.get("actual_answer", "") for r in session_results]
        scores_list   = [r.get("scores", {}) for r in session_results]
        qtypes        = [r.get("question_type", "HR") for r in session_results]
        expected      = [r.get("expected_answer", "") for r in session_results]
        face_list     = [r.get("face_emotions", {}) for r in session_results]
        voice_list    = [r.get("voice_emotions", {}) for r in session_results]
        wpm_list      = [r.get("wpm", 0) for r in session_results]
        filler_list   = [r.get("filler_words", 0) for r in session_results]
        struct_list   = [r.get("structure_present", []) for r in session_results]
        nlp_analysis  = analyze_session(answers, scores_list, qtypes, expected,
                                        face_list, voice_list, wpm_list, filler_list, struct_list)
    except Exception:
        pass

    patterns = []
    comm = overall_scores["communication"]
    conf = overall_scores["confidence"]
    qual = overall_scores["answer_quality"]

    if avg_wpm > 0 and avg_wpm < 110:
        patterns.append(f"Speaking pace consistently slow ({avg_wpm:.0f} WPM avg) — signals low confidence to interviewers.")
    elif avg_wpm > 160:
        patterns.append(f"Speaking pace consistently fast ({avg_wpm:.0f} WPM avg) — reduces clarity and comprehension.")
    if avg_filler > 3:
        patterns.append(f"Filler word overuse (avg {avg_filler:.1f}/answer) — disrupts professional fluency.")
    if avg_pause > 4:
        patterns.append(f"Repeated hesitation (avg {avg_pause:.1f} pauses/answer) — indicates cognitive struggle under pressure.")
    if comm < 6:
        patterns.append(f"Communication score low ({comm}/10) — work on pace, filler reduction, and answer length.")
    if hr_results and tech_results:
        hr_conf, tech_conf = avg_score(hr_results, "confidence"), avg_score(tech_results, "confidence")
        if abs(hr_conf - tech_conf) > 1.0:
            lower  = "HR/Behavioral" if hr_conf < tech_conf else "Technical"
            higher = "Technical" if hr_conf < tech_conf else "HR/Behavioral"
            patterns.append(f"{lower} confidence lower than {higher} ({min(hr_conf,tech_conf):.1f} vs {max(hr_conf,tech_conf):.1f}).")
    if qual < 4:
        patterns.append(f"Answer quality consistently weak ({qual}/10) — lacks structure and reasoning.")
    elif qual < 6:
        patterns.append(f"Answer quality below threshold ({qual}/10) — missing examples and cause-effect reasoning.")
    if conf < 3:
        patterns.append(f"Confidence critically low ({conf}/10) — practice assertive delivery daily.")
    elif conf < 5:
        patterns.append(f"Confidence below average ({conf}/10) — reduce uncertainty language and hesitation.")
    if avg_dur > 0 and avg_dur < 25:
        patterns.append(f"Answers too brief (avg {avg_dur:.0f}s) — recruiters expect 45–60s responses.")
    all_missing = [s for r in session_results for s in r.get("structure_missing", [])]
    if all_missing.count("Example") >= len(session_results) * 0.6:
        patterns.append("Specific examples missing in majority of answers — use named projects, tools, or metrics.")
    if all_missing.count("Conclusion") >= len(session_results) * 0.6:
        patterns.append("Conclusions missing consistently — always end with a measurable outcome or lesson learned.")
    if not patterns:
        weakest = min(overall_scores, key=overall_scores.get)
        patterns.append(f"{weakest.replace('_',' ').title()} is the primary growth area ({overall_scores[weakest]}/10).")

    avg_total    = sum(overall_scores.values()) / 3
    weakest_dim  = min(overall_scores, key=overall_scores.get)
    strongest_dim = max(overall_scores, key=overall_scores.get)
    if avg_total >= 7.5:
        summary = (f"Strong performance. {strongest_dim.replace('_',' ').title()} is your standout strength at {overall_scores[strongest_dim]}/10.")
    elif avg_total >= 5.5:
        summary = (f"Solid foundation. {weakest_dim.replace('_',' ').title()} at {overall_scores[weakest_dim]}/10 is holding back your score.")
    elif avg_total >= 3.5:
        summary = (f"Foundational knowledge present but delivery needs work. Confidence ({overall_scores['confidence']}/10) and answer quality ({overall_scores['answer_quality']}/10) are below expectations.")
    else:
        summary = (f"Intensive preparation required. All dimensions need improvement — start with STAR format drills and daily recording practice.")

    # ── LLM: personalised mistakes, weakness pattern, roadmap (deterministic fallback) ──
    llm_output = _llm_mistakes_and_roadmap(
        session_results, overall_scores, avg_wpm, avg_filler, avg_pause
    )
    if llm_output:
        top_mistakes = llm_output["top_mistakes"]
        roadmap = llm_output["roadmap"]
        weakness_pattern = llm_output.get("weakness_pattern") or " ".join(patterns[:3])
    else:
        roadmap = _build_roadmap(overall_scores, avg_filler, avg_pause)
        weakness_pattern = " ".join(patterns[:3])

    return {
        "session_title":      session_title or "Interview Session",
        "total_questions":    len(session_results),
        "hr_score":           avg_score(hr_results,   "answer_quality") if hr_results   else 0,
        "technical_score":    avg_score(tech_results, "answer_quality") if tech_results else 0,
        "scores":             overall_scores,
        "top_mistakes":       top_mistakes,
        "weakness_pattern":   weakness_pattern,
        "readiness_score":    round(sum(r.get("readiness_score", 0) for r in session_results) / len(session_results)),
        "question_breakdown": [
            {"question": f"Q{i+1} ({r.get('question_type','HR')})",
             "communication": r.get("scores", {}).get("communication", 0),
             "confidence":    r.get("scores", {}).get("confidence", 0),
             "answer_quality": r.get("scores", {}).get("answer_quality", 0)}
            for i, r in enumerate(session_results)
        ],
        "question_comparison": [
            {"index": i+1, "question": r.get("question", f"Question {i+1}"),
             "question_type": r.get("question_type", "HR"),
             "actual_answer": r.get("actual_answer", ""),
             "expected_answer": r.get("expected_answer", ""),
             "scores": r.get("scores", {}), "confidence": r.get("confidence", ""),
             "wpm": r.get("wpm", 0), "pause_count": r.get("pause_count"),
             "duration": r.get("duration"),
             "speech_metrics_available": r.get("speech_metrics_available", False),
             "pause_count_available": r.get("pause_count_available", False),
             "face_emotions": r.get("face_emotions", {}),
             "voice_emotions": r.get("voice_emotions", {}),
             "structure_missing": r.get("structure_missing", []),
             "semantic_score": r.get("semantic_score", 0),
             "semantic_label": r.get("semantic_label", ""),
             "recovery": r.get("recovery", {})}
            for i, r in enumerate(session_results)
        ],
        "roadmap":    roadmap,
        "summary":    summary,
        "nlp_analysis": nlp_analysis,
    }


def _build_roadmap(scores, avg_filler, avg_pause):
    tasks = []
    if scores.get("answer_quality", 0) < 6:
        tasks.append("Practice STAR format — write 5 structured answers with Situation, Task, Action, Result.")
    if avg_filler > 5:
        tasks.append(f"Eliminate filler words (avg {avg_filler:.0f}/answer) — record yourself daily and count fillers.")
    if scores.get("confidence", 0) < 5:
        tasks.append("Build confidence — practice answers aloud daily, record and review your delivery.")
    if scores.get("communication", 0) < 6:
        tasks.append("Improve WPM to 120–130 — read aloud for 15 minutes daily at target pace.")
    if avg_pause > 5:
        tasks.append(f"Reduce hesitation (avg {avg_pause:.0f} pauses/answer) — use deliberate silent pauses instead of fillers.")
    if scores.get("answer_quality", 0) >= 6 and scores.get("confidence", 0) >= 6:
        tasks.append("Refine answers with industry-specific metrics and quantified outcomes.")
    tasks.append("Complete 3 full mock interview sessions and compare scores against this baseline.")
    return [{"stage": f"Week {i+1}", "action": action} for i, action in enumerate(tasks[:5])]


def _llm_mistakes_and_roadmap(session_results: list[dict], overall_scores: dict,
                               avg_wpm: float, avg_filler: float, avg_pause: float) -> dict | None:
    """Ask Ollama to generate personalised top_mistakes, weakness_pattern, and roadmap."""
    try:
        qa_pairs = []
        for i, r in enumerate(session_results):
            q = r.get("question", f"Question {i+1}")[:120]
            a = (r.get("actual_answer") or "")[:200]
            s = r.get("scores", {})
            qa_pairs.append(
                f"Q{i+1}: {q}\n"
                f"Answer: {a or '(no answer)'}\n"
                f"Scores — comm:{s.get('communication',0):.1f} "
                f"conf:{s.get('confidence',0):.1f} "
                f"quality:{s.get('answer_quality',0):.1f}"
            )
        qa_block = "\n\n".join(qa_pairs)

        prompt = (
            "You are an interview coach. Return ONLY compact JSON, no markdown, no explanation.\n"
            f"Scores: comm={overall_scores['communication']}/10 "
            f"conf={overall_scores['confidence']}/10 "
            f"quality={overall_scores['answer_quality']}/10 "
            f"WPM={avg_wpm:.0f} fillers={avg_filler:.1f} pauses={avg_pause:.1f}\n"
            f"Q&A:\n{qa_block}\n"
            'JSON: {"top_mistakes":["<mistake referencing actual answer>","<mistake>","<mistake>"],'
            '"weakness_pattern":"<2 sentences on patterns in this session>",'
            '"roadmap":[{"stage":"Week 1","action":"<specific task>"},'
            '{"stage":"Week 2","action":"<specific task>"},'
            '{"stage":"Week 3","action":"<specific task>"},'
            '{"stage":"Week 4","action":"<specific task>"}]}'
        )
        raw = generate(prompt, temperature=0.2, num_predict=400)
        if not raw:
            return None
        text = raw.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip()
        start, end = text.find("{"), text.rfind("}")
        if start == -1 or end == -1:
            return None
        data = json.loads(text[start:end + 1])
        mistakes = [str(m).strip() for m in data.get("top_mistakes", []) if str(m).strip()][:3]
        roadmap_raw = data.get("roadmap", [])
        roadmap = [
            {"stage": str(step.get("stage", f"Week {i+1}")), "action": str(step.get("action", "")).strip()}
            for i, step in enumerate(roadmap_raw)
            if isinstance(step, dict) and str(step.get("action", "")).strip()
        ][:5]
        weakness_pattern = str(data.get("weakness_pattern", "")).strip()[:600]
        if not mistakes or not roadmap:
            return None
        return {"top_mistakes": mistakes, "roadmap": roadmap, "weakness_pattern": weakness_pattern}
    except Exception:
        return None
