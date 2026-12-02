# Copilot SDLC toolkit

This folder contains the Copilot configuration for the capstone's Agentic SDLC workflow. It covers requirements through pull request, and keeps documentation in sync with code.

## Structure
| Path | Purpose |
|---|---|
| [copilot-instructions.md](./copilot-instructions.md) | Repository-wide rules: SDLC order, safety, verification. Applies to all Copilot chat. |
| [instructions/documentation.instructions.md](./instructions/documentation.instructions.md) | Applies to Markdown files only (`applyTo: "**/*.md"`). |
| [agents/](./agents/) | One agent per SDLC job, numbered in flow order (`00` orchestrator, `01`–`08` stages), plus the [sdlc-orchestrator](./agents/00-sdlc-orchestrator.agent.md) that coordinates them. Select agents from the agent dropdown. |
| [skills/](./skills/) | Repeatable workflows: one skill per SDLC agent (see [Skills](#skills)), plus [documentation-sync](./skills/documentation-sync.md) and [sdlc-handoff](./skills/sdlc-handoff.md). |
| [templates/](./templates/) | Starter documents for each SDLC artifact. |
| [modernize/](./modernize/README.md) | Guidance for assessing and upgrading outdated code and dependencies. Not a built-in Copilot feature. |
| [hooks/](./hooks/README.md) | Two read-only hooks: a session-start stage summary and an after-tool-use review reminder. Validated with fixture data only, not run in a Copilot client. |

## Agents and SDLC steps
| SDLC step | Agent | Input | Output |
|---|---|---|---|
| 1. Requirements | [requirements-analyst](./agents/01-requirements-analyst.agent.md) | User story | `requirements.md` |
| 2. Architecture | [architect](./agents/02-architect.agent.md) | `requirements.md` | `architecture.md` |
| 3. Design review | [design-reviewer](./agents/03-design-reviewer.agent.md) | `architecture.md` | `design-review.md` |
| 4. Planning | [planner](./agents/04-planner.agent.md) | Approved architecture | `impl-plan.md` |
| 5. Implementation | [implementer](./agents/05-implementer.agent.md) | One approved task | Code and doc changes |
| 6. Review | [code-reviewer](./agents/06-code-reviewer.agent.md) | Diff and requirements | Review report |
| 7. Verify | [verifier](./agents/07-verifier.agent.md) | Verification commands | Verification report |
| 8. Pull request | [pr-preparer](./agents/08-pr-preparer.agent.md) | All artifacts | `pr-description.md` |

### Orchestrator
The [sdlc-orchestrator](./agents/00-sdlc-orchestrator.agent.md) agent runs the eight stages above in order. It does not replace the specialists. For each stage it:
- checks that the previous stage's artifact exists and is approved,
- hands off to the specialist for that stage, or follows the specialist's file itself if handoff is unavailable (and says so),
- pauses at human gates, such as approving requirements, architecture, the plan, and the PR description,
- tracks the current stage, completed artifacts, open questions, and next action,
- on return, asks whether to continue, revise, or restart, and never overwrites approved work.

Select **sdlc-orchestrator** to run the whole workflow, or select a specialist to work on one stage.

## Skills
Each agent has a matching skill with the same procedure in a checklist form. The agent defines the role and limits. The skill gives the ordered steps, outputs, and checks.

| Agent | Skill | Use for |
|---|---|---|
| [sdlc-orchestrator](./agents/00-sdlc-orchestrator.agent.md) | [sdlc-orchestrator](./skills/sdlc-orchestrator.md) | Finding the current stage and gates |
| [requirements-analyst](./agents/01-requirements-analyst.agent.md) | [requirements-analyst](./skills/requirements-analyst.md) | Step 1 questions and `requirements.md` |
| [architect](./agents/02-architect.agent.md) | [architect](./skills/architect.md) | Step 2 `architecture.md` |
| [design-reviewer](./agents/03-design-reviewer.agent.md) | [design-reviewer](./skills/design-reviewer.md) | Step 3 `design-review.md` |
| [planner](./agents/04-planner.agent.md) | [planner](./skills/planner.md) | Step 4 `impl-plan.md` |
| [implementer](./agents/05-implementer.agent.md) | [implementer](./skills/implementer.md) | Step 5 one approved task |
| [code-reviewer](./agents/06-code-reviewer.agent.md) | [code-reviewer](./skills/code-reviewer.md) | Step 6 read-only review |
| [verifier](./agents/07-verifier.agent.md) | [verifier](./skills/verifier.md) | Step 7 authorised checks and report |
| [pr-preparer](./agents/08-pr-preparer.agent.md) | [pr-preparer](./skills/pr-preparer.md) | Step 8 PR text only |

**Relationship to the existing skills:**
- [documentation-sync](./skills/documentation-sync.md) is a shared procedure. The implementer and verifier skills refer to it for documentation updates. It is not repeated in them.
- [sdlc-handoff](./skills/sdlc-handoff.md) is a shared procedure for stage summaries and approval checks. The orchestrator skill refers to it.

**How to invoke:** In VS Code Copilot Chat, type `/` followed by the skill name, for example `/planner`, and add any extra context after it. Project skills in `.github/skills/` are also loaded by relevance. Whether the model selects a skill automatically for a given prompt has not been verified in this repository, so invoke skills explicitly.

**Layout caveat:** The VS Code agent-skills documentation describes one folder per skill, containing `SKILL.md`, with the folder name matching `name`. This repository uses flat files (`skills/<name>.md`) as requested. The flat layout is not documented, so confirm that `/<name>` appears in Copilot Chat before relying on it. If it does not, move each file to `skills/<name>/SKILL.md` and update the links above.

Each artifact has a matching template in [templates/](./templates/):
- [requirements.md](./templates/requirements.md)
- [architecture.md](./templates/architecture.md)
- [design-review.md](./templates/design-review.md)
- [impl-plan.md](./templates/impl-plan.md)
- [pull-request.md](./templates/pull-request.md)

## How to start
1. Open Copilot Chat in VS Code and select the **requirements-analyst** agent.
2. Paste the user story. Answer the questions it asks. It writes `requirements.md` after you approve.
3. Move through the agents in table order. Approve each artifact before the next step.
4. After any behaviour, API, or configuration change, run the **documentation-sync** skill.
5. Before a pull request, run **code-reviewer** and **verifier**, then **pr-preparer**.
6. A human reviews, commits, and opens the pull request. The agents do not do this.

## Client limitations
- The formats used here (`.agent.md`, `*.instructions.md`, `SKILL.md`, `copilot-instructions.md`) are documented by GitHub Copilot. Confirm that your VS Code version supports them before relying on them.
- The `name` and `description` fields are the only agent front matter used. Other agent options such as `tools` and `model` were not verified and are not included.
- Hooks are configured in [hooks/](./hooks/README.md), but they have only been checked with fixture data. They have not been run in a Copilot client.
- Agents are instructions, not enforced permissions. Copilot can still act beyond them, so reviewers must check each change.
- Agents cannot run tests unless the client allows it and the human approves the commands.

## Not included
- Application code. Documentation sync needs code to compare against.
- Prompt files, which were not requested.
