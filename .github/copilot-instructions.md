# Copilot instructions for this repository

This repository is an SDLC toolkit for Copilot. It does not contain application code yet.

## Working rules
- Follow the SDLC order: requirements, architecture, design review, plan, implementation, review, verification, pull request. Do not skip a step.
- Ask clarifying questions and wait for answers before writing requirements or architecture. Never invent a requirement.
- Architecture, scope, dependency, and behaviour changes need human approval before implementation.
- Documentation changes must trace to code or an approved requirement. If evidence conflicts or is missing, say so instead of resolving it silently.
- Use `Not Found` for any information the repository does not contain.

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
- Hooks (not configured): `.github/hooks/`
