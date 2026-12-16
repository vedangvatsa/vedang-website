#!/usr/bin/env bash
set -euo pipefail

# Run wrangler CLI against the veda.ng account (see wrangler.jsonc).
# Example: npm run cf:whoami

# shellcheck source=wrangler-veda-env.sh
source "$(cd "$(dirname "$0")" && pwd)/wrangler-veda-env.sh"

load_wrangler_veda_env

if [ $# -eq 0 ]; then
  echo "Usage: $0 <wrangler-args...>" >&2
  exit 1
fi

if [ "$1" = "deploy" ]; then
  verify_wrangler_veda_account
fi

# Directory-bound profile from \`wrangler auth activate ${WRANGLER_PROFILE} <repo>\` is used when API env vars are cleared.
exec npx wrangler "$@"