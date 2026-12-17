#!/usr/bin/env bash
# Assembles the static GitHub Pages build into ./site
set -euo pipefail
rm -rf site && mkdir -p site/lib/sources site/data
cp public/* site/
cp lib/http.js lib/query.js lib/engine.js lib/static.js lib/platforms.js site/lib/
cp lib/sources/{arena,youtube,vimeo,reddit,feedsIndex,designIndex,indexSource}.js site/lib/sources/
cp data/index.json site/data/ 2>/dev/null || echo '{"items":[]}' > site/data/index.json
cp data/design.json site/data/ 2>/dev/null || echo '{"items":[]}' > site/data/design.json
touch site/.nojekyll
echo "site/ ready: $(find site -type f | wc -l) files"
