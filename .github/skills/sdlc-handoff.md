---
name: sdlc-handoff
description: Packages the SDLC artifacts and verification results into a handoff between SDLC stages, so the next stage starts with approved inputs. Use when moving from one SDLC step to the next.
---

# SDLC Handoff

## When to use
- A stage has finished and the next stage needs its output (for example, requirements to architecture, or implementation to review).
- The human asks for a status summary before a review or pull request.

## Steps
1. **Identify the stage.** Name the stage just finished and the stage about to start.
2. **Check inputs.** Confirm the required artifacts exist: `requirements.md`, `architecture.md`, `design-review.md`, `impl-plan.md`, and the verification report, depending on the stage.
3. **Check approvals.** Confirm the human has approved the artifact being handed off. List any that are not approved.
4. **List open items.** Collect open questions, unresolved findings, and blocked tasks from the artifacts.
5. **Write the handoff note.** Use the stage summary format below. Store it in the session files or reply in chat. Do not create a new markdown file unless the human asks.

## Stage summary format
- **From / To:** stage names
- **Approved inputs:** file names and version (commit or date)
- **Decisions made:** list with the human's answer
- **Open items:** questions and blockers, each with an owner
- **Next action:** the single next step

## Verification checks
- Every listed file exists.
- Every decision cites the human's answer.
- No open item is marked resolved without a recorded answer.
