$ErrorActionPreference = "Stop"

$RepoRoot = Split-Path -Parent $PSScriptRoot
$CodexSkills = Join-Path $RepoRoot ".agents\skills"
$ClaudeSkills = Join-Path $RepoRoot ".claude\skills"

if (-not (Test-Path (Join-Path $CodexSkills "claudex-loop\SKILL.md"))) {
    throw "Repository skills were not found. Run this script from a fresh clone of hajikamiran30-web/Website."
}

New-Item -ItemType Directory -Force -Path $ClaudeSkills | Out-Null
$Installed = @()
Get-ChildItem -Path $CodexSkills -Directory | ForEach-Object {
    $Source = $_.FullName
    $Destination = Join-Path $ClaudeSkills $_.Name
    if (Test-Path $Destination) {
        Copy-Item -Path (Join-Path $Source "*") -Destination $Destination -Recurse -Force
    } else {
        Copy-Item -Path $Source -Destination $Destination -Recurse -Force
    }
    $Installed += $_.Name
}

Write-Host ""
Write-Host "Repository skill files copied for Claude Code:" -ForegroundColor Green
$Installed | ForEach-Object { Write-Host "  - $_" }

Write-Host ""
foreach ($Command in @("codex", "claude", "python")) {
    $Found = Get-Command $Command -ErrorAction SilentlyContinue
    if ($Found) {
        Write-Host "$Command : $($Found.Source)" -ForegroundColor Green
        if ($Command -eq "codex" -or $Command -eq "claude") {
            try { & $Command --version } catch { Write-Warning "$Command exists but version check failed." }
        } elseif ($Command -eq "python") {
            & python --version
        }
    } else {
        Write-Warning "$Command is not installed or not on PATH."
    }
}

Write-Host ""
Write-Host "Next: run 'codex' in this repository. For Claude Code, run 'claude'." -ForegroundColor Cyan
Write-Host "This script does not install CLIs, sign in, create credentials, or enable hooks."
