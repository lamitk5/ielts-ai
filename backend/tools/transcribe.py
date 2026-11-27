"""Local speech-to-text for the Speaking room. Runs fully offline after the one-time model download.

Includes a fast PyAV RMS silence pre-check so silent/blank recordings return in <0.3s without
spinning up Whisper decoding, and uses VAD filtering to skip dead air on real speech.

Setup (once):  pip install faster-whisper
Usage:         python transcribe.py <audio-file> [model-name]
Output:        one JSON object on stdout: {"text", "duration", "words": [{"w","start","end","prob"}]}
"""
import json
import sys


def check_audio_energy(path: str) -> tuple[bool, float]:
    """Return (has_sound, duration_seconds) via fast PyAV decode before loading Whisper."""
    try:
        import av
        import numpy as np
    except ImportError:
        return True, 0.0

    try:
        container = av.open(path)
        stream = next((s for s in container.streams if s.type == "audio"), None)
        if stream is None:
            container.close()
            return False, 0.0
        resampler = av.audio.resampler.AudioResampler(format="fltp", layout="mono", rate=16000)
        sq_sum = 0.0
        total_samples = 0
        for frame in container.decode(stream):
            for resampled in resampler.resample(frame):
                arr = resampled.to_ndarray()
                if arr.ndim == 2:
                    arr = arr[0]
                arr = arr.astype(np.float32, copy=False)
                sq_sum += float(np.dot(arr, arr))
                total_samples += arr.size
        container.close()
        duration = total_samples / 16000.0
        if total_samples < 1600:
            return False, round(duration, 3)
        rms = (sq_sum / total_samples) ** 0.5
        return rms >= 0.002, round(duration, 3)
    except Exception:
        return True, 0.0


def main() -> int:
    if len(sys.argv) < 2:
        print(json.dumps({"error": "missing audio path"}))
        return 2
    audio = sys.argv[1]
    model_name = sys.argv[2] if len(sys.argv) > 2 else "base.en"

    has_sound, fast_duration = check_audio_energy(audio)
    if not has_sound:
        print(json.dumps({"text": "", "duration": fast_duration, "words": []}))
        return 0

    try:
        from faster_whisper import WhisperModel
    except ImportError:
        print(json.dumps({"error": "faster-whisper is not installed"}))
        return 3

    model = WhisperModel(model_name, device="cpu", compute_type="int8", cpu_threads=8)
    # The prompt nudges the model to keep fillers (um, uh) instead of silently dropping them,
    # because fillers are evidence for the fluency estimate.
    try:
        segments, info = model.transcribe(
            audio,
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
            audio,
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
    print(json.dumps({"text": " ".join(parts).strip(), "duration": round(info.duration, 3), "words": words}))
    return 0


if __name__ == "__main__":
    sys.exit(main())
