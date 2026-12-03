"""
Cognix NLP Analysis Module
Implements:
  - Contradiction detection across answers
  - Behavioral consistency analysis
  - Recovery-from-mistake detection
  - Semantic answer evaluation (sentence-transformers with NLTK fallback)
  - Skill Reliability Score (SRS)
"""
from __future__ import annotations
import re

# ---------------------------------------------------------------------------
# SEMANTIC SIMILARITY — sentence-transformers with NLTK fallback
# ---------------------------------------------------------------------------

def _cosine(a: list, b: list) -> float:
    dot = sum(x * y for x, y in zip(a, b))
    na  = sum(x * x for x in a) ** 0.5
    nb  = sum(x * x for x in b) ** 0.5
    return dot / (na * nb) if na and nb else 0.0


def semantic_similarity(text_a: str, text_b: str) -> float:
    """Return cosine similarity [0,1] between two texts."""
    if not text_a or not text_b:
        return 0.0
    try:
        from sentence_transformers import SentenceTransformer
        _model = _get_st_model()
        vecs = _model.encode([text_a, text_b])
        return float(_cosine(vecs[0].tolist(), vecs[1].tolist()))
    except Exception:
        return _tfidf_similarity(text_a, text_b)


_st_model_cache = None

def _get_st_model():
    global _st_model_cache
    if _st_model_cache is None:
        from sentence_transformers import SentenceTransformer
        _st_model_cache = SentenceTransformer("all-MiniLM-L6-v2")
    return _st_model_cache


def _tfidf_similarity(a: str, b: str) -> float:
    """Lightweight TF-IDF cosine fallback using only stdlib."""
    def tokenize(t):
        return re.findall(r"\b[a-z]{3,}\b", t.lower())

    tokens_a = tokenize(a)
    tokens_b = tokenize(b)
    vocab = list(set(tokens_a) | set(tokens_b))
    if not vocab:
        return 0.0
    freq_a = {w: tokens_a.count(w) for w in vocab}
    freq_b = {w: tokens_b.count(w) for w in vocab}
    vec_a  = [freq_a.get(w, 0) for w in vocab]
    vec_b  = [freq_b.get(w, 0) for w in vocab]
    return round(_cosine(vec_a, vec_b), 3)


# ---------------------------------------------------------------------------
# SEMANTIC ANSWER EVALUATION
# ---------------------------------------------------------------------------

def evaluate_semantic_quality(answer_text: str, expected_answer: str) -> dict:
    """
    Compare candidate answer to expected answer.
    Returns similarity score and qualitative label.
    """
    if not answer_text or not expected_answer:
        return {"semantic_score": 0.0, "semantic_label": "Not evaluated", "similarity": 0.0}

    sim = semantic_similarity(answer_text, expected_answer)
    if sim >= 0.65:
        label = "Strong match"
    elif sim >= 0.40:
        label = "Partial match"
    elif sim >= 0.20:
        label = "Weak match"
    else:
        label = "Off-topic"

    return {
        "semantic_score": round(sim * 10, 2),   # 0–10 scale
        "semantic_label": label,
        "similarity": round(sim, 3),
    }


# ---------------------------------------------------------------------------
# CONTRADICTION DETECTION
# ---------------------------------------------------------------------------

# Pairs of semantically opposite claim patterns
_CONTRADICTION_PAIRS = [
    (r"\bi (always|consistently|regularly)\b", r"\bi (never|rarely|seldom)\b"),
    (r"\bi (love|enjoy|prefer)\b",             r"\bi (hate|dislike|avoid)\b"),
    (r"\bi (am|was) (confident|sure|certain)\b", r"\bi (am|was) (unsure|uncertain|not sure)\b"),
    (r"\bi (have|had) (experience|worked) (with|in|on)\b", r"\bi (have|had) (no|little|zero) (experience|knowledge)\b"),
    (r"\bteam(work|player)\b",                 r"\bi prefer (working alone|solo|independently)\b"),
    (r"\bi (completed|finished|delivered)\b",  r"\bi (failed|couldn't|did not) (complete|finish|deliver)\b"),
]


def detect_contradictions(answers: list[str]) -> list[dict]:
    """
    Detect contradictory statements across a list of answer texts.
    Returns list of contradiction findings.
    """
    findings = []
    combined = [(i, a.lower()) for i, a in enumerate(answers) if a]

    for i, (idx_a, text_a) in enumerate(combined):
        for idx_b, text_b in combined[i + 1:]:
            for pat_pos, pat_neg in _CONTRADICTION_PAIRS:
                if re.search(pat_pos, text_a) and re.search(pat_neg, text_b):
                    findings.append({
                        "question_a": idx_a + 1,
                        "question_b": idx_b + 1,
                        "type": "claim_contradiction",
                        "detail": f"Positive claim in Q{idx_a+1} contradicts negative claim in Q{idx_b+1}.",
                    })
                elif re.search(pat_neg, text_a) and re.search(pat_pos, text_b):
                    findings.append({
                        "question_a": idx_a + 1,
                        "question_b": idx_b + 1,
                        "type": "claim_contradiction",
                        "detail": f"Negative claim in Q{idx_a+1} contradicts positive claim in Q{idx_b+1}.",
                    })

    # Semantic contradiction: two answers on the same topic with very low similarity
    # but both claim to address it
    for i, (idx_a, text_a) in enumerate(combined):
        for idx_b, text_b in combined[i + 1:]:
            if len(text_a.split()) < 15 or len(text_b.split()) < 15:
                continue
            sim = _tfidf_similarity(text_a, text_b)
            # High overlap in topic words but opposite sentiment signals contradiction
            if sim > 0.4:
                pos_a = _sentiment_score(text_a)
                pos_b = _sentiment_score(text_b)
                if abs(pos_a - pos_b) > 0.5:
                    findings.append({
                        "question_a": idx_a + 1,
                        "question_b": idx_b + 1,
                        "type": "sentiment_contradiction",
                        "detail": (
                            f"Q{idx_a+1} and Q{idx_b+1} discuss similar topics "
                            f"but express opposite sentiments."
                        ),
                    })

    return findings[:5]  # cap at 5 most relevant


def _sentiment_score(text: str) -> float:
    """Simple positive/negative word ratio, returns 0 (negative) to 1 (positive)."""
    pos = {"good", "great", "excellent", "strong", "confident", "success", "achieved",
           "improved", "effective", "positive", "enjoy", "love", "best", "well"}
    neg = {"bad", "poor", "weak", "failed", "struggle", "difficult", "problem",
           "issue", "mistake", "wrong", "never", "not", "no", "hate", "avoid"}
    words = set(re.findall(r"\b[a-z]+\b", text.lower()))
    p = len(words & pos)
    n = len(words & neg)
    total = p + n
    return p / total if total else 0.5


# ---------------------------------------------------------------------------
# BEHAVIORAL CONSISTENCY ANALYSIS
# ---------------------------------------------------------------------------

_BEHAVIORAL_THEMES = {
    "teamwork":      [r"\bteam\b", r"\bcollaborat\w+\b", r"\btogether\b", r"\bcolleague\b"],
    "leadership":    [r"\blead\w*\b", r"\bmanag\w+\b", r"\bdirected\b", r"\bguided\b"],
    "problem_solving": [r"\bsolv\w+\b", r"\bfix\w*\b", r"\bdebug\w*\b", r"\bdiagnos\w+\b"],
    "communication": [r"\bpresent\w*\b", r"\bexplain\w*\b", r"\bcommunicat\w+\b", r"\bconvey\w*\b"],
    "adaptability":  [r"\badapt\w*\b", r"\bflexibl\w*\b", r"\bpivot\w*\b", r"\bchanged approach\b"],
}


def analyze_behavioral_consistency(answers: list[str]) -> dict:
    """
    Check whether behavioral themes are consistently demonstrated across answers.
    Returns theme coverage and consistency score.
    """
    if not answers:
        return {"consistency_score": 0, "themes_covered": [], "themes_missing": list(_BEHAVIORAL_THEMES), "details": []}

    theme_hits = {theme: 0 for theme in _BEHAVIORAL_THEMES}
    for answer in answers:
        text = answer.lower()
        for theme, patterns in _BEHAVIORAL_THEMES.items():
            if any(re.search(p, text) for p in patterns):
                theme_hits[theme] += 1

    covered  = [t for t, c in theme_hits.items() if c > 0]
    missing  = [t for t, c in theme_hits.items() if c == 0]
    score    = round(len(covered) / len(_BEHAVIORAL_THEMES) * 10, 1)

    details = []
    for theme, count in theme_hits.items():
        if count > 1:
            details.append(f"{theme.replace('_', ' ').title()} demonstrated consistently across {count} answers.")
        elif count == 1:
            details.append(f"{theme.replace('_', ' ').title()} mentioned in only 1 answer — reinforce with more examples.")
        else:
            details.append(f"{theme.replace('_', ' ').title()} not demonstrated — add a relevant example.")

    return {
        "consistency_score": score,
        "themes_covered": covered,
        "themes_missing": missing,
        "details": details,
    }


# ---------------------------------------------------------------------------
# RECOVERY FROM MISTAKE DETECTION
# ---------------------------------------------------------------------------

_RECOVERY_PATTERNS = [
    r"\bactually\b.{0,40}\b(let me|i mean|what i meant)\b",
    r"\b(let me rephrase|let me clarify|to clarify|to be more precise)\b",
    r"\b(i made a mistake|i was wrong|i misspoke|correction)\b",
    r"\b(what i should have said|a better answer|more accurately)\b",
    r"\b(going back to|revisiting|to add to that)\b",
]

_RECOVERY_QUALITY_PATTERNS = [
    r"\b(because|therefore|which means|the reason is)\b",  # explains the correction
    r"\b(for example|specifically|in practice)\b",          # supports with example
    r"\b(the correct approach|the right way|properly)\b",   # shows knowledge
]


def detect_recovery(answer_text: str) -> dict:
    """
    Detect if the candidate caught and corrected a mistake mid-answer.
    Returns recovery flag, quality, and evidence.
    """
    if not answer_text:
        return {"recovered": False, "recovery_quality": "None", "evidence": []}

    text = answer_text.lower()
    evidence = []
    for pat in _RECOVERY_PATTERNS:
        match = re.search(pat, text)
        if match:
            evidence.append(match.group(0).strip())

    if not evidence:
        return {"recovered": False, "recovery_quality": "None", "evidence": []}

    # Check quality of recovery
    quality_signals = sum(1 for p in _RECOVERY_QUALITY_PATTERNS if re.search(p, text))
    if quality_signals >= 2:
        quality = "Strong"
    elif quality_signals == 1:
        quality = "Adequate"
    else:
        quality = "Weak"

    return {
        "recovered": True,
        "recovery_quality": quality,
        "evidence": evidence[:3],
    }


# ---------------------------------------------------------------------------
# SKILL RELIABILITY SCORE (SRS)
# ---------------------------------------------------------------------------

def compute_srs(
    answers: list[str],
    scores_list: list[dict],
    question_types: list[str],
    face_emotions_list: list[dict],
    voice_emotions_list: list[dict],
    wpm_list: list[float],
    filler_list: list[int],
    structure_present_list: list[list],
) -> dict:
    """
    Skill Reliability Score (0–10) across 6 dimensions:
      1. Technical Knowledge  — answer quality on Technical questions
      2. Reasoning            — causal language + structure
      3. Communication        — WPM + fillers + structure
      4. Adaptability         — behavioral theme coverage
      5. Consistency          — score variance (low variance = consistent)
      6. Recovery             — recovery detection across answers
    """
    n = len(answers)
    if n == 0:
        return {"srs": 0, "breakdown": {}, "label": "Insufficient data"}

    # 1. Technical Knowledge
    tech_scores = [
        s.get("answer_quality", 0)
        for s, qt in zip(scores_list, question_types)
        if qt == "Technical"
    ]
    tech_knowledge = round(sum(tech_scores) / len(tech_scores), 2) if tech_scores else 5.0

    # 2. Reasoning — causal language density
    reasoning_scores = []
    causal = ["because", "therefore", "which means", "as a result", "this caused",
              "consequently", "thus", "hence", "so that", "in order to"]
    for ans in answers:
        if not ans:
            reasoning_scores.append(0)
            continue
        words = ans.lower().split()
        hits  = sum(1 for w in causal if w in ans.lower())
        score = min(10, hits * 1.5 + (len(words) / 20))
        reasoning_scores.append(score)
    reasoning = round(sum(reasoning_scores) / n, 2)

    # 3. Communication
    comm_scores = [s.get("communication", 0) for s in scores_list]
    communication = round(sum(comm_scores) / n, 2) if comm_scores else 5.0

    # 4. Adaptability — behavioral theme coverage
    bc = analyze_behavioral_consistency(answers)
    adaptability = bc["consistency_score"]

    # 5. Consistency — inverse of score variance
    all_quality = [s.get("answer_quality", 0) for s in scores_list]
    if len(all_quality) > 1:
        mean_q = sum(all_quality) / len(all_quality)
        variance = sum((x - mean_q) ** 2 for x in all_quality) / len(all_quality)
        consistency = round(max(0, 10 - variance), 2)
    else:
        consistency = 5.0

    # 6. Recovery
    recovery_scores = []
    for ans in answers:
        rec = detect_recovery(ans)
        if rec["recovered"]:
            recovery_scores.append(
                {"Strong": 10, "Adequate": 7, "Weak": 4}.get(rec["recovery_quality"], 4)
            )
        else:
            recovery_scores.append(3)  # no recovery attempt
    recovery = round(sum(recovery_scores) / n, 2)

    breakdown = {
        "technical_knowledge": round(tech_knowledge, 1),
        "reasoning":           round(reasoning, 1),
        "communication":       round(communication, 1),
        "adaptability":        round(adaptability, 1),
        "consistency":         round(consistency, 1),
        "recovery":            round(recovery, 1),
    }

    weights = {
        "technical_knowledge": 0.25,
        "reasoning":           0.20,
        "communication":       0.20,
        "adaptability":        0.15,
        "consistency":         0.10,
        "recovery":            0.10,
    }
    srs = round(sum(breakdown[k] * weights[k] for k in breakdown), 1)

    if srs >= 8:
        label = "Highly Reliable"
    elif srs >= 6:
        label = "Reliable"
    elif srs >= 4:
        label = "Developing"
    else:
        label = "Needs Improvement"

    return {"srs": srs, "breakdown": breakdown, "label": label}


# ---------------------------------------------------------------------------
# FULL SESSION NLP ANALYSIS
# ---------------------------------------------------------------------------

def analyze_session(
    answers: list[str],
    scores_list: list[dict],
    question_types: list[str],
    expected_answers: list[str],
    face_emotions_list: list[dict],
    voice_emotions_list: list[dict],
    wpm_list: list[float],
    filler_list: list[int],
    structure_present_list: list[list],
) -> dict:
    """Run all NLP analyses for a completed session."""
    contradictions = detect_contradictions(answers)
    behavioral     = analyze_behavioral_consistency(answers)
    recoveries     = [detect_recovery(a) for a in answers]
    srs            = compute_srs(
        answers, scores_list, question_types,
        face_emotions_list, voice_emotions_list,
        wpm_list, filler_list, structure_present_list,
    )
    semantic_evals = [
        evaluate_semantic_quality(ans, exp)
        for ans, exp in zip(answers, expected_answers)
    ]

    return {
        "contradictions":          contradictions,
        "behavioral_consistency":  behavioral,
        "recovery_analysis":       recoveries,
        "semantic_evaluations":    semantic_evals,
        "skill_reliability_score": srs,
    }
