#!/usr/bin/env bash
# Draws pieces of the lit world: art/render.sh OUT_DIR SAMPLES SCALE PIECE... (art/README.md).
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
out=$1 samples=$2 scale=$3
shift 3
mkdir -p "$out"
for piece in "$@"; do
  log=$(mktemp)
  "${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}" -b --factory-startup --python-exit-code 1 \
    --python "$here/world.py" -- "$piece" "$out/$piece.png" "$samples" "$scale" >"$log" 2>&1 ||
    { tail -20 "$log"; echo "$piece was not drawn" >&2; exit 1; }
  echo "$piece"
done
