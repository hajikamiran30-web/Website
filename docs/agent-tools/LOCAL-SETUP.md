# Local coding-agent setup

This repository already contains project-scoped skills under `.agents/skills/`. Codex discovers project skills there. Claude Code uses `.claude/skills/`; the helper script copies the same reviewed skill folders there for this checkout.

## Recommended Windows setup

Open **PowerShell** on the PC (not Command Prompt), then run:

```powershell
git clone https://github.com/hajikamiran30-web/Website.git
cd Website

# Install Codex CLI (official native installer)
powershell -ExecutionPolicy ByPass -c "irm https://chatgpt.com/codex/install.ps1 | iex"

# Optional: install Claude Code CLI (official native installer)
irm https://claude.ai/install.ps1 | iex

# Copy the repository skills into Claude Code's project skill directory
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\scripts\setup-agent-tools.ps1
```

Open a **new PowerShell window** if a command is not found, then return to the repository:

```powershell
cd Website
codex
```

On first launch, Codex asks you to sign in. Choose **Sign in with ChatGPT** if offered; do not create or paste an API key for this setup. Inside Codex, ask it to list the available skills and explicitly invoke `impeccable` for a design task or `codex-review` for a review. The skill files are instructions; they do not grant extra permissions or run themselves outside a compatible agent.

If Claude Code is installed and you have access to it, run `claude` from the same repository. The helper script copies the skill folders into `.claude/skills/`. Re-run the script after the source skills in `.agents/skills/` are updated so the Claude copy stays current.

## Requirements and optional tools

- **Git** is needed to clone and update the repository.
- **Codex CLI** is the recommended primary local coding agent.
- **Claude Code CLI** is optional; Claudex's full cross-provider workflow needs both Codex and Claude authenticated in their own CLIs.
- **Python 3.10+** is needed for Claudex Loop's Python runner. The helper script only reports whether Python is available; it does not install it.
- **OpenHuman** is a separate early-beta desktop application, not a project skill. It is not installable on iPhone and is not required for WebsitePilot.

## Update the project

```powershell
git pull
.\scripts\setup-agent-tools.ps1
```

## Safety and verification

- Review the repository changes before accepting them. Keep work on a branch and inspect `git diff`.
- Never paste passwords, API keys, or recovery codes into chat, GitHub, or project files.
- Do not enable hooks, deploy, publish, merge, or add paid infrastructure unless the project owner explicitly authorizes that action.
- The helper script copies skill files only. It does not install software, authenticate accounts, change global settings, or enable hooks.
- On iPhone, use GitHub to view the repo; installing and running these local CLIs requires a PC or Mac.

## Official installation references

- Codex CLI: https://learn.chatgpt.com/docs/cli
- Codex source and Windows install command: https://github.com/openai/codex
- Claude Code installation: https://code.claude.com/docs/en/overview
