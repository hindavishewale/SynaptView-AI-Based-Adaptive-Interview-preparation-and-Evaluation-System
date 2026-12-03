import re

FILLER_WORDS = {
    "um", "uh", "like", "you know", "i mean", "basically", "literally",
    "actually", "so", "right", "okay", "well", "kind of", "sort of",
    "i guess", "i think", "you see", "anyway",
}


def compute_metrics(audio_path: str, transcript: str, duration: float = None) -> dict:
    # Step 1: Get duration
    if not duration or duration <= 0:
        try:
            import librosa
            y, sr = librosa.load(audio_path, sr=None, mono=True)
            duration = librosa.get_duration(y=y, sr=sr)
        except Exception:
            duration = None

    duration = round(float(duration), 1) if duration and duration > 0 else 0.0

    # Step 3: Word count and WPM
    word_count = len(transcript.split()) if transcript else 0
    wpm = round((word_count / duration) * 60, 1) if (word_count > 0 and duration > 0) else 0

    # Step 4: Pause count
    pause_count = _count_pauses(audio_path)

    # Step 5: Filler words
    filler_count = _count_fillers(transcript)

    return {
        "wpm":          wpm,
        "pause_count": pause_count if pause_count is not None else 0,
        "pause_count_available": pause_count is not None,
        "filler_words": filler_count,
        "duration":     duration,
        "word_count":   word_count,
    }


def compute_text_metrics(transcript: str) -> dict:
    """Return transcript-derived metrics without implying that audio was measured."""
    return {
        "wpm": 0,
        "pause_count": 0,
        "pause_count_available": False,
        "filler_words": _count_fillers(transcript),
        "duration": 0,
        "word_count": len(transcript.split()) if transcript else 0,
    }


def _count_pauses(audio_path: str, min_silence_duration: float = 0.5) -> int | None:
    try:
        import librosa
        y, sr = librosa.load(audio_path, sr=16000, mono=True)
        intervals = librosa.effects.split(y, top_db=30, frame_length=512, hop_length=128)
        pauses = 0
        for i in range(1, len(intervals)):
            gap = (intervals[i][0] - intervals[i - 1][1]) / sr
            if gap >= min_silence_duration:
                pauses += 1
        return pauses
    except Exception:
        return None


def _count_fillers(transcript: str) -> int:
    if not transcript:
        return 0
    text = transcript.lower()
    count = 0
    for filler in FILLER_WORDS:
        pattern = r"\b" + re.escape(filler) + r"\b"
        count += len(re.findall(pattern, text))
    return count
