"""
Cognix ML Model Loader
Loads trained .pkl models from backend/models/ with lazy loading.
Falls back to rule-based logic if models are not yet trained.
"""
import os
import pickle
import numpy as np

MODELS_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "models")

_confidence_model  = None
_performance_model = None
_weak_area_model   = None
_models_loaded     = False


def _load_all():
    global _confidence_model, _performance_model, _weak_area_model, _models_loaded
    if _models_loaded:
        return

    try:
        with open(os.path.join(MODELS_DIR, "confidence_model.pkl"), "rb") as f:
            _confidence_model = pickle.load(f)
        with open(os.path.join(MODELS_DIR, "performance_model.pkl"), "rb") as f:
            _performance_model = pickle.load(f)
        with open(os.path.join(MODELS_DIR, "weak_area_model.pkl"), "rb") as f:
            _weak_area_model = pickle.load(f)
        _models_loaded = True
    except FileNotFoundError:
        _models_loaded = False


def _build_feature_vector(wpm, pause_count, filler_words, duration,
                           face, voice, structure_score, word_count):
    return np.array([[
        wpm, pause_count, filler_words, duration,
        face.get("fear", 0),
        face.get("sad", 0),
        face.get("neutral", 0),
        face.get("happy", 0),
        voice.get("nervous", 0),
        voice.get("fearful", 0),
        voice.get("calm", 0),
        voice.get("confident", 0),
        float(structure_score),
        float(word_count),
    ]])


def predict_confidence(wpm, pause_count, filler_words, duration,
                       face, voice, structure_score, word_count) -> float:
    """Returns confidence score 0.0–1.0"""
    _load_all()
    if _confidence_model:
        try:
            X = _build_feature_vector(wpm, pause_count, filler_words, duration,
                                      face, voice, structure_score, word_count)
            score = float(_confidence_model.predict(X)[0])
            return round(max(0.0, min(1.0, score)), 3)
        except Exception:
            pass
    # Rule-based fallback
    score = (
        voice.get("confident", 0) * 0.30 +
        voice.get("calm", 0) * 0.15 -
        voice.get("nervous", 0) * 0.20 -
        face.get("fear", 0) * 0.15 -
        (pause_count / 20) * 0.10 -
        (filler_words / 25) * 0.10
    )
    return round(max(0.0, min(1.0, score + 0.3)), 3)


def predict_performance(wpm, pause_count, filler_words, duration,
                        face, voice, structure_score, word_count) -> str:
    """Returns 'Good', 'Average', or 'Poor'"""
    _load_all()
    if _performance_model:
        try:
            X = _build_feature_vector(wpm, pause_count, filler_words, duration,
                                      face, voice, structure_score, word_count)
            model  = _performance_model["model"]
            encoder = _performance_model["encoder"]
            pred = model.predict(X)[0]
            return encoder.inverse_transform([pred])[0]
        except Exception:
            pass
    # Rule-based fallback
    conf = predict_confidence(wpm, pause_count, filler_words, duration,
                              face, voice, structure_score, word_count)
    if conf > 0.65:
        return "Good"
    elif conf > 0.35:
        return "Average"
    return "Poor"


def predict_weak_area(wpm, pause_count, filler_words, duration,
                      face, voice, structure_score, word_count) -> str:
    """Returns 'Communication Weak', 'Confidence Weak', or 'Content Weak'"""
    _load_all()
    if _weak_area_model:
        try:
            X = _build_feature_vector(wpm, pause_count, filler_words, duration,
                                      face, voice, structure_score, word_count)
            model   = _weak_area_model["model"]
            encoder = _weak_area_model["encoder"]
            pred = model.predict(X)[0]
            return encoder.inverse_transform([pred])[0]
        except Exception:
            pass
    # Rule-based fallback
    comm_score    = max(0, 1 - (filler_words / 25) * 0.5 - (pause_count / 20) * 0.3)
    conf_score    = predict_confidence(wpm, pause_count, filler_words, duration,
                                       face, voice, structure_score, word_count)
    content_score = min(1, (structure_score / 4) * 0.6 + min(word_count / 150, 1) * 0.4)
    scores = {"Communication Weak": comm_score,
              "Confidence Weak":    conf_score,
              "Content Weak":       content_score}
    return min(scores, key=scores.get)


def models_available() -> bool:
    _load_all()
    return _models_loaded
