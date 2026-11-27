package com.ieltsaitutor.speaking.assessment;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.TimeUnit;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

/**
 * Runs the local openpronounce command when it is installed. Never invents a score.
 */
@Component
public class OpenPronounceRunner {
    private final String command;

    public OpenPronounceRunner(String command) {
        this.command = command;
    }

    @Autowired
    public OpenPronounceRunner() {
        String found = which("openpronounce");
        if (found == null) found = which("openpronounce.exe");
        this.command = found;
    }

    public boolean installed() {
        return command != null && !command.isBlank();
    }

    public OpenPronounceReport assess(Path audio, String referenceText) {
        if (!installed()) return OpenPronounceReport.notInstalled();
        if (audio == null) return OpenPronounceReport.noAudio();
        List<String> args = new ArrayList<>();
        args.add(command);
        args.add(audio.toAbsolutePath().toString());
        if (referenceText != null && !referenceText.isBlank()) args.add(referenceText);
        args.add("--json");
        ProcessBuilder builder = new ProcessBuilder(args);
        builder.redirectErrorStream(true);
        try {
            Process process = builder.start();
            byte[] output = process.getInputStream().readAllBytes();
            if (!process.waitFor(90, TimeUnit.SECONDS)) {
                process.destroyForcibly();
                return new OpenPronounceReport(OpenPronounceReport.UNREADABLE, null, null, null, null, List.of(),
                        "OpenPronounce chạy quá lâu và đã bị dừng.");
            }
            return OpenPronounceReport.parse(new String(output, StandardCharsets.UTF_8));
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            return new OpenPronounceReport(OpenPronounceReport.UNREADABLE, null, null, null, null, List.of(),
                    "OpenPronounce bị ngắt khi đang chấm.");
        } catch (IOException exception) {
            return new OpenPronounceReport(OpenPronounceReport.UNREADABLE, null, null, null, null, List.of(),
                    "Không chạy được OpenPronounce trên máy này.");
        }
    }

    private static String which(String name) {
        try {
            Process process = new ProcessBuilder("where", name).redirectErrorStream(true).start();
            String output = new String(process.getInputStream().readAllBytes(), StandardCharsets.UTF_8).trim();
            if (!process.waitFor(5, TimeUnit.SECONDS) || process.exitValue() != 0 || output.isBlank()) return null;
            return output.lines().findFirst().orElse(null);
        } catch (IOException | InterruptedException exception) {
            Thread.currentThread().interrupt();
            return null;
        }
    }
}
