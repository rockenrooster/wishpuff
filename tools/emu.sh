#!/usr/bin/env bash
# The PC's Android emulator for checking builds (owner's rule: no browser or web server on the PC; test the APK here).
# Headless and silent. Usage (Git Bash, from the project folder):
#   tools/emu.sh start            boot AVD Wishpuff_API35 on port 5610 (-no-window -no-audio -gpu host), 4 cores
#   tools/emu.sh install          install apk/wishpuff-debug.apk
#   tools/emu.sh launch           (re)start the app
#   tools/emu.sh shot <file.png>  a screenshot
#   tools/emu.sh js "<expr>"      evaluate in the game's WebView (tools/cdp.mjs), prints the JSON result
#   tools/emu.sh log              the WebView console's errors (logcat chromium)
#   tools/emu.sh stop             kill this emulator
set -euo pipefail
export MSYS_NO_PATHCONV=1
SDK="$(cygpath -u "${ANDROID_SDK_ROOT:-$LOCALAPPDATA/Android/Sdk}")"
ADB="$SDK/platform-tools/adb.exe"
EMU="$SDK/emulator/emulator.exe"
PORT=5610
SER="emulator-$PORT"
APP=dev.wishpuff.game.dev
cmd="${1:-}"
shift || true
case "$cmd" in
  start)
    if "$ADB" devices | grep -q "^$SER"; then echo "already running"; exit 0; fi
    "$EMU" -avd Wishpuff_API35 -port $PORT -no-window -no-audio -gpu host -no-snapshot-save -no-boot-anim > /dev/null 2>&1 &
    for i in $(seq 1 120); do
      sleep 2
      if [ "$("$ADB" -s $SER shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = "1" ]; then break; fi
    done
    # the emulator does not inherit the shell's 4-core limit: set it on this AVD's qemu process only
    powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \"Name like 'qemu%'\" | Where-Object { \$_.CommandLine -match 'Wishpuff_API35' } | ForEach-Object { (Get-Process -Id \$_.ProcessId).ProcessorAffinity = 15 }" || true
    "$ADB" -s $SER shell settings put system screen_off_timeout 1800000 || true
    "$ADB" -s $SER shell input keyevent KEYCODE_WAKEUP || true
    echo "booted $SER"
    ;;
  install)
    "$ADB" -s $SER install -r apk/wishpuff-debug.apk
    ;;
  launch)
    "$ADB" -s $SER shell am force-stop $APP
    "$ADB" -s $SER shell am start -n $APP/dev.wishpuff.game.MainActivity > /dev/null
    ;;
  shot)
    "$ADB" -s $SER exec-out screencap -p > "${1:-captures/shot.png}"
    echo "${1:-captures/shot.png}"
    ;;
  js)
    node tools/cdp.mjs "$SER" "$@"
    ;;
  log)
    "$ADB" -s $SER logcat -d -s chromium:I Capacitor/Console:I | tail -n "${1:-40}"
    ;;
  stop)
    "$ADB" -s $SER emu kill || true
    ;;
  *)
    echo "usage: tools/emu.sh start|install|launch|shot <file>|js <expr>|log|stop"; exit 1;;
esac
