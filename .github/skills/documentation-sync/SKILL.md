---
name: documentation-sync
description: Updates documentation to match code, configuration, or API changes, using only repository evidence and flagging any uncertainty. Use after a change alters behaviour, an API, or configuration.
---

# Documentation Sync

## When to use
- A code, API, configuration, or behaviour change may make existing documentation wrong.
- The human asks to check documentation against the code.

## Steps
1. **Identify changes.** List changed files from the diff (or the file list the human gives). Note any changed route, function signature, config key, environment variable, command, or default.
2. **Find affected docs.** Search Markdown files for each changed name. Include `readme.md`, `.github/**/*.md`, and any docs the human names.
3. **Gather evidence.** For each claim in an affected doc, read the code that proves it. Record the file and line.
4. **Classify each claim:**
   - **Matches:** no change needed.
   - **Outdated:** the code shows a different value or behaviour. Update the doc and cite the evidence.
   - **Contradiction:** the code and an approved requirement disagree. Do not edit. Report it.
   - **Not Found:** the repository has no evidence. Mark it `Not Found`. Do not guess.
5. **Edit.** Change only the outdated claims. Keep the document's structure and style.
6. **Check links.** Confirm every relative link in the edited files points to an existing file.

## Expected output
- Edited documents, with a change list: file, section, old value, new value, evidence.
- A "Needs human decision" list for contradictions and Not Found items.

## Verification checks
- Each changed claim has a file and line reference.
- No new claims were added without evidence.
- Relative links resolve. State which checks were actually run.
