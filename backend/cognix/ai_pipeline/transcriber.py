from functools import lru_cache


@lru_cache(maxsize=1)
def _load_model():
    import whisper
    return whisper.load_model("base")


def transcribe(audio_path: str) -> str:
    result = _load_model().transcribe(audio_path, language="en", fp16=False)
    return result.get("text", "").strip()
