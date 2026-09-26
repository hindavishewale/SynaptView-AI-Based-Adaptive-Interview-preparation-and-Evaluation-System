import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { interviewAPI } from "../api/client";
import Navbar from "../components/Navbar";
import AIAvatar from "../components/AIAvatar";

export default function LiveInterview() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);

  const sessionId = searchParams.get("session");
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [questionCount, setQuestionCount] = useState(0);
  const [difficulty, setDifficulty] = useState("Medium");
  const [isSpeaking, setIsSpeaking] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [proctoringWarnings, setProctoringWarnings] = useState([]);
  const proctoringRef = useRef(null);

  // ── Real-time proctoring ──────────────────────────────────────────────────
  const captureAndCheck = useCallback(async () => {
    if (!videoRef.current || !streamRef.current) return;
    const canvas = document.createElement("canvas");
    canvas.width = 320;
    canvas.height = 240;
    canvas.getContext("2d").drawImage(videoRef.current, 0, 0, 320, 240);
    const frameB64 = canvas.toDataURL("image/jpeg", 0.7);
    try {
      const res = await interviewAPI.checkFrame(frameB64);
      setProctoringWarnings(res.data.violations || []);
    } catch {
      // silently ignore network errors during proctoring
    }
  }, []);

  useEffect(() => {
    if (isRecording) {
      captureAndCheck();
      proctoringRef.current = setInterval(captureAndCheck, 3000);
    } else {
      clearInterval(proctoringRef.current);
      setProctoringWarnings([]);
    }
    return () => clearInterval(proctoringRef.current);
  }, [isRecording, captureAndCheck]);
  // ─────────────────────────────────────────────────────────────────────────

  const setup = (() => {
    try {
      return JSON.parse(sessionStorage.getItem("cognix_interview_setup") || "{}");
    } catch {
      return {};
    }
  })();

  useEffect(() => {
    let active = true;
    if (!sessionId) {
      setError("Start an interview from your dashboard to load its first question.");
      return () => { active = false; };
    }
    interviewAPI.getSessionQuestions(sessionId)
      .then((response) => {
        if (!active) return;
        const { questions: current = [], question_index: index, question_count: count, status } = response.data;
        if (status === "completed") {
          navigate(`/report/${sessionId}`, { replace: true });
          return;
        }
        setCurrentQuestion(current[0] || null);
        setQuestionIndex(Math.max(0, (index || 1) - 1));
        setQuestionCount(count || 0);
      })
      .catch(() => {
        if (active) setError("Could not load this interview session. Return to your dashboard and try again.");
      });
    return () => { active = false; };
  }, [sessionId, navigate]);

  useEffect(() => {
    let active = true;
    const startCamera = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError("Camera access is not supported in this browser.");
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        if (!active) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
        setCameraReady(true);
      } catch {
        if (active) setCameraError("Allow camera and microphone access to record your answer.");
      }
    };
    startCamera();
    return () => {
      active = false;
      window.speechSynthesis.cancel();
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const submitAnswer = async () => {
    const mimeType = recorderRef.current?.mimeType || "video/webm";
    const videoBlob = new Blob(chunksRef.current, { type: mimeType });
    if (!videoBlob.size || !currentQuestion) {
      setError("No recording was captured. Please record your answer again.");
      return;
    }
    const formData = new FormData();
    formData.append("session_id", sessionId);
    formData.append("question_id", currentQuestion.id);
    formData.append("answer_video", videoBlob, `answer-${currentQuestion.id}.webm`);
    setIsSubmitting(true);
    setError("");
    try {
      const response = await interviewAPI.submitAnswer(formData);
      const { next_question: nextQuestion, session_completed: completed, question_count: count } = response.data;
      if (completed) {
        navigate(`/report/${sessionId}`);
        return;
      }
      if (!nextQuestion) {
        throw new Error("The server did not provide the next interview question.");
      }
      setCurrentQuestion(nextQuestion);
      setQuestionIndex(Math.max(0, (response.data.question_index || questionIndex + 2) - 1));
      setQuestionCount(count || questionCount);
      setDifficulty(response.data.difficulty || difficulty);
      setIsSpeaking(true);
    } catch (submitError) {
      const timedOut = ["ECONNABORTED", "ETIMEDOUT"].includes(submitError.code);
      setError(timedOut
        ? "Analysis is taking longer than expected. The server may still be processing this answer; wait before retrying to avoid submitting it twice."
        : submitError.response?.data?.detail || submitError.message || "Your answer could not be analyzed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const startRecording = () => {
    if (!streamRef.current || isRecording || isSpeaking || isSubmitting) return;
    if (!window.MediaRecorder) {
      setError("Video recording is not supported in this browser.");
      return;
    }
    setError("");
    chunksRef.current = [];
    const supportsWebm = MediaRecorder.isTypeSupported?.("video/webm;codecs=vp8,opus");
    const options = supportsWebm
      ? { mimeType: "video/webm;codecs=vp8,opus" }
      : {};
    const recorder = new MediaRecorder(streamRef.current, options);
    recorder.ondataavailable = (event) => {
      if (event.data.size) chunksRef.current.push(event.data);
    };
    recorder.onerror = () => setError("Recording failed. Check your camera and microphone permissions.");
    recorder.onstop = () => {
      setIsRecording(false);
      submitAnswer();
    };
    recorderRef.current = recorder;
    recorder.start();
    setIsRecording(true);
  };

  const stopRecording = () => {
    if (!recorderRef.current || !isRecording) return;
    recorderRef.current.stop();
    setIsRecording(false);
  };

  if (!currentQuestion && !error) {
    return <div className="min-h-screen flex items-center justify-center text-slate-600">Preparing your interview...</div>;
  }

  const totalQuestions = questionCount || 1;
  const progress = Math.min(100, ((questionIndex + 1) / totalQuestions) * 100);

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 lg:py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-500 mb-2">Live interview</p>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900">Your interview room</h1>
            <p className="text-slate-500 mt-2">Questions adapt to your answers as you progress.</p>
          </div>
          <button onClick={() => navigate("/dashboard")} className="btn-secondary self-start sm:self-auto">Exit interview</button>
        </div>
        <div className="h-2 rounded-full bg-slate-200 overflow-hidden mb-8">
          <div className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-indigo-500 to-violet-500 transition-all duration-500" style={{ width: `${progress}%` }} />
        </div>
        {error && <p role="alert" className="mb-5 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</p>}
        {proctoringWarnings.length > 0 && (
          <div role="alert" className="mb-5 rounded-lg bg-amber-50 border border-amber-300 px-4 py-3 flex items-start gap-3">
            <span className="text-amber-500 text-lg mt-0.5">⚠️</span>
            <div>
              <p className="text-sm font-semibold text-amber-800">Proctoring Alert</p>
              <ul className="mt-1 space-y-0.5">
                {proctoringWarnings.map((w, i) => (
                  <li key={i} className="text-sm text-amber-700">{w.message}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
        {currentQuestion && (
          <section className="grid lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] gap-6 items-stretch">
            <div className="card flex flex-col items-center justify-center min-h-[520px] bg-white/75">
              <div className="w-full flex items-center justify-between mb-4">
                <span className="stat-pill">Question {questionIndex + 1} / {totalQuestions}</span>
                <span className="text-xs font-semibold text-slate-400">{setup.domain || "Interview"} · {difficulty}</span>
              </div>
              <AIAvatar
                question={currentQuestion.text}
                questionType={currentQuestion.type}
                questionNumber={questionIndex + 1}
                total={totalQuestions}
                speaking={isSpeaking}
                onSpeakEnd={() => setIsSpeaking(false)}
              />
            </div>
            <div className="card candidate-camera-shell flex flex-col min-h-[520px] bg-white/90 border-violet-100">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-600">Candidate camera</p>
                  <p className="text-sm text-slate-500 mt-1">Your recording is transcribed locally with Whisper.</p>
                </div>
                <span className={`inline-flex items-center gap-2 text-xs font-semibold ${cameraReady ? "text-emerald-600" : "text-amber-600"}`}>
                  <span className={`w-2 h-2 rounded-full ${cameraReady ? "bg-emerald-500" : "bg-amber-500 animate-pulse"}`} />
                  {cameraReady ? "Camera live" : "Connecting"}
                </span>
              </div>
              <div className="candidate-camera-frame relative flex-1 min-h-[320px] overflow-hidden rounded-xl bg-slate-100 border border-violet-200 shadow-inner shadow-violet-100/80">
                <video ref={(el) => { videoRef.current = el; if (el && streamRef.current) el.srcObject = streamRef.current; }} autoPlay playsInline muted className="candidate-camera-video absolute inset-0 h-full w-full object-cover" />
                {!cameraReady && <div className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-slate-500">{cameraError || "Connecting to your camera..."}</div>}
                {isRecording && <div className="absolute top-4 left-4 inline-flex items-center gap-2 rounded-full bg-red-500/90 px-3 py-1.5 text-xs font-bold text-white"><span className="w-2 h-2 rounded-full bg-white animate-pulse" /> Recording</div>}
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
                  <span className="rounded-lg bg-white/80 px-3 py-2 text-xs text-slate-700 border border-slate-200 backdrop-blur">Candidate preview</span>
                  <span className="rounded-lg bg-white/80 px-3 py-2 text-xs text-slate-500 border border-slate-200 backdrop-blur">Mic enabled</span>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 mt-5">
                <button onClick={isRecording ? stopRecording : startRecording} disabled={isSpeaking || isSubmitting || !cameraReady || !currentQuestion} className={`flex-1 ${isRecording ? "btn-danger" : "btn-primary"} disabled:opacity-50 disabled:cursor-not-allowed`}>
                  {isSubmitting ? "Transcribing and analyzing..." : isRecording ? "Stop and submit answer" : isSpeaking ? "Wait for the question" : "Start recording answer"}
                </button>
                <button onClick={() => { window.speechSynthesis.cancel(); setIsSpeaking(false); }} disabled={!isSpeaking} className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed">Skip voice</button>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
