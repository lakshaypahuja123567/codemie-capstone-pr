# SimpleNote (SNPR) Architecture

> Source of truth: `docs/requirements.md` (Jira SNPR-1..SNPR-9).  
> Scope of this document: **Notes list sorting** + **Search/filter** enhancements only.

## Overview and scope

SimpleNote is a single Spring Boot web application that serves:
- a static frontend (HTML/CSS/JS) from `src/main/resources/static`, and
- a JSON REST API under `/api/**`.

This architecture update documents how to implement the approved SNPR enhancements:
- **Sorting** of the notes list by *Last updated* (default), *Created date*, and *Title (A–Z)*.
- **Search/filtering** of notes by case-insensitive match across title and content, including a no-results empty state.

**Traceability:**
- Sorting: FR-001..FR-007, NFR-001..NFR-003
- Search: FR-008..FR-014, NFR-001, NFR-004

## Assumptions, constraints, and non-goals

### Assumptions (explicit)
- Client-side sort and search are acceptable and in-scope (see `docs/requirements.md` Assumptions).
- The existing notes list is populated via `GET /api/notes`.

### Constraints
- **No API/CRUD regressions** are allowed (NFR-001).
- Any timestamp-related response changes must be **backward compatible** with the current frontend (NFR-002).
- Tests must be automated and deterministic (NFR-003, NFR-004).

### Non-goals
- Server-side search endpoints, tag filtering, pagination/infinite scroll, offline mode, or any other product enhancements not listed in `docs/requirements.md`.

### Gaps / missing details (do not guess)
- Timestamp field names resolved (OQ-001): `createdAt` / `updatedAt`, ISO-8601 UTC strings.
- Tie-breaker rules resolved (OQ-002): see Sorting behavior below.

## High-Level Design

### Major components

1. **Static Web UI (Browser)**
   - Renders notes list and note editor.
   - Adds **sort control** and **search input**.
   - Applies **filter + sort** to a locally held notes collection.
   - Shows **no-match empty state**.

2. **Spring Boot API**
   - Existing notes CRUD endpoints.
   - Ensures `GET /api/notes` returns **created** and **updated** timestamps per note (FR-006).
   - Ensures updating a note updates the **updated timestamp** (FR-007).

3. **Database (H2)**
   - Persists notes and their timestamps.

### Interactions
- UI calls `GET /api/notes` → receives list of notes with title/content + timestamps.
- UI stores notes in memory and derives a view model:
  - `filteredNotes = filter(notes, searchQuery)`
  - `sortedNotes = sort(filteredNotes, sortMode)`
- UI renders `sortedNotes`.

## Low-Level Design

### Backend (Spring Boot)

#### Relevant modules (existing)
- `com.simnote.note.NotesController` — REST endpoints (existing CRUD).
- `com.simnote.note.NoteService` — business logic.
- `com.simnote.note.NoteRepository` — persistence.
- `com.simnote.dto.NoteResponse` — response DTO returned by API.

#### API contract impact

**Endpoint:** `GET /api/notes`
- Must include two timestamps per note sufficient for sorting modes (FR-006).
- Must remain backward compatible (NFR-002). Concretely:
  - Do not remove or rename existing fields used by the UI.
  - Only add new fields if currently absent.

**Write path:** `PUT /api/notes/{id}` (and any other update flow)
- Must update the note’s updated timestamp (FR-007).

> Note: The existing `NoteResponse` already exposes `createdAt` and `updatedAt` (ISO-8601 UTC strings, from `Instant`). See `docs/requirements.md` (OQ-001).

#### Data model (conceptual)
The requirements constrain only that the note has:
- `title`
- `content/body`
- `createdAt` (column `created_at`)
- `updatedAt` (column `updated_at`)

Mermaid conceptual ER (field names intentionally generic):

```mermaid
erDiagram
  NOTE {
    string id
    string title
    string content
    datetime created_at
    datetime updated_at
  }
```

### Frontend (static JS)

#### Key modules (existing, inferred by repository layout)
- `src/main/resources/static/index.html` — notes list screen.
- `src/main/resources/static/app.js` — UI logic and rendering.
- `src/main/resources/static/api.js` — API calls.

#### UI state (recommended minimal state machine)
Maintain immutable source data and derived views to satisfy FR-012:
- `allNotes: Note[]` (source of truth from API)
- `searchQuery: string`
- `sortMode: 'updated' | 'created' | 'title'`
- `visibleNotes: Note[]` derived each render from `allNotes`

Pseudo-derivation:
- `filtered = filter(allNotes, searchQuery)` (case-insensitive title/content match) (FR-009)
- `sorted = sort(filtered, sortMode)` (FR-001, FR-002, FR-010)

#### Sorting behavior
- Default sort mode: **Last updated (descending)** (FR-003).
- Must not crash if timestamps are missing (FR-005).
  - Implementation must guard against `null/undefined` timestamp values; such notes sort after notes with a valid timestamp.
- Tie-breakers (OQ-002): `updated` = `updatedAt` desc, then `id` desc; `created` = `createdAt` desc, then `id` desc; `title` = case-insensitive A-Z, then `id` desc.

#### Search behavior
- Case-insensitive match across title and content (FR-009).
- Clear action resets filter without refresh (FR-011).
- No-match empty state UI (FR-013) with no console errors (FR-014).

## Data Flow

### Narrative
1. Browser loads `index.html` and JS assets.
2. UI calls `GET /api/notes`.
3. API returns notes with required fields including timestamps.
4. UI stores the result in `allNotes`.
5. User enters `searchQuery` and/or changes `sortMode`.
6. UI derives `visibleNotes` via filter + sort and re-renders.

### Diagram (Mermaid sequence)

```mermaid
sequenceDiagram
  participant U as User
  participant B as Browser UI (static JS)
  participant A as Spring Boot API
  participant D as H2 DB

  B->>A: GET /api/notes
  A->>D: SELECT notes for user
  D-->>A: notes (incl created_at, updated_at)
  A-->>B: 200 OK [NoteResponse[]]

  U->>B: Type in search box
  B->>B: filter(allNotes, query)
  B->>B: sort(filtered, sortMode)
  B-->>U: Render updated list

  U->>B: Change sort mode
  B->>B: sort(filtered, newSortMode)
  B-->>U: Render re-ordered list
```

## Wireframes

> Wireframes are text-based to remain implementation-agnostic.

### Notes screen (list + controls)

```text
+----------------------------------------------------+
| SimpleNote                                [Logout] |
|----------------------------------------------------|
| Search: [_________________________] [Clear]         |
| Sort by: [ Last updated v ]                        |
|----------------------------------------------------|
| - Note title A                   updated: ...      |
| - Note title B                   updated: ...      |
| - ...                                              |
|----------------------------------------------------|
| [Editor panel remains as-is in current UI]          |
+----------------------------------------------------+
```

### No-match empty state (FR-013)

```text
Search: [meeting notes___________] [Clear]
Sort by: [ Title (A–Z) v ]

No matching notes.
[Clear search]
```

## Operational considerations

Only include items inferable from requirements:

### Deployability
- No new services are introduced; changes remain within the existing Spring Boot app.

### Observability
- Requirements specify **no console errors** in the frontend for empty state (FR-014).
- No additional logging/metrics requirements are specified.

### Security
- No new authentication/authorization requirements are introduced by SNPR scope.

### Scaling
- Client-side filtering/sorting implies all notes are loaded into the browser; acceptable unless product scope changes (not addressed in requirements).

## Design decisions (record)

### DD-001: Client-side sort and search
- **Decision:** Implement sorting and filtering in the browser against `GET /api/notes` result set.
- **Why:** Matches project assumption and Jira scope (docs/requirements.md Assumptions; SNPR-3, SNPR-7).
- **Trade-offs:** Faster to implement; may not scale to very large note collections (out of scope).

### DD-002: Preserve immutable source notes collection
- **Decision:** Maintain `allNotes` as the unmodified source array; derive filtered/sorted arrays for rendering.
- **Why:** Explicit requirement (FR-012).

## Open questions / risks / TODOs

- **OQ-001 (FR-006) — resolved:** `createdAt` / `updatedAt`.
- **OQ-002 (FR-004) — resolved:** see Sorting behavior.
- **TODO:** Ensure automated tests exist for each sort mode and search scenarios (NFR-003, NFR-004).
