package com.chessanalytics.controller;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class RootControllerTest {
    @Test
    void renderHealthReportsStorageWithoutExposingConnectionDetails() {
        var health = new RootController("abc123", "jdbc:h2:file:/chess;MODE=LEGACY").health();
        assertEquals("ok", health.getBody());
        assertEquals("abc123", health.getHeaders().getFirst("X-Revision"));
        assertEquals("container-root", health.getHeaders().getFirst("X-Database-Storage"));
        assertEquals("unknown", RootController.storageType("jdbc:h2:mem:test"));
        assertTrue(new RootController("", "jdbc:h2:mem:test").health().getHeaders().isEmpty());
    }
}
