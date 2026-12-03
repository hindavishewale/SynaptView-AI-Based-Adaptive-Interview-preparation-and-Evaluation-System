import logging
import subprocess
from django.utils import timezone
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from rest_framework_simplejwt.tokens import RefreshToken

from .models import User, Profile, InterviewSession, Question, Answer, AnalysisResult
from .serializers import RegisterSerializer, UserSerializer, AnalysisResultSerializer, SessionSerializer
from .ai_pipeline import run_pipeline, run_text_analysis, generate_final_report
from .ai_pipeline.advanced_analytics import compute_progress_analytics
from .adaptive_engine import create_next_question
from .utils import extract_resume_text, get_expected_answer


def _get_tokens(user):
    refresh = RefreshToken.for_user(user)
    return {"refresh": str(refresh), "access": str(refresh.access_token)}


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        ser = RegisterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=400)

        d = ser.validated_data
        user = User.objects.create_user(
            email=d["email"], password=d["password"], name=d["name"]
        )

        resume_text = ""
        resume_file = d.get("resume")
        if resume_file:
            resume_text = extract_resume_text(resume_file)

        Profile.objects.create(
            user=user,
            education=d.get("education", ""),
            skills=d.get("skills", ""),
            experience=d.get("experience", ""),
            resume_file=resume_file,
            resume_text=resume_text,
        )

        tokens = _get_tokens(user)
        return Response({
            "user": UserSerializer(user).data,
            "profile": {
                "education":  d.get("education", ""),
                "skills":     d.get("skills", ""),
                "experience": d.get("experience", ""),
                "resume_text": resume_text,
            },
            **tokens,
        }, status=201)


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get("email", "")
        password = request.data.get("password", "")
        try:
            user = User.objects.get(email=email)
            if not user.check_password(password):
                raise User.DoesNotExist
        except User.DoesNotExist:
            return Response({"detail": "Invalid credentials."}, status=401)

        tokens = _get_tokens(user)
        profile = getattr(user, "profile", None)
        return Response({
            "user": UserSerializer(user).data,
            "profile": {
                "education":   profile.education   if profile else "",
                "skills":      profile.skills      if profile else "",
                "experience":  profile.experience  if profile else "",
                "resume_text": profile.resume_text if profile else "",
            },
            **tokens,
        })


class LogoutView(APIView):
    def post(self, request):
        import logging
        try:
            RefreshToken(request.data.get("refresh")).blacklist()
        except Exception as e:
            logging.getLogger("cognix").debug(f"Logout token blacklist skipped: {type(e).__name__}")
        return Response({"detail": "Logged out."})


class StartInterviewView(APIView):
    def post(self, request):
        mode = request.data.get("mode", "live")
        domain = str(request.data.get("domain", "")).strip()
        skills = request.data.get("skills", [])
        if isinstance(skills, str):
            skills = [skill.strip() for skill in skills.split(",") if skill.strip()]
        if not isinstance(skills, list) or not skills:
            return Response({"detail": "Select at least one skill or topic."}, status=400)
        skills = list(dict.fromkeys(str(skill).strip() for skill in skills if str(skill).strip()))
        difficulty = request.data.get("difficulty", "Medium")
        if difficulty not in {"Easy", "Medium", "Hard"}:
            return Response({"detail": "Difficulty must be Easy, Medium, or Hard."}, status=400)
        interview_type = str(request.data.get("interview_type", "mixed")).strip().lower()
        if interview_type not in {"mixed", "technical", "coding", "hr", "behavioral"}:
            return Response({"detail": "interview_type must be mixed, technical, coding, hr, or behavioral."}, status=400)
        try:
            question_limit = int(request.data.get("question_count", 5))
        except (TypeError, ValueError):
            return Response({"detail": "question_count must be an integer."}, status=400)
        if not 1 <= question_limit <= 15:
            return Response({"detail": "question_count must be between 1 and 15."}, status=400)

        session = InterviewSession.objects.create(
            user=request.user,
            mode=mode,
            title=request.data.get("title") or (f"{domain} — {difficulty}" if domain else "Interview Session"),
            domain=domain,
            skills=skills,
            difficulty=difficulty,
            interview_type=interview_type,
            question_limit=question_limit,
        )
        question = create_next_question(session)
        return Response({
            "session_id": session.id,
            "questions": [{"id": question.id, "text": question.text, "type": question.question_type}],
            "question_index": session.question_index,
            "question_count": session.question_limit,
            "domain": domain,
            "difficulty": session.difficulty,
        })


class SubmitAnswerView(APIView):
    def post(self, request):
        session_id = request.data.get("session_id")
        question_id = request.data.get("question_id")
        transcript = str(request.data.get("transcript", "")).strip()
        video_file = request.FILES.get("video") or request.FILES.get("answer_video")

        try:
            session = InterviewSession.objects.get(id=session_id, user=request.user)
        except InterviewSession.DoesNotExist:
            return Response({"detail": "Session not found."}, status=404)
        if session.status != "active" or not session.current_question:
            return Response({"detail": "This interview has no unanswered question."}, status=409)
        if question_id and str(question_id) != str(session.current_question_id):
            return Response({"detail": "The answer does not match the current question."}, status=409)
        if not video_file and not transcript:
            return Response({"detail": "Submit a video recording or a transcript."}, status=400)

        question = session.current_question
        answer = Answer.objects.create(
            session=session, question=question, video_file=video_file, answer_text=transcript,
        )
        plog = logging.getLogger("cognix.pipeline")
        plog.info("Analyzing answer for session=%s question=%s", session.id, question.id)
        from .utils import get_expected_answer
        expected = get_expected_answer(question.text, question.question_type)
        try:
            if video_file:
                result = run_pipeline(answer.video_file.path, question.text, question.question_type,
                                      transcript=transcript)
            else:
                result = run_text_analysis(question.text, question.question_type, transcript)
            result["expected_answer"] = expected
        except (FileNotFoundError, OSError, RuntimeError, ValueError, subprocess.SubprocessError) as error:
            plog.exception("Answer analysis failed")
            if answer.video_file:
                answer.video_file.delete(save=False)
            answer.delete()
            return Response({"detail": f"Answer analysis failed: {error}"}, status=422)

        answer.answer_text = result.get("transcript", transcript)
        answer.save(update_fields=["answer_text"])
        _save_result(answer, result)
        session.refresh_from_db()
        if session.question_index >= session.question_limit:
            session.status = "completed"
            session.completed_at = timezone.now()
            session.final_report = generate_final_report(_session_report_rows(session), session.title)
            session.save(update_fields=["status", "completed_at", "final_report"])
            next_question = None
        else:
            next_question = create_next_question(session)
        return Response({
            "answer_id": answer.id,
            "analysis": AnalysisResultSerializer(answer.result).data,
            "alerts": result.get("alerts", []),
            "next_question": (
                {"id": next_question.id, "text": next_question.text, "type": next_question.question_type}
                if next_question else None
            ),
            "question_index": session.question_index,
            "question_count": session.question_limit,
            "session_completed": session.status == "completed",
            "difficulty": session.difficulty,
        })


def _recompute_scores_if_stale(result, answer_text):
    """Re-run compute_scores for trivially-answered questions whose DB scores are stale."""
    from .ai_pipeline.evaluation_engine import compute_scores, compute_confidence_score
    trivial_phrases = [
        "i don't know", "i dont know", "don't know", "dont know",
        "no idea", "sorry", "thank you", "thanks", "what happened",
        "i cannot answer", "i have no idea",
    ]
    text_lower = answer_text.lower().strip() if answer_text else ""
    word_count = len(answer_text.split()) if answer_text else 0
    is_trivial = word_count <= 5 or any(
        text_lower == p or text_lower.startswith(p) for p in trivial_phrases
    )
    if not is_trivial:
        return result.scores or {}
    # Recompute — stale DB row has wrong scores
    conf_score = compute_confidence_score(
        result.face_emotions or {}, result.voice_emotions or {},
        result.wpm or 0, result.pause_count or 0,
        result.filler_words or 0, result.duration or 0,
        len((result.structure_present or [])), word_count,
    )
    return compute_scores(
        result.wpm or 0, result.pause_count or 0, result.filler_words or 0,
        result.face_emotions or {}, result.voice_emotions or {},
        result.structure_missing or [], answer_text,
        "Technical", conf_score, word_count,
    )


def _session_report_rows(session):
    rows = []
    for answer in session.answers.select_related("question", "result").order_by("submitted_at"):
        if not hasattr(answer, "result"):
            continue
        result = answer.result
        question = answer.question
        actual_answer = answer.answer_text or ""
        scores = _recompute_scores_if_stale(result, actual_answer)
        rows.append({
            "question": question.text if question else "",
            "question_type": question.question_type if question else "Technical",
            "scores": scores,
            "mistakes": result.mistakes or [],
            "filler_words": result.filler_words or 0,
            "pause_count": result.pause_count if result.pause_count_available else None,
            "wpm": result.wpm if result.speech_metrics_available else None,
            "duration": result.duration if result.speech_metrics_available else None,
            "speech_metrics_available": result.speech_metrics_available,
            "pause_count_available": result.pause_count_available,
            "confidence": result.confidence,
            "structure_present": result.structure_present or [],
            "structure_missing": result.structure_missing or [],
            "readiness_score": result.readiness_score,
            "performance": result.performance,
            "weak_area": result.weak_area,
            "actual_answer": actual_answer,
            "expected_answer": get_expected_answer(
                question.text, question.question_type,
            ) if question else "",
            "face_emotions": result.face_emotions if result.face_emotion_available else {},
            "voice_emotions": result.voice_emotions if result.voice_emotion_available else {},
            "face_emotion_available": result.face_emotion_available,
            "voice_emotion_available": result.voice_emotion_available,
            "evaluation_feedback": result.evaluation_feedback or "",
            "semantic_score": result.semantic_score or 0,
            "semantic_label": result.semantic_label or "",
            "recovery": result.recovery or {},
        })
    return rows


def _save_result(answer, result):
    AnalysisResult.objects.update_or_create(
        answer=answer,
        defaults={
            "state":               result.get("state", ""),
            "state_justification": result.get("state_justification", ""),
            "confidence":          result.get("confidence", ""),
            "confidence_score":    result.get("confidence_score", 0),
            "performance":         result.get("performance", ""),
            "weak_area":           result.get("weak_area", ""),
            "ml_models_used":      result.get("ml_models_used", False),
            "readiness_score":     result.get("readiness_score", 0),
            "mistakes":            result.get("mistakes", []),
            "structure_present":   result.get("structure_present", []),
            "structure_missing":   result.get("structure_missing", []),
            "communication_issues": result.get("communication_issues", []),
            "alerts":              result.get("alerts", []),
            "improvements":        result.get("improvements", []),
            "scores":              result.get("scores", {}),
            "face_emotions":       result.get("face_emotions", {}),
            "voice_emotions":      result.get("voice_emotions", {}),
            "face_emotion_available": result.get("face_emotion_available", False),
            "voice_emotion_available": result.get("voice_emotion_available", False),
            "wpm":                 result.get("wpm", 0),
            "pause_count":         result.get("pause_count") or 0,
            "filler_words":        result.get("filler_words", 0),
            "duration":            result.get("duration", 0),
            "speech_metrics_available": result.get("speech_metrics_available", False),
            "pause_count_available": result.get("pause_count_available", False),
            "semantic_score":  result.get("semantic_score", 0.0),
            "semantic_label":  result.get("semantic_label", ""),
            "recovery":        result.get("recovery", {}),
            "evaluation_feedback": result.get("evaluation_feedback", ""),
            "proctoring":          result.get("proctoring", {}),
        },
    )


class AnalyzeView(APIView):
    def post(self, request, session_id):
        try:
            session = InterviewSession.objects.get(id=session_id, user=request.user)
        except InterviewSession.DoesNotExist:
            return Response({"detail": "Session not found."}, status=404)

        if session.status != "completed":
            return Response({"detail": "Answer every interview question before completing the session."}, status=409)
        return Response({"detail": "Session analyzed.", "session_id": session.id})


class ResultsView(APIView):
    def get(self, request, session_id):
        if session_id == "demo":
            return Response({"detail": "Demo results are not generated; complete a real interview session."}, status=404)

        try:
            session = InterviewSession.objects.get(id=session_id, user=request.user)
        except InterviewSession.DoesNotExist:
            return Response({"detail": "Session not found."}, status=404)

        all_results = [
            AnalysisResultSerializer(answer.result).data
            for answer in session.answers.select_related("result", "question").order_by("submitted_at")
            if hasattr(answer, "result")
        ]
        if not all_results:
            return Response({"detail": "No analyzed answers are available for this session."}, status=404)
        primary = dict(all_results[-1])  # make mutable copy
        primary["all_answers"] = all_results
        primary["total_questions"] = len(all_results)
        return Response(primary)


class FinalReportView(APIView):
    def get(self, request, session_id):
        if session_id == "demo":
            return Response({"detail": "Demo reports are not generated; complete a real interview session."}, status=404)

        try:
            session = InterviewSession.objects.get(id=session_id, user=request.user)
        except InterviewSession.DoesNotExist:
            return Response({"detail": "Session not found."}, status=404)

        if session.status != "completed":
            return Response({"detail": "Complete the interview before requesting its final report."}, status=409)

        # Always regenerate from live DB data so report reflects actual answers
        session.final_report = generate_final_report(_session_report_rows(session), session.title)
        session.save(update_fields=["final_report"])
        return Response(session.final_report)


class SessionQuestionsView(APIView):
    def get(self, request, session_id):
        try:
            session = InterviewSession.objects.get(id=session_id, user=request.user)
        except InterviewSession.DoesNotExist:
            return Response({"detail": "Not found."}, status=404)
        question = session.current_question
        questions = (
            [{"id": question.id, "text": question.text, "type": question.question_type}]
            if question and session.status == "active" else []
        )
        return Response({
            "questions": questions,
            "question_index": session.question_index,
            "question_count": session.question_limit,
            "status": session.status,
        })


class ProfileView(APIView):
    def get(self, request):
        user = request.user
        profile = getattr(user, "profile", None)
        sessions = InterviewSession.objects.filter(user=user)
        results = AnalysisResult.objects.filter(answer__session__user=user)

        def avg(vals):
            v = [x for x in vals if x is not None]
            return round(sum(v) / len(v), 1) if v else None

        comm_scores = [r.scores.get("communication") for r in results if r.scores]
        conf_scores = [r.scores.get("confidence")    for r in results if r.scores]
        all_scores  = [r.scores.get("communication", 0) + r.scores.get("confidence", 0) +
                       r.scores.get("answer_quality", 0) for r in results if r.scores]
        avg_total   = round(sum(all_scores) / (len(all_scores) * 3), 1) if all_scores else None

        return Response({
            "name":           user.name,
            "email":          user.email,
            "education":      profile.education   if profile else "",
            "skills":         profile.skills      if profile else "",
            "experience":     profile.experience  if profile else "",
            "resume_text":    profile.resume_text if profile else "",
            "sessions_count": sessions.count(),
            "avg_score":      avg_total,
            "avg_comm":       avg(comm_scores),
            "avg_conf":       avg(conf_scores),
            "joined":         user.created_at.strftime("%B %Y"),
        })

    def put(self, request):
        user = request.user
        profile, _ = Profile.objects.get_or_create(user=user)
        if "name" in request.data:
            user.name = request.data["name"]
            user.save(update_fields=["name"])
        for field in ["education", "skills", "experience"]:
            if field in request.data:
                setattr(profile, field, request.data[field])
        profile.save()
        return Response({"detail": "Profile updated."})


class SessionListView(APIView):
    def get(self, request):
        sessions = InterviewSession.objects.filter(user=request.user).order_by("-created_at")
        return Response(SessionSerializer(sessions, many=True).data)


# YOLO model singleton — loaded once, reused across requests
_yolo_model = None

def _get_yolo():
    global _yolo_model
    if _yolo_model is None:
        import os
        from ultralytics import YOLO
        model_path = os.path.join(os.path.dirname(__file__), "..", "models", "yolov8n.pt")
        _yolo_model = YOLO(os.path.abspath(model_path))
    return _yolo_model


# COCO class IDs for suspicious objects
_SUSPICIOUS_CLASSES = {
    67: "cell phone",
    63: "laptop",
    64: "mouse",
    65: "remote",
    73: "book",
    76: "scissors",
}
_PERSON_CLASS = 0


class CheckFrameView(APIView):
    """
    Real-time proctoring: detects phones, laptops, extra persons, multiple faces, look-away.
    Accepts a base64-encoded JPEG frame, returns violations list.
    """
    def post(self, request):
        import base64
        import numpy as np
        import cv2

        frame_b64 = request.data.get("frame", "")
        if not frame_b64:
            return Response({"violations": []}, status=200)

        try:
            if "," in frame_b64:
                frame_b64 = frame_b64.split(",", 1)[1]
            img_bytes = base64.b64decode(frame_b64)
            arr = np.frombuffer(img_bytes, dtype=np.uint8)
            frame = cv2.imdecode(arr, cv2.IMREAD_COLOR)
            if frame is None:
                return Response({"violations": []}, status=200)

            h, w = frame.shape[:2]

            # ── 1. Face detection (Haar) ───────────────────────────────────
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            face_cascade = cv2.CascadeClassifier(
                cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
            )
            faces = face_cascade.detectMultiScale(
                gray, scaleFactor=1.1, minNeighbors=5, minSize=(50, 50)
            )
            face_count = len(faces)

            # ── 2. YOLO object + person detection ─────────────────────────
            yolo = _get_yolo()
            results = yolo(frame, verbose=False, conf=0.35)[0]

            detected_objects = set()
            yolo_person_count = 0
            for box in results.boxes:
                cls_id = int(box.cls[0])
                if cls_id == _PERSON_CLASS:
                    yolo_person_count += 1
                elif cls_id in _SUSPICIOUS_CLASSES:
                    detected_objects.add(_SUSPICIOUS_CLASSES[cls_id])

            # ── 3. Build violations ────────────────────────────────────────
            violations = []

            if face_count == 0:
                violations.append({"type": "no_face", "message": "You are not visible in the frame."})
            if face_count > 1:
                violations.append({"type": "multiple_faces", "message": f"{face_count} faces detected — possible assistance."})

            # Extra person in background (YOLO sees >1 person)
            if yolo_person_count > 1:
                violations.append({"type": "background_person", "message": f"{yolo_person_count} people detected — another person is present."})

            # Suspicious objects
            for obj in detected_objects:
                violations.append({"type": "suspicious_object", "message": f"Suspicious object detected: {obj}."})

            # Look-away check
            if face_count == 1:
                fx, fy, fw, fh = faces[0]
                if abs((fx + fw / 2) - w / 2) > w * 0.35 or abs((fy + fh / 2) - h / 2) > h * 0.35:
                    violations.append({"type": "looking_away", "message": "Please look at the camera."})

            return Response({"violations": violations})
        except Exception as e:
            logging.getLogger("cognix").debug(f"check-frame error: {e}")
            return Response({"violations": []})


class ProgressView(APIView):
    def get(self, request):
        domain = request.query_params.get("domain", "Software Engineer")
        results = []
        for answer in Answer.objects.filter(
            session__user=request.user, result__isnull=False,
        ).select_related("question", "result", "session").order_by("submitted_at"):
            item = AnalysisResultSerializer(answer.result).data
            item["answer_text"] = answer.answer_text
            item["wpm"] = item["wpm"] if item["speech_metrics_available"] else None
            item["pause_count"] = item["pause_count"] if item["pause_count_available"] else None
            item["session_id"] = answer.session_id
            item["submitted_at"] = answer.submitted_at
            results.append(item)

        by_session = {}
        for result in results:
            by_session.setdefault(result["session_id"], []).append(result)
        sessions_history = [
            {
                "avg_quality": sum(row["scores"].get("answer_quality", 0) for row in rows) / len(rows),
                "avg_confidence": sum(row["scores"].get("confidence", 0) for row in rows) / (10 * len(rows)),
                "avg_wpm": (
                    sum(row["wpm"] for row in rows if row["wpm"] is not None)
                    / len([row for row in rows if row["wpm"] is not None])
                    if any(row["wpm"] is not None for row in rows) else None
                ),
            }
            for rows in by_session.values()
        ]
        analytics = compute_progress_analytics(results, sessions_history, domain)
        if "error" in analytics:
            return Response(analytics, status=404)
        from .ai_pipeline.nlp_analysis import compute_srs
        analytics["skill_reliability_score"] = compute_srs(
            answers=[row["answer_text"] for row in results],
            scores_list=[row["scores"] for row in results],
            question_types=[row["question_type"] for row in results],
            face_emotions_list=[row["face_emotions"] for row in results],
            voice_emotions_list=[row["voice_emotions"] for row in results],
            wpm_list=[row["wpm"] or 0 for row in results],
            filler_list=[row["filler_words"] for row in results],
            structure_present_list=[row["structure_present"] for row in results],
        )
        analytics["total_sessions"] = len(by_session)
        analytics["total_answers"] = len(results)
        return Response(analytics)
