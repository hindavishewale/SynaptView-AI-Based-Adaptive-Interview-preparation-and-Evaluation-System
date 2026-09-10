"""
Proctoring Module — Background Person, Phone & Suspicious Object Detection
Uses OpenCV Haar (faces) + YOLOv8n (persons, phones, laptops, etc.)
"""
import logging
import os
import cv2
import numpy as np

logger = logging.getLogger("cognix.pipeline")

_SUSPICIOUS_CLASSES = {
    67: "cell phone",
    63: "laptop",
    64: "mouse",
    65: "remote",
    73: "book",
}
_PERSON_CLASS = 0

_yolo = None

def _get_yolo():
    global _yolo
    if _yolo is None:
        from ultralytics import YOLO
        model_path = os.path.join(os.path.dirname(__file__), "..", "..", "models", "yolov8n.pt")
        _yolo = YOLO(os.path.abspath(model_path))
    return _yolo


def analyze_proctoring(video_path: str) -> dict:
    try:
        cap = cv2.VideoCapture(video_path)
        if not cap.isOpened():
            return _empty_result("Could not open video for proctoring analysis.")

        fps             = cap.get(cv2.CAP_PROP_FPS) or 25
        sample_interval = max(1, int(fps * 2))

        face_cascade = cv2.CascadeClassifier(
            cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
        )
        yolo = _get_yolo()

        frame_idx         = 0
        sampled           = 0
        frames_no_face    = 0
        frames_multi_face = 0
        frames_person_bg  = 0
        frames_look_away  = 0
        suspicious_counts = {}  # object_name -> frame count
        frame_events      = []

        while cap.isOpened():
            ret, frame = cap.read()
            if not ret:
                break

            if frame_idx % sample_interval == 0:
                sampled += 1
                h, w = frame.shape[:2]
                gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)

                # ── 1. Face detection (Haar) ───────────────────────────────
                faces = face_cascade.detectMultiScale(
                    gray, scaleFactor=1.1, minNeighbors=5, minSize=(60, 60)
                )
                face_count = len(faces)

                # ── 2. YOLO: persons + suspicious objects ──────────────────
                yolo_results = yolo(frame, verbose=False, conf=0.35)[0]
                yolo_person_count = 0
                frame_objects = set()
                for box in yolo_results.boxes:
                    cls_id = int(box.cls[0])
                    if cls_id == _PERSON_CLASS:
                        yolo_person_count += 1
                    elif cls_id in _SUSPICIOUS_CLASSES:
                        frame_objects.add(_SUSPICIOUS_CLASSES[cls_id])
                for obj in frame_objects:
                    suspicious_counts[obj] = suspicious_counts.get(obj, 0) + 1

                # ── 3. Look-away detection ─────────────────────────────────
                looking_away = False
                if face_count == 1:
                    fx, fy, fw, fh = faces[0]
                    if abs((fx + fw / 2) - w / 2) > w * 0.35 or abs((fy + fh / 2) - h / 2) > h * 0.35:
                        looking_away = True

                # ── 4. Accumulate counts ───────────────────────────────────
                events = []
                if face_count == 0:
                    frames_no_face += 1
                    events.append("no_face")
                if face_count > 1:
                    frames_multi_face += 1
                    events.append(f"multiple_faces:{face_count}")
                if yolo_person_count > 1:
                    frames_person_bg += 1
                    events.append(f"background_person:{yolo_person_count}")
                if frame_objects:
                    events.append(f"suspicious_object:{','.join(frame_objects)}")
                if looking_away:
                    frames_look_away += 1
                    events.append("looking_away")

                if events:
                    frame_events.append({"time_sec": round(frame_idx / fps, 1), "events": events})

            frame_idx += 1

        cap.release()

        if sampled == 0:
            return _empty_result("No frames could be sampled from the video.")

        # ── Build violation summary ────────────────────────────────────────
        violations = []
        severity   = "none"

        no_face_pct    = frames_no_face    / sampled
        multi_face_pct = frames_multi_face / sampled
        person_bg_pct  = frames_person_bg  / sampled
        look_away_pct  = frames_look_away  / sampled

        if person_bg_pct >= 0.20:
            violations.append({"type": "background_person",
                "message": f"Another person detected in background in {round(person_bg_pct*100)}% of frames.",
                "severity": "high"})
        elif person_bg_pct >= 0.10:
            violations.append({"type": "background_person",
                "message": f"Possible person detected in background in {round(person_bg_pct*100)}% of frames.",
                "severity": "medium"})

        if multi_face_pct >= 0.15:
            violations.append({"type": "multiple_faces",
                "message": f"Multiple faces visible in {round(multi_face_pct*100)}% of frames — possible assistance.",
                "severity": "high"})
        elif multi_face_pct >= 0.05:
            violations.append({"type": "multiple_faces",
                "message": f"More than one face detected in {round(multi_face_pct*100)}% of frames.",
                "severity": "medium"})

        if no_face_pct >= 0.30:
            violations.append({"type": "candidate_absent",
                "message": f"Candidate not visible in {round(no_face_pct*100)}% of frames.",
                "severity": "high"})
        elif no_face_pct >= 0.15:
            violations.append({"type": "candidate_absent",
                "message": f"Candidate frequently absent from frame ({round(no_face_pct*100)}% of frames).",
                "severity": "medium"})

        if look_away_pct >= 0.35:
            violations.append({"type": "looking_away",
                "message": f"Candidate looking away from camera in {round(look_away_pct*100)}% of frames.",
                "severity": "medium"})
        elif look_away_pct >= 0.20:
            violations.append({"type": "looking_away",
                "message": f"Candidate occasionally looking away ({round(look_away_pct*100)}% of frames).",
                "severity": "low"})

        # Suspicious objects seen in ≥10% of sampled frames
        for obj, count in suspicious_counts.items():
            pct = count / sampled
            if pct >= 0.10:
                violations.append({"type": "suspicious_object",
                    "message": f"{obj.title()} detected in {round(pct*100)}% of frames.",
                    "severity": "high"})

        if any(v["severity"] == "high"   for v in violations): severity = "high"
        elif any(v["severity"] == "medium" for v in violations): severity = "medium"
        elif any(v["severity"] == "low"    for v in violations): severity = "low"

        result = {
            "proctoring_available": True,
            "violations":  violations,
            "severity":    severity,
            "clean":       len(violations) == 0,
            "stats": {
                "frames_sampled":        sampled,
                "no_face_pct":           round(no_face_pct * 100, 1),
                "multiple_faces_pct":    round(multi_face_pct * 100, 1),
                "background_person_pct": round(person_bg_pct * 100, 1),
                "looking_away_pct":      round(look_away_pct * 100, 1),
                "suspicious_objects":    {k: round(v/sampled*100, 1) for k, v in suspicious_counts.items()},
            },
            "frame_events": frame_events[:20],
        }
        logger.info(
            "Proctoring: violations=%d severity=%s bg_person=%.0f%% objects=%s",
            len(violations), severity, person_bg_pct * 100, list(suspicious_counts.keys()),
        )
        return result

    except Exception:
        logger.exception("Proctoring analysis failed")
        return _empty_result("Proctoring analysis encountered an error.")


def _empty_result(reason: str = "") -> dict:
    return {
        "proctoring_available": False,
        "violations":           [],
        "severity":             "none",
        "clean":                True,
        "stats":                {},
        "frame_events":         [],
        "reason":               reason,
    }
