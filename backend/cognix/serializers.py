from rest_framework import serializers
from .models import User, Profile, InterviewSession, Answer, AnalysisResult, Question


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "email", "name", "created_at"]


class RegisterSerializer(serializers.Serializer):
    name       = serializers.CharField(max_length=150)
    email      = serializers.EmailField()
    password   = serializers.CharField(min_length=8, write_only=True)
    education  = serializers.CharField(required=False, allow_blank=True)
    skills     = serializers.CharField(required=False, allow_blank=True)
    experience = serializers.CharField(required=False, allow_blank=True)
    resume     = serializers.FileField(required=False)

    def validate_email(self, value):
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("Email already registered.")
        return value


class AnalysisResultSerializer(serializers.ModelSerializer):
    state = serializers.SerializerMethodField()
    face_emotions = serializers.SerializerMethodField()
    voice_emotions = serializers.SerializerMethodField()
    question         = serializers.SerializerMethodField()
    question_type    = serializers.SerializerMethodField()
    actual_answer    = serializers.SerializerMethodField()
    expected_answer  = serializers.SerializerMethodField()

    class Meta:
        model  = AnalysisResult
        fields = [
            "id", "question", "question_type",
            "state", "state_justification", "confidence", "confidence_score",
            "performance", "weak_area", "ml_models_used",
            "mistakes", "structure_present", "structure_missing",
            "communication_issues", "alerts", "improvements",
            "scores", "readiness_score",
            "face_emotions", "voice_emotions",
            "face_emotion_available", "voice_emotion_available",
            "wpm", "pause_count", "filler_words", "duration",
            "speech_metrics_available",
            "pause_count_available",
            "semantic_score", "semantic_label", "recovery",
            "evaluation_feedback",
            "actual_answer", "expected_answer",
            "proctoring",
            "created_at",
        ]

    def get_question(self, obj):
        return obj.answer.question.text if obj.answer.question else ""

    def get_state(self, obj):
        if not obj.face_emotion_available and not obj.voice_emotion_available:
            return "Not measured"
        return obj.state

    def get_face_emotions(self, obj):
        return obj.face_emotions if obj.face_emotion_available else {}

    def get_voice_emotions(self, obj):
        return obj.voice_emotions if obj.voice_emotion_available else {}

    def get_question_type(self, obj):
        return obj.answer.question.question_type if obj.answer.question else "HR"

    def get_actual_answer(self, obj):
        return obj.answer.answer_text or ""

    def get_expected_answer(self, obj):
        from .utils import get_expected_answer
        q = obj.answer.question
        if not q:
            return ""
        return get_expected_answer(q.text, q.question_type)


class SessionSerializer(serializers.ModelSerializer):
    question_count    = serializers.ReadOnlyField()
    avg_communication = serializers.ReadOnlyField()

    class Meta:
        model  = InterviewSession
        fields = [
            "id", "title", "mode", "domain", "skills", "difficulty",
            "status", "created_at", "completed_at", "question_count",
            "avg_communication",
        ]
