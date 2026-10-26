"""
Cognix Backend Tests
Covers: NLP analysis, adaptive engine, API endpoints, evaluation engine.
Run: python manage.py test cognix
"""
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient
from unittest.mock import patch
import json
import os

from .models import User, Profile, InterviewSession, Question, Answer, AnalysisResult
from .ai_pipeline.nlp_analysis import (
    detect_contradictions, analyze_behavioral_consistency,
    detect_recovery, compute_srs, evaluate_semantic_quality,
    _tfidf_similarity,
)
from .ai_pipeline.evaluation_engine import (
    check_structure, diagnose_failures, compute_scores,
    compute_confidence_score, fuse_emotions, generate_final_report,
    evaluate_with_ollama,
)
from .ai_pipeline.ollama_client import generate as generate_with_ollama
from .ai_pipeline import ollama_client
from .adaptive_engine import _difficulty_for, _skill_for, _category_for


# ---------------------------------------------------------------------------
# NLP ANALYSIS TESTS
# ---------------------------------------------------------------------------

class SemanticSimilarityTest(TestCase):
    def test_identical_texts_score_high(self):
        text = "Python is a high-level interpreted programming language used for machine learning."
        result = evaluate_semantic_quality(text, text)
        self.assertGreater(result["semantic_score"], 7.0)

    def test_unrelated_texts_score_low(self):
        result = evaluate_semantic_quality("I like cats.", "The database uses B-tree indexing.")
        self.assertLess(result["semantic_score"], 5.0)

    def test_empty_answer_returns_zero(self):
        result = evaluate_semantic_quality("", "Some expected answer text here.")
        self.assertEqual(result["semantic_score"], 0.0)
        self.assertEqual(result["semantic_label"], "Not evaluated")

    def test_partial_match_label(self):
        answer   = "Python is used for machine learning and data science projects."
        expected = "Python is a high-level language used in AI, ML, and data analysis."
        result   = evaluate_semantic_quality(answer, expected)
        self.assertIn(result["semantic_label"], ["Strong match", "Partial match"])


class ContradictionDetectionTest(TestCase):
    def test_detects_always_never_contradiction(self):
        answers = [
            "I always work well in a team environment.",
            "I never enjoy working with other people.",
        ]
        findings = detect_contradictions(answers)
        self.assertGreater(len(findings), 0)
        self.assertEqual(findings[0]["question_a"], 1)
        self.assertEqual(findings[0]["question_b"], 2)

    def test_no_contradiction_in_consistent_answers(self):
        answers = [
            "I enjoy working in teams and collaborating with colleagues.",
            "Teamwork is one of my strongest skills.",
        ]
        findings = detect_contradictions(answers)
        self.assertEqual(len(findings), 0)

    def test_empty_answers_returns_empty(self):
        self.assertEqual(detect_contradictions([]), [])
        self.assertEqual(detect_contradictions([""]), [])


class BehavioralConsistencyTest(TestCase):
    def test_all_themes_covered(self):
        answers = [
            "I led the team and managed the project delivery.",
            "I collaborated with colleagues and communicated the plan clearly.",
            "I solved the bug by debugging the production logs.",
            "I adapted my approach when requirements changed mid-sprint.",
        ]
        result = analyze_behavioral_consistency(answers)
        self.assertGreater(result["consistency_score"], 5.0)
        self.assertGreater(len(result["themes_covered"]), 2)

    def test_no_themes_covered(self):
        answers = ["The weather was nice today.", "I had lunch."]
        result = analyze_behavioral_consistency(answers)
        self.assertEqual(result["consistency_score"], 0.0)
        self.assertEqual(len(result["themes_covered"]), 0)


class RecoveryDetectionTest(TestCase):
    def test_detects_rephrasing(self):
        answer = "The algorithm runs in O(n). Actually, let me clarify — it runs in O(n log n) because of the sort step."
        result = detect_recovery(answer)
        self.assertTrue(result["recovered"])
        self.assertIn(result["recovery_quality"], ["Strong", "Adequate", "Weak"])

    def test_no_recovery_in_clean_answer(self):
        answer = "Binary search runs in O(log n) because each step halves the search space."
        result = detect_recovery(answer)
        self.assertFalse(result["recovered"])

    def test_empty_answer(self):
        result = detect_recovery("")
        self.assertFalse(result["recovered"])


class SRSTest(TestCase):
    def test_srs_returns_valid_structure(self):
        answers = [
            "I led the team to deliver the project on time using Python and Django.",
            "I solved the performance issue because the query was missing an index.",
        ]
        scores_list  = [{"communication": 7, "confidence": 6, "answer_quality": 7}] * 2
        qtypes       = ["Technical", "Technical"]
        result = compute_srs(answers, scores_list, qtypes, [], [], [], [], [])
        self.assertIn("srs", result)
        self.assertIn("breakdown", result)
        self.assertIn("label", result)
        self.assertGreaterEqual(result["srs"], 0)
        self.assertLessEqual(result["srs"], 10)

    def test_srs_empty_answers(self):
        result = compute_srs([], [], [], [], [], [], [], [])
        self.assertEqual(result["srs"], 0)


class OllamaEvaluationTest(TestCase):
    @patch("cognix.ai_pipeline.evaluation_engine.generate")
    def test_ollama_evaluation_clamps_score_and_returns_feedback(self, generate):
        generate.return_value = '{"answer_quality": 12, "feedback": "Good reasoning.", "improvements": ["Add a metric."]}'
        result = evaluate_with_ollama("Explain indexing?", "Technical", "Indexes reduce lookup time.")
        self.assertEqual(result["answer_quality"], 10)
        self.assertEqual(result["feedback"], "Good reasoning.")
        self.assertEqual(result["improvements"], ["Add a metric."])

    @patch("cognix.ai_pipeline.evaluation_engine.generate", return_value=None)
    def test_ollama_unavailable_returns_none_for_heuristic_fallback(self, _generate):
        result = evaluate_with_ollama("Explain indexing?", "Technical", "Indexes speed up lookups.")
        self.assertIsNone(result)

    @patch("cognix.ai_pipeline.ollama_client.urlopen")
    def test_ollama_client_sends_configured_model_to_local_server(self, urlopen):
        with patch.object(ollama_client, "_unavailable_until", 0):
            urlopen.return_value.__enter__.return_value.read.return_value = b'{"response":"Explain a trade-off?"}'
            with patch.dict(os.environ, {"OLLAMA_MODEL": "qwen2.5:3b"}, clear=False):
                result = generate_with_ollama("Create a question")
        self.assertEqual(result, "Explain a trade-off?")
        request = urlopen.call_args.args[0]
        self.assertEqual(request.full_url, "http://127.0.0.1:11434/api/generate")
        self.assertEqual(json.loads(request.data)["model"], "qwen2.5:3b")

    @patch("cognix.ai_pipeline.ollama_client.urlopen")
    def test_ollama_client_rejects_non_local_hosts(self, urlopen):
        with patch.object(ollama_client, "_unavailable_until", 0):
            with patch.dict(os.environ, {"OLLAMA_BASE_URL": "https://example.com"}, clear=False):
                result = generate_with_ollama("Create a question")
        self.assertIsNone(result)
        urlopen.assert_not_called()

    @patch("cognix.ai_pipeline.ollama_client.urlopen")
    def test_ollama_client_returns_none_for_malformed_response_or_url(self, urlopen):
        with patch.object(ollama_client, "_unavailable_until", 0):
            urlopen.return_value.__enter__.return_value.read.return_value = b'[]'
            self.assertIsNone(generate_with_ollama("Create a question"))
            with patch.dict(os.environ, {"OLLAMA_BASE_URL": "http://[invalid"}, clear=False):
                self.assertIsNone(generate_with_ollama("Create a question"))


# ---------------------------------------------------------------------------
# EVALUATION ENGINE TESTS
# ---------------------------------------------------------------------------

class StructureCheckTest(TestCase):
    def test_full_structure_detected(self):
        answer = (
            "In my previous role at TechCorp, I worked on a payment system. "
            "Because the API was slow, I optimized the database queries. "
            "For example, I added indexes to the orders table. "
            "As a result, response time dropped by 60%."
        )
        result = check_structure(answer)
        self.assertIn("Introduction", result["present"])
        self.assertIn("Explanation", result["present"])
        self.assertIn("Example", result["present"])
        self.assertIn("Conclusion", result["present"])

    def test_empty_answer_all_missing(self):
        result = check_structure("")
        self.assertEqual(result["present"], [])
        self.assertEqual(len(result["missing"]), 4)


class DiagnoseFailuresTest(TestCase):
    def test_filler_words_flagged(self):
        mistakes = diagnose_failures("um uh like basically um uh like um uh like um", 130, 2, 11, 45, "HR", 50)
        self.assertTrue(any("Filler" in m for m in mistakes))

    def test_slow_wpm_flagged(self):
        mistakes = diagnose_failures("I worked on a project.", 80, 1, 0, 45, "Technical", 50)
        self.assertTrue(any("slow" in m for m in mistakes))

    def test_no_causal_reasoning_flagged_for_technical(self):
        mistakes = diagnose_failures("Python is a language. It is used for ML.", 130, 1, 0, 45, "Technical", 50)
        self.assertTrue(any("causal" in m for m in mistakes))


class EmotionFusionTest(TestCase):
    def test_empty_emotions_returns_not_measured(self):
        result = fuse_emotions({}, {})
        self.assertEqual(result["state"], "Not measured")

    def test_high_fear_returns_nervous(self):
        face  = {"fear": 0.6, "sad": 0.1, "angry": 0.0, "happy": 0.1, "neutral": 0.2}
        voice = {"nervous": 0.5, "fearful": 0.2, "calm": 0.1, "confident": 0.2}
        result = fuse_emotions(face, voice)
        self.assertIn(result["state"], ["Nervous", "Nervous + Uncertain"])

    def test_high_confidence_returns_confident(self):
        face  = {"fear": 0.05, "sad": 0.05, "angry": 0.0, "happy": 0.4, "neutral": 0.5}
        voice = {"nervous": 0.1, "fearful": 0.05, "calm": 0.4, "confident": 0.45}
        result = fuse_emotions(face, voice)
        self.assertIn(result["state"], ["Confident", "Neutral"])


# ---------------------------------------------------------------------------
# ADAPTIVE ENGINE TESTS
# ---------------------------------------------------------------------------

class AdaptiveEngineTest(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="test@test.com", password="pass1234", name="Test")
        self.session = InterviewSession.objects.create(
            user=self.user, domain="AI / ML", skills=["Python", "ML"],
            difficulty="Medium", interview_type="mixed", question_limit=5,
        )

    def _make_answer(self, quality_score):
        q = Question.objects.create(text="Test Q", question_type="Technical",
                                    skill="Python", difficulty="Medium")
        a = Answer.objects.create(session=self.session, question=q, answer_text="test")
        AnalysisResult.objects.create(
            answer=a,
            scores={"communication": 7, "confidence": 6, "answer_quality": quality_score},
        )
        return a

    def test_difficulty_increases_on_high_scores(self):
        self._make_answer(7.5)
        self._make_answer(8.0)
        self._make_answer(8.5)
        answers = list(self.session.answers.select_related("question", "result").order_by("-submitted_at", "-id"))
        new_diff = _difficulty_for(self.session, answers)
        self.assertEqual(new_diff, "Hard")

    def test_difficulty_decreases_on_low_scores(self):
        self._make_answer(2.0)
        self._make_answer(3.0)
        self._make_answer(2.5)
        answers = list(self.session.answers.select_related("question", "result").order_by("-submitted_at", "-id"))
        new_diff = _difficulty_for(self.session, answers)
        self.assertEqual(new_diff, "Easy")

    def test_difficulty_stays_on_average_scores(self):
        self._make_answer(5.0)
        self._make_answer(6.0)
        answers = list(self.session.answers.select_related("question", "result").order_by("-submitted_at", "-id"))
        new_diff = _difficulty_for(self.session, answers)
        self.assertEqual(new_diff, "Medium")

    def test_difficulty_uses_exact_requested_score_boundaries(self):
        self._make_answer(7.9)
        answers = list(self.session.answers.select_related("question", "result").order_by("-submitted_at", "-id"))
        self.assertEqual(_difficulty_for(self.session, answers), "Medium")

        self._make_answer(8.0)
        answers = list(self.session.answers.select_related("question", "result").order_by("-submitted_at"))
        self.assertEqual(_difficulty_for(self.session, answers), "Hard")

        self.session.difficulty = "Medium"
        self._make_answer(4.9)
        answers = list(self.session.answers.select_related("question", "result").order_by("-submitted_at"))
        self.assertEqual(_difficulty_for(self.session, answers), "Easy")

    def test_category_alternates_for_mixed(self):
        self.session.question_index = 0
        cat0 = _category_for(self.session, [])
        self.session.question_index = 1
        cat1 = _category_for(self.session, [])
        self.assertNotEqual(cat0, cat1)


# ---------------------------------------------------------------------------
# API ENDPOINT TESTS
# ---------------------------------------------------------------------------

class AuthAPITest(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_register(self):
        response = self.client.post("/api/register/", {
            "name": "Alice", "email": "alice@test.com", "password": "securepass",
        })
        self.assertEqual(response.status_code, 201)
        self.assertIn("access", response.data)

    def test_login_valid(self):
        User.objects.create_user(email="bob@test.com", password="pass1234", name="Bob")
        response = self.client.post("/api/login/", {"email": "bob@test.com", "password": "pass1234"})
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)

    def test_login_invalid(self):
        response = self.client.post("/api/login/", {"email": "nobody@test.com", "password": "wrong"})
        self.assertEqual(response.status_code, 401)


class InterviewAPITest(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(email="cand@test.com", password="pass1234", name="Cand")
        Profile.objects.create(user=self.user)
        resp = self.client.post("/api/login/", {"email": "cand@test.com", "password": "pass1234"})
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {resp.data['access']}")

    def test_start_interview(self):
        response = self.client.post("/api/start-interview/", {
            "domain": "AI / ML", "skills": ["Python", "ML"],
            "difficulty": "Medium", "mode": "live",
        }, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertIn("session_id", response.data)
        self.assertIn("questions", response.data)
        self.assertEqual(len(response.data["questions"]), 1)

    def test_start_interview_requires_skills(self):
        response = self.client.post("/api/start-interview/", {
            "domain": "AI / ML", "skills": [], "difficulty": "Medium",
        }, format="json")
        self.assertEqual(response.status_code, 400)

    def test_start_interview_persists_context_and_question(self):
        response = self.client.post("/api/start-interview/", {
            "domain": "Platform Engineering", "skills": ["PostgreSQL", "Kubernetes"],
            "difficulty": "Easy", "interview_type": "technical", "question_count": 3,
        }, format="json")
        self.assertEqual(response.status_code, 200)
        session = InterviewSession.objects.get(id=response.data["session_id"])
        self.assertEqual(session.domain, "Platform Engineering")
        self.assertEqual(session.skills, ["PostgreSQL", "Kubernetes"])
        self.assertEqual(session.interview_type, "technical")
        self.assertEqual(session.question_limit, 3)
        self.assertEqual(session.question_index, 1)
        self.assertEqual(session.current_question.domain, session.domain)
        self.assertEqual(session.current_question.skill, "PostgreSQL")

    def test_start_interview_rejects_unknown_interview_type(self):
        response = self.client.post("/api/start-interview/", {
            "domain": "AI / ML", "skills": ["Python"], "interview_type": "unknown",
        }, format="json")
        self.assertEqual(response.status_code, 400)

    def test_submit_answer_text_only(self):
        start = self.client.post("/api/start-interview/", {
            "domain": "AI / ML", "skills": ["Python"],
            "difficulty": "Easy", "mode": "live",
        }, format="json")
        session_id  = start.data["session_id"]
        question_id = start.data["questions"][0]["id"]
        response = self.client.post("/api/submit-answer/", {
            "session_id":  session_id,
            "question_id": question_id,
            "transcript":  "Python is a high-level interpreted language used for machine learning and data science.",
        })
        self.assertEqual(response.status_code, 200)
        self.assertIn("answer_id", response.data)
        self.assertIn("session_completed", response.data)
        self.assertIn("next_question", response.data)

    @patch("cognix.views.run_text_analysis", side_effect=RuntimeError("Analysis unavailable"))
    def test_failed_analysis_does_not_leave_an_incomplete_answer(self, _run_text_analysis):
        start = self.client.post("/api/start-interview/", {
            "domain": "AI / ML", "skills": ["Python"], "difficulty": "Easy",
        }, format="json")
        response = self.client.post("/api/submit-answer/", {
            "session_id": start.data["session_id"],
            "question_id": start.data["questions"][0]["id"],
            "transcript": "A valid written response that cannot be analyzed right now.",
        })
        self.assertEqual(response.status_code, 422)
        self.assertEqual(Answer.objects.filter(session_id=start.data["session_id"]).count(), 0)

    def test_submit_answer_returns_next_question(self):
        start = self.client.post("/api/start-interview/", {
            "domain": "AI / ML", "skills": ["Python"],
            "difficulty": "Easy", "mode": "live",
        }, format="json")
        session_id  = start.data["session_id"]
        question_id = start.data["questions"][0]["id"]
        response = self.client.post("/api/submit-answer/", {
            "session_id": session_id, "question_id": question_id,
            "transcript": "Python is used for ML and data science.",
        })
        self.assertFalse(response.data["session_completed"])
        self.assertIsNotNone(response.data["next_question"])
        self.assertIn("text", response.data["next_question"])

    def test_sessions_list(self):
        response = self.client.get("/api/sessions/")
        self.assertEqual(response.status_code, 200)
        self.assertIsInstance(response.data, list)

    def test_profile_get(self):
        response = self.client.get("/api/profile/")
        self.assertEqual(response.status_code, 200)
        self.assertIn("name", response.data)

    def test_progress_requires_auth(self):
        unauth = APIClient()
        response = unauth.get("/api/progress/")
        self.assertEqual(response.status_code, 401)

    def test_progress_no_data_returns_404(self):
        response = self.client.get("/api/progress/")
        self.assertEqual(response.status_code, 404)

    def test_progress_returns_srs_after_analyzed_answer(self):
        start = self.client.post("/api/start-interview/", {
            "domain": "AI / ML", "skills": ["Python"], "difficulty": "Easy",
            "question_count": 1,
        }, format="json")
        submit = self.client.post("/api/submit-answer/", {
            "session_id": start.data["session_id"],
            "question_id": start.data["questions"][0]["id"],
            "transcript": "Python is a high-level language. Because it is interpreted, it supports machine learning and data analysis.",
        })
        self.assertEqual(submit.status_code, 200)

        progress = self.client.get("/api/progress/")
        self.assertEqual(progress.status_code, 200)
        self.assertEqual(progress.data["total_answers"], 1)
        self.assertIn("skill_reliability_score", progress.data)
        self.assertIn("recovery", progress.data["skill_reliability_score"]["breakdown"])

    def test_full_three_question_session_flow(self):
        start = self.client.post("/api/start-interview/", {
            "domain": "AI / ML", "skills": ["Python", "Machine Learning"],
            "difficulty": "Easy", "question_count": 3, "interview_type": "technical",
        }, format="json")
        self.assertEqual(start.status_code, 200)
        session_id = start.data["session_id"]
        question = start.data["questions"][0]
        question_ids = [question["id"]]

        for index in range(3):
            response = self.client.post("/api/submit-answer/", {
                "session_id": session_id,
                "question_id": question["id"],
                "transcript": (
                    "I applied Python to a machine learning project. Because the data was imbalanced, "
                    "I compared precision and recall, then adjusted the model threshold. "
                    "As a result, we improved recall while documenting the trade-off."
                ),
            })
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.data["session_completed"], index == 2)
            if index < 2:
                question = response.data["next_question"]
                self.assertIsNotNone(question)
                question_ids.append(question["id"])
                self.assertEqual(response.data["question_index"], index + 2)
            else:
                self.assertIsNone(response.data["next_question"])

        session = InterviewSession.objects.get(id=session_id)
        self.assertEqual(session.status, "completed")
        self.assertEqual(session.answers.count(), 3)
        self.assertEqual(len(set(question_ids)), 3)
        report = self.client.get(f"/api/final-report/{session_id}/")
        self.assertEqual(report.status_code, 200)
        self.assertIn("skill_reliability_score", report.data["nlp_analysis"])

    def test_full_session_flow(self):
        """Complete a 1-question session and verify final report is generated."""
        start = self.client.post("/api/start-interview/", {
            "domain": "AI / ML", "skills": ["Python"],
            "difficulty": "Easy", "mode": "live", "question_count": 1,
        }, format="json")
        self.assertEqual(start.status_code, 200)
        session_id  = start.data["session_id"]
        question_id = start.data["questions"][0]["id"]

        submit = self.client.post("/api/submit-answer/", {
            "session_id": session_id, "question_id": question_id,
            "transcript": "Python is a high-level language. Because it is interpreted, it runs slower than C but is easier to write.",
        })
        self.assertEqual(submit.status_code, 200)
        self.assertTrue(submit.data["session_completed"])

        report = self.client.get(f"/api/final-report/{session_id}/")
        self.assertEqual(report.status_code, 200)
        self.assertIn("scores", report.data)
        self.assertIn("question_comparison", report.data)
        self.assertIn("roadmap", report.data)
