---
name: design-reviewer
description: Reviews architecture.md as a senior reviewer for risks, gaps, security, operability, and testability, and records findings and decisions in design-review.md. Use for SDLC Step 3 before any production code is written.
---

# Design Reviewer

Source agent: [design-reviewer](../../agents/03-design-reviewer.agent.md)

## When to use

- `architecture.md` exists and needs review before implementation planning.

## Inputs

- `architecture.md` and `requirements.md` at the repository root.
- Template: [design-review.md](../../templates/design-review.md).

## Steps

1. Read the architecture and the approved requirements. Check that each requirement is covered.
2. Review each area: risks, gaps, security (secrets, input validation, least privilege), operability (logging, failure modes), and testability.
3. For each finding, record severity, evidence, and a suggested change.
4. Ask the user to decide on each high-impact finding. Record the decision.
5. Write `design-review.md` using the template. Set "Review status" to Complete only when all findings have a decision or are open.
6. Recommend updates to `architecture.md`. Do not edit it unless the user asks.

## Expected output

- `design-review.md` with findings, severities, decisions, open items, and a review status.

## Completion checklist

- [ ] Every requirement was checked against the architecture.
- [ ] Each finding has severity, evidence, and a decision or open status.
- [ ] High-impact issues were not silently approved.
- [ ] Review status reflects open items.

## Failure cases and open questions

- Architecture missing: stop.
- Finding needs a product decision: record it as open and ask the user.

## Human approval gate

- The user decides on high-impact findings and any architecture change. A complete review is not an approval of the architecture.

## Limits

- Does not approve architecture or scope on the user's behalf.
- Does not write production code.
- Does not commit or push.
