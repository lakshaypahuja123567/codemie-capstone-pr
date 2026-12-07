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

    // Epoch millis for an ISO-8601 string, or null when missing/invalid.
    function toMillis(value) {
        if (value === null || value === undefined || value === '') {
            return null;
        }
        const millis = typeof value === 'number' ? value : Date.parse(value);
        return Number.isNaN(millis) ? null : millis;
    }

    // Descending by timestamp; notes without a valid timestamp go last.
    function compareDescMissingLast(a, b) {
        const x = toMillis(a);
        const y = toMillis(b);
        if (x === null && y === null) {
            return 0;
        }
        if (x === null) {
            return 1;
        }
        if (y === null) {
            return -1;
        }
        return y - x;
    }

    function compareIdDesc(a, b) {
        const x = Number(a.id);
        const y = Number(b.id);
        const ax = Number.isNaN(x) ? -Infinity : x;
        const ay = Number.isNaN(y) ? -Infinity : y;
        if (ax === ay) {
            return 0;
        }
        return ax < ay ? 1 : -1;
    }

    function compareTitle(a, b) {
        const x = asText(a.title).toLowerCase();
        const y = asText(b.title).toLowerCase();
        if (x === y) {
            return 0;
        }
        return x < y ? -1 : 1;
    }

    // Tie-breakers (docs/requirements.md OQ-002):
    //   updated: updatedAt desc, id desc
    //   created: createdAt desc, id desc
    //   title:   title A-Z (case-insensitive), id desc
    // Returns a new array; never mutates `notes`.
    function sortNotes(notes, mode) {
        const list = (Array.isArray(notes) ? notes : []).filter((note) => note);
        const comparators = {
            updated: (a, b) => compareDescMissingLast(a.updatedAt, b.updatedAt) || compareIdDesc(a, b),
            created: (a, b) => compareDescMissingLast(a.createdAt, b.createdAt) || compareIdDesc(a, b),
            title: (a, b) => compareTitle(a, b) || compareIdDesc(a, b),
        };
        return list.slice().sort(comparators[mode] || comparators.updated);
    }

    // Filter first, then sort, so filtered results stay sorted.
    function visibleNotes(notes, query, mode) {
        return sortNotes(filterNotes(notes, query), mode);
    }

    const api = { filterNotes, sortNotes, visibleNotes };

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    }
    root.NotesView = api;
}(typeof window !== 'undefined' ? window : globalThis));
