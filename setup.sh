#!/usr/bin/env bash
set -euo pipefail

echo "=================================="
echo "  Healer Cloud — Local Setup"
echo "=================================="

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

say() { echo "$1"; }
has_cmd() { command -v "$1" >/dev/null 2>&1; }

detect_rc_file() {
  if [[ -n "${ZSH_VERSION-}" ]]; then
    echo "${HOME}/.zshrc"
    return
  fi
  if [[ -n "${BASH_VERSION-}" ]]; then
    echo "${HOME}/.bashrc"
    return
  fi
  if [[ -f "${HOME}/.zshrc" ]]; then
    echo "${HOME}/.zshrc"
    return
  fi
  echo "${HOME}/.bashrc"
}

append_line_if_missing() {
  local file="$1"
  local line="$2"

  mkdir -p "$(dirname "$file")" 2>/dev/null || true
  touch "$file"

  if ! grep -Fq "$line" "$file" 2>/dev/null; then
    printf "\n%s\n" "$line" >>"$file"
  fi
}

os_is_macos() { [[ "$(uname -s)" == "Darwin" ]]; }
os_is_linux() { [[ "$(uname -s)" == "Linux" ]]; }

node_major() {
  local v
  v="$(node --version 2>/dev/null || true)"
  if [[ -z "$v" ]]; then
    echo "0"
    return
  fi
  v="${v#v}"
  echo "${v%%.*}"
}

install_node_22_with_brew() {
  say "Attempting to install Node.js 22 via Homebrew..."
  brew install node@22

  # Prefer /opt/homebrew on Apple Silicon; fall back for Intel.
  if [[ -d "/opt/homebrew/opt/node@22/bin" ]]; then
    export PATH="/opt/homebrew/opt/node@22/bin:$PATH"
    local rc
    rc="$(detect_rc_file)"
    append_line_if_missing "$rc" 'export PATH="/opt/homebrew/opt/node@22/bin:$PATH"'
  elif [[ -d "/usr/local/opt/node@22/bin" ]]; then
    export PATH="/usr/local/opt/node@22/bin:$PATH"
    local rc
    rc="$(detect_rc_file)"
    append_line_if_missing "$rc" 'export PATH="/usr/local/opt/node@22/bin:$PATH"'
  fi
}

say ""
if ! has_cmd node; then
  say "✗ Node.js not found. Node.js 20+ required. Install from nodejs.org"
  exit 1
fi

NODE_MAJOR="$(node_major)"
if [[ "$NODE_MAJOR" -lt 20 ]]; then
  say "✗ Node.js 20+ required. Install from nodejs.org"
  exit 1
elif [[ "$NODE_MAJOR" -eq 20 || "$NODE_MAJOR" -eq 21 ]]; then
  say "⚠ Node.js 22+ recommended for Vite. Attempting to upgrade..."
  if has_cmd brew; then
    install_node_22_with_brew || true
  else
    say "⚠ Homebrew not found. Please upgrade Node to 22+ manually for best results."
  fi
else
  say "✓ Node.js version OK"
fi

say ""
say "Checking PostgreSQL..."
if ! has_cmd pg_isready; then
  if os_is_macos; then
    if ! has_cmd brew; then
      say "✗ Homebrew is required on macOS to install PostgreSQL."
      exit 1
    fi
    say "Installing PostgreSQL 16 with Homebrew..."
    brew install postgresql@16
    brew services start postgresql@16 || true
  elif os_is_linux; then
    say "Installing PostgreSQL with apt..."
    sudo apt-get update -y
    sudo apt-get install -y postgresql
    sudo service postgresql start || true
  else
    say "✗ Unsupported OS. Please install PostgreSQL manually."
    exit 1
  fi
fi

ready=0
for _ in {1..10}; do
  if pg_isready >/dev/null 2>&1; then
    ready=1
    break
  fi
  sleep 1
done

if [[ "$ready" -ne 1 ]]; then
  say "✗ PostgreSQL did not become ready within 10 seconds."
  exit 1
fi
say "✓ PostgreSQL ready"

say ""
say "Creating database..."
createdb healerdb 2>/dev/null || say "✓ Database already exists"
say "✓ Database ready"

say ""
say "Installing dependencies..."
cd "$ROOT_DIR"
npm install --silent
cd "$ROOT_DIR/dashboard"
npm install --silent
cd "$ROOT_DIR"
say "✓ Dependencies installed"

say ""
if [[ ! -f "$ROOT_DIR/.env" ]]; then
  cp "$ROOT_DIR/.env.example" "$ROOT_DIR/.env"
  say "✓ .env created from .env.example"
  say "⚠ Add your ANTHROPIC_API_KEY to .env to enable LLM healing"
else
  say "✓ .env already exists, skipping"
fi

say ""
say "Seeding database..."
SEED_OUTPUT="$(npm run -s seed)"

HEALER_SERVICE_TOKEN="$(echo "$SEED_OUTPUT" | awk -F= '/^HEALER_SERVICE_TOKEN=/{print $2; exit}')"
HEALER_TENANT_ID="$(echo "$SEED_OUTPUT" | awk -F= '/^HEALER_TENANT_ID=/{print $2; exit}')"
HEALER_PROJECT_ID="$(echo "$SEED_OUTPUT" | awk -F= '/^HEALER_PROJECT_ID=/{print $2; exit}')"
HEALER_API_BASE="$(echo "$SEED_OUTPUT" | awk -F= '/^HEALER_API_BASE=/{print $2; exit}')"

if [[ -z "${HEALER_TENANT_ID:-}" || -z "${HEALER_PROJECT_ID:-}" ]]; then
  say "✗ Seed completed but could not parse env values from output."
  say "Seed output was:"
  echo "$SEED_OUTPUT"
  exit 1
fi
say "✓ Database seeded"

ENV_BLOCK="$(cat <<EOF
HEALER_SERVICE_TOKEN=${HEALER_SERVICE_TOKEN:-test-token-local-dev}
HEALER_TENANT_ID=${HEALER_TENANT_ID}
HEALER_PROJECT_ID=${HEALER_PROJECT_ID}
HEALER_API_BASE=${HEALER_API_BASE:-http://localhost:3000/v1}
EOF
)"

say ""
AGENT_DIR="$ROOT_DIR/../ai-test-stabilizer"
if [[ -d "$AGENT_DIR" ]]; then
  echo "$ENV_BLOCK" >"$AGENT_DIR/.env"
  say "✓ healer-agent .env configured automatically"
else
  say "ℹ Copy these into your healer-agent .env manually:"
  echo "$ENV_BLOCK"
fi

cat > "$ROOT_DIR/dashboard/.env" << EOF
VITE_HEALER_TOKEN=${HEALER_SERVICE_TOKEN:-test-token-local-dev}
VITE_HEALER_TENANT_ID=${HEALER_TENANT_ID}
VITE_HEALER_PROJECT_ID=${HEALER_PROJECT_ID}
VITE_API_URL=http://localhost:3000
EOF
say "✓ Dashboard .env configured"

say ""
say "Starting services..."

npm run -s dev >/tmp/healer-cloud-api.log 2>&1 &
API_PID="$!"
sleep 3

if has_cmd curl && curl -s "http://localhost:3000/health" >/dev/null 2>&1; then
  say "✓ API running at http://localhost:3000"
else
  say "✗ API failed to start — check logs in /tmp/healer-cloud-api.log"
fi

cd "$ROOT_DIR/dashboard"
npm run -s dev >/tmp/healer-cloud-dashboard.log 2>&1 &
DASHBOARD_PID="$!"
cd "$ROOT_DIR"
sleep 3
say "✓ Dashboard running at http://localhost:5173"

if os_is_macos; then
  open "http://localhost:5173" || true
elif os_is_linux; then
  xdg-open "http://localhost:5173" 2>/dev/null || true
fi

say "=================================="
say "  Setup complete!"
say ""
say "  API:       http://localhost:3000"
say "  Dashboard: http://localhost:5173"
say ""
say "  To stop:   kill ${API_PID} ${DASHBOARD_PID}"
say "  To reset:  npm run seed:reset"
say "=================================="
