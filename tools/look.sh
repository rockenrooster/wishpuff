#!/usr/bin/env bash
# Build the debug APK, install it on the emulator (tools/emu.sh start first) and take one screenshot per state:
#   tools/look.sh <name> ["<js before shot 1>" "<js before shot 2>" ...]
# Shots land in captures/<name>_<n>.png. With no states, one shot of the app as it starts.
set -euo pipefail
export MSYS_NO_PATHCONV=1
cd "$(dirname "$0")/.."
name="${1:-look}"
shift || true
if [ -z "${NOBUILD:-}" ]; then
  cmd.exe /c "$(cygpath -w "$PWD")\build-apk.cmd" > captures/build.log 2>&1 || { tail -30 captures/build.log; exit 1; }
  tools/emu.sh install > /dev/null
fi
tools/emu.sh launch
sleep "${WAIT:-7}"
if [ $# -eq 0 ]; then tools/emu.sh shot "captures/${name}_0.png"; exit 0; fi
n=0
for js in "$@"; do
  tools/emu.sh js "$js" > /dev/null || true
  sleep "${SETTLE:-1.5}"
  tools/emu.sh shot "captures/${name}_${n}.png" > /dev/null
  echo "captures/${name}_${n}.png"
  n=$((n + 1))
done
