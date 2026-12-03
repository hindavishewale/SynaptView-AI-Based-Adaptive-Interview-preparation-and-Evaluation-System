import os
import warnings
import logging

# Suppress noisy startup warnings from TF/transformers
os.environ.setdefault("TF_ENABLE_ONEDNN_OPTS", "0")
os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "3")
warnings.filterwarnings("ignore", message=".*use_fast.*")
warnings.filterwarnings("ignore", message=".*gradient_checkpointing.*")
warnings.filterwarnings("ignore", message=".*Some weights.*")
logging.getLogger("transformers").setLevel(logging.ERROR)
logging.getLogger("absl").setLevel(logging.ERROR)

from django.apps import AppConfig


class CognixConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "cognix"

    def ready(self):
        import threading
        def _preload():
            try:
                from cognix.ai_pipeline.transcriber import _load_model
                _load_model()
            except Exception:
                pass
            try:
                from cognix.ai_pipeline.face_analyzer import _load_emotion_model
                _load_emotion_model()
            except Exception:
                pass
            try:
                from cognix.ai_pipeline.voice_analyzer import _load_emotion_model as _load_voice
                _load_voice()
            except Exception:
                pass
        threading.Thread(target=_preload, daemon=True).start()
