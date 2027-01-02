#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
. ./site.conf
key=$(cat "$HOME/.config/beast-dash/install-count-key")
curl -fsS -K <(printf 'header = "Authorization: Bearer %s"' "$key") "${1:-https://$DOMAIN}/counts"
echo
