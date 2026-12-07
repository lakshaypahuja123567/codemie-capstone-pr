# SimpleNote (SNPR) Requirements

## Context
This document captures the approved requirements for the Jira project **SNPR** (SimpleNote enhancements), specifically the approved scope: **notes list sorting** and **notes search/filtering**.

Source of truth: Jira issues **SNPR-1** through **SNPR-9**.

## Functional Requirements

### Sorting
- **FR-001 — Provide a notes list sort control with approved modes.** The system shall provide a sort control on the notes list UI with options: **Last updated (default)**, **Created date**, and **Title (A–Z)**.  
  *Source:* SNPR-2

- **FR-002 — Apply sorting immediately to displayed notes.** The system shall reorder the currently displayed notes immediately when the user changes the selected sort option.  
  *Source:* SNPR-2

- **FR-003 — Default sort behavior.** The system shall default to sorting notes by **last updated (descending)**.  
  *Source:* SNPR-2, SNPR-3

- **FR-004 — Stable and consistent sort across refresh for default behavior.** The system shall keep the sort order stable and consistent across refresh for the selected default behavior (**Last updated**).  
  *Source:* SNPR-2

- **FR-005 — Sorting must not crash on missing timestamps.** The system shall handle missing timestamps (if any) during sorting without crashing.  
  *Source:* SNPR-3

- **FR-006 — Notes API provides timestamps for sorting.** The system shall ensure `GET /api/notes` returns created and updated timestamps (or a documented equivalent) per note sufficient to support the approved sorting modes.  
  *Source:* SNPR-4

- **FR-007 — Update modifies updated timestamp.** The system shall update the note’s updated timestamp when a note is updated.  
  *Source:* SNPR-4

### Search / Filter
- **FR-008 — Provide search input on notes list.** The system shall provide a search input on the notes list screen.  
  *Source:* SNPR-6

- **FR-009 — Case-insensitive search across title and content.** The system shall filter visible notes based on case-insensitive matches against both note title and note body/content.  
  *Source:* SNPR-6, SNPR-7

- **FR-010 — Search and sorting interoperability.** The system shall keep search results sorted according to the currently selected sort mode.  
  *Source:* SNPR-6

- **FR-011 — Clear search resets filter.** The system shall provide a clear action (button and/or ESC) that resets the filter and shows all notes again without requiring a page refresh.  
  *Source:* SNPR-6, SNPR-7

- **FR-012 — Filtering must not mutate the source notes array.** The system shall ensure search filtering does not mutate the source notes array to prevent data loss.  
  *Source:* SNPR-7

- **FR-013 — No-match empty state.** When no notes match the current search/filter, the system shall display a friendly empty state message (e.g., "No matching notes") and offer a clear action.  
  *Source:* SNPR-8

- **FR-014 — No console errors on empty state.** The system shall not emit console errors when the search/filter returns zero results and the empty state is shown.  
  *Source:* SNPR-8

## Non-Functional Requirements

### Compatibility / Regression
- **NFR-001 — No CRUD/API contract regressions.** The system shall not introduce API contract regressions for existing notes CRUD flows.  
  *Source:* SNPR-2

- **NFR-002 — Backward compatible serialization changes.** Any API serialization format changes made to support timestamps shall be backward compatible with the current frontend.  
  *Source:* SNPR-4

### Testability
- **NFR-003 — Automated test coverage for sorting modes.** The delivery shall include automated tests covering each sort mode (updated, created, title), and tests shall run locally/CI without manual steps.  
  *Source:* SNPR-5

- **NFR-004 — Automated test coverage for search filtering.** The delivery shall include deterministic automated tests covering title match, content match, and no-match empty state; tests shall not require external services.  
  *Source:* SNPR-9

## Dependencies / Implementation Notes (from Jira)
- Sorting UI implementation is expected in the static frontend (e.g., `src/main/resources/static/index.html` and `app.js`/`api.js`).  
  *Source:* SNPR-3
- Notes API must expose usable timestamps and maintain updated timestamps on write operations.  
  *Source:* SNPR-4
- Search behavior may be implemented with optional debounce; debounce is **optional** and not a requirement.  
  *Source:* SNPR-7

## Traceability

| Requirement ID | Jira Keys |
|---|---|
| FR-001 | SNPR-2 |
| FR-002 | SNPR-2 |
| FR-003 | SNPR-2, SNPR-3 |
| FR-004 | SNPR-2 |
| FR-005 | SNPR-3 |
| FR-006 | SNPR-4 |
| FR-007 | SNPR-4 |
| FR-008 | SNPR-6 |
| FR-009 | SNPR-6, SNPR-7 |
| FR-010 | SNPR-6 |
| FR-011 | SNPR-6, SNPR-7 |
| FR-012 | SNPR-7 |
| FR-013 | SNPR-8 |
| FR-014 | SNPR-8 |
| NFR-001 | SNPR-2 |
| NFR-002 | SNPR-4 |
| NFR-003 | SNPR-5 |
| NFR-004 | SNPR-9 |

## Assumptions
- Notes list sorting and search filtering are implemented **client-side** unless Jira scope is expanded.
- Notes have fields that represent title and body/content (exact property names to be confirmed in code).

## Out of Scope
- Tagging, pagination/infinite scroll, offline mode, and other enhancements not explicitly added to SNPR.  
  *Source:* SNPR-1

## Open Questions
- **OQ-001 (RESOLVED):** The current API response (`NoteResponse`) already emits `createdAt` and `updatedAt` on `GET /api/notes`, `GET /api/notes/{id}`, `POST` and `PUT`. Both are `java.time.Instant` values serialized as ISO-8601 UTC strings (e.g. `2026-03-01T10:00:00Z`) and are non-null in the database (`created_at`/`updated_at` are `nullable = false`). The frontend must still tolerate missing values (FR-005).  
  *Source:* SNPR-4
- **OQ-002 (RESOLVED):** Tie-breaker rule (applied in order, all comparisons deterministic):
  1. `updated` mode: `updatedAt` descending, then `id` descending.
  2. `created` mode: `createdAt` descending, then `id` descending.
  3. `title` mode: title A-Z (case-insensitive), then `id` descending.
  4. Notes with a missing/invalid timestamp are placed after notes that have one, then fall through to the next tie-breaker.
  The `id` is unique, so the order is total. This matches the server's existing default order (`updatedAt desc, id desc`).  
  *Source:* SNPR-2
