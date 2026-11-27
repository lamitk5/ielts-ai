package com.ieltsaitutor.speaking.assessment;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.List;
import java.util.Optional;

import jakarta.annotation.PreDestroy;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * Manages a lightweight persistent local Python worker ({@code speaking_worker.py}) on 127.0.0.1
 * so faster-whisper and Praat stay warm in memory instead of cold-starting a new process per request.
 * Never contacts any external host; falls back to empty so callers can use CLI subprocesses.
 */
@Component
public class LocalSpeakingWorkerClient {
    private static final ObjectMapper JSON = new ObjectMapper();

    private final boolean enabled;
    private final String python;
    private final String workerScript;
    private final String model;
    private final int port;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(2)).build();

    private Process workerProcess;
    private volatile boolean permanentlyUnavailable;

    @Autowired
    public LocalSpeakingWorkerClient(
            @Value("${speaking.worker.enabled:true}") boolean enabled,
            @Value("${speaking.stt.local.python:python}") String python,
            @Value("${speaking.worker.script:backend/tools/speaking_worker.py}") String workerScript,
            @Value("${speaking.stt.local.model:base.en}") String model,
            @Value("${speaking.worker.port:18765}") int port) {
        this.enabled = enabled;
        this.python = python;
        this.workerScript = workerScript;
        this.model = model;
        this.port = port;
    }

    public Optional<String> postJson(String endpoint, Object payload, Duration timeout) {
        if (!enabled || permanentlyUnavailable || !ensureRunning()) return Optional.empty();
        try {
            String body = JSON.writeValueAsString(payload);
            HttpRequest request = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + endpoint))
                    .timeout(timeout)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(body, StandardCharsets.UTF_8))
                    .build();
            HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (response.statusCode() / 100 != 2) return Optional.empty();
            return Optional.ofNullable(response.body());
        } catch (IOException exception) {
            return Optional.empty();
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            return Optional.empty();
        }
    }

    private synchronized boolean ensureRunning() {
        if (permanentlyUnavailable) return false;
        if (isHealthy()) return true;
        Path scriptPath = resolveScript();
        if (scriptPath == null) {
            permanentlyUnavailable = true;
            return false;
        }
        try {
            if (workerProcess == null || !workerProcess.isAlive()) {
                workerProcess = new ProcessBuilder(
                        python, scriptPath.toString(), "--port", String.valueOf(port), "--model", model)
                        .redirectErrorStream(true)
                        .start();
                Thread drain = new Thread(() -> {
                    try {
                        workerProcess.getInputStream().readAllBytes();
                    } catch (IOException ignored) {
                        // best effort
                    }
                }, "speaking-worker-log-drain");
                drain.setDaemon(true);
                drain.start();
            }
            for (int i = 0; i < 60; i++) {
                if (isHealthy()) return true;
                if (!workerProcess.isAlive()) {
                    permanentlyUnavailable = true;
                    return false;
                }
                Thread.sleep(250);
            }
            return isHealthy();
        } catch (IOException exception) {
            permanentlyUnavailable = true;
            return false;
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            return false;
        }
    }

    private boolean isHealthy() {
        try {
            HttpRequest req = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/health"))
                    .timeout(Duration.ofMillis(600))
                    .GET()
                    .build();
            HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());
            return res.statusCode() == 200;
        } catch (IOException exception) {
            return false;
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            return false;
        }
    }

    private Path resolveScript() {
        for (String candidate : List.of(workerScript, "tools/speaking_worker.py", "backend/tools/speaking_worker.py")) {
            Path path = Path.of(candidate);
            if (Files.isRegularFile(path)) return path;
        }
        return null;
    }

    @PreDestroy
    public synchronized void shutdown() {
        if (workerProcess != null && workerProcess.isAlive()) {
            workerProcess.destroyForcibly();
        }
    }
}
