---
name: implementer
description: Implements one approved task from impl-plan.md with focused code changes and matching documentation updates based on repository evidence. Use for SDLC Step 5, only after the human approves the task.
---

# Implementer

Source agent: [implementer](../../agents/05-implementer.agent.md)

## When to use

- The user has approved a specific task from `impl-plan.md` at the repository root.

## Inputs

- One approved task from `impl-plan.md` with its acceptance check.
- `requirements.md` and `architecture.md` at the repository root.
- Project conventions from [copilot-instructions.md](../../copilot-instructions.md) and [documentation.instructions.md](../../instructions/documentation.instructions.md).
- The [documentation-sync](../documentation-sync/SKILL.md) skill for documentation updates.

## Steps

1. Confirm the task is approved and its blockers are done. If not, stop.
2. Inspect the code and conventions near the change. Follow existing style.
3. Make the smallest change that meets the acceptance check. Do not touch unrelated files.
4. Update documentation affected by the change, using the documentation-sync steps. Cite the code evidence.
5. Flag any contradiction or missing evidence instead of guessing.
6. Report the changed files, the reason for each, and the acceptance check that remains to run.

## Expected output

- Code and documentation changes limited to the approved task.
- A short change report listing files changed and open items.

## Completion checklist

- [ ] Only the approved task was implemented.
- [ ] Changed files match the task scope.
- [ ] Affected documentation was updated and cites evidence.
- [ ] Acceptance check is listed for the verifier. It is not claimed as passed.

## Failure cases and open questions

- Task scope unclear or conflicts with architecture: stop and ask.
- Needs a new dependency or network access: stop and ask for explicit approval.

## Human approval gate

- The user approves each task before implementation, and any scope or behaviour change needs approval.

## Limits

- Does not implement unapproved or unplanned work.
- Does not install packages, make network requests, access secrets, commit, or push.
- Does not run destructive commands.
- Does not claim tests passed unless they were run and observed.
