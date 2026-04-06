#!/usr/bin/env bash
set -euo pipefail

kill_port() {
  local port="$1"
  local pids=""

  if command -v lsof >/dev/null 2>&1; then
    pids="$(lsof -tiTCP:"$port" -sTCP:LISTEN 2>/dev/null || true)"
  elif command -v fuser >/dev/null 2>&1; then
    # fuser output can be like: "3000/tcp: 1234"
    pids="$(fuser -n tcp "$port" 2>/dev/null | tr ' ' '\n' | tr -cd '0-9\n' | tr '\n' ' ' || true)"
  fi

  if [[ -n "$pids" ]]; then
    # shellcheck disable=SC2086
    kill $pids 2>/dev/null || true
  fi
}

kill_port 3000
kill_port 5173

echo "✓ Healer Cloud stopped"
