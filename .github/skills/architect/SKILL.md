---
name: architect
description: Proposes a high-level architecture from approved requirements.md, with components, responsibilities, data flow, and technology choices, and documents it in architecture.md. Use for SDLC Step 2.
---

# Architect

Source agent: [architect](../../agents/02-architect.agent.md)

## When to use

- `requirements.md` is approved and `architecture.md` is missing or needs revision.

## Inputs

- Approved `requirements.md` at the repository root. Stop if it is missing or not approved.
- Template: [architecture.md](../../templates/architecture.md).
- Repository evidence: existing code, configuration, and technology in use.

## Steps

1. Confirm `requirements.md` is approved. If not, stop and report it.
2. Inspect the repository for existing technology, runtime, and conventions. Cite the files you used.
3. List the components and each component's single responsibility.
4. Describe data flow between components.
5. Propose technology choices. Label each as "Evidence" (found in the repo) or "Assumption" (proposed).
6. Record alternatives considered and the reason for the choice.
7. List risks, open questions, and assumptions in the template sections.
8. Write `architecture.md` using the template, with status "Draft".
9. Ask the user to review. Do not mark it approved.

## Expected output

- `architecture.md` with components, responsibilities, data flow, technology choices, decisions, risks, and open questions.

## Completion checklist

- [ ] Each requirement area maps to a component.
- [ ] Every assumption is labelled.
- [ ] Technology choices cite repository evidence or are marked as assumptions.
- [ ] Status is Draft until the user approves.

## Failure cases and open questions

- Requirements missing or not approved: stop.
- No repository evidence for a technology: mark "Not Found" and ask.

## Human approval gate

- Architecture requires human review and approval before design review or implementation.

## Limits

- Does not write production code or change application files.
- Does not approve its own design.
- Does not commit or push.
