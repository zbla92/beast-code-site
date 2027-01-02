#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
. ./site.conf
curl -fsS "${1:-https://$DOMAIN}/counts"
echo
