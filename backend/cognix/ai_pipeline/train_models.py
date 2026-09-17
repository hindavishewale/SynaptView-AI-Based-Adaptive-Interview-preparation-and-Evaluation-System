"""
Cognix ML Model Trainer
Trains and saves 3 custom models to backend/models/:
  1. confidence_model.pkl     — predicts confidence score (0–1)
  2. performance_model.pkl    — predicts Good / Average / Poor
  3. weak_area_model.pkl      — classifies Communication/Confidence/Content weak
"""
import os
import pickle
import numpy as np
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.pipeline import Pipeline
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, mean_absolute_error

MODELS_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "models")
os.makedirs(MODELS_DIR, exist_ok=True)

np.random.seed(42)
N = 2000  # synthetic samples


# ─── FEATURE GENERATION ────────────────────────────────────────────────────
def make_features(n):
    """
    Features per sample:
      0  wpm              (60–200)
      1  pause_count      (0–20)
      2  filler_words     (0–25)
      3  duration         (10–90)
      4  face_fear        (0–1)
      5  face_sad         (0–1)
      6  face_neutral     (0–1)
      7  face_happy       (0–1)
      8  voice_nervous    (0–1)
      9  voice_fearful    (0–1)
      10 voice_calm       (0–1)
      11 voice_confident  (0–1)
      12 structure_score  (0–4 components present)
      13 word_count       (0–300)
    """
    wpm           = np.random.uniform(60, 200, n)
    pause_count   = np.random.randint(0, 21, n).astype(float)
    filler_words  = np.random.randint(0, 26, n).astype(float)
    duration      = np.random.uniform(10, 90, n)
    face_fear     = np.random.uniform(0, 1, n)
    face_sad      = np.random.uniform(0, 1 - face_fear, n)
    face_neutral  = np.random.uniform(0, 1 - face_fear - face_sad, n)
    face_happy    = np.clip(1 - face_fear - face_sad - face_neutral, 0, 1)
    voice_nervous = np.random.uniform(0, 1, n)
    voice_fearful = np.random.uniform(0, 1 - voice_nervous, n)
    voice_calm    = np.random.uniform(0, 1 - voice_nervous - voice_fearful, n)
    voice_conf    = np.clip(1 - voice_nervous - voice_fearful - voice_calm, 0, 1)
    structure     = np.random.randint(0, 5, n).astype(float)
    word_count    = np.random.randint(10, 300, n).astype(float)

    X = np.column_stack([
        wpm, pause_count, filler_words, duration,
        face_fear, face_sad, face_neutral, face_happy,
        voice_nervous, voice_fearful, voice_calm, voice_conf,
        structure, word_count,
    ])
    return X, wpm, pause_count, filler_words, face_fear, face_sad, voice_nervous, voice_fearful, voice_calm, voice_conf, structure, word_count


X, wpm, pause_count, filler_words, face_fear, face_sad, \
    voice_nervous, voice_fearful, voice_calm, voice_conf, structure, word_count = make_features(N)


# ─── MODEL 1: CONFIDENCE SCORE (0–1) ───────────────────────────────────────
print("Training Model 1: Confidence Predictor...")

conf_score = (
    voice_conf * 0.30 +
    voice_calm * 0.15 -
    voice_nervous * 0.20 -
    voice_fearful * 0.10 -
    face_fear * 0.15 -
    face_sad * 0.05 +
    face_happy * 0.05 -
    (pause_count / 20) * 0.10 -
    (filler_words / 25) * 0.10 +
    np.clip((wpm - 60) / 140, 0, 1) * 0.05
)
conf_score = np.clip(conf_score + np.random.normal(0, 0.05, N), 0, 1)

X_train, X_test, y_train, y_test = train_test_split(X, conf_score, test_size=0.2)
conf_model = Pipeline([
    ("scaler", StandardScaler()),
    ("model", RandomForestRegressor(n_estimators=100, max_depth=8, random_state=42)),
])
conf_model.fit(X_train, y_train)
mae = mean_absolute_error(y_test, conf_model.predict(X_test))
print(f"  Confidence Model MAE: {mae:.4f}")

with open(os.path.join(MODELS_DIR, "confidence_model.pkl"), "wb") as f:
    pickle.dump(conf_model, f)
print("  Saved: confidence_model.pkl")


# ─── MODEL 2: PERFORMANCE PREDICTION (Good / Average / Poor) ───────────────
print("Training Model 2: Performance Predictor...")

perf_score = (
    conf_score * 0.35 +
    (structure / 4) * 0.25 +
    np.clip((word_count - 10) / 290, 0, 1) * 0.15 +
    np.clip((wpm - 60) / 140, 0, 1) * 0.10 -
    (filler_words / 25) * 0.10 -
    (pause_count / 20) * 0.05
)
perf_labels = np.where(perf_score > 0.65, "Good",
              np.where(perf_score > 0.35, "Average", "Poor"))

le_perf = LabelEncoder()
y_perf = le_perf.fit_transform(perf_labels)

X_train, X_test, y_train, y_test = train_test_split(X, y_perf, test_size=0.2, stratify=y_perf)
perf_model = Pipeline([
    ("scaler", StandardScaler()),
    ("model", RandomForestClassifier(n_estimators=150, max_depth=10, random_state=42)),
])
perf_model.fit(X_train, y_train)
acc = accuracy_score(y_test, perf_model.predict(X_test))
print(f"  Performance Model Accuracy: {acc:.4f}")

with open(os.path.join(MODELS_DIR, "performance_model.pkl"), "wb") as f:
    pickle.dump({"model": perf_model, "encoder": le_perf}, f)
print("  Saved: performance_model.pkl")


# ─── MODEL 3: WEAK AREA CLASSIFIER ─────────────────────────────────────────
print("Training Model 3: Weak Area Classifier...")

comm_score  = np.clip(1 - (filler_words / 25) * 0.5 - (pause_count / 20) * 0.3 - abs(wpm - 130) / 200, 0, 1)
conf_score2 = conf_score
content_score = np.clip((structure / 4) * 0.6 + np.clip((word_count - 10) / 290, 0, 1) * 0.4, 0, 1)

# Weakest area = lowest score
scores_matrix = np.column_stack([comm_score, conf_score2, content_score])
weak_idx = np.argmin(scores_matrix, axis=1)
weak_labels_map = {0: "Communication Weak", 1: "Confidence Weak", 2: "Content Weak"}
weak_labels = np.array([weak_idx])
weak_str = np.array([weak_labels_map[i] for i in weak_idx])

le_weak = LabelEncoder()
y_weak = le_weak.fit_transform(weak_str)

X_train, X_test, y_train, y_test = train_test_split(X, y_weak, test_size=0.2, stratify=y_weak)
weak_model = Pipeline([
    ("scaler", StandardScaler()),
    ("model", LogisticRegression(max_iter=500, C=1.0, random_state=42, multi_class="multinomial")),
])
weak_model.fit(X_train, y_train)
acc = accuracy_score(y_test, weak_model.predict(X_test))
print(f"  Weak Area Model Accuracy: {acc:.4f}")

with open(os.path.join(MODELS_DIR, "weak_area_model.pkl"), "wb") as f:
    pickle.dump({"model": weak_model, "encoder": le_weak}, f)
print("  Saved: weak_area_model.pkl")

print("\n✅ All 3 models trained and saved to backend/models/")
print(f"   Path: {os.path.abspath(MODELS_DIR)}")
