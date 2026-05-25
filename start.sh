#!/bin/bash
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"

echo "Career Coach — starting up…"

# ── Frontend deps (first-time or after npm install needed) ─────────────────
if [ ! -d "$DIR/app/node_modules" ]; then
  echo "Installing frontend dependencies…"
  cd "$DIR/app" && npm install
fi

# ── Backend venv (first-time setup) ───────────────────────────────────────
if [ ! -d "$DIR/api/.venv" ]; then
  echo "Setting up Python virtual environment…"
  cd "$DIR/api" && python3 -m venv .venv && .venv/bin/pip install -r requirements.txt --quiet
fi

# ── Start servers ──────────────────────────────────────────────────────────
echo "Starting backend on :8001…"
cd "$DIR/api" && .venv/bin/uvicorn main:app --port 8001 --reload &
BACKEND_PID=$!

echo "Starting frontend…"
cd "$DIR/app" && npm run dev &
FRONTEND_PID=$!

# ── Open browser after Vite is ready ─────────────────────────────────────
(sleep 3 && (open "http://localhost:5173/career-coach/" 2>/dev/null || \
             xdg-open "http://localhost:5173/career-coach/" 2>/dev/null || true)) &

echo ""
echo "  Career Coach → http://localhost:5173/career-coach/"
echo "  Press Ctrl+C to stop."
echo ""

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; echo 'Stopped.'" EXIT INT TERM
wait $FRONTEND_PID
