#!/usr/bin/env bash
# Assembles the static GitHub Pages build into ./site
set -euo pipefail
rm -rf site && mkdir -p site/lib/sources site/data
cp public/* site/
cp lib/http.js lib/query.js lib/engine.js lib/static.js lib/platforms.js site/lib/
cp lib/sources/{model,youtube,vimeo,reddit}.js site/lib/sources/
for f in model.json sims.bin; do cp data/$f site/data/ 2>/dev/null || echo "no data/$f (pattern model not built)"; done
cp data/index.json site/data/ 2>/dev/null || echo '{"items":[]}' > site/data/index.json
cp data/corpus.json site/data/ 2>/dev/null || true
cp data/design.json site/data/ 2>/dev/null || echo '{"items":[]}' > site/data/design.json
touch site/.nojekyll
echo "site/ ready: $(find site -type f | wc -l) files"
