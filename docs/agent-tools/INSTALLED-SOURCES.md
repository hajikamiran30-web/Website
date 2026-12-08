# Installed agent skill sources

The repository-scoped skills under `.agents/skills/` are copied from these immutable upstream commits:

- Claudex Loop, Route, Codex Build and Codex Review: `chaseai-yt/claudex-loop@53cddc42e39346fb8c6d5d612281a3b1add14e66`
- Impeccable: `pbakaus/impeccable@ba0e130838563317b4cc0488e64f1d883f80f415`

OpenHuman is intentionally not vendored: it is a separate early-beta desktop application, not a repository skill or frontend dependency. See the official release page: https://github.com/tinyhumansai/openhuman/releases/latest

Runtime prerequisites remain external: Claudex's full cross-provider workflow needs Python 3.10+, Codex CLI, Claude CLI, and authenticated sessions. The skills do not install CLIs, create credentials, enable hooks, or change deployment settings.
