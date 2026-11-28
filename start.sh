#!/usr/bin/env bash
# ══════════════════════════════════════════════════════════════
#  Startet die Skat-App zum Testen am Rechner.
#
#    cd ~/skat
#    ./start.sh
#
#  Dann im Browser: http://localhost:5173
#  Am Handy im selben WLAN: die angezeigte "Network"-Adresse.
#  Beenden mit Strg+C.
# ══════════════════════════════════════════════════════════════
set -e
cd "$(dirname "${BASH_SOURCE[0]}")/app"

# Beim ersten Mal die Bibliotheken (React, Vite ...) herunterladen
if [ ! -d node_modules ]; then
  echo "Lade Bibliotheken herunter (nur beim ersten Mal) ..."
  npm install
fi

npm run dev
