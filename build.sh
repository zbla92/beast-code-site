#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
. ./site.conf

bootstrap=stub/bootstrap.sh
[ -z "$BOOTSTRAP_SRC" ] || bootstrap="$BOOTSTRAP_SRC/bootstrap.sh"
[ -f "$bootstrap" ] || { echo "build: $bootstrap not found" >&2; exit 1; }

rm -rf dist
mkdir -p dist
cp -R src/fonts src/img dist/
cp "$bootstrap" dist/install.sh
sha=$(sha256sum dist/install.sh 2>/dev/null || shasum -a 256 dist/install.sh)
sha=${sha%% *}

subst=()
for key in PRODUCT MAKER DOMAIN REPO_URL BOOTSTRAP_REF CREATOR_NAME CREATOR_URL; do
  value=$(printf '%s' "${!key}" | sed -e 's/[\\&|]/\\&/g')
  subst+=(-e "s|\{\{$key\}\}|$value|g")
done
subst+=(-e "s|\{\{INSTALL_SHA256\}\}|$sha|g")

images=$(cat src/img/* | cksum)
subst+=(-e "s#(img/[a-z0-9-]+\\.(avif|webp|png|svg))#\\1?v=${images%% *}#g")

cat src/head.html src/hero.html src/sections.html src/foot.html | sed -E "${subst[@]}" > dist/index.html
cp src/cores.json dist/
for file in src/*.css src/*.js; do
  sed -E "${subst[@]}" "$file" > "dist/${file#src/}"
done

echo "build: dist/ ready, install.sh from $bootstrap"
