# SNPR Design Review — Notes List Sort + Search

Date: 2026-12-07  
Scope: Review `docs/architecture.md` against approved requirements in `docs/requirements.md` (Jira SNPR-1..SNPR-9).  
In scope: client-side notes sorting + client-side notes search/filtering; backend exposure of timestamps; automated tests.  
Out of scope: any functionality not specified in `docs/requirements.md`.

## Executive summary

**Fact (from `docs/architecture.md`):** The proposed solution is a **client-side sort and search** implementation on top of the existing `GET /api/notes` list, with backend changes limited to ensuring **created/updated timestamps** are returned and that **updated timestamp changes on update**.

**Assessment:** The architecture largely aligns with requirements and is intentionally minimal. The key remaining issues are:
- **Traceability gaps:** Some requirements (notably automated test NFRs and “stable across refresh” behavior) are acknowledged but not fully designed end-to-end.
- **Ambiguity:** Timestamp field names and stable sort tie-breakers are explicitly unknown; these must be resolved to avoid inconsistent UI behavior.
- **Risk:** Client-side filtering/sorting scales only as far as the number of notes returned by `GET /api/notes` (accepted as in-scope) but should be called out as a known limitation.

Top priority actions:
1. Decide and document **timestamp field names** and **tie-breaker rules** (OQ-001, OQ-002) and update both frontend and backend accordingly.
2. Specify and implement **test strategy** and where those tests live (NFR-003, NFR-004).
3. Clarify what “stable and consistent sort across refresh” means for **non-default** sort modes and whether sort selection is persisted.

## Requirements coverage table

Legend: **Met** = addressed in architecture with clear implementation approach; **Partial** = acknowledged but missing key details/decisions; **Missing** = not addressed.

| ID | Requirement (short) | Status | Architecture evidence / notes |
|---|---|---:|---|
| FR-001 | Sort control modes (updated/created/title) | Met | Frontend section: sortMode `'updated'\|'created'\|'title'`; wireframe includes control. |
| FR-002 | Reorder immediately on change | Met | “reorders immediately” via derived `visibleNotes`. |
| FR-003 | Default sort = last updated desc | Met | Sorting behavior: default last updated (descending). |
| FR-004 | Stable/consistent across refresh (default behavior) | Partial | Architecture states requirement; does not define tie-breakers (OQ-002) nor how “across refresh” is ensured. |
| FR-005 | Don’t crash on missing timestamps | Met | Explicit guard/handling is called out. |
| FR-006 | API returns created+updated timestamps | Partial | API contract section requires it, but field names and exact DTO contract are open (OQ-001). |
| FR-007 | Update modifies updated timestamp | Met | Backend write path calls out updating updated timestamp. |
| FR-008 | Search input present | Met | Wireframe and frontend sections. |
| FR-009 | Case-insensitive title+content match | Met | Frontend search behavior described. |
| FR-010 | Search results remain sorted | Met | Derivation order filter → sort described. |
| FR-011 | Clear search resets without refresh | Met | Clear action described and in wireframes. |
| FR-012 | Filtering does not mutate source array | Met | DD-002 and state model (`allNotes` immutable). |
| FR-013 | No-match empty state | Met | Explicit empty-state wireframe. |
| FR-014 | No console errors on empty state | Partial | Mentioned as requirement, but no concrete approach to prevent/verify (tests/linting) beyond “don’t emit.” |
| NFR-001 | No CRUD/API regressions | Partial | Declared constraint; no compatibility strategy (e.g., versioning/contract tests) described. |
| NFR-002 | Backward compatible serialization changes | Partial | “Only add fields” guidance present, but needs confirmation of current frontend dependencies and DTO mapping plan. |
| NFR-003 | Automated tests for sorting | Partial | TODO present; test placement/types not defined. |
| NFR-004 | Automated tests for search | Partial | TODO present; test placement/types not defined. |

## Key gaps (prioritized)

### P0 — Resolve timestamp contract details (blocks implementation)
- **Fact:** Architecture explicitly states timestamp field names are unknown (OQ-001) while FR-006 requires timestamps in `GET /api/notes`.
- **Why it matters:** Frontend sort correctness depends on consistent field names and a parseable format.
- **Recommendation:**
  - Inspect the current `NoteResponse` and API output and decide the canonical fields (e.g., `createdAt`, `updatedAt` or existing equivalents).
  - Document the chosen names in `docs/requirements.md` (closing OQ-001) and update `docs/architecture.md` to match.

### P0 — Define stable sort tie-breakers (needed for FR-004)
- **Fact:** Tie-breakers are explicitly unspecified (OQ-002).
- **Risk:** Non-deterministic ordering when timestamps equal can make “stable across refresh” fail (even if data is identical).
- **Recommendation:** Define deterministic comparison rules, e.g.:
  1) primary key = selected sort field
  2) secondary key = title (case-insensitive)
  3) tertiary key = id
  Then implement consistently in UI sorting function.

### P1 — Clarify “stable across refresh” scope and persistence behavior
- **Fact:** FR-004 refers to default behavior; architecture only mentions consistency for default.
- **Ambiguity:** If user selects “Created” or “Title”, should selection persist across refresh? Not required, but could be implied by “across refresh.”
- **Recommendation:** Record a decision:
  - Option A (minimal): only guarantee deterministic ordering for default mode; do not persist user choice.
  - Option B: persist `sortMode` (and maybe `searchQuery`) in `localStorage`.

### P1 — Test strategy is not designed end-to-end
- **Fact:** Architecture has a TODO for NFR-003/NFR-004 but no plan.
- **Recommendation:** Define:
  - What level tests cover: unit tests for JS sort/filter functions; integration tests for API timestamps.
  - Where they run: existing Maven test suite; include deterministic test fixtures.

## Risks & mitigations (prioritized)

### P0 — API/DTO mismatch causing runtime errors
- **Fact:** Backend DTO fields are not specified; frontend expects timestamps.
- **Mitigation:** Add contract-level tests and/or update API module docs; add defensive frontend parsing (null-safe) per FR-005.

### P1 — Client-side performance degradation with large note sets
- **Fact:** Architecture chooses client-side filter/sort (DD-001).
- **Risk (inferred):** O(n log n) sorting on every keystroke can be sluggish with large note arrays.
- **Mitigation (still within scope):**
  - Compute derived arrays efficiently; avoid re-sorting if only query changes and sort mode unchanged.
  - Optional debounce (allowed per requirements as optional, not mandated).

### P1 — “No console errors” is easy to regress
- **Fact:** FR-014 requires no console errors on empty state.
- **Mitigation:** Add an automated UI/DOM test (or headless browser test) that exercises no-match path and asserts console output is clean; alternatively unit-test render function does not access elements that don’t exist.

### P2 — Backward compatibility regression in JSON serialization
- **Fact:** Architecture says “only add new fields if currently absent.”
- **Risk (inferred):** Changing types/format (e.g., timestamp format) could break parsing.
- **Mitigation:** Keep existing fields intact; add new timestamp fields only if needed; add backend tests that compare JSON shape.

## Over-engineering / simplification opportunities

- **No over-engineering detected** in the proposed architecture; it intentionally avoids new services/endpoints.
- Keep scope minimal: avoid introducing server-side search or pagination unless requirements expand.

## Open questions / decisions needed

1. **OQ-001:** What are the exact timestamp fields and formats returned by `GET /api/notes`? (Close by inspecting current API/DTO.)
2. **OQ-002:** What deterministic tie-breakers define “stable” sorting (FR-004)?
3. Should the selected sort mode (and/or search query) persist across refresh, or is determinism sufficient?
4. Where will automated tests live, and what is the minimum set to satisfy NFR-003/NFR-004?

## Next steps

1. **Update API contract documentation:** finalize timestamp field names + formats; update `docs/requirements.md` and `docs/architecture.md` accordingly.
2. **Implement deterministic sorting:** include tie-breakers; ensure missing timestamp handling.
3. **Implement search/filter + empty state:** ensure render path produces no console errors.
4. **Add tests:**
   - JS unit tests for filter/sort functions (all modes + case-insensitive match + no mutation).
   - Backend/integration tests verifying `GET /api/notes` includes timestamps and update modifies `updated` timestamp.
5. Re-run review once implementation PR is ready to validate real code vs design.
