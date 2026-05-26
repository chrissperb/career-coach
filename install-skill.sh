#!/bin/bash
# Career Coach — universal skill installer
# Installs /career-coach into every AI agent CLI found on this machine.
# Usage: curl -fsSL https://raw.githubusercontent.com/fefoabreu/career-coach/main/install-skill.sh | bash

set -e

REPO_RAW="https://raw.githubusercontent.com/fefoabreu/career-coach/main"
SKILL_MD="$REPO_RAW/.claude/skills/career-coach/SKILL.md"
GEMINI_TOML="$REPO_RAW/.gemini/commands/career-coach.toml"

installed=()
skipped=()

echo ""
echo "Career Coach — skill installer"
echo "────────────────────────────────"

# ── Claude Code ────────────────────────────────────────────────────────────
if command -v claude &>/dev/null || [ -d "$HOME/.claude" ]; then
  mkdir -p "$HOME/.claude/skills/career-coach"
  curl -fsSL "$SKILL_MD" -o "$HOME/.claude/skills/career-coach/SKILL.md"
  installed+=("Claude Code  →  type /career-coach")
else
  skipped+=("Claude Code")
fi

# ── Codex CLI (uses same SKILL.md format, installs to ~/.agents/skills/) ──
if command -v codex &>/dev/null || [ -d "$HOME/.agents" ]; then
  mkdir -p "$HOME/.agents/skills/career-coach"
  curl -fsSL "$SKILL_MD" -o "$HOME/.agents/skills/career-coach/SKILL.md"
  installed+=("Codex CLI    →  type /career-coach")
else
  skipped+=("Codex CLI")
fi

# ── Gemini CLI ─────────────────────────────────────────────────────────────
if command -v gemini &>/dev/null || [ -d "$HOME/.gemini" ]; then
  mkdir -p "$HOME/.gemini/commands"
  curl -fsSL "$GEMINI_TOML" -o "$HOME/.gemini/commands/career-coach.toml"
  installed+=("Gemini CLI   →  type /career-coach")
else
  skipped+=("Gemini CLI")
fi

# ── Summary ────────────────────────────────────────────────────────────────
echo ""
if [ ${#installed[@]} -gt 0 ]; then
  echo "Installed:"
  for item in "${installed[@]}"; do echo "  ✓ $item"; done
fi

if [ ${#skipped[@]} -gt 0 ]; then
  echo ""
  echo "Skipped (agent not detected):"
  for item in "${skipped[@]}"; do echo "  · $item"; done
fi

echo ""
echo "── GitHub Copilot ─────────────────────────────────────────────────────"
echo "  Copilot uses project-level instructions only. To add to a project:"
echo "  mkdir -p .github && curl -fsSL $SKILL_MD -o .github/copilot-instructions.md"
echo ""

if [ ${#installed[@]} -eq 0 ]; then
  echo "No supported agent CLIs detected (claude / codex / gemini)."
  echo "Install one and re-run, or copy the skill files manually:"
  echo "  SKILL.md  → $SKILL_MD"
  echo "  Gemini    → $GEMINI_TOML"
  exit 1
fi
