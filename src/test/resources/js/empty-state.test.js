'use strict';
// Usage: node empty-state.test.js <static-dir>
// Runs the real api.js-independent app.js against a minimal fake DOM and asserts
// the no-match path renders the empty state without console errors or exceptions.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const dir = path.resolve(process.argv[2]);
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');

class Element {
    constructor(id) {
        this.id = id;
        this.children = [];
        this.listeners = {};
        this.hidden = false;
        this.value = '';
        this.textContent = '';
    }
    addEventListener(type, fn) { (this.listeners[type] = this.listeners[type] || []).push(fn); }
    replaceChildren(...nodes) { this.children = nodes; }
    append(...nodes) { this.children.push(...nodes); }
    reset() { this.value = ''; }
    fire(type, event = {}) { (this.listeners[type] || []).forEach((fn) => fn({ preventDefault() {}, ...event })); }
}

const elements = {};
const document = {
    getElementById(id) {
        if (!elements[id]) { elements[id] = new Element(id); }
        return elements[id];
    },
    createElement(tag) { return new Element(tag); },
    addEventListener() {},
};

// A missing element anywhere in app.js would otherwise be silently auto-created, so
// list the ids the page really defines and fail if app.js asks for anything else.
const html = read('index.html');
const known = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
const realGet = document.getElementById;
document.getElementById = (id) => {
    assert.ok(known.has(id), `app.js references id "${id}" that is not in index.html`);
    return realGet.call(document, id);
};

document.getElementById('app').hidden = true; // as in index.html
document.getElementById('auth').hidden = false;

const errors = [];
const notes = [
    { id: 1, title: 'Groceries', content: 'milk and eggs', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-02T00:00:00Z' },
    { id: 2, title: 'Work', content: 'ship feature', createdAt: '2026-01-03T00:00:00Z', updatedAt: '2026-01-04T00:00:00Z' },
];
const sandbox = {
    document,
    console: { error: (...a) => errors.push(a.join(' ')), warn: (...a) => errors.push(a.join(' ')), log() {} },
    addEventListener() {},
    api: async (method, url) => {
        if (url === '/api/notes') { return { ok: true, status: 200, data: notes }; }
        if (url === '/api/auth/me') { return { ok: true, status: 200, data: { username: 'alice' } }; }
        return { ok: true, status: 200, data: {} };
    },
};
sandbox.globalThis = sandbox;
sandbox.window = sandbox; // in browsers window is the global object
vm.createContext(sandbox);
vm.runInContext(read('notes-view.js'), sandbox);
vm.runInContext(read('app.js'), sandbox);

const tick = () => new Promise((resolve) => setImmediate(resolve));
const titles = () => elements.notes.children.map((li) => li.children[0].textContent);

(async () => {
    await tick(); await tick();
    assert.deepEqual(titles(), ['Work', 'Groceries'], 'default sort is last updated');
    assert.equal(elements.emptyState.hidden, true);

    elements.searchInput.value = 'no such text';
    elements.searchInput.fire('input');
    assert.equal(elements.notes.children.length, 0);
    assert.equal(elements.emptyState.hidden, false, 'empty state is shown');
    assert.match(elements.emptyMessage.textContent, /No notes match/);

    // Clear via the empty-state button restores the list.
    elements.emptyClear.fire('click');
    assert.equal(elements.searchInput.value, '');
    assert.equal(elements.emptyState.hidden, true);
    assert.equal(titles().length, 2);

    // No-match again, then clear via ESC.
    elements.searchInput.value = 'zzz';
    elements.searchInput.fire('input');
    assert.equal(elements.emptyState.hidden, false);
    elements.searchInput.fire('keydown', { key: 'Escape' });
    assert.equal(elements.emptyState.hidden, true);
    assert.equal(titles().length, 2);

    // Sorting still works after the empty-state round trip.
    elements.sortMode.value = 'title';
    elements.sortMode.fire('change');
    assert.deepEqual(titles(), ['Groceries', 'Work']);

    assert.deepEqual(errors, [], 'no console errors/warnings');
    console.log('empty-state tests passed');
})().catch((e) => { console.error(e); process.exit(1); });
