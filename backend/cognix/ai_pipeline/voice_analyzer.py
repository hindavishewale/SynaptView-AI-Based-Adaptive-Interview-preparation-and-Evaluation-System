import logging
from functools import lru_cache

logger = logging.getLogger("cognix.pipeline")
SAMPLE_RATE = 16000


@lru_cache(maxsize=1)
def _load_emotion_model():
    from transformers import Wav2Vec2ForSequenceClassification, Wav2Vec2FeatureExtractor

    model_name = "ehcalabres/wav2vec2-lg-xlsr-en-speech-emotion-recognition"
    extractor = Wav2Vec2FeatureExtractor.from_pretrained(model_name)
    model = Wav2Vec2ForSequenceClassification.from_pretrained(model_name, low_cpu_mem_usage=False)
    model.eval()
    return extractor, model


def analyze_voice_emotions(audio_path: str) -> dict:
    try:
        import torch
        import numpy as np
        import librosa
        extractor, model = _load_emotion_model()

        waveform, sr = librosa.load(audio_path, sr=SAMPLE_RATE, mono=True)
        chunk_size = SAMPLE_RATE * 5
        chunks = [waveform[i:i + chunk_size] for i in range(0, len(waveform), chunk_size)]
        chunks = [c for c in chunks if len(c) >= SAMPLE_RATE]

        if not chunks:
            return {}

        all_probs = []
        for chunk in chunks:
            inputs = extractor(chunk, sampling_rate=SAMPLE_RATE, return_tensors="pt", padding=True)
            with torch.no_grad():
                logits = model(**inputs).logits
            probs = torch.softmax(logits, dim=-1).squeeze().numpy()
            all_probs.append(probs)

        avg = np.mean(all_probs, axis=0)
        labels = [model.config.id2label[i].lower() for i in range(len(avg))]
        raw = {label: round(float(avg[i]), 4) for i, label in enumerate(labels)}

        mapping = {
            "calm":     raw.get("calm", 0) + raw.get("neutral", 0),
            "nervous":  raw.get("fearful", 0) + raw.get("anxious", 0),
            "confident": raw.get("happy", 0) + raw.get("surprised", 0),
            "fearful":  raw.get("sad", 0) + raw.get("disgust", 0),
        }
        total = sum(mapping.values()) or 1
        return {k: round(v / total, 4) for k, v in mapping.items()}

    except Exception:
        logger.exception("Voice emotion model could not analyze the recording")
        return {}
