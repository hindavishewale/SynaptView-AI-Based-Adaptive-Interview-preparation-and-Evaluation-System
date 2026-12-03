from django.db import models
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin


class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra):
        if not email:
            raise ValueError("Email required")
        user = self.model(email=self.normalize_email(email), **extra)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password, **extra):
        extra.setdefault("is_staff", True)
        extra.setdefault("is_superuser", True)
        return self.create_user(email, password, **extra)


class User(AbstractBaseUser, PermissionsMixin):
    email = models.EmailField(unique=True)
    name = models.CharField(max_length=150)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    objects = UserManager()
    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["name"]

    def __str__(self):
        return self.email


class Profile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="profile")
    education = models.TextField(blank=True)
    skills = models.TextField(blank=True)
    experience = models.TextField(blank=True)
    resume_file = models.FileField(upload_to="resumes/", null=True, blank=True)
    resume_text = models.TextField(blank=True)

    def __str__(self):
        return f"Profile({self.user.email})"


class InterviewSession(models.Model):
    STATUS = [("active", "Active"), ("completed", "Completed")]
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="sessions")
    title = models.CharField(max_length=200, blank=True)
    mode = models.CharField(max_length=20, default="live")
    domain = models.CharField(max_length=100, blank=True)
    skills = models.JSONField(default=list, blank=True)
    difficulty = models.CharField(max_length=20, default="Medium")
    interview_type = models.CharField(max_length=20, default="mixed")
    question_limit = models.PositiveSmallIntegerField(default=5)
    question_index = models.PositiveSmallIntegerField(default=0)
    asked_question_ids = models.JSONField(default=list, blank=True)
    current_question = models.ForeignKey(
        "Question", null=True, blank=True, on_delete=models.SET_NULL,
        related_name="active_sessions",
    )
    final_report = models.JSONField(default=dict, blank=True)
    status = models.CharField(max_length=20, choices=STATUS, default="active")
    created_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    @property
    def question_count(self):
        return self.answers.count()

    @property
    def avg_communication(self):
        results = AnalysisResult.objects.filter(answer__session=self)
        scores = [r.scores.get("communication", 0) for r in results if r.scores]
        return round(sum(scores) / len(scores), 1) if scores else 0

    def __str__(self):
        return f"Session#{self.id}({self.user.email})"


class Question(models.Model):
    TYPE = [("HR", "HR"), ("Technical", "Technical")]
    text = models.TextField()
    question_type = models.CharField(max_length=20, choices=TYPE)
    source = models.CharField(max_length=50, default="default")
    domain = models.CharField(max_length=100, blank=True)
    skill = models.CharField(max_length=100, blank=True)
    difficulty = models.CharField(max_length=20, default="Medium")
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.text[:60]


class Answer(models.Model):
    session = models.ForeignKey(InterviewSession, on_delete=models.CASCADE, related_name="answers")
    question = models.ForeignKey(Question, on_delete=models.SET_NULL, null=True)
    video_file = models.FileField(upload_to="answers/", null=True, blank=True)
    answer_text = models.TextField(blank=True)
    submitted_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Answer#{self.id}(Session#{self.session_id})"


class AnalysisResult(models.Model):
    answer             = models.OneToOneField(Answer, on_delete=models.CASCADE, related_name="result")
    state              = models.CharField(max_length=100, blank=True)
    state_justification = models.TextField(blank=True)
    confidence         = models.CharField(max_length=20, blank=True)
    confidence_score   = models.FloatField(default=0)
    performance        = models.CharField(max_length=20, blank=True)
    weak_area          = models.CharField(max_length=50, blank=True)
    ml_models_used     = models.BooleanField(default=False)
    readiness_score    = models.IntegerField(default=0)
    mistakes           = models.JSONField(default=list)
    structure_present  = models.JSONField(default=list)
    structure_missing  = models.JSONField(default=list)
    communication_issues = models.JSONField(default=list)
    alerts             = models.JSONField(default=list)
    improvements       = models.JSONField(default=list)
    scores             = models.JSONField(default=dict)
    face_emotions      = models.JSONField(default=dict)
    voice_emotions     = models.JSONField(default=dict)
    face_emotion_available = models.BooleanField(default=False)
    voice_emotion_available = models.BooleanField(default=False)
    wpm                = models.FloatField(default=0)
    pause_count        = models.IntegerField(default=0)
    filler_words       = models.IntegerField(default=0)
    duration           = models.FloatField(default=0)
    speech_metrics_available = models.BooleanField(default=False)
    pause_count_available = models.BooleanField(default=False)
    semantic_score        = models.FloatField(default=0.0)
    semantic_label        = models.CharField(max_length=50, blank=True)
    recovery              = models.JSONField(default=dict)
    evaluation_feedback   = models.TextField(blank=True)
    proctoring            = models.JSONField(default=dict, blank=True)
    created_at            = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Result(Answer#{self.answer_id})"
