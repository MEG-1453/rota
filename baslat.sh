#!/usr/bin/env sh
cd "$(dirname "$0")" || exit 1

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js bulunamadı. https://nodejs.org adresinden kurup tekrar dene."
  exit 1
fi

PORT="${PORT:-4321}"
URL="http://127.0.0.1:$PORT"

PORT="$PORT" node server.js &
SERVER_PID=$!
sleep 1

if command -v xdg-open >/dev/null 2>&1; then
  xdg-open "$URL" >/dev/null 2>&1
elif command -v open >/dev/null 2>&1; then
  open "$URL"
else
  echo "Tarayıcıda aç: $URL"
fi

trap 'kill $SERVER_PID 2>/dev/null' INT TERM
wait $SERVER_PID
