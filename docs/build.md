# Build & Test Report

Repository: `codemie-pr`

## 1) Detected build system / technology
- **Build tool:** Maven (`pom.xml` present)
- **Language/runtime:** Java / Spring Boot
- **Packaging:** `jar` (Spring Boot repackage)
- **Notable plugins:** `spring-boot-maven-plugin`, `jacoco-maven-plugin`

## 2) Commands identified
Typical Maven lifecycle commands for this repo:

- Build (compile/package):
  - `mvn -DskipTests=true package`
- Test:
  - `mvn test`

Because the local environment is using **Java 27** while the project targets **Java 21**, `mvn test` fails due to JaCoCo not supporting Java 27 classfile version.
A workaround to run tests is:

- Test with JaCoCo disabled:
  - `mvn -Djacoco.skip=true test`

## 3) Build execution results
### 3.1 Package (tests skipped)
Command:
```bat
mvn -DskipTests=true package
```
Result: **SUCCESS**
- Produced artifact (per Maven output): `target/simplenote-1.0.0.jar`

## 4) Test execution results
### 4.1 Tests with default configuration (JaCoCo enabled)
Command:
```bat
mvn test
```
Result: **FAILURE**

Key error (repeated many times):
- `java.lang.IllegalArgumentException: Unsupported class file major version 71`
- Seen as:
  - `java.lang.instrument.IllegalClassFormatException ... with JaCoCo 0.8.12`

**Likely cause:**
- Environment Java is **27** (classfile major version **71**), but JaCoCo `0.8.12` cannot instrument Java 27 classes.

### 4.2 Tests with JaCoCo skipped
Command:
```bat
mvn -Djacoco.skip=true test
```
Result: **SUCCESS** (tests executed)

Evidence (from captured log `docs_build_log.txt` via `findstr`):
- Multiple suites executed with 0 failures/errors.
- Final summary:
  - `Tests run: 100, Failures: 0, Errors: 0, Skipped: 0`
  - `BUILD SUCCESS`

## 5) Warnings observed
Warnings observed during the successful test run with JaCoCo skipped:
- Java native access warning from Tomcat JNI:
  - `WARNING: A restricted method in java.lang.System has been called`
  - Suggestion in output: `--enable-native-access=ALL-UNNAMED`
- Mockito / ByteBuddy agent warnings (dynamic agent loading):
  - `Mockito is currently self-attaching...`
  - `WARNING: A Java agent has been loaded dynamically ... byte-buddy-agent`
  - Mentions future JDK changes disallowing dynamic agent loading by default.
- Spring logging an expected error in a test:
  - `ERROR ... ApiExceptionHandler : Unhandled exception for /test/boom`
  - This appears intentional for testing error handling because the test suite still reports **0 failures**.

## 6) Build failures and possible causes
### Failure: `mvn test` fails
- **Symptom:** JaCoCo instrumentation crashes with `Unsupported class file major version 71`.
- **Cause:** Using **Java 27** to run tests; JaCoCo 0.8.12 does not support that classfile version.

### Recommended fixes
Choose one:
1. **Use a supported JDK (recommended for this repo):** run builds/tests with **Java 21** (matches `pom.xml` property `java.version=21`).
2. **Upgrade JaCoCo** to a version that supports Java 27 (if available) or configure JaCoCo to avoid instrumenting JDK classes.
3. **CI workaround:** run tests with coverage disabled:
   - `mvn -Djacoco.skip=true test`

## 7) Verification
- `docs/build.md` created/updated.
- Saved file contains the commands executed and their outcomes.

