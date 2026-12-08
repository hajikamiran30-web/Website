# Agent workflow setup

This repository contains project-level agent guardrails in `AGENTS.md` and uses `.agents/skills/` for Codex-compatible repository skills.

## Installation

The workflow `.github/workflows/install-agent-skills.yml` installs the following pinned upstream skills into this repository:

- Claudex Loop
- Claudex Route
- Codex Build
- Codex Review
- Impeccable

It checks the required skill entrypoints and runs Claudex's upstream metadata/reference validator before committing the installed files to `main`. Source commit pins are recorded in `docs/agent-tools/INSTALLED-SOURCES.md` after a successful run.

The workflow runs after its first merge to `main`, and can also be started manually from GitHub Actions. If repository Actions are disabled or the token lacks write permission, the workflow will fail rather than claim installation succeeded.

## Runtime requirements and limits

- Claudex's full cross-provider workflow requires Python 3.10+, Codex CLI, Claude CLI, and authenticated sessions for both. The skills do not install or authenticate those tools.
- Impeccable's skill and bundled helper scripts are project-scoped. Project initialization, optional hooks, and design-context generation remain separate steps and are not run automatically.
- OpenHuman is a separate early-beta desktop application, not a website skill or frontend dependency. It is intentionally not copied into this repository. Official release: https://github.com/tinyhumansai/openhuman/releases/latest

No passwords or API keys are stored. No paid infrastructure, deployment settings, publication, global tools, or hooks are configured by the install workflow.
