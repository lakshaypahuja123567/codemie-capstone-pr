# Test Report – SimpleNote (SNPR)

Date: 2026-12-07

## What was done

### 1) Repo discovery (context used)
- App: **SimpleNote** (Spring Boot 3.4.1), static HTML/CSS/JS frontend, H2 database.
- Feature focus from README: **Searching and sorting notes** (client-side on `GET /api/notes` response) with tie-break rules.
- Jira project key (from README): **SNPR**.

### 2) BDD test design (Gherkin)
Created a tagged Gherkin suite covering search/sort behaviors:
- **File:** `tests/gherkin/notes-search-sort.feature`
- Tags included: `@smoke @regression @ui @api @e2e`

### 3) Implemented automated tests (module/service-level “API”)
Added additional automated regression coverage for the documented sort tie-break rules at the **pure JS logic level**.

**New/updated files:**
- `src/test/java/com/simnote/NotesViewTieBreakerJsTest.java`
  - Validates:
    - **updated sort** tie-break by **id desc** when `updatedAt` ties
    - **created sort** places notes with missing/invalid timestamps **last**
- `src/test/java/com/simnote/NodeScripts.java`
  - Added helper `runInline(String script)` to execute small node snippets using `node -e`.

> Note: an earlier attempt added tests that did not compile (wrong domain constructors / access modifiers). Those files were removed and replaced by the final JS-level tests above.

## Test execution

### Command executed
```powershell
mvn -B -Djacoco.skip=true test
```

Reason for `-Djacoco.skip=true`:
- In this environment the JaCoCo agent fails under Java 27 (previously observed): `Unsupported class file major version 71`.

### Results summary
- **Build:** PASS
- **Total tests:** 106
- **Passed:** 106
- **Failed:** 0
- **Errors:** 0
- **Skipped:** 0

Evidence:
- Maven log captured at: `docs/test-run-log.txt`
- Surefire reports at: `target/surefire-reports/`
  - New test report: `target/surefire-reports/com.simnote.NotesViewTieBreakerJsTest.txt`

## Notes / Observations
- The new tests validate the README’s explicit sorting rules as implemented in `src/main/resources/static/notes-view.js`.
- The overall suite includes Spring Boot integration tests, API/controller tests, DTO validation tests, and frontend JS tests executed via Node.

## Assumptions & gaps
- UI E2E (Playwright) was **not added** because this repo is not a Node-based Playwright project and selectors / UI test IDs are not defined in repo docs. The repo’s intended UI automation path appears to be the existing **DOM check** (`tests/dom/dom-check.mjs`) that drives Chrome against a running app.
- To run the DOM check manually:
  1. Start the app (`mvn spring-boot:run`) with `SIMPLENOTE_REMEMBER_ME_KEY` set.
  2. Run: `node tests/dom/dom-check.mjs` (optionally set `SIMPLENOTE_URL` / `CHROME_PATH`).
