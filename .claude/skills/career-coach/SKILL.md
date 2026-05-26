---
name: career-coach
description: Launch Career Coach — AI-powered job description vs resume analysis tool. Clones/updates from GitHub, starts the app, and opens it in your browser.
---

# Career Coach

You are setting up and launching the **Career Coach** app for the user.

Career Coach is a React + FastAPI tool that:
- Scores a job description against a resume (per responsibility and qualification)
- Generates interview talking points and resume examples for each JD item
- Provides AI mock-interview practice via your Claude Code session
- Shows a visual skills-match grid

**API key**: If the `claude` CLI is present (Claude Code users), no key is needed — the app uses your OAuth session. Otherwise, you'll enter an Anthropic API key in the browser.

---

## Step 1 — Check prerequisites

Verify these are installed:
- `git`
- `node` (v18+) — check with `node --version`
- `python3`

If anything is missing, tell the user what to install and stop.

---

## Step 2 — Clone or update the repo

```bash
if [ -d "$HOME/career-coach/.git" ]; then
  git -C "$HOME/career-coach" pull
else
  git clone https://github.com/fefoabreu/career-coach.git "$HOME/career-coach"
fi
```

This ensures the user always has the latest version of the app.

---

## Step 3 — Launch

```bash
bash "$HOME/career-coach/start.sh"
```

`start.sh` handles everything automatically on first run:
- Creates the Python virtual environment and installs backend deps
- Runs `npm install` for the frontend
- Starts the FastAPI backend on port 8001
- Starts the Vite frontend (typically port 5173)
- Opens **http://localhost:5173/career-coach/** in your browser

---

## Step 4 — Guide the user

Once the browser opens, tell the user:

> **Career Coach is running at http://localhost:5173/career-coach/**
>
> - **New Analysis** tab: paste or upload (PDF/URL) a job description and your resume → get a scored match report in ~30–60 seconds
> - **Interview Prep** tab: AI mock interview coach, powered by your Claude Code session
> - **Skills Match** tab: visual grid of your skills mapped to the JD
> - Results are saved in your browser session

---

## Install note (for sharing this skill)

To install this skill in any Claude Code session, run:

```bash
mkdir -p ~/.claude/skills/career-coach && \
  curl -fsSL https://raw.githubusercontent.com/fefoabreu/career-coach/main/.claude/skills/career-coach/SKILL.md \
  -o ~/.claude/skills/career-coach/SKILL.md
```

Then type `/career-coach` in Claude Code to launch the app.
