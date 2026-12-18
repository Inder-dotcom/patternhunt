#!/usr/bin/env bash
# Assembles the static GitHub Pages build into ./site
set -euo pipefail
rm -rf site && mkdir -p site/lib/sources site/lib/live site/vendor
cp public/* site/
cp lib/http.js lib/query.js lib/engine.js lib/static.js lib/platforms.js lib/intent.js lib/rank.js lib/feed.js lib/taxonomy.js lib/signals.js lib/guide.js lib/collections.js site/lib/
cp lib/live/*.js site/lib/live/
cp lib/sources/{youtube,vimeo,reddit,brave,arena}.js site/lib/sources/
# In-browser vision runtime (transformers.js + ONNX Runtime Web), served same-origin.
T=node_modules/@huggingface/transformers/dist
if [ -f "$T/transformers.min.js" ]; then
  cp "$T"/transformers.min.js "$T"/ort-wasm-simd-threaded.jsep.mjs "$T"/ort-wasm-simd-threaded.jsep.wasm site/vendor/
else
  echo "no $T: vision check disabled (npm i --no-save @huggingface/transformers@3)"
fi
# Where the search proxy lives (written by CI after deploying proxy/worker.js).
# DESIGN_VIDEOS: the proxy has a YouTube key, so products' demo videos can be searched.
if [ -n "${DESIGN_PROXY:-}" ]; then
  printf '{"DESIGN_PROXY":"%s"%s}\n' "$DESIGN_PROXY" "$([ -n "${DESIGN_VIDEOS:-}" ] && printf ',"DESIGN_VIDEOS":true')" > site/config.json
else echo '{}' > site/config.json; fi
touch site/.nojekyll
echo "site/ ready: $(find site -type f | wc -l) files"
