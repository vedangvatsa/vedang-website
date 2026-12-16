# shellcheck shell=bash
# Shared auth guard for veda.ng Worker commands (source from bash scripts only).
#
# Prevents accidental deploys to the wrong Cloudflare account when shell env vars
# (CLOUDFLARE_API_TOKEN, legacy API key/email) override the directory-bound OAuth profile.

_wrangler_veda_repo_root() {
  local here
  here="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
  printf '%s' "$here"
}

load_wrangler_veda_env() {
  local root
  root="$(_wrangler_veda_repo_root)"
  cd "$root"

  WRANGLER_PROFILE="${WRANGLER_PROFILE:-veda-website}"
  EXPECTED_ACCOUNT_ID="$(
    grep '"account_id"' wrangler.jsonc | head -1 | sed -n 's/.*"account_id"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p'
  )"

  if [ -z "$EXPECTED_ACCOUNT_ID" ]; then
    echo "Could not read account_id from wrangler.jsonc" >&2
    exit 1
  fi

  if [ -n "${CLOUDFLARE_API_TOKEN:-}" ] || [ -n "${CLOUDFLARE_API_KEY:-}" ]; then
    if [ "${CLOUDFLARE_ACCOUNT_ID:-}" != "$EXPECTED_ACCOUNT_ID" ]; then
      echo "Refusing to run: CLOUDFLARE_API_TOKEN or CLOUDFLARE_API_KEY is set, but CLOUDFLARE_ACCOUNT_ID is not ${EXPECTED_ACCOUNT_ID} (veda.ng account in wrangler.jsonc)." >&2
      echo "For local deploys, unset: CLOUDFLARE_API_KEY CLOUDFLARE_EMAIL CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID" >&2
      echo "Then use: npx wrangler auth create ${WRANGLER_PROFILE} && npx wrangler auth activate ${WRANGLER_PROFILE} \"${root}\"" >&2
      exit 1
    fi
    return 0
  fi

  unset CLOUDFLARE_API_KEY CLOUDFLARE_EMAIL CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID
}

verify_wrangler_veda_account() {
  local root json
  root="$(_wrangler_veda_repo_root)"
  cd "$root"

  if ! command -v node >/dev/null 2>&1; then
    echo "node is required to verify Cloudflare account" >&2
    exit 1
  fi

  if ! json="$(npx wrangler whoami --json 2>/dev/null)"; then
    echo "wrangler whoami failed. Log in for the veda.ng account:" >&2
    echo "  npx wrangler auth create ${WRANGLER_PROFILE}" >&2
    echo "  npx wrangler auth activate ${WRANGLER_PROFILE} \"${root}\"" >&2
    exit 1
  fi

  node -e "
    const data = JSON.parse(process.argv[1]);
    const expected = process.argv[2];
    const ids = (data.accounts || []).map((a) => a.id);
    if (!ids.includes(expected)) {
      console.error(
        'Wrangler session does not include account ' + expected + ' (wrangler.jsonc).',
      );
      console.error('Available accounts:', ids.join(', ') || '(none)');
      console.error('Run: npx wrangler auth activate ' + process.argv[3] + ' \"' + process.argv[4] + '\"');
      process.exit(1);
    }
  " "$json" "$EXPECTED_ACCOUNT_ID" "$WRANGLER_PROFILE" "$root"
}