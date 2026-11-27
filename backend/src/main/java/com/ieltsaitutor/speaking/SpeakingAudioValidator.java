package com.ieltsaitutor.speaking;

import java.util.Locale;
import java.util.Set;

import org.springframework.stereotype.Component;

@Component
public class SpeakingAudioValidator {

    public static final long MAX_AUDIO_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB

    public static final Set<String> ALLOWED_MIME_TYPES = Set.of(
            "audio/webm",
            "audio/ogg",
            "audio/mp4",
            "audio/wav",
            "audio/x-wav",
            "audio/mpeg",
            "audio/mp3",
            "video/webm" // Some browsers record audio into webm container labeled video/webm
    );

    public void validate(String mimeType, String filename, long sizeBytes, byte[] sample) {
        if (sizeBytes <= 0) {
            throw new IllegalArgumentException("Audio file is empty");
        }
        if (sizeBytes > MAX_AUDIO_SIZE_BYTES) {
            throw new IllegalArgumentException("Audio file exceeds 25MB maximum limit");
        }
        if (mimeType == null || mimeType.isBlank()) {
            throw new IllegalArgumentException("Audio MIME type is required");
        }
        String normalizedMime = mimeType.trim().toLowerCase(Locale.ROOT);
        if (!ALLOWED_MIME_TYPES.contains(normalizedMime)) {
            throw new IllegalArgumentException("Unsupported audio format: " + mimeType);
        }
    }

    /** Verifies real container magic bytes so spoofed text/HTML files with audio MIME headers are rejected. */
    public void validateAudioHeader(byte[] bytes) {
        if (bytes == null || bytes.length < 4) {
            throw new IllegalArgumentException("Audio file is truncated or invalid");
        }
        boolean wav = bytes.length >= 12
                && bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                && bytes[8] == 'W' && bytes[9] == 'A' && bytes[10] == 'V' && bytes[11] == 'E';
        boolean ogg = bytes[0] == 'O' && bytes[1] == 'g' && bytes[2] == 'g' && bytes[3] == 'S';
        boolean webm = (bytes[0] & 0xFF) == 0x1A && (bytes[1] & 0xFF) == 0x45
                && (bytes[2] & 0xFF) == 0xDF && (bytes[3] & 0xFF) == 0xA3;
        boolean mp4 = bytes.length >= 8 && bytes[4] == 'f' && bytes[5] == 't' && bytes[6] == 'y' && bytes[7] == 'p';
        boolean mp3 = (bytes[0] == 'I' && bytes[1] == 'D' && bytes[2] == '3')
                || ((bytes[0] & 0xFF) == 0xFF && (bytes[1] & 0xE0) == 0xE0);
        boolean flac = bytes[0] == 'f' && bytes[1] == 'L' && bytes[2] == 'a' && bytes[3] == 'C';
        if (!(wav || ogg || webm || mp4 || mp3 || flac)) {
            throw new IllegalArgumentException("Invalid audio file signature (corrupted or spoofed file)");
        }
    }
}
