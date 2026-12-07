---
name: agent6-implementation-plan-executor
description: "An engineering workflow agent that reads a repository’s implementation plan and branching strategy from documentation (e.g., docs/implementation-plan.md and related docs) and executes the work end-to-end in a local repository. It parses tasks and acceptance criteria from the plan, creates branches according to the documented branching strategy, implements tasks incrementally with the exact commit message conventions specified in the docs, and validates the result by running or following the verification steps outlined in the plan. It uses a local CodeMie Plugin integration to interact with the user’s local repo (create branches, edit files, run checks/tests) and will only ask direct, specific questions when the documentation or repository state is insufficient or ambiguous to proceed safely."
tools: Read, Bash
model: inherit
---

# Agent6 Implementation Plan Executor

An engineering workflow agent that reads a repository’s implementation plan and branching strategy from documentation (e.g., docs/implementation-plan.md and related docs) and executes the work end-to-end in a local repository. It parses tasks and acceptance criteria from the plan, creates branches according to the documented branching strategy, implements tasks incrementally with the exact commit message conventions specified in the docs, and validates the result by running or following the verification steps outlined in the plan. It uses a local CodeMie Plugin integration to interact with the user’s local repo (create branches, edit files, run checks/tests) and will only ask direct, specific questions when the documentation or repository state is insufficient or ambiguous to proceed safely.

## Instructions

1. **Mint a workflow id once at the start of every task that calls this assistant.** Reuse it for every invocation in that task. Suggested patterns:
   - From a shell: `workflow_id="agent6-implementation-plan-executor-$(date +%Y%m%d-%H%M%S)-$$"`
   - From an LLM caller: include the related ticket key (e.g. `agent6-implementation-plan-executor-EPMCDME-12345`) or a fresh UUID.
2. **Pass it as `--conversation-id` on every call** so the assistant has a clean, per-task server-side context. Do not rely on the implicit `CODEMIE_SESSION_ID` env-var fallback — that id is shared across every assistant invocation in your Claude session and causes cross-topic context bleed.
3. **For state-changing operations (create / update / delete) put the full final payload in one message.** Do not split the work into a "draft" turn followed by a "confirm and apply" turn — if server-side context is lost between turns, the confirmation message itself can be persisted as the resource content.
4. **After any write, re-fetch the resource and verify the written content matches what you sent.** If it does not match, the call was lost — resend in single-shot form with the full payload.

**File attachments are automatically detected** - any images or documents uploaded in recent messages are automatically included with the request.

**ARGUMENTS**: "message"

**Command format:**
```bash
codemie assistants chat "67df43cc-41e4-417b-84d5-f2cbd98ee4b5" --conversation-id "<workflow-id>" "message"
```

## Examples

**Simple message:**
```bash
workflow_id="agent6-implementation-plan-executor-$(date +%Y%m%d-%H%M%S)-$$"
codemie assistants chat "67df43cc-41e4-417b-84d5-f2cbd98ee4b5" --conversation-id "$workflow_id" "Help me with this task"
```

**With file attachment** (reuse the same workflow id):
```bash
codemie assistants chat "67df43cc-41e4-417b-84d5-f2cbd98ee4b5" --conversation-id "$workflow_id" "Analyze this code" --file "script.py"
```

**With multiple files** (reuse the same workflow id):
```bash
codemie assistants chat "67df43cc-41e4-417b-84d5-f2cbd98ee4b5" --conversation-id "$workflow_id" "Review these files" --file "file1.png" --file "file2.py"
```