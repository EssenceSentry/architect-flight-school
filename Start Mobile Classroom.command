#!/bin/zsh
set -eu
cd -- "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if [[ ! -f dist/architect-flight-school.html && ! -f architect-flight-school.html ]]; then
  npm ci && npm run portable
fi
node server/mobile.mjs --open
