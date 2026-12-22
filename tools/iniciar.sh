#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
export HOLYRICS_PORT="${HOLYRICS_PORT:-8091}"
read -rsp "Token do Holyrics (porta $HOLYRICS_PORT): " HOLYRICS_TOKEN
printf '\n'
export HOLYRICS_TOKEN
exec node src/server.js --live
