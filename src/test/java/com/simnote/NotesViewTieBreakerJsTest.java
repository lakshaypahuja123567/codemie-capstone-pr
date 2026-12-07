package com.simnote;

import static org.junit.jupiter.api.Assertions.*;

import org.junit.jupiter.api.Test;

/**
 * Additional coverage for README tie-break rules in the pure JS sorting logic
 * (src/main/resources/static/notes-view.js).
 *
 * Uses NodeScripts.runInline to execute a small node snippet.
 */
class NotesViewTieBreakerJsTest {

    private static final String REQUIRE_NOTES_VIEW =
            "const view = require('./src/main/resources/static/notes-view.js');\n";

    @Test
    void sortUpdated_tiesBreakByIdDesc() throws Exception {
        String script = REQUIRE_NOTES_VIEW + """
                const notes = [
                  { id: 1, title: 'A', content: '', createdAt: '2025-01-01T00:00:00Z', updatedAt: '2025-01-01T00:00:00Z' },
                  { id: 3, title: 'C', content: '', createdAt: '2025-01-01T00:00:00Z', updatedAt: '2025-01-01T00:00:00Z' },
                  { id: 2, title: 'B', content: '', createdAt: '2025-01-01T00:00:00Z', updatedAt: '2025-01-01T00:00:00Z' }
                ];
                const sorted = view.sortNotes(notes, 'updated');
                console.log(JSON.stringify(sorted.map(n => n.id)));
                """;

        NodeScripts.Result result = NodeScripts.runInline(script);
        assertEquals(0, result.exitCode(), result.output());
        assertEquals("[3,2,1]", result.output().trim());
    }

    @Test
    void sortCreated_missingTimestampsLast() throws Exception {
        String script = REQUIRE_NOTES_VIEW + """
                const notes = [
                  { id: 2, title: 'Has', content: '', createdAt: '2025-01-01T00:00:00Z', updatedAt: '2025-01-02T00:00:00Z' },
                  { id: 9, title: 'Missing', content: '', createdAt: '', updatedAt: '2025-01-03T00:00:00Z' },
                  { id: 1, title: 'Older', content: '', createdAt: '2024-12-31T23:59:50Z', updatedAt: '2025-01-04T00:00:00Z' }
                ];
                const sorted = view.sortNotes(notes, 'created');
                console.log(JSON.stringify(sorted.map(n => n.id)));
                """;

        NodeScripts.Result result = NodeScripts.runInline(script);
        assertEquals(0, result.exitCode(), result.output());
        assertEquals("[2,1,9]", result.output().trim());
    }
}
