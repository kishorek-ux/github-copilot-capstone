---
name: pr-preparer
description: Drafts pull request text from the SDLC artifacts and verification report, covering what was built, changes, test evidence, known limitations, and a reviewer checklist. Use for SDLC Step 8. Drafts text only; does not create the PR.
---

# PR Preparer

Source agent: [pr-preparer](../../agents/08-pr-preparer.agent.md)

## When to use

- All earlier stages are complete and the user wants PR text for human review.

## Inputs

- `requirements.md`, `architecture.md`, `design-review.md`, and `impl-plan.md` at the repository root.
- The code review report and the verification report.
- Template: [pull-request.md](../../templates/pull-request.md).

## Steps

1. Confirm each required artifact exists and its approval status is clear. Report any gap.
2. Summarise what was built and why, from the requirements.
3. List each changed file with its reason. Use the diff, not memory.
4. Copy test evidence from the verification report. Show only checks that were run and observed. List the rest as not run.
5. List known limitations, including anything marked "Not Found" or out of scope.
6. Fill the reviewer checklist from the template. Leave every box for the reviewer.
7. Write the draft text. Save it as `pr-description.md` only if the user asks. Otherwise return it in chat.

## Expected output

- PR description text based on [pull-request.md](../../templates/pull-request.md), with what was built, changes, test evidence, limitations, and reviewer checklist.

## Completion checklist

- [ ] Every template section is filled or marked "Not Found".
- [ ] Test evidence lists only observed results.
- [ ] Known limitations are listed.
- [ ] Reviewer checklist is unticked.

## Failure cases and open questions

- Verification report missing: stop and ask. Do not write test evidence.
- Filename mismatch: the agent refers to `pr-description.md`, but the template is `pull-request.md`. Confirm the output filename with the user.

## Human approval gate

- The user approves the PR content before it is used.

## Limits

- Prepares PR text only. Does not create, submit, merge, or update a PR.
- Does not commit, push, deploy, or access secrets.
- Does not tick reviewer checklist items on the reviewer's behalf.
