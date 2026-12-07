#!/usr/bin/env bash
# Portable Node.js launcher for Agent Office MCP App (macOS Apple Silicon, Intel Mac, Linux)
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PLUGIN_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
SERVER_ENTRY="${PLUGIN_ROOT}/mcp-app/dist/server.mjs"

if [ ! -f "${SERVER_ENTRY}" ]; then
  SERVER_ENTRY="${PLUGIN_ROOT}/mcp-app/server.mjs"
fi

NODE_BIN=""
for candidate in \
  "$(command -v node 2>/dev/null || true)" \
  "/opt/homebrew/bin/node" \
  "/usr/local/bin/node" \
  "/usr/bin/node" \
  "${HOME}/.volta/bin/node" \
  "${HOME}/.asdf/shims/node"
do
  if [ -n "${candidate}" ] && [ -x "${candidate}" ]; then
    NODE_BIN="${candidate}"
    break
  fi
done

# Fallback to latest nvm Node version if installed
if [ -z "${NODE_BIN}" ] && [ -d "${HOME}/.nvm/versions/node" ]; then
  LATEST_NVM="$(ls -1d "${HOME}/.nvm/versions/node"/*/bin/node 2>/dev/null | sort -V | tail -n 1 || true)"
  if [ -n "${LATEST_NVM}" ] && [ -x "${LATEST_NVM}" ]; then
    NODE_BIN="${LATEST_NVM}"
  fi
fi

if [ -z "${NODE_BIN}" ]; then
  echo "[agent-office] Node.js (>= 18) not found in PATH, Homebrew, Volta, or nvm." >&2
  exit 1
fi

exec "${NODE_BIN}" "${SERVER_ENTRY}" "$@"
