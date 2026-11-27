"""Local offline pronunciation & prosody analyzer for IELTS Speaking.

Combines:
1. Acoustic prosody via Praat (praat-parselmouth) — pure DSP (no AI):
   measures pitch range (semitones), intensity/stress contrast (dB), and voice clarity (HNR).
2. Word/phoneme analysis via CMU Pronouncing Dictionary (pronouncing) + IPA mapping:
   uses local wav2vec2 phoneme recognizer when torch+transformers are installed (CUDA/CPU),
   otherwise uses per-word acoustic confidence from the local Whisper transcript.

Decodes any browser audio format (webm/ogg/mp4/wav/mp3) via PyAV (no ffmpeg CLI required).

Usage: python pronounce.py <audio-file> [--transcript-file <json-path>]
"""
import argparse
import json
import math
import os
import re
import sys

import numpy as np


ARPABET_TO_IPA = {
    "AA": "ɑː", "AE": "æ", "AH": "ʌ", "AO": "ɔː", "AW": "aʊ", "AY": "aɪ",
    "B": "b", "CH": "tʃ", "D": "d", "DH": "ð", "EH": "ɛ", "ER": "ɜːr",
    "EY": "eɪ", "F": "f", "G": "ɡ", "HH": "h", "IH": "ɪ", "IY": "iː",
    "JH": "dʒ", "K": "k", "L": "l", "M": "m", "N": "n", "NG": "ŋ",
    "OW": "oʊ", "OY": "ɔɪ", "P": "p", "R": "r", "S": "s", "SH": "ʃ",
    "T": "t", "TH": "θ", "UH": "ʊ", "UW": "uː", "V": "v", "W": "w",
    "Y": "j", "Z": "z", "ZH": "ʒ",
}

ENDING_CONSONANTS = {"S", "Z", "T", "D", "K", "G", "P", "B", "F", "V", "TH", "DH", "SH", "CH", "JH"}
FILLERS = {"um", "uh", "er", "erm", "uhm", "ah", "hmm", "mm", "umm", "uhh"}


def decode_audio_16k_mono(path: str) -> tuple[np.ndarray, int]:
    """Decode any container (webm/opus/ogg/mp4/wav/mp3) to 16kHz mono float32 via PyAV."""
    import av

    container = av.open(path)
    stream = next((s for s in container.streams if s.type == "audio"), None)
    if stream is None:
        container.close()
        raise RuntimeError("No audio stream found")

    resampler = av.audio.resampler.AudioResampler(format="fltp", layout="mono", rate=16000)
    chunks = []
    for frame in container.decode(stream):
        for resampled in resampler.resample(frame):
            arr = resampled.to_ndarray()
            if arr.ndim == 2:
                arr = arr[0]
            chunks.append(arr.astype(np.float32, copy=False))
    for resampled in resampler.resample(None):
        arr = resampled.to_ndarray()
        if arr.ndim == 2:
            arr = arr[0]
        chunks.append(arr.astype(np.float32, copy=False))
    container.close()
    if not chunks:
        return np.zeros(0, dtype=np.float32), 16000
    samples = np.concatenate(chunks)
    return samples, 16000


def analyze_prosody_praat(samples: np.ndarray, sample_rate: int) -> dict:
    """Measure pitch range, stress/intensity contrast, and voicing clarity with Praat DSP."""
    import parselmouth

    if samples.size < sample_rate * 0.25:
        return {"hasSpeech": False}

    sound = parselmouth.Sound(samples.astype(np.float64), sampling_frequency=float(sample_rate))
    pitch = sound.to_pitch(time_step=0.01, pitch_floor=75.0, pitch_ceiling=500.0)
    f0 = pitch.selected_array["frequency"]
    voiced = f0[f0 > 0]
    total_frames = max(1, f0.size)
    voiced_ratio = float(voiced.size) / float(total_frames)

    if voiced.size < 8:
        return {"hasSpeech": False}

    # Convert Hz to semitones relative to 100 Hz so male/female pitch ranges are directly comparable.
    semitones = 12.0 * np.log2(voiced / 100.0)
    p10, p90 = np.percentile(semitones, [10, 90])
    pitch_range_st = float(max(0.0, p90 - p10))
    pitch_std_st = float(np.std(semitones))

    intensity = sound.to_intensity(time_step=0.01)
    ivals = intensity.values[0]
    ivals = ivals[np.isfinite(ivals) & (ivals > 10.0)]
    if ivals.size >= 8:
        i10, i90 = np.percentile(ivals, [10, 90])
        intensity_range_db = float(max(0.0, i90 - i10))
    else:
        intensity_range_db = 0.0

    harmonicity = sound.to_harmonicity(time_step=0.01)
    hvals = harmonicity.values[0]
    hvals = hvals[np.isfinite(hvals) & (hvals > -50.0)]
    hnr_db = float(np.mean(hvals)) if hvals.size > 0 else 0.0

    # Score prosody 0-100 from natural English benchmarks:
    # - Pitch range 6..13 semitones is natural; <4 is monotone; 4..5.5 is narrow; >18 is erratic.
    if pitch_range_st < 3.0:
        pitch_score = 35.0 + (pitch_range_st / 3.0) * 13.0
    elif pitch_range_st < 5.5:
        pitch_score = 48.0 + ((pitch_range_st - 3.0) / 2.5) * 14.0
    elif pitch_range_st <= 13.0:
        pitch_score = 62.0 + ((pitch_range_st - 5.5) / 7.5) * 33.0
    else:
        pitch_score = max(65.0, 95.0 - (pitch_range_st - 13.0) * 2.5)

    # - Intensity range 8..22 dB indicates clear sentence stress contrast.
    if intensity_range_db < 6.0:
        stress_score = 45.0 + (intensity_range_db / 6.0) * 15.0
    elif intensity_range_db <= 24.0:
        stress_score = 60.0 + ((intensity_range_db - 6.0) / 18.0) * 35.0
    else:
        stress_score = 90.0

    # - Voicing clarity (HNR 6..16 dB is typical clear microphone speech).
    clarity_score = max(45.0, min(95.0, 50.0 + hnr_db * 3.0))

    prosody_score = round(0.45 * pitch_score + 0.35 * stress_score + 0.20 * clarity_score, 1)
    monotone = pitch_range_st < 4.5

    return {
        "hasSpeech": True,
        "prosodyScore": prosody_score,
        "pitchRangeSemitones": round(pitch_range_st, 2),
        "pitchStdSemitones": round(pitch_std_st, 2),
        "intensityRangeDb": round(intensity_range_db, 1),
        "voicedRatio": round(voiced_ratio, 3),
        "hnrDb": round(hnr_db, 1),
        "monotone": monotone,
        "_pitch_obj": pitch,
        "_median_hz": float(np.median(voiced)),
    }


def analyze_word_pitches(pitch_obj, median_hz: float, words: list[dict]) -> list[dict]:
    """Compute per-word pitch relative to speaker's own median F0 (semitones, gender-neutral)."""
    if pitch_obj is None or not median_hz or median_hz <= 0 or not words:
        return []
    out = []
    for entry in words[:250]:
        raw = str(entry.get("w", "")).strip()
        if not raw:
            continue
        start = float(entry.get("start", 0.0))
        end = float(entry.get("end", start))
        if end <= start:
            continue
        ts = np.linspace(start, end, max(3, int((end - start) / 0.015)))
        vals = []
        for t in ts:
            hz = pitch_obj.get_value_at_time(float(t))
            if hz is not None and not math.isnan(hz) and hz > 0:
                vals.append(float(hz))
        if not vals:
            continue
        mean_hz = float(np.mean(vals))
        rel_st = float(12.0 * np.log2(mean_hz / median_hz))
        level = "HIGH" if rel_st >= 2.0 else ("LOW" if rel_st <= -2.0 else "NORMAL")
        out.append({
            "word": raw,
            "pitchHz": round(mean_hz, 1),
            "relativeSemitones": round(rel_st, 2),
            "stressLevel": level,
        })
    return out


def arpabet_to_ipa(phones: list[str]) -> str:
    out = []
    for phone in phones:
        stress = ""
        if phone[-1:] in {"1", "2", "0"}:
            if phone[-1] == "1":
                stress = "ˈ"
            elif phone[-1] == "2":
                stress = "ˌ"
            base = phone[:-1]
        else:
            base = phone
        out.append(stress + ARPABET_TO_IPA.get(base, base.lower()))
    return "/" + "".join(out) + "/"


def lookup_phones(word: str) -> tuple[list[str], str | None]:
    import pronouncing

    clean = re.sub(r"[^a-z']", "", word.lower())
    if not clean:
        return [], None
    options = pronouncing.phones_for_word(clean)
    if not options:
        return [], None
    phones = options[0].split()
    return phones, arpabet_to_ipa(phones)


def levenshtein_ratio(a: list[str], b: list[str]) -> float:
    if not a and not b:
        return 1.0
    if not a or not b:
        return 0.0
    m, n = len(a), len(b)
    dp = list(range(n + 1))
    for i in range(1, m + 1):
        prev = dp[0]
        dp[0] = i
        for j in range(1, n + 1):
            temp = dp[j]
            cost = 0 if a[i - 1] == b[j - 1] else 1
            dp[j] = min(dp[j] + 1, dp[j - 1] + 1, prev + cost)
            prev = temp
    return max(0.0, 1.0 - dp[n] / float(max(m, n)))


def try_wav2vec2_phonemes(samples: np.ndarray, sample_rate: int, words: list[dict]) -> tuple[str, list[dict], float | None]:
    """Optional local wav2vec2 phoneme recognizer (strictly opt-in via SPEAKING_WAV2VEC2_ENABLED=true)."""
    if os.environ.get("SPEAKING_WAV2VEC2_ENABLED", "false").lower() != "true":
        return "", [], None
    try:
        import torch
        from transformers import AutoProcessor, AutoModelForCTC
    except ImportError:
        return "", [], None

    model_id = os.environ.get("SPEAKING_PHONEME_MODEL", "vitouphy/wav2vec2-xls-r-300m-timit-phoneme")
    device = "cuda" if torch.cuda.is_available() else "cpu"
    processor = AutoProcessor.from_pretrained(model_id)
    model = AutoModelForCTC.from_pretrained(model_id).to(device)
    model.eval()

    word_scores = []
    issues = []
    for entry in words:
        raw = str(entry.get("w", "")).strip()
        clean = re.sub(r"[^a-z']", "", raw.lower())
        if len(clean) < 2 or clean in FILLERS:
            continue
        phones, expected_ipa = lookup_phones(clean)
        if not phones:
            continue
        start_idx = max(0, int(float(entry.get("start", 0.0)) * sample_rate) - int(0.05 * sample_rate))
        end_idx = min(samples.size, int(float(entry.get("end", 0.0)) * sample_rate) + int(0.05 * sample_rate))
        if end_idx - start_idx < int(0.08 * sample_rate):
            continue
        segment = samples[start_idx:end_idx]
        inputs = processor(segment, sampling_rate=sample_rate, return_tensors="pt", padding=True)
        with torch.no_grad():
            logits = model(inputs.input_values.to(device)).logits
        pred_ids = torch.argmax(logits, dim=-1)
        heard_str = processor.batch_decode(pred_ids)[0].upper()
        heard_phones = [re.sub(r"[^A-Z]", "", p) for p in heard_str.split() if re.sub(r"[^A-Z]", "", p)]
        expected_base = [re.sub(r"[0-9]", "", p) for p in phones]
        sim = levenshtein_ratio(expected_base, heard_phones)
        word_scores.append(sim)
        if sim < 0.65 and len(issues) < 8:
            heard_ipa = arpabet_to_ipa(heard_phones) if heard_phones else None
            ending = expected_base[-1]
            ending_hint = ""
            if ending in ENDING_CONSONANTS and (not heard_phones or heard_phones[-1] != ending):
                ending_hint = f" Kiểm tra âm cuối /{ARPABET_TO_IPA.get(ending, ending.lower())}/."
            issues.append({
                "word": raw,
                "expectedIpa": expected_ipa,
                "heardIpa": heard_ipa,
                "confidence": round(sim, 2),
                "issue": f"Phát âm lệch so với chuẩn {expected_ipa}.{ending_hint}",
            })
    accuracy = round(float(np.mean(word_scores)) * 100.0, 1) if word_scores else None
    return f"wav2vec2-phoneme ({device})", issues, accuracy


def analyze_words_acoustic(words: list[dict]) -> tuple[list[dict], float | None]:
    """Fallback word clarity + CMUdict IPA check using Whisper per-word acoustic confidence."""
    probs = []
    issues = []
    seen = set()
    for entry in words:
        raw = str(entry.get("w", "")).strip()
        clean = re.sub(r"[^a-z']", "", raw.lower())
        prob = entry.get("prob")
        if prob is None or not clean or clean in FILLERS:
            continue
        prob_val = float(prob)
        probs.append(prob_val)
        if prob_val < 0.65 and len(clean) >= 2 and clean not in seen and len(issues) < 8:
            seen.add(clean)
            phones, expected_ipa = lookup_phones(clean)
            ending_hint = ""
            if phones:
                last_base = re.sub(r"[0-9]", "", phones[-1])
                if last_base in ENDING_CONSONANTS:
                    ending_hint = f" Chú ý bật rõ âm cuối /{ARPABET_TO_IPA.get(last_base, last_base.lower())}/."
            ipa_part = f" ({expected_ipa})" if expected_ipa else ""
            issues.append({
                "word": raw,
                "expectedIpa": expected_ipa,
                "heardIpa": None,
                "confidence": round(prob_val, 2),
                "issue": f"Từ \"{raw}\"{ipa_part} nghe chưa rõ (độ tin cậy {round(prob_val * 100)}%).{ending_hint}",
            })
    if not probs:
        return [], None
    accuracy = round(float(np.mean(probs)) * 100.0, 1)
    return issues, accuracy


def score_to_band(score_100: float) -> float:
    """Map a 0..100 measured acoustic/phoneme score to a conservative 4.0..8.5 IELTS estimate."""
    band = 4.0 + max(0.0, min(100.0, score_100) - 42.0) / 58.0 * 4.5
    return max(4.0, min(8.5, round(band * 2.0) / 2.0))


def assess_audio_and_words(audio_path: str, words: list[dict]) -> tuple[dict, int]:
    """Core pronunciation & prosody pipeline usable both via CLI and persistent HTTP worker."""
    try:
        samples, sr = decode_audio_16k_mono(audio_path)
    except Exception as exc:
        return {"status": "UNREADABLE", "note": f"Không giải mã được file audio: {exc}"}, 1

    try:
        prosody = analyze_prosody_praat(samples, sr)
    except ImportError:
        return {"status": "TOOL_NOT_INSTALLED", "note": "Chưa cài praat-parselmouth."}, 3

    if not prosody.get("hasSpeech"):
        return {
            "status": "NO_SPEECH",
            "provider": "local-praat-phoneme",
            "note": "Không phát hiện tín hiệu giọng nói rõ trong file ghi âm.",
        }, 0

    phoneme_engine, issues, accuracy = try_wav2vec2_phonemes(samples, sr, words)
    if not phoneme_engine:
        phoneme_engine = "praat-dsp + cmudict-acoustic"
        issues, accuracy = analyze_words_acoustic(words)

    word_pitches = analyze_word_pitches(prosody.get("_pitch_obj"), prosody.get("_median_hz", 0.0), words)

    prosody_score = prosody["prosodyScore"]
    if phoneme_engine.startswith("praat-dsp"):
        # Without true phoneme alignment, weight prosody higher and keep conservative fallback caps
        # so high Whisper recognition probability cannot inflate flat/TTS speech to 7.5-8.5.
        combined = (0.40 * accuracy + 0.60 * prosody_score) if accuracy is not None else prosody_score
        band = min(score_to_band(combined), 7.0)
        if prosody["pitchRangeSemitones"] < 5.8:
            band = min(band, 6.5)
        if prosody["monotone"]:
            band = min(band, 6.0)
    else:
        combined = (0.55 * accuracy + 0.45 * prosody_score) if accuracy is not None else prosody_score
        band = score_to_band(combined)

    notes = []
    if prosody["monotone"]:
        notes.append(
            f"Ngữ điệu hơi đều (biên độ cao độ {prosody['pitchRangeSemitones']} bán cung). Hãy nhấn cao hơn ở từ khóa chính và hạ giọng cuối câu trần thuật."
        )
    elif prosody["pitchRangeSemitones"] < 5.5:
        notes.append(
            f"Biên độ cao độ còn hơi hẹp ({prosody['pitchRangeSemitones']} bán cung; tự nhiên thường từ 6–13 bán cung)."
        )
    else:
        notes.append(
            f"Biên độ cao độ {prosody['pitchRangeSemitones']} bán cung và độ tương phản trọng âm {prosody['intensityRangeDb']} dB."
        )
    if issues:
        notes.append(f"Phát hiện {len(issues)} từ cần kiểm tra lại phát âm / âm cuối.")
    elif accuracy is not None:
        notes.append("Các từ đã nói có độ rõ âm thanh ổn định.")

    return {
        "status": "READY",
        "provider": "local-praat-phoneme",
        "phonemeEngine": phoneme_engine,
        "prosodyScore": prosody_score,
        "accuracyScore": accuracy,
        "pronunciationBandEstimate": band,
        "pitchRangeSemitones": prosody["pitchRangeSemitones"],
        "intensityRangeDb": prosody["intensityRangeDb"],
        "hnrDb": prosody["hnrDb"],
        "monotone": prosody["monotone"],
        "wordIssues": issues,
        "wordPitches": word_pitches,
        "notes": notes,
        "note": "Điểm ngữ âm ước lượng từ tín hiệu âm thanh cục bộ (Praat DSP + phiên âm CMUdict). Không phải điểm giám khảo IELTS.",
    }, 0


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("audio")
    parser.add_argument("--transcript-file", default=None)
    args = parser.parse_args()

    words = []
    if args.transcript_file and os.path.isfile(args.transcript_file):
        with open(args.transcript_file, "r", encoding="utf-8") as handle:
            payload = json.load(handle)
            words = payload.get("words") or []

    result, exit_code = assess_audio_and_words(args.audio, words)
    print(json.dumps(result, ensure_ascii=False))
    return exit_code


if __name__ == "__main__":
    sys.exit(main())
