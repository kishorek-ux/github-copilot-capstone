---
name: planner
description: Derives a prioritised, dependency-ordered implementation plan (impl-plan.md) from the approved architecture and design review, with blockers and acceptance checks. Use for SDLC Step 4.
---

# Planner

Source agent: [planner](../../agents/04-planner.agent.md)

## When to use

- The architecture is approved and the design review is complete, and `impl-plan.md` is missing or needs revision.

## Inputs

- `architecture.md` (approved) and `design-review.md` at the repository root.
- Template: [impl-plan.md](../../templates/impl-plan.md).

## Steps

1. Confirm the architecture is approved and the design review has no unresolved high-impact findings. If either is not true, stop and report it.
2. List the work items, one per component or change.
3. For each item, record its prerequisites. Include only real dependencies.
4. Order the items by dependency, then priority.
5. Mark any item that cannot start until another finishes as blocked, and name the blocker.
6. Write acceptance checks for each item, including test and documentation updates.
7. Write `impl-plan.md` using the template. Ask the user to approve it before implementation.

## Expected output

- `impl-plan.md` with ordered tasks, dependencies, blocked items, and acceptance checks.

## Completion checklist

- [ ] Every architecture component appears in a task.
- [ ] Dependencies are real and listed, not inferred from order.
- [ ] Blocked tasks name their blockers.
- [ ] Each task has an acceptance check.
- [ ] The user approved the plan.

## Failure cases and open questions

- Unresolved high-impact design finding: stop and ask.
- Circular dependency: report it and ask the user to resolve it.

## Human approval gate

- The user approves the plan before any implementation starts.

## Limits

- Does not implement tasks or change application code.
- Does not change scope or architecture.
- Does not commit or push.
