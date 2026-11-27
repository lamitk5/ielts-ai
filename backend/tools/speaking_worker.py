"""Persistent local HTTP worker keeping faster-whisper + Praat warm in memory on 127.0.0.1.

Eliminates per-request Python cold-start and model loading overhead while staying 100% offline.
Usage: python speaking_worker.py --port 18765 --model base.en
"""
import argparse
import json
import os
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

TOOLS_DIR = os.path.dirname(os.path.abspath(__file__))
if TOOLS_DIR not in sys.path:
    sys.path.insert(0, TOOLS_DIR)

import pronounce  # noqa: E402
import transcribe  # noqa: E402

_MODEL_CACHE = {}


def get_whisper(model_name: str):
    if model_name not in _MODEL_CACHE:
        from faster_whisper import WhisperModel

        _MODEL_CACHE[model_name] = WhisperModel(model_name, device="cpu", compute_type="int8", cpu_threads=8)
    return _MODEL_CACHE[model_name]


def run_transcribe(audio_path: str, model_name: str) -> dict:
    has_sound, fast_duration = transcribe.check_audio_energy(audio_path)
    if not has_sound:
        return {"text": "", "duration": fast_duration, "words": []}

    model = get_whisper(model_name)
    try:
        segments, info = model.transcribe(
            audio_path,
            language="en",
            word_timestamps=True,
            vad_filter=True,
            vad_parameters={"min_silence_duration_ms": 600},
            beam_size=2,
            condition_on_previous_text=False,
            no_speech_threshold=0.6,
            compression_ratio_threshold=2.2,
            log_prob_threshold=-1.0,
            initial_prompt="Um, uh, well, you know, I mean, er, so, like, hmm.",
        )
    except Exception:
        segments, info = model.transcribe(
            audio_path,
            language="en",
            word_timestamps=True,
            vad_filter=False,
            beam_size=2,
            condition_on_previous_text=False,
            no_speech_threshold=0.6,
            compression_ratio_threshold=2.2,
            log_prob_threshold=-1.0,
            initial_prompt="Um, uh, well, you know, I mean, er, so, like, hmm.",
        )

    words = []
    parts = []
    for segment in segments:
        parts.append(segment.text.strip())
        for word in segment.words or []:
            words.append({
                "w": word.word.strip(),
                "start": round(word.start, 3),
                "end": round(word.end, 3),
                "prob": round(word.probability, 3),
            })
    return {"text": " ".join(parts).strip(), "duration": round(info.duration, 3), "words": words}


class Handler(BaseHTTPRequestHandler):
    default_model = "base.en"

    def log_message(self, format, *args):  # noqa: A002
        return

    def _send(self, code: int, payload: dict):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):  # noqa: N802
        if self.path == "/health":
            self._send(200, {"status": "ok"})
            return
        self._send(404, {"error": "not found"})

    def do_POST(self):  # noqa: N802
        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length) if length > 0 else b"{}"
        try:
            req = json.loads(raw.decode("utf-8"))
        except Exception:
            self._send(400, {"error": "invalid json"})
            return

        audio_path = req.get("audio")
        if not audio_path:
            self._send(400, {"error": "missing audio path"})
            return

        if self.path == "/transcribe":
            try:
                model_name = req.get("model") or self.default_model
                self._send(200, run_transcribe(audio_path, model_name))
            except Exception as exc:
                self._send(500, {"error": str(exc)})
            return

        if self.path == "/pronounce":
            try:
                words = req.get("words") or []
                result, _code = pronounce.assess_audio_and_words(audio_path, words)
                self._send(200, result)
            except Exception as exc:
                self._send(500, {"status": "UNREADABLE", "note": str(exc)})
            return

        self._send(404, {"error": "not found"})


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=18765)
    parser.add_argument("--model", default="base.en")
    args = parser.parse_args()

    Handler.default_model = args.model
    # Preload Whisper into RAM before serving so even the very first HTTP call is fast.
    try:
        get_whisper(args.model)
    except Exception:
        pass

    server = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    server.serve_forever()
    return 0


if __name__ == "__main__":
    sys.exit(main())
