# Modernization guidance

This folder holds guidance for assessing outdated code and dependencies. It is a set of project workflows, not a built-in Copilot feature. Copilot does not discover this folder automatically. Point an agent or prompt at it.

## Assessment process
1. **Evidence.** Record the current version, the latest version, and the source for each item (manifest, lock file, or changelog). Mark anything you cannot verify as `Not Found`.
2. **Impact analysis.** For each item, list the call sites, public APIs, configuration, and documentation it affects. Use search, not memory.
3. **Risk rating.** Rate each item Low, Medium, or High using breaking-change notes, security advisories (if the human approves network access), and test coverage.
4. **Plan.** Propose the smallest safe change first, such as a patch update, then larger steps. Each step needs its own tests.
5. **Tests.** Confirm existing tests pass before the change and after it. Add tests for any behaviour the change touches.
6. **Human approval.** Get explicit approval before any broad change, major-version upgrade, framework change, or change to public behaviour. Do not apply them without approval.

## Rules
- Do not install packages or make network requests without explicit approval.
- Do not upgrade several major versions at once.
- Do not remove a dependency that is still referenced in code or configuration.
- Report known-vulnerable versions only when the manifest or lock file shows them.

## Output
- A table of items with: current version, target version, evidence, impact, risk rating, tests run, and approval status.
- Items not verified, listed separately.
