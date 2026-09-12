"""LLM-first question generation — Ollama generates all questions based on domain + difficulty."""
from __future__ import annotations
import logging

from .ollama_client import generate

logger = logging.getLogger("cognix.pipeline")

# Standard domain descriptions sent to LLM so it knows the context
DOMAIN_CONTEXT = {
    "Web Development":              "web development including HTML, CSS, JavaScript, React, Node.js, REST APIs, databases",
    "AI / ML":                      "artificial intelligence and machine learning including algorithms, neural networks, NLP, computer vision, model evaluation",
    "Data Structures & Algorithms": "data structures and algorithms including arrays, trees, graphs, sorting, dynamic programming, complexity analysis",
    "Core Computer Science":        "core computer science including operating systems, DBMS, computer networks, OOP, system design",
    "HR / Behavioral":              "behavioral and soft skills including teamwork, leadership, communication, conflict resolution, problem solving",
}

# Difficulty descriptions so LLM calibrates question depth correctly
DIFFICULTY_CONTEXT = {
    "Easy":   "basic conceptual understanding, suitable for freshers or entry-level candidates",
    "Medium": "practical application and real-world scenarios, suitable for 1-3 years experience",
    "Hard":   "advanced design, trade-offs, and production-scale thinking, suitable for senior candidates",
}


def _clean_question(text: str | None) -> str | None:
    if not text:
        return None
    text = text.strip().strip("` ")
    if text.lower().startswith("question:"):
        text = text.split(":", 1)[1].strip()
    # Remove numbering like "1." or "Q1:"
    import re
    text = re.sub(r"^(Q?\d+[\.\):]\s*)", "", text).strip()
    if len(text) < 20 or len(text) > 700 or "?" not in text:
        return None
    return text


def generate_question(
    domain: str,
    skill: str,
    difficulty: str,
    question_type: str,
    previous_answers: list[str] | None = None,
    session_context: str = "",
) -> str | None:
    """
    Generate one interview question using LLM based on standard domain + difficulty.
    Returns None only if Ollama is completely unavailable.
    """
    domain_desc     = DOMAIN_CONTEXT.get(domain, domain)
    difficulty_desc = DIFFICULTY_CONTEXT.get(difficulty, difficulty)

    prev_summary = ""
    if previous_answers:
        last = previous_answers[-1][:200] if previous_answers[-1] else ""
        if last:
            prev_summary = (
                f"\nThe candidate's last answer was: \"{last}\""
                f"\nDo NOT repeat the same topic. Ask about a different aspect of {skill}."
            )

    if question_type == "HR":
        style = "behavioral (STAR-format) interview question"
        instruction = "Ask about a real situation, challenge, or achievement. Use STAR format cues."
    else:
        style = "technical interview question"
        instruction = f"Focus specifically on {skill}. The question must test {difficulty_desc}."

    prompt = (
        f"You are a senior technical interviewer conducting a {difficulty} level interview.\n"
        f"Domain: {domain_desc}\n"
        f"Topic/Skill: {skill}\n"
        f"Difficulty: {difficulty} — {difficulty_desc}\n"
        f"{prev_summary}\n"
        f"Generate exactly ONE {style}.\n"
        f"{instruction}\n"
        f"Return ONLY the question text. No numbering, no explanation, no markdown, no prefix."
    )

    result = _clean_question(generate(prompt, temperature=0.6, num_predict=150))
    if result:
        logger.info("LLM generated question [%s/%s/%s]: %s", domain, skill, difficulty, result[:80])
    return result


def generate_followup(
    original_question: str,
    candidate_answer: str,
    domain: str,
    difficulty: str,
) -> str | None:
    """Generate a follow-up question probing a weak or incomplete answer."""
    if not candidate_answer or len(candidate_answer.split()) < 10:
        return None

    domain_desc     = DOMAIN_CONTEXT.get(domain, domain)
    difficulty_desc = DIFFICULTY_CONTEXT.get(difficulty, difficulty)

    prompt = (
        f"You are a senior interviewer in {domain_desc}.\n"
        f"The candidate was asked: \"{original_question}\"\n"
        f"Their answer was weak or incomplete: \"{candidate_answer[:300]}\"\n"
        f"Generate ONE {difficulty} level follow-up question ({difficulty_desc}) "
        f"that probes the gap or asks for more depth on the same topic.\n"
        f"Return ONLY the question text. No explanation, no numbering."
    )
    result = _clean_question(generate(prompt, temperature=0.4, num_predict=150))
    if result:
        logger.info("LLM generated follow-up [%s/%s]: %s", domain, difficulty, result[:80])
    return result
