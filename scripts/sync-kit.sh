#!/usr/bin/env bash
# Copies the wi11iamson design kit into this site from a local clone of the brand repo.
# Usage: scripts/sync-kit.sh /path/to/wi11iamson-brand
# The kit is copied, not linked, so the site builds on GitHub Pages without access to the private brand repo.
set -euo pipefail
brand="${1:?path to a local clone of wi11iamson-brand}"
kit="$brand/design-kit"
here="$(cd "$(dirname "$0")/.." && pwd)"
cp "$kit/tokens/tokens.css" "$kit/css/wi11iamson.css" "$here/src/assets/kit/"
# The sprite is inlined on every page, so its embedded metadata block is dropped.
perl -0pe 's/<metadata\b.*?<\/metadata>//gs; s/\s+xmlns:c2pa="[^"]*"//g' "$kit/marks/sprite.svg" > "$here/src/_includes/partials/sprite.svg"
for f in favicon.svg favicon.ico favicon-32.png favicon-16.png apple-touch-icon.png mark-1024.png lockup.png; do
  cp "$kit/marks/$f" "$here/src/assets/marks/"
done
# The dot system's drawing code (DOTS.md) is built into pages by the Eleventy shortcodes.
cp "$kit/js/dot-glyphs.js" "$kit/js/dot-field.js" "$here/lib/"
cp "$kit/js/dot-morph.js" "$here/src/assets/"
git -C "$brand" rev-parse --short HEAD > "$here/src/assets/kit/KIT_VERSION"
echo "kit synced at $(cat "$here/src/assets/kit/KIT_VERSION")"
