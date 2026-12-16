#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [[ -f "$ROOT/../../scripts/wrangler-veda-env.sh" ]]; then
  # shellcheck source=../../scripts/wrangler-veda-env.sh
  source "$ROOT/../../scripts/wrangler-veda-env.sh"
  load_wrangler_veda_env
  verify_wrangler_veda_account
  exec npx opennextjs-cloudflare deploy --keep-vars -- --profile "$WRANGLER_PROFILE" "$@"
fi

exec npx opennextjs-cloudflare deploy --keep-vars "$@"
