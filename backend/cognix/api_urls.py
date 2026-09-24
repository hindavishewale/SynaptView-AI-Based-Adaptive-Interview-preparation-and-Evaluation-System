from django.urls import path
from . import views

urlpatterns = [
    path("register/", views.RegisterView.as_view()),
    path("login/", views.LoginView.as_view()),
    path("logout/", views.LogoutView.as_view()),
    path("start-interview/", views.StartInterviewView.as_view()),
    path("submit-answer/", views.SubmitAnswerView.as_view()),
    path("analyze/<int:session_id>/", views.AnalyzeView.as_view()),
    path("results/<str:session_id>/", views.ResultsView.as_view()),
    path("final-report/<str:session_id>/", views.FinalReportView.as_view()),
    path("sessions/", views.SessionListView.as_view()),
    path("progress/", views.ProgressView.as_view()),
    path("session-questions/<int:session_id>/", views.SessionQuestionsView.as_view()),
    path("profile/", views.ProfileView.as_view()),
    path("check-frame/", views.CheckFrameView.as_view()),
]
