#!/usr/bin/env bash
set -euo pipefail

# shellcheck source=wrangler-veda-env.sh
source "$(cd "$(dirname "$0")" && pwd)/wrangler-veda-env.sh"

load_wrangler_veda_env
verify_wrangler_veda_account

exec npx opennextjs-cloudflare deploy --keep-vars -- --profile "$WRANGLER_PROFILE" "$@"