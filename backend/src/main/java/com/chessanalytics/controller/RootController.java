package com.chessanalytics.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

@RestController
public class RootController {

    private final String revision;
    private final String databaseStorage;

    public RootController(@Value("${RENDER_GIT_COMMIT:}") String revision,
                          @Value("${spring.datasource.url}") String databaseUrl) {
        this.revision = revision;
        this.databaseStorage = storageType(databaseUrl);
    }

    // Report only the filesystem relationship, never a JDBC URL or path.
    static String storageType(String url) {
        String prefix = "jdbc:h2:file:";
        if (!url.startsWith(prefix)) return "unknown";
        try {
            Path directory = Path.of(url.substring(prefix.length()).split(";", 2)[0])
                .toAbsolutePath().normalize().getParent();
            if (directory == null) return "unknown";
            return Files.getFileStore(directory).equals(Files.getFileStore(directory.getRoot()))
                ? "container-root" : "separate-filesystem";
        } catch (IOException | IllegalArgumentException | SecurityException e) {
            return "unknown";
        }
    }

    @GetMapping("/")
    public String root() {
        return "Chess Analytics API is running";
    }

    @GetMapping("/favicon.ico")
    public void favicon() {
        // No-op to avoid 500 errors
    }

    @GetMapping("/healthz")
    public ResponseEntity<String> health() {
        var response = ResponseEntity.ok();
        if (!revision.isBlank()) {
            response.header("X-Revision", revision);
            response.header("X-Database-Storage", databaseStorage);
        }
        return response.body("ok");
    }
    
    // Explicit OPTIONS handler (Render needs this)
    @RequestMapping(value = "/**", method = RequestMethod.OPTIONS)
    public ResponseEntity<Void> options() {
        return ResponseEntity.ok().build();
    }

}