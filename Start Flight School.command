#!/bin/zsh
set -eu
cd -- "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
classroom="http://127.0.0.1:8743"
if curl -fsS --max-time 2 "$classroom/api/status" 2>/dev/null | grep -q '"provider":"OpenAI"'; then
  open "$classroom"
  exit 0
fi
if ! command -v node >/dev/null || ! node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 24 ? 0 : 1)'; then
  print "Install Node.js 24 or newer from https://nodejs.org/ and reopen this launcher."
  read -r "?Press Return to close."
  exit 1
fi
if [[ ! -f dist/architect-flight-school.html && ! -f architect-flight-school.html ]]; then
  npm ci && npm run portable
fi
node server/classroom.mjs --open
