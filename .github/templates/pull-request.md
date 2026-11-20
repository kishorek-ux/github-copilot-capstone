# <Short, imperative title of the change>

## What was built and why
<One or two paragraphs. Link to the requirement IDs (FR-, NFR-) and the architecture section.>

## Changes made
| File | Change type (added / modified / deleted) | Reason |
|---|---|---|
| | | |

## Test evidence
Paste the actual output of each check that was run. Do not list a check that was not run.

| Check (command) | Run? (Yes / No) | Result (exit code, pass/fail counts) | Output or CI link |
|---|---|---|---|
| | | | |

Checks not run, and why:
- <Not run: reason.>

## Affected documentation
| Document | Updated? | Evidence (file and line) |
|---|---|---|
| | | |

## Known limitations
- <Anything marked `Not Found`, out of scope, or not verified.>
- <Open questions or design findings still unresolved.>

## Reviewer checklist
The reviewer must complete each item before approving.
- [ ] The change matches the approved requirements and architecture.
- [ ] Every changed file appears in "Changes made" with a reason.
- [ ] Test evidence shows real output, not recommendations.
- [ ] Secrets, tokens, and credentials are not present in the diff or output.
- [ ] User input is validated, and error cases are handled.
- [ ] Tests cover the happy path and the Not Found or missing-field cases.
- [ ] Affected documentation is updated and its links resolve.
- [ ] No new dependency was added without approval, and no known-vulnerable version is introduced.
- [ ] Known limitations are acceptable for this merge.
