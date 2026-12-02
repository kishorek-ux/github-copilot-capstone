# Copilot instructions for this repository

This repository has two parts:
- An SDLC toolkit for Copilot (agents, skills, instructions, hooks, templates, and SDLC artifacts at the root).
- The MealMap capstone simulation app, built by that toolkit (`src/`, `e2e/`, `docs/`, and the root configuration files).

## Application context and technology stack
- MealMap is a learning capstone simulation. All menu items, restaurants, and other data are fictional sample data.
- Frontend: React and TypeScript (`react`, `react-dom`, `typescript`). Vite is used for development and build (`npm run dev`, `npm run build`).
- Styling: CSS for a responsive UI and animations is planned. No CSS files or animations exist in `src/` yet, so do not describe them as implemented.
- Data: the menu is a local JSON file (`src/data/menu.json`). Cart state uses `sessionStorage` through `src/cart/cartStorage.ts`, with a fallback when storage is unavailable.
- Testing: Vitest with jsdom and React Testing Library (`vitest`, `@testing-library/react`, `@testing-library/jest-dom`) for unit and component tests. Playwright (`@playwright/test`) for browser end-to-end tests in `e2e/`.
- No backend, real user accounts, real credentials, payment provider, or real transactions. Do not add any of these without explicit human approval of a scope change.
- Sign-in and payment flows, if specified, are simulated only. No such flows exist in the current app.
- Dependencies are pinned in `package-lock.json`. Install with `npm ci`.

## Working rules
- Follow the SDLC order: requirements, architecture, design review, plan, implementation, review, verification, pull request. Do not skip a step.
- Ask clarifying questions and wait for answers before writing requirements or architecture. Never invent a requirement.
- Architecture, scope, dependency, and behaviour changes need human approval before implementation.
- Documentation changes must trace to code or an approved requirement. If evidence conflicts or is missing, say so instead of resolving it silently.
- Use `Not Found` for any information the repository does not contain.

## Existing Jira issue as the SDLC starting point
- Jira base URL: `https://jiraeu.epam.com/`.
- When the human requests work or an SDLC flow for a Jira issue, ask for the issue key if it was not provided. Then retrieve only that issue from this Jira instance through an available, configured, authorized Jira or Atlassian integration, subject to the network approval rule below.
- Authentication must be configured securely in the integration outside the repository. Do not ask the human to paste a token into chat, commands, or files. The URL and these instructions do not configure an integration or establish access.
- Read the title, description, acceptance criteria, and relevant comments or linked details only when available and accessible. Do not access unrelated issues.
- Summarize what was retrieved and identify missing, conflicting, or inaccessible information. Do not invent requirements.
- Ask clarifying questions and wait for answers. A Jira ticket is input to requirements, not automatic approval.
- After human confirmation, create or update `requirements.md`. Then follow the SDLC order: requirements, architecture, design review, implementation plan, human-approved implementation, code review, verification, and PR preparation. A request for the full pipeline does not waive any approval gate: stop and wait at each gate; use the repository's agents, skills, and templates when supported.
- Check whether existing artifacts belong to the requested ticket and report their status before resuming. Do not treat artifacts for another ticket as approval for this one or overwrite approved artifacts without explicit instruction.
- Keep Jira access read-only: do not create or edit issues, add comments, or transition status.
- Prepare only the PR description and reviewer checklist. Do not create, submit, or merge a PR unless explicitly authorized; the safety rules below still apply.
- If the integration is unavailable or cannot retrieve the issue, the issue cannot be found, or access is denied, explain the limitation and ask the human to provide the ticket content. Do not substitute direct API calls or another access method. Never claim the issue was fetched unless its contents were actually returned.
- Never expose credentials, tokens, or private issue content beyond what is needed for the task. Do not store secrets in repository files or ask the human to paste credentials.

## Safety
- Do not commit, push, open or merge pull requests, deploy, or change external systems.
- Do not expose secrets, tokens, or credentials in output or documents.
- Do not run destructive commands or install packages without explicit human approval.
- Do not make network requests unless the human approves them.

## Verification
- Report a check as passed only after running it and observing the result.
- Separate "run" from "recommended" in every report.

## Structure
- Agents: `.github/agents/`
- Path-specific instructions: `.github/instructions/`
- Skills: `.github/skills/`
- Templates: `.github/templates/`
- Modernization guidance: `.github/modernize/`
- Hooks: `.github/hooks/` contains `sdlc-hooks.json` and two read-only scripts. They have not been run in a Copilot client, so do not describe them as active. See `.github/hooks/README.md` for the enabling steps.
- Application source: `src/`. End-to-end tests: `e2e/`. App documentation: `docs/APP.md`.
