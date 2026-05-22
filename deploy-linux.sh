#!/usr/bin/env sh
set -eu

APP_DIR="${APP_DIR:-$HOME/chatting-app}"
PORT="${PORT:-4173}"

mkdir -p "$APP_DIR"
cp -R . "$APP_DIR"
cd "$APP_DIR"

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is not installed. Install Node.js 18+ first, then run this again."
  exit 1
fi

echo "Starting Chatting App on port $PORT"
PORT="$PORT" HOST="0.0.0.0" node server.js
