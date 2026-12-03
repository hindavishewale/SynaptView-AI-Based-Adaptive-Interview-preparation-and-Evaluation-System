"""Small local-only client for the Ollama generate API."""
from __future__ import annotations

import json
import logging
import os
from urllib.error import URLError
from urllib.parse import urlsplit
from urllib.request import Request, urlopen
from time import monotonic

logger = logging.getLogger("cognix.pipeline")
_unavailable_until = 0.0


def generate(prompt: str, *, temperature: float = 0.3, num_predict: int = 180) -> str | None:
    """Generate text locally; return None when Ollama is missing or misconfigured."""
    global _unavailable_until
    if monotonic() < _unavailable_until:
        return None

    base_url = os.environ.get("OLLAMA_BASE_URL", "http://127.0.0.1:11434").rstrip("/")
    try:
        parsed_url = urlsplit(base_url)
        if parsed_url.scheme != "http" or parsed_url.hostname not in {"localhost", "127.0.0.1", "::1"}:
            logger.warning("Ollama URL must point to a local HTTP server")
            return None

        payload = json.dumps({
            "model": os.environ.get("OLLAMA_MODEL", "qwen2.5:3b"),
            "prompt": prompt,
            "stream": False,
            "options": {"temperature": temperature, "num_predict": num_predict},
        }).encode("utf-8")
        request = Request(
            f"{base_url}/api/generate",
            data=payload,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        timeout = max(1.0, min(float(os.environ.get("OLLAMA_TIMEOUT_SECONDS", "20")), 60.0))
        with urlopen(request, timeout=timeout) as response:
            result = json.loads(response.read().decode("utf-8"))
        if not isinstance(result, dict):
            return None
        text = result.get("response", "").strip()
        _unavailable_until = 0.0
        return text or None
    except (URLError, OSError, ValueError, TypeError, AttributeError) as error:
        _unavailable_until = monotonic() + 30
        logger.warning("Local Ollama request failed: %s", type(error).__name__)
        return None