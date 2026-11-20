# Hooks

**Status: configured, not tested in a Copilot client.** Two read-only hooks are defined in [sdlc-hooks.json](./sdlc-hooks.json). Their format was checked against the Copilot hooks documentation. Neither hook has been run inside VS Code or Copilot CLI.

## Client and version assumptions
- **Target:** VS Code Copilot agent mode. The same hook format is documented for Copilot CLI and cloud agent.
- **Format:** `version: 1`, camelCase events (`sessionStart`, `postToolUse`), `type: "command"`, `cwd` relative to the repo root, and `timeoutSec`.
- **Protocol:** JSON event on stdin. Exactly one JSON object on stdout. Diagnostics go to stderr. Only `additionalContext` is used.
- **Tool names:** the `postToolUse` matcher (`edit|create|apply_patch`) assumes these tool names. Confirm them in your client version. Names that differ will not trigger the reminder.
- **Runtime:** Node.js, using only built-in `fs` and `path` modules. No npm packages.

## Files
| File | Event | Behaviour |
|---|---|---|
| [sdlc-hooks.json](./sdlc-hooks.json) | Configuration | Registers both hooks. |
| [session-start.cjs](./session-start.cjs) | `sessionStart` | Reports which SDLC artifacts exist at the repo root and suggests the next stage. |
| [after-tool-use.cjs](./after-tool-use.cjs) | `postToolUse` | After an edit-type tool runs, adds a general reminder to review docs and tests. |

## Session start hook
- Reads only the `Status`, `Review status`, and `Approved by / date` lines of `requirements.md`, `architecture.md`, `design-review.md`, and `impl-plan.md` at the repo root. It does not print file contents.
- Approval rules:
  - `requirements.md` and `architecture.md` count as approved only when `Status` is `Approved` and `Approved by / date` holds a real value.
  - `impl-plan.md` has no approver field in its template, so `Status: Approved` is the signal. This is an assumption.
  - `design-review.md` is reported as "review complete" when `Review status` is `Complete`. This is not an approval.
  - Placeholder values such as `Draft | Approved` are reported as unclear.
  - Existence alone is never treated as approval.
- It does not edit files, and it does not claim any stage is complete.

## After tool use hook
- Runs only for `edit`, `create`, and `apply_patch` tools.
- Adds a general reminder to review documentation and tests. It does not list changed files, because the event does not reliably identify them.
- Does not print tool arguments, results, prompts, or file contents.
- Shell commands that change files (`bash` / `powershell`) are not matched. Review docs and tests manually after those.

## Enabling and checking
1. Open the repo in VS Code with the Copilot chat extension and agent mode.
2. Check that the hooks are listed. Use the Agent Customizations editor or `/hooks`, and confirm the workspace hook file is loaded.
3. If VS Code asks you to trust workspace hooks, review the commands before you accept.
4. Start a new chat session. The session-start summary should appear as context to the model.
5. Ask the agent to make a small edit in a scratch file, then check that the reminder appears in its context.

These steps have not been run. Record the result in the PR when you test them.

## Safety limits
- Read-only and local. No network calls, package installs, secret access, commits, pushes, PR actions, deployments, or destructive commands.
- Hooks are a convenience reminder, not a security boundary and not a replacement for the [SDLC orchestrator](../agents/00-sdlc-orchestrator.agent.md) or the specialist agents.
- Hook output reaches the model as context. It may not be shown in the chat UI, so the reminder can be missed.
- Timeouts and malformed output fail open. The hooks print `{}` on error.

## Manual fallback
If hooks are disabled or unsupported in your client:
- Run the `sdlc-orchestrator` agent at the start of a session to check artifact status.
- Run the `documentation-sync` skill after any change that alters behaviour, an API, or configuration.
- Run the `verifier` agent before a pull request.

Also run the `code-reviewer` agent before a pull request.
