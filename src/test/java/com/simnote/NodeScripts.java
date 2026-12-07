package com.simnote;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assumptions.assumeTrue;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.TimeUnit;
import org.springframework.core.io.ClassPathResource;

/** Runs the JavaScript test scripts under src/test/resources/js with Node.js. */
final class NodeScripts {

    record Result(int exitCode, String output) {
    }

    private NodeScripts() {
    }

    static Path classpath(String location) throws IOException {
        return new ClassPathResource(location).getFile().toPath().toAbsolutePath();
    }

    static Result run(String script, String... args) throws Exception {
        assumeTrue(nodeAvailable(), "Node.js is required on PATH to run the frontend JavaScript tests");
        List<String> command = new ArrayList<>(List.of("node", classpath("js/" + script).toString()));
        command.addAll(List.of(args));
        Process process = new ProcessBuilder(command).redirectErrorStream(true).start();
        String output = new String(process.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
        assertThat(process.waitFor(60, TimeUnit.SECONDS)).as("node timed out").isTrue();
        return new Result(process.exitValue(), output);
    }

    /**
     * Run an inline JS snippet via `node -e`.
     * Useful for small targeted tests that don't need a dedicated file.
     */
    static Result runInline(String script) throws Exception {
        assumeTrue(nodeAvailable(), "Node.js is required on PATH to run the frontend JavaScript tests");
        Process process = new ProcessBuilder(List.of("node", "-e", script)).redirectErrorStream(true).start();
        String output = new String(process.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
        assertThat(process.waitFor(60, TimeUnit.SECONDS)).as("node timed out").isTrue();
        return new Result(process.exitValue(), output);
    }

    private static boolean nodeAvailable() {
        try {
            Process process = new ProcessBuilder("node", "--version").redirectErrorStream(true).start();
            process.getInputStream().readAllBytes();
            return process.waitFor(30, TimeUnit.SECONDS) && process.exitValue() == 0;
        } catch (Exception e) {
            return false;
        }
    }
}
