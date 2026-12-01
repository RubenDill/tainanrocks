#!/bin/bash
# Double-click to open the local copy of Tainan Squeeze in your browser (macOS; also runs on Linux).
# Keep the Terminal window open while you use it; close it to stop.
cd "$(dirname "$0")" || exit 1
export PATH="$PATH:/usr/local/bin:/opt/homebrew/bin"

if command -v node >/dev/null 2>&1; then
  node server/serve.mjs --open
elif command -v perl >/dev/null 2>&1; then
  perl server/serve.pl --open
else
  echo "This needs Node.js (https://nodejs.org) or Perl to run the local server."
fi
echo
read -r -p "The server has stopped. Press Return to close this window. " _
