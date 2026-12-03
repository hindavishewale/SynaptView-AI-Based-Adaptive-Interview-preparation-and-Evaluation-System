import logging
from functools import lru_cache

logger = logging.getLogger("cognix.pipeline")


@lru_cache(maxsize=1)
def _load_emotion_model():
    import torch
    import numpy as np
    import cv2
    from transformers import AutoImageProcessor, AutoModelForImageClassification
    from PIL import Image

    extractor = AutoImageProcessor.from_pretrained("trpakov/vit-face-expression")
    model = AutoModelForImageClassification.from_pretrained("trpakov/vit-face-expression")
    model.eval()
    return torch, np, cv2, Image, extractor, model


def analyze_face_emotions(video_path: str) -> dict:
    try:
        torch, np, cv2, Image, extractor, model = _load_emotion_model()

        cap = cv2.VideoCapture(video_path)
        fps = cap.get(cv2.CAP_PROP_FPS) or 25
        sample_interval = max(1, int(fps * 2))
        all_probs = []
        frame_idx = 0

        while cap.isOpened():
            ret, frame = cap.read()
            if not ret:
                break
            if frame_idx % sample_interval == 0:
                rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                pil_img = Image.fromarray(rgb)
                inputs = extractor(images=pil_img, return_tensors="pt")
                with torch.no_grad():
                    logits = model(**inputs).logits
                probs = torch.softmax(logits, dim=-1).squeeze().numpy()
                all_probs.append(probs)
            frame_idx += 1

        cap.release()

        if not all_probs:
            return {}

        avg = np.mean(all_probs, axis=0)
        labels = [model.config.id2label[i].lower() for i in range(len(avg))]
        result = {label: round(float(avg[i]), 4) for i, label in enumerate(labels)}
        total = sum(result.values()) or 1
        return {k: round(v / total, 4) for k, v in result.items()}

    except Exception:
        logger.exception("Facial emotion model could not analyze the recording")
        return {}
