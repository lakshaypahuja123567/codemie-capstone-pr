'use strict';
// Usage: node notes-view.test.js <path-to-notes-view.js>
const assert = require('node:assert/strict');
const { filterNotes, sortNotes, visibleNotes } = require(require('node:path').resolve(process.argv[2]));

const n = (id, title, content, createdAt, updatedAt) => ({ id, title, content, createdAt, updatedAt });
const ids = (list) => list.map((x) => x.id);

const notes = [
    n(1, 'banana', 'Yellow fruit', '2026-01-01T00:00:00Z', '2026-03-01T00:00:00Z'),
    n(2, 'Apple', 'red FRUIT', '2026-02-01T00:00:00Z', '2026-01-15T00:00:00Z'),
    n(3, 'cherry', 'tiny', '2026-03-01T00:00:00Z', '2026-02-01T00:00:00Z'),
];

// Sort modes
assert.deepEqual(ids(sortNotes(notes, 'updated')), [1, 3, 2]);
assert.deepEqual(ids(sortNotes(notes, 'created')), [3, 2, 1]);
assert.deepEqual(ids(sortNotes(notes, 'title')), [2, 1, 3]);
assert.deepEqual(ids(sortNotes(notes, 'bogus')), [1, 3, 2], 'unknown mode falls back to updated');

// Tie-breakers: equal primary key falls back to id desc, regardless of input order
const same = '2026-05-05T00:00:00Z';
const ties = [n(1, 'Same', '', same, same), n(3, 'same', '', same, same), n(2, 'SAME', '', same, same)];
for (const mode of ['updated', 'created', 'title']) {
    assert.deepEqual(ids(sortNotes(ties, mode)), [3, 2, 1], mode);
    assert.deepEqual(ids(sortNotes(ties.slice().reverse(), mode)), [3, 2, 1], mode + ' reversed input');
}

// Missing timestamps do not throw and sort last, then by id desc
const partial = [
    n(1, 'a', '', null, undefined),
    n(2, 'b', '', '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z'),
    n(3, 'c', '', 'not-a-date', ''),
];
assert.deepEqual(ids(sortNotes(partial, 'updated')), [2, 3, 1]);
assert.deepEqual(ids(sortNotes(partial, 'created')), [2, 3, 1]);
assert.doesNotThrow(() => sortNotes([null, undefined, {}], 'title'));
assert.deepEqual(sortNotes(null, 'updated'), []);

// Filtering: case-insensitive on title and content
assert.deepEqual(ids(filterNotes(notes, 'APPLE')), [2]);
assert.deepEqual(ids(filterNotes(notes, 'yellow')), [1]);
assert.deepEqual(ids(filterNotes(notes, 'fruit')), [1, 2]);
assert.deepEqual(ids(filterNotes(notes, '  ')), [1, 2, 3]);
assert.deepEqual(ids(filterNotes(notes, 'zzz')), []);
assert.deepEqual(ids(filterNotes([n(9, null, undefined, null, null)], 'x')), []);

// Filtered results stay sorted (FR-010)
assert.deepEqual(ids(visibleNotes(notes, 'fruit', 'title')), [2, 1]);
assert.deepEqual(ids(visibleNotes(notes, 'fruit', 'updated')), [1, 2]);

// No mutation of the source array or its items (FR-012)
const source = notes.slice();
const snapshot = JSON.stringify(notes);
filterNotes(source, 'apple');
sortNotes(source, 'title');
visibleNotes(source, 'fruit', 'created');
assert.equal(JSON.stringify(source), snapshot);
assert.deepEqual(ids(source), [1, 2, 3]);
assert.notEqual(filterNotes(source, ''), source, 'empty query returns a copy');

console.log('notes-view tests passed');
