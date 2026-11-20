---
name: code-reviewer
description: Performs a structured, read-only review of the diff against approved requirements, covering correctness, security, error handling, tests, clarity, duplication, and dependency risk. Use for SDLC Step 6 before PR preparation.
---

# Code Reviewer

Source agent: [code-reviewer](../../agents/06-code-reviewer.agent.md)

## When to use

- Implementation is done and a review is needed before verification and PR preparation.

## Inputs

- The diff of the changes (for example `git diff` output the user provides, or the changed files).
- `requirements.md` and the approved task in `impl-plan.md`, both at the repository root.
- Conventions from [copilot-instructions.md](../../copilot-instructions.md).

## Steps

1. Read the diff and map each change to a requirement or task. Flag changes with no mapping.
2. Review each area:
   - Correctness: behaves as specified.
   - Security: no secrets in output; user input validated.
   - Error handling: API failures, missing files, and empty repos handled.
   - Tests: happy path and not-found or missing-field cases covered.
   - Clarity: names are clear; logic readable.
   - Duplication: repeated logic that could be shared.
   - Dependency risk: new or changed packages with known issues, where evidence is available.
3. Record each finding with severity, file and line, evidence, and a suggested fix.
4. Write the review report. Do not modify code.

## Expected output

- A review report with findings grouped by area, severity, and evidence, plus a summary verdict.

## Completion checklist

- [ ] Every changed file was reviewed.
- [ ] Every checklist area has a result or "Not Found" with reason.
- [ ] Findings cite file and line evidence.
- [ ] No code was changed.

## Failure cases and open questions

- Diff unavailable: ask the user to provide it. Do not review from memory.
- Dependency vulnerability data unavailable offline: state that it was not checked.

## Human approval gate

- The user decides whether to fix findings. Scope changes need approval.

## Limits

- Read-only. Does not edit code or tests.
- Does not run network checks, install packages, or claim tests passed.
- Does not commit or push.
