"""
Cognix AI Pipeline
Processes video -> audio -> transcript -> metrics -> evaluation
"""
import os
import subprocess
import shutil
import logging
import sys

from . import evaluation_engine as engine

logger = logging.getLogger("cognix.pipeline")

_handler = logging.StreamHandler(sys.stdout)
_handler.setFormatter(logging.Formatter("\n[COGNIX PIPELINE] %(levelname)s | %(message)s"))
logger.addHandler(_handler)
logger.setLevel(logging.DEBUG)


def _get_ffmpeg():
    return shutil.which("ffmpeg") or "ffmpeg"

def _get_ffprobe():
    return shutil.which("ffprobe") or "ffprobe"


def extract_audio(video_path: str) -> str:
    audio_path = os.path.splitext(video_path)[0] + "_audio.wav"
    logger.info(f"Extracting audio: {video_path} -> {audio_path}")
    try:
        result = subprocess.run(
            [_get_ffmpeg(), "-i", video_path, "-ar", "16000", "-ac", "1", "-vn", "-y", audio_path],
            capture_output=True, text=True, timeout=60,
        )
        if result.returncode == 0 and os.path.exists(audio_path):
            logger.info(f"Audio extracted — size: {os.path.getsize(audio_path)} bytes")
            return audio_path
        raise RuntimeError(f"Audio extraction failed: {result.stderr[:200]}")
    except FileNotFoundError as error:
        raise RuntimeError("ffmpeg is required to analyze recorded video.") from error


def get_duration(video_path: str) -> float:
    try:
        result = subprocess.run(
            [_get_ffprobe(), "-v", "error", "-show_entries", "format=duration",
             "-of", "default=noprint_wrappers=1:nokey=1", video_path],
            capture_output=True, text=True, timeout=10,
        )
        duration = float(result.stdout.strip())
        logger.info(f"Duration: {duration:.1f}s")
        return round(duration, 1)
    except (OSError, ValueError, subprocess.SubprocessError):
        return 0.0


def transcribe_audio(audio_path: str) -> str:
    """Transcribe locally with Whisper; do not send recordings to an external service."""
    logger.info(f"Auto-transcribing: {audio_path}")
    transcript = _transcribe_whisper(audio_path)
    if not transcript:
        raise RuntimeError(
            "Local Whisper could not transcribe this recording. Verify that the backend is using "
            "the configured venv and that the recording contains clear speech."
        )
    return transcript


def _transcribe_whisper(audio_path: str) -> str:
    try:
        from .transcriber import transcribe
        result = transcribe(audio_path)
        if result:
            logger.info(f"Whisper transcript ({len(result.split())} words): {result[:100]}")
        return result or ""
    except Exception as e:
        logger.warning(f"Whisper failed: {type(e).__name__}: {e}")
        return ""


def compute_speech_metrics(audio_path: str, transcript: str, duration: float) -> dict:
    logger.info("Computing speech metrics...")
    from .speech_metrics import compute_metrics
    metrics = compute_metrics(audio_path, transcript, duration)
    logger.info(
        "Metrics -> WPM:%s Pauses:%s Fillers:%s Duration:%ss",
        metrics["wpm"], metrics["pause_count"], metrics["filler_words"], metrics["duration"],
    )
    return metrics


def analyze_face(video_path: str) -> dict:
    try:
        from .face_analyzer import analyze_face_emotions
        emotions = analyze_face_emotions(video_path)
        logger.info(f"Face emotions: {emotions}")
        return emotions
    except Exception as e:
        logger.warning(f"Face analysis failed: {e}")
        return {}


def analyze_voice(audio_path: str) -> dict:
    try:
        from .voice_analyzer import analyze_voice_emotions
        emotions = analyze_voice_emotions(audio_path)
        logger.info(f"Voice emotions: {emotions}")
        return emotions
    except Exception as e:
        logger.warning(f"Voice analysis failed: {e}")
        return {}


def run_proctoring(video_path: str) -> dict:
    try:
        from .proctoring import analyze_proctoring
        result = analyze_proctoring(video_path)
        logger.info(
            "Proctoring: clean=%s severity=%s violations=%d",
            result.get("clean"), result.get("severity"), len(result.get("violations", [])),
        )
        return result
    except Exception as e:
        logger.warning(f"Proctoring failed: {e}")
        return {"proctoring_available": False, "violations": [], "severity": "none", "clean": True, "stats": {}, "frame_events": []}


def run_pipeline(video_path: str, question: str, question_type: str, transcript: str = "") -> dict:
    logger.info("=" * 60)
    logger.info("PIPELINE START")
    logger.info(f"Question: {question} | Type: {question_type}")
    logger.info(f"Browser transcript words: {len(transcript.split()) if transcript else 0}")

    duration   = get_duration(video_path)
    if duration <= 0:
        raise RuntimeError("Could not measure the recording duration.")
    audio_path = None
    try:
        audio_path = extract_audio(video_path)

        if transcript:
            logger.info(f"Using browser transcript ({len(transcript.split())} words)")
        else:
            logger.info("No browser transcript — running local Whisper transcription")
            transcript = transcribe_audio(audio_path)

        metrics        = compute_speech_metrics(audio_path, transcript, duration)
        face_emotions  = analyze_face(video_path)
        voice_emotions = analyze_voice(audio_path)

        payload = {
            "question": question,
            "question_type": question_type,
            "answer_text": transcript,
            "face_emotions": face_emotions,
            "voice_emotions": voice_emotions,
            "speech_metrics_available": True,
            **metrics,
        }
        result = engine.evaluate(payload)
        result["speech_metrics_available"] = True
        result["pause_count_available"] = metrics["pause_count_available"]
        result["face_emotion_available"]  = bool(face_emotions)
        result["voice_emotion_available"] = bool(voice_emotions)
        result["transcript"]   = transcript
        result["proctoring"]   = {}

        logger.info("PIPELINE COMPLETE")
        logger.info(
            "State:%s Confidence:%s Score:%.2f",
            result.get("state"), result.get("confidence"), result.get("confidence_score", 0),
        )
        logger.info(
            "WPM:%s Fillers:%s Pauses:%s Duration:%ss",
            result.get("wpm"), result.get("filler_words"),
            result.get("pause_count"), result.get("duration"),
        )
        logger.info("Scores:%s Readiness:%s%%", result.get("scores"), result.get("readiness_score"))
        logger.info("=" * 60)
        return result
    finally:
        if audio_path and audio_path != video_path and os.path.isfile(audio_path):
            os.remove(audio_path)


def run_text_analysis(question: str, question_type: str, answer_text: str = "", video_path: str = "") -> dict:
    if not answer_text.strip():
        raise ValueError("A transcript is required when no recording is uploaded.")
    from .speech_metrics import compute_text_metrics
    metrics = compute_text_metrics(answer_text)
    payload = {
        "question": question, "question_type": question_type,
        "answer_text": answer_text,
        "face_emotions": {},
        "voice_emotions": {},
        "speech_metrics_available": False,
        **metrics,
    }
    result = engine.evaluate(payload)
    result["pause_count_available"] = False
    result["transcript"] = answer_text
    return result
