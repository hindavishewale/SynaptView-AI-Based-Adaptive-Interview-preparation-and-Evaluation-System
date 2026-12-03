"""Select the next interview question and adjust difficulty from answer quality."""
from __future__ import annotations
from .models import Question

DIFFICULTIES = ("Easy", "Medium", "Hard")


# ---------------------------------------------------------------------------
# HISTORY HELPERS
# ---------------------------------------------------------------------------

def _history(session):
    return list(
        session.answers.select_related("question", "result")
        .order_by("-submitted_at", "-id")
    )


def _difficulty_for(session, answers) -> str:
    current = session.difficulty if session.difficulty in DIFFICULTIES else "Medium"
    if not answers or not hasattr(answers[0], "result"):
        return current

    score = (answers[0].result.scores or {}).get("answer_quality")
    if score is None:
        return current

    level = DIFFICULTIES.index(current)
    if score < 5:
        level = max(0, level - 1)
    elif score >= 8:
        level = min(len(DIFFICULTIES) - 1, level + 1)
    new_difficulty = DIFFICULTIES[level]

    # Persist updated difficulty on session
    if new_difficulty != session.difficulty:
        session.difficulty = new_difficulty
        session.save(update_fields=["difficulty"])

    return new_difficulty


def _skill_for(session, answers, skills: list[str]) -> str:
    scores: dict[str, list[float]] = {}
    for answer in answers:
        question = answer.question
        if not question or not question.skill or not hasattr(answer, "result"):
            continue
        score = (answer.result.scores or {}).get("answer_quality")
        if score is not None:
            scores.setdefault(question.skill, []).append(float(score))

    if scores:
        averages = {skill: sum(v) / len(v) for skill, v in scores.items()}
        weakest  = min(averages, key=averages.get)
        if averages[weakest] < 5.0:
            return weakest

    return skills[session.question_index % len(skills)]


def _category_for(session, answers) -> str:
    kind = (session.interview_type or "mixed").lower()
    if kind in {"hr", "behavioral"}:
        return "HR"
    if kind in {"technical", "coding"}:
        return "Technical"

    # Alternate HR/Technical for mixed sessions
    return "HR" if session.question_index % 2 == 1 else "Technical"


# ---------------------------------------------------------------------------
# Template fallback when no unused static bank question is available
# ---------------------------------------------------------------------------

_TEMPLATES = {
    "HR": {
        "Easy":   "Describe a situation where you used {skill}. What was your contribution?",
        "Medium": "Tell me about a challenging situation involving {skill}. How did you respond, and what was the outcome?",
        "Hard":   "Describe a high-stakes decision that tested your {skill}. What trade-offs did you make, and what did you learn?",
    },
    "Technical": {
        "Easy":   "Explain {skill} and give a concrete example of when it is useful.",
        "Medium": "How would you apply {skill} to solve a realistic problem in {domain}? Explain your approach and trade-offs.",
        "Hard":   "Design or diagnose a production-scale solution involving {skill} in {domain}. Explain constraints, trade-offs, and failure handling.",
    },
}

_FOLLOW_UPS = (
    "Ground your response in a specific project.",
    "Explain the trade-offs and how you would verify the result.",
    "Describe how your approach changes under production constraints.",
    "What would you do differently if you had to start over?",
    "How would you explain this to a non-technical stakeholder?",
)


def _build_template_question(skill: str, domain: str, difficulty: str,
                              category: str, question_index: int) -> str:
    text = _TEMPLATES[category][difficulty].format(
        skill=skill, domain=domain or "this role"
    )
    if question_index > 0:
        text += " " + _FOLLOW_UPS[(question_index - 1) % len(_FOLLOW_UPS)]
    return text


# ---------------------------------------------------------------------------
# MAIN ENTRY POINT
# ---------------------------------------------------------------------------

def create_next_question(session) -> Question:
    answers    = _history(session)
    difficulty = _difficulty_for(session, answers)
    skills     = [str(s).strip() for s in session.skills if str(s).strip()]
    if not skills:
        skills = [session.domain or "the role"]

    skill    = _skill_for(session, answers, skills)
    category = _category_for(session, answers)

    # Collect previous answer texts for local model context.
    prev_answers = [
        a.answer_text for a in reversed(answers)
        if a.answer_text
    ]

    # ── STEP 1: LLM follow-up if last answer was weak (score < 5) ──────────
    question_text = None
    source = "ollama"
    if answers and hasattr(answers[0], "result"):
        score = (answers[0].result.scores or {}).get("answer_quality")
        if score is not None and score < 5:
            try:
                from .ai_pipeline.question_generator import generate_followup
                question_text = generate_followup(
                    answers[0].question.text if answers[0].question else "",
                    answers[0].answer_text,
                    session.domain or "General",
                    difficulty,
                )
            except Exception:
                question_text = None

    # ── STEP 2: LLM generates fresh question based on domain + skill + difficulty ──
    if not question_text:
        try:
            from .ai_pipeline.question_generator import generate_question
            question_text = generate_question(
                domain=session.domain or "General",
                skill=skill,
                difficulty=difficulty,
                question_type=category,
                previous_answers=prev_answers,
            )
        except Exception:
            question_text = None

    # ── STEP 3: Static bank fallback (only if Ollama is completely unavailable) ──
    if not question_text:
        source = "static-bank"
        from .utils import QUESTION_BANK
        bank_domain = session.domain if category == "Technical" else "HR / Behavioral"
        bank = QUESTION_BANK.get(bank_domain, {}).get(difficulty, [])
        asked_texts = set(
            Question.objects.filter(id__in=session.asked_question_ids)
            .values_list("text", flat=True)
        )
        available = [
            text for text, kind in bank
            if kind == category and text not in asked_texts
        ]
        if available:
            question_text = available[session.question_index % len(available)]

    # ── STEP 4: Adaptive template (absolute last resort) ────────────────────
    if not question_text:
        source = "adaptive-template"
        question_text = _build_template_question(
            skill, session.domain or "this role",
            difficulty, category, session.question_index,
        )

    question = Question.objects.create(
        text=question_text,
        question_type=category,
        source=source,
        domain=session.domain,
        skill=skill,
        difficulty=difficulty,
    )

    turn = session.question_index + 1
    session.question_index      = turn
    session.current_question    = question
    session.asked_question_ids  = [*session.asked_question_ids, question.id]
    session.save(update_fields=[
        "difficulty", "question_index", "current_question", "asked_question_ids",
    ])
    return question
