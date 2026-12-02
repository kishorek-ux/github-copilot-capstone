---
name: sdlc-orchestrator
description: Guides the Automated Documentation Sync SDLC from requirements to PR preparation. Use to find the current stage, check artifact approval, and decide the next specialist step without overwriting approved work.
---

# SDLC Orchestrator

Source agent: [sdlc-orchestrator](../agents/00-sdlc-orchestrator.agent.md)

## When to use

- Starting or resuming the SDLC workflow in this repository.
- Deciding which stage comes next, or whether a stage can start.
- Tracking open questions and approval gates across stages.

## Inputs

- Repository artifacts at the root: `requirements.md`, `architecture.md`, `design-review.md`, `impl-plan.md`, `pr-description.md`, if present.
- [copilot-instructions.md](../copilot-instructions.md) for repository-wide rules.
- The [sdlc-handoff](sdlc-handoff.md) skill for stage summaries and approval checks.

## Steps

1. For a Jira ticket, follow the starting-point rules in [copilot-instructions.md](../copilot-instructions.md), including network approval, read-only authorized integration access, and ticket clarification. Inspect which artifacts exist and whether they belong to the requested ticket. Do not assume approval from existence alone.
2. Read each artifact's status field and approver line. Report "unclear" when they are missing.
3. Identify the current stage: the first stage whose artifact is missing or unapproved.
4. Summarise progress: completed artifacts, open questions, blockers, next action.
5. Ask the user whether to continue, revise, or restart. Never overwrite approved work.
6. For the next stage, follow the matching specialist skill (see the mapping in [.github/README.md](../README.md)). If skill or agent handoff is not available, follow that specialist's guidance directly and say so.
7. Pause at each gate for human approval.

## Expected output

- A stage table: stage, artifact, exists (yes/no), status (approved / draft / unclear), reviewer.
- Open questions and blockers.
- One recommended next action, and the question to ask the user.

## Completion checklist

- [ ] Every artifact was inspected, not assumed.
- [ ] Current stage is stated with the reason.
- [ ] Open questions are listed.
- [ ] The user was asked before any stage was started or revised.

## Failure cases and open questions

- Artifact missing: stop at the earlier stage.
- Status unclear or contradictory: report it and ask the user.
- Approval requested without a human reviewer: do not treat it as approved.

## Human approval gates

- Requirements, architecture, scope, implementation start, and PR content each need explicit user approval.

## Limits

- Coordinates only. Does not write the detailed procedure of a specialist; follow that specialist's skill or agent.
- Does not commit, push, create or merge PRs, deploy, install packages, access secrets, or run destructive commands. Jira network access requires explicit approval and an authorized integration.
- Does not claim tests passed unless they were run and observed.
