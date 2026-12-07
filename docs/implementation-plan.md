# SNPR Implementation Plan — Notes List Sort + Search

## Overview

This plan implements the approved SNPR scope:
- Notes list **sorting** (Last updated default, Created date, Title A–Z)
- Notes list **search/filter** (case-insensitive title+content, clear action, no-match empty state)

It is derived strictly from:
- `docs/requirements.md`
- `docs/architecture.md`
- `docs/design-review.md`

## Assumptions

- Sorting and search/filtering will be implemented **client-side** against the existing `GET /api/notes` response (DD-001).
- The current frontend already renders a notes list from `GET /api/notes`.
- The repository’s test harness is Maven/JUnit; any JS-level tests must integrate into this repo’s existing test execution or be added in a deterministic way.

## Milestones

### M0 — Contract decisions locked (P0)
- Timestamp field names and format for API responses are confirmed and documented (closes OQ-001).
- Deterministic stable-sort tie-breakers are decided and documented (closes OQ-002).

### M1 — Backend timestamp support complete (P0)
- `GET /api/notes` returns required timestamps (FR-006).
- Update operations modify updated timestamp (FR-007).
- Backward compatibility preserved (NFR-001, NFR-002).

### M2 — Frontend sort + search shipped (P0)
- Sort UI + behavior implemented (FR-001..FR-005).
- Search UI + behavior + empty states implemented (FR-008..FR-014).

### M3 — Automated test coverage complete (P1)
- Automated tests cover sorting modes and search scenarios (NFR-003, NFR-004).

## Task Breakdown

> Priority legend: **P0** = critical path / blocks others, **P1** = important quality & regression protection, **P2** = nice-to-have within scope.

### SNPR-IMP-001 (P0) — Verify required input contracts in code (close OQ-001)
**Description / Deliverable**
- Inspect current backend DTO/entity and confirm what timestamps exist today and what the API currently emits for notes.
- Record the chosen canonical timestamp field names and expected format in documentation.

**Likely touchpoints (verify in code)**
- `src/main/java/com/simnote/dto/NoteResponse.java`
- `src/main/java/com/simnote/note/Note.java`
- `src/main/java/com/simnote/note/NotesController.java`

**Dependencies**
- None

**Completion criteria**
- `docs/requirements.md` Open Question OQ-001 is resolved with exact field names (e.g., `createdAt`, `updatedAt`, or existing equivalents) and a brief note on format (e.g., ISO-8601 string).
- `docs/architecture.md` updated to match the confirmed field names (no generic placeholders).

---

### SNPR-IMP-002 (P0) — Define deterministic stable-sort tie-breakers (close OQ-002)
**Description / Deliverable**
- Decide deterministic comparison rules for stable sorting when primary sort key is equal.
- Document the rule and ensure it is implementable in the current data model.

**Dependencies**
- SNPR-IMP-001 (needs knowledge of available fields)

**Completion criteria**
- `docs/requirements.md` OQ-002 resolved with explicit tie-breaker rule.
- `docs/architecture.md` updated to reference the final rule.

---

### SNPR-IMP-003 (P0) — Backend: ensure timestamps are persisted and exposed (FR-006, NFR-002)
**Description / Deliverable**
- Ensure notes have **created** and **updated** timestamps persisted in DB and exposed via `GET /api/notes` (and any single-note read endpoint if applicable).
- If fields already exist, verify they are non-null for existing notes; if they do not exist, add in a backward compatible way.

**Dependencies**
- SNPR-IMP-001

**Completion criteria**
- `GET /api/notes` response includes the documented timestamp fields for each note.
- No existing response fields used by the frontend are removed/renamed (NFR-002).

---

### SNPR-IMP-004 (P0) — Backend: update path modifies updated timestamp (FR-007)
**Description / Deliverable**
- Ensure `PUT /api/notes/{id}` (and any other update mechanism) updates the note’s updated timestamp.

**Dependencies**
- SNPR-IMP-003

**Completion criteria**
- Updating a note changes `updated*` timestamp (as documented in SNPR-IMP-001) while leaving `created*` unchanged.

---

### SNPR-IMP-005 (P0) — Frontend: add sort UI control (FR-001, FR-003)
**Description / Deliverable**
- Add a sort dropdown/control to the notes list with these options:
  - Last updated (default)
  - Created date
  - Title (A–Z)

**Dependencies**
- SNPR-IMP-001 (needs field names)

**Completion criteria**
- Sort control appears on notes list view and defaults to “Last updated”.
- Changing selection triggers re-render (paired with SNPR-IMP-006).

---

### SNPR-IMP-006 (P0) — Frontend: implement sorting with tie-breakers and null-safety (FR-002..FR-005, FR-010)
**Description / Deliverable**
- Implement pure sorting logic that:
  - Sorts by selected mode
  - Uses deterministic tie-breakers (SNPR-IMP-002)
  - Does not crash when timestamps are missing (FR-005)
  - Keeps filtered results sorted (FR-010)

**Dependencies**
- SNPR-IMP-002
- SNPR-IMP-005

**Completion criteria**
- Each mode produces correct order in UI.
- When timestamps are `null/undefined`, sorting continues without exceptions and places those items deterministically (document the behavior if needed).

---

### SNPR-IMP-007 (P0) — Frontend: add search input + clear action (FR-008, FR-011)
**Description / Deliverable**
- Add a search input on notes list.
- Implement clear action (button and/or ESC) that resets filter without refresh.

**Dependencies**
- None (can be built in parallel with sorting UI)

**Completion criteria**
- Typing filters notes (paired with SNPR-IMP-008).
- Clear resets list to all notes without a page reload.

---

### SNPR-IMP-008 (P0) — Frontend: implement case-insensitive filter across title + content without mutation (FR-009, FR-012)
**Description / Deliverable**
- Implement filtering logic that:
  - Matches title and content/body case-insensitively
  - Does not mutate the source notes array (`allNotes`) (FR-012)

**Dependencies**
- SNPR-IMP-007

**Completion criteria**
- Filtering works for title matches and content matches.
- Source notes list remains unchanged (verified by tests in SNPR-IMP-012 and/or code review).

---

### SNPR-IMP-009 (P0) — Frontend: no-match empty state without console errors (FR-013, FR-014)
**Description / Deliverable**
- When filtered results length is 0, render a friendly empty state and provide a clear action.
- Ensure render path does not attempt to bind/listen to missing elements or otherwise throw.

**Dependencies**
- SNPR-IMP-007
- SNPR-IMP-008

**Completion criteria**
- Empty state appears on no matches.
- No console errors are emitted in this scenario (validated via automated test where feasible; see SNPR-IMP-013).

---

### SNPR-IMP-010 (P1) — Backend tests: timestamps in list response (NFR-003 support, NFR-002)
**Description / Deliverable**
- Add/extend backend tests to assert `GET /api/notes` returns the timestamp fields documented in SNPR-IMP-001.

**Dependencies**
- SNPR-IMP-003

**Completion criteria**
- Automated test fails if timestamp fields are missing or null unexpectedly.

---

### SNPR-IMP-011 (P1) — Backend tests: updated timestamp changes on update (FR-007)
**Description / Deliverable**
- Add/extend tests ensuring `PUT /api/notes/{id}` updates the updated timestamp.

**Dependencies**
- SNPR-IMP-004

**Completion criteria**
- Automated test proves `updated*` changes after update and ordering by updated timestamp is plausible.

---

### SNPR-IMP-012 (P1) — Frontend unit tests: sort + filter pure functions (NFR-003, NFR-004)
**Description / Deliverable**
- Extract sort/filter logic into testable, pure functions.
- Add deterministic tests covering:
  - Sort modes: updated, created, title (A–Z)
  - Tie-breaker determinism
  - Case-insensitive title match
  - Case-insensitive content match
  - No mutation of source array (FR-012)

**Dependencies**
- SNPR-IMP-002
- SNPR-IMP-006
- SNPR-IMP-008

**Completion criteria**
- Tests run deterministically as part of standard test command (e.g., Maven test phase or documented equivalent).

---

### SNPR-IMP-013 (P1) — Frontend/DOM test: no-match empty state and no console errors (FR-013, FR-014, NFR-004)
**Description / Deliverable**
- Add an automated test that exercises the “no matches” path and asserts:
  - Empty state is rendered
  - No console errors are produced

**Dependencies**
- SNPR-IMP-009

**Completion criteria**
- Test reliably fails if the UI throws/logs errors during empty state.

---

### SNPR-IMP-014 (P2) — Documentation: update user-facing behavior notes
**Description / Deliverable**
- Update README (or appropriate docs) to describe how to use search and sorting.

**Dependencies**
- SNPR-IMP-005 .. SNPR-IMP-009

**Completion criteria**
- Documentation shows where controls are and what they do, matching shipped behavior.

## Dependency Graph (text)

- SNPR-IMP-001 → SNPR-IMP-002
- SNPR-IMP-001 → SNPR-IMP-003 → SNPR-IMP-004
- SNPR-IMP-001 → SNPR-IMP-005 → SNPR-IMP-006
- SNPR-IMP-002 → SNPR-IMP-006 → SNPR-IMP-012
- SNPR-IMP-007 → SNPR-IMP-008 → SNPR-IMP-009
- SNPR-IMP-003 → SNPR-IMP-010
- SNPR-IMP-004 → SNPR-IMP-011
- SNPR-IMP-009 → SNPR-IMP-013
- (SNPR-IMP-005..009) → SNPR-IMP-014

## Ordered Execution (dependency-respecting)

1. **SNPR-IMP-001** (P0) Confirm timestamp contract in current code and document it.
2. **SNPR-IMP-002** (P0) Define tie-breakers for stable sorting.
3. **SNPR-IMP-003** (P0) Ensure backend exposes created/updated timestamps.
4. **SNPR-IMP-004** (P0) Ensure update modifies updated timestamp.
5. **SNPR-IMP-005** (P0) Add sort UI control.
6. **SNPR-IMP-007** (P0) Add search input + clear action.
7. **SNPR-IMP-008** (P0) Implement case-insensitive filter without mutation.
8. **SNPR-IMP-006** (P0) Implement sorting logic + tie-breakers + null safety + interplay with filter.
9. **SNPR-IMP-009** (P0) Implement no-match empty state and prevent console errors.
10. **SNPR-IMP-010** (P1) Add backend test for timestamps in list.
11. **SNPR-IMP-011** (P1) Add backend test for updated timestamp change.
12. **SNPR-IMP-012** (P1) Add frontend unit tests for filter/sort.
13. **SNPR-IMP-013** (P1) Add UI/DOM test for empty state + no console errors.
14. **SNPR-IMP-014** (P2) Update documentation.

## Risks / Unknowns / Open Questions

### Risks
- **R-001:** Timestamp fields/formats might be inconsistent across endpoints or absent for legacy rows.
  - Mitigation: finalize and document contract (SNPR-IMP-001), add migration/defaulting as needed, add tests (SNPR-IMP-010).

- **R-002:** Stable sorting may be non-deterministic without explicit tie-breakers.
  - Mitigation: define and implement tie-breakers (SNPR-IMP-002, SNPR-IMP-006) and test (SNPR-IMP-012).

- **R-003:** “No console errors” is easy to regress.
  - Mitigation: add automated test checking console output (SNPR-IMP-013).

### Open Questions (must not guess)
- **OQ-001:** Exact timestamp field names and JSON formats returned by `GET /api/notes` today.
- **OQ-002:** Tie-breaker ordering for stable sorts when primary key equality occurs.
- **OQ-003:** Should sort selection persist across refresh for non-default modes? (Not required by FRs; decide explicitly if desired.)
