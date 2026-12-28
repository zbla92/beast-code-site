#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
. ./site.conf

failed=0
fail() { echo "FAIL $*"; failed=1; }
bytes() { cat "$@" | wc -c | tr -d ' '; }
gz() { local total=0 file; for file in "$@"; do total=$((total + $(gzip -9 -c "$file" | wc -c))); done; echo "$total"; }
budget() {
  if [ "$2" -le "$3" ]; then echo "ok   $1: $2 of $3 bytes"; else fail "$1: $2 bytes, budget $3"; fi
}

[ -f dist/index.html ] && [ -f dist/install.sh ] || { echo "FAIL dist/ is missing, run ./build.sh"; exit 1; }

left=$(grep -l '{{' dist/*.html dist/*/index.html dist/*.css dist/*.js dist/img/*.svg || true)
if [ -z "$left" ]; then echo "ok   no placeholders left"; else fail "placeholder left in: $left"; fi

external=$(
  {
    tr '\n' ' ' < dist/index.html | sed 's/</\n</g' | grep -iE '^<(script|img|source|link|video|audio|iframe|embed|object|use|image|input|track)[ />]' \
      | grep -oiE "(src|srcset|imagesrcset|href|data|poster)[[:space:]]*=[[:space:]]*(\"[^\"]*\"|'[^']*'|[^[:space:]>]+)" || true
    grep -ohiE "(url\([[:space:]]*[\"']?|@import[[:space:]]+[\"'])[^\"')]*" dist/index.html dist/*.css || true
  } | grep -oiE "(https?:)?//[^\"' ,)>]+" | grep -viE "^(https?:)?//${DOMAIN//./\\.}(/|$)" || true
)
if [ -z "$external" ]; then echo "ok   no assets from other hosts"; else fail "asset from another host: $external"; fi

shopt -s nullglob
pages=(dist/*.html dist/*.css dist/*.js)
scripts=(dist/*.js)
fonts=(dist/fonts/*.woff2)
heroes=(dist/img/hero-1600.avif dist/img/hero-1600.webp)

budget "HTML, CSS and JS gzipped" "$(gz "${pages[@]}")" 61440
budget "JS gzipped" "$(gz ${scripts[@]+"${scripts[@]}"})" 8192
budget "fonts" "$(bytes "${fonts[@]}")" 153600
if [ "${#fonts[@]}" -le 4 ]; then echo "ok   font files: ${#fonts[@]} of 4"; else fail "font files: ${#fonts[@]}, budget 4"; fi

if [ "${#heroes[@]}" -eq 0 ]; then fail "hero image at 1600px is missing"; fi
for hero in ${heroes[@]+"${heroes[@]}"}; do
  if [ -f "$hero" ]; then budget "$hero" "$(bytes "$hero")" 153600; else fail "$hero is missing"; fi
done

phone=(dist/img/phone-sessions-560.webp)
if [ -f "$phone" ]; then
  budget "first load on a phone" "$(($(gz "${pages[@]}") + $(bytes "${fonts[@]}" "$phone" dist/img/mark.svg)))" 512000
else
  fail "$phone is missing"
fi

for font in "${fonts[@]}"; do
  case "${font##*/}" in
    bricolage-grotesque-*) licence=OFL-bricolage-grotesque.txt ;;
    plex-sans-*) licence=OFL-plex-sans.txt ;;
    plex-mono-*) licence=OFL-plex-mono.txt ;;
    *) licence= ;;
  esac
  if [ -z "$licence" ] || [ ! -s "dist/fonts/$licence" ]; then fail "no licence file for ${font##*/}"; fi
done

source=stub/bootstrap.sh
[ -z "$BOOTSTRAP_SRC" ] || source="$BOOTSTRAP_SRC/bootstrap.sh"
if cmp -s "$source" dist/install.sh; then echo "ok   install.sh matches $source"; else fail "dist/install.sh differs from $source"; fi

if [ "${RELEASE:-}" = 1 ]; then
  if cmp -s stub/bootstrap.sh dist/install.sh; then fail "release: the stub installer is what gets served"; fi
  held=$(grep -rlF -e 'beastcode.example' -e 'Your Name' dist || true)
  if [ -n "$held" ]; then fail "release: placeholder domain or creator name in: $held"; fi
fi

if [ "$failed" -ne 0 ]; then echo "check: failed"; exit 1; fi
echo "check: passed"
