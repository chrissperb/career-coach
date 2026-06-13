#!/bin/bash
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"

echo "Career Coach — starting up…"

# ── Frontend deps (first-time or after package changes) ────────────────────
if [ ! -d "$DIR/app/node_modules" ]; then
  echo "Installing frontend dependencies…"
  cd "$DIR/app" && npm install
fi

# ── Detect claude CLI (Claude Code OAuth) ──────────────────────────────────
if command -v claude &>/dev/null; then
  USE_BACKEND=true
else
  USE_BACKEND=false
  echo "Note: 'claude' CLI not found — starting in API key mode."
  echo "      You'll enter your Anthropic API key in the browser."
fi

# ── Backend (only when claude CLI is available) ────────────────────────────
BACKEND_PID=""
if [ "$USE_BACKEND" = "true" ]; then
  if [ ! -d "$DIR/api/.venv" ]; then
    echo "Setting up Python virtual environment…"
    cd "$DIR/api" && python3 -m venv .venv && .venv/bin/pip install -r requirements.txt --quiet
  fi
  echo "Starting backend on :8001…"
  # Datadog APM: when a Datadog Agent is configured (DD_AGENT_HOST set) and
  # ddtrace is installed, run uvicorn under ddtrace-run to auto-instrument FastAPI.
  # Otherwise fall back to a plain uvicorn (the in-app request logging still runs).
  cd "$DIR/api"
  if [ -n "$DD_AGENT_HOST" ] && [ -x ".venv/bin/ddtrace-run" ]; then
    DD_SERVICE="${DD_SERVICE:-career-coach-api}" DD_ENV="${DD_ENV:-dev}" \
      .venv/bin/ddtrace-run .venv/bin/uvicorn main:app --port 8001 --reload &
  else
    .venv/bin/uvicorn main:app --port 8001 --reload &
  fi
  BACKEND_PID=$!
fi

# ── Frontend ───────────────────────────────────────────────────────────────
echo "Starting frontend…"
if [ "$USE_BACKEND" = "false" ]; then
  cd "$DIR/app" && VITE_BACKEND=false npm run dev &
else
  cd "$DIR/app" && npm run dev &
fi
FRONTEND_PID=$!

# ── Open browser after Vite is ready ──────────────────────────────────────
(sleep 3 && (open "http://localhost:5173/career-coach/" 2>/dev/null || \
             xdg-open "http://localhost:5173/career-coach/" 2>/dev/null || true)) &

echo ""
echo "  Career Coach → http://localhost:5173/career-coach/"
echo "  Press Ctrl+C to stop."
echo ""

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; echo 'Stopped.'" EXIT INT TERM
wait $FRONTEND_PID
