# Agent workflow setup

This branch prepares repository-level agent guidance for the Website project.

## Prepared
- Root `AGENTS.md`: project guardrails for coding agents.
- Intended skill directory: `.agents/skills/` (Codex-compatible project skill location).

## Uploaded tool bundle
The supplied bundle contains:
- Claudex Loop, Claudex Route, Codex Build, and Codex Review skills.
- Impeccable frontend design skill, references, agent profiles, and helper scripts.
- OpenHuman is a separate early-beta desktop application; it is not a repository skill and is not installed here.

## Important status
The skill source files from the ZIP have **not** been copied into this repository yet. The ZIP is available in the ChatGPT conversation as `website-agent-tools.zip`; this repository does not receive attachments automatically. Do not treat this preparation branch as a completed skill installation.

## Runtime requirements
- Impeccable's bundled helper scripts require a compatible local project runtime; initialize it only in an environment that can run its commands.
- Claudex's full cross-provider workflow requires both Codex CLI and Claude CLI, Python 3.10+, and authenticated CLI sessions.
- OpenHuman requires a supported desktop operating system and should be installed separately from its official release.

No global tools, credentials, hooks, deployment settings, or paid services were configured by this branch.
