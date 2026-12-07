// Pure helpers for the notes list. Classic script: exposes window.NotesView
// in the browser and module.exports under Node (used by the Maven tests).
(function (root) {
    'use strict';

    function asText(value) {
        return value === null || value === undefined ? '' : String(value);
    }

    // Case-insensitive match across title and content. Never mutates `notes`.
    function filterNotes(notes, query) {
        const list = Array.isArray(notes) ? notes : [];
        const needle = asText(query).trim().toLowerCase();
        if (needle === '') {
            return list.slice();
        }
        return list.filter((note) => note
            && (asText(note.title).toLowerCase().includes(needle)
                || asText(note.content).toLowerCase().includes(needle)));
    }

    const api = { filterNotes };

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    }
    root.NotesView = api;
}(typeof window !== 'undefined' ? window : globalThis));
