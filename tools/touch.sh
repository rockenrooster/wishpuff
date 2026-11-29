#!/usr/bin/env bash
# Real touches on the emulator: Android's own input, so the WebView sees a finger (timing, pointer ids, the system's
# gesture areas), not a JS shortcut. For checking mechanics the way a player does them. Coordinates in CSS pixels.
#   tools/touch.sh cal                          find the WebView's scale and offset (once per boot; captures/.touchcal)
#   tools/touch.sh tap X Y
#   tools/touch.sh hold X Y [ms]                press and hold
#   tools/touch.sh swipe X1 Y1 X2 Y2 [ms]
#   tools/touch.sh el "<css selector>" [hold ms]    tap (or hold) the middle of an element
#   tools/touch.sh at X Y Z [hold ms]           tap (or hold) a point of the 3D scene
set -euo pipefail
export MSYS_NO_PATHCONV=1
cd "$(dirname "$0")/.."
SDK="$(cygpath -u "${ANDROID_SDK_ROOT:-$LOCALAPPDATA/Android/Sdk}")"
ADB="$SDK/platform-tools/adb.exe"
SER=emulator-5610
CAL=captures/.touchcal
js() { tools/emu.sh js "$1" | tail -1 | tr -d '"\r'; }
dev() { # CSS x y -> device x y
  read -r S OX OY < "$CAL"
  awk -v x="$1" -v y="$2" -v s="$S" -v ox="$OX" -v oy="$OY" 'BEGIN { printf "%d %d", x * s + ox, y * s + oy }'
}
cmd="${1:-}"; shift || true
case "$cmd" in
  cal)
    js "window.__down = null; addEventListener('pointerdown', function (e) { window.__down = [e.clientX, e.clientY]; }, true); 1" > /dev/null
    "$ADB" -s $SER shell input tap 300 1300
    sleep 0.6
    r=$(js "window.__down ? window.__down.join(',') + ',' + devicePixelRatio : 'none'")
    [ "$r" = "none" ] && { echo "no touch seen"; exit 1; }
    IFS=, read -r cx cy dpr <<< "$r"
    awk -v cx="$cx" -v cy="$cy" -v s="$dpr" 'BEGIN { printf "%s %d %d\n", s, 300 - cx * s, 1300 - cy * s }' > "$CAL"
    echo "scale and offset: $(cat "$CAL")";;
  tap) read -r X Y <<< "$(dev "$1" "$2")"; "$ADB" -s $SER shell input tap "$X" "$Y";;
  hold) read -r X Y <<< "$(dev "$1" "$2")"; "$ADB" -s $SER shell input swipe "$X" "$Y" "$X" "$Y" "${3:-1200}";;
  swipe)
    read -r X1 Y1 <<< "$(dev "$1" "$2")"; read -r X2 Y2 <<< "$(dev "$3" "$4")"
    "$ADB" -s $SER shell input swipe "$X1" "$Y1" "$X2" "$Y2" "${5:-300}";;
  el)
    p=$(js "(function(){ var e = document.querySelector('$1'); if (!e) return 'none'; e.scrollIntoView({ block: 'nearest' }); var r = e.getBoundingClientRect(); return Math.round(r.left + r.width / 2) + ' ' + Math.round(r.top + r.height / 2); })()")
    [ "$p" = "none" ] && { echo "no element $1"; exit 1; }
    read -r X Y <<< "$p"
    if [ "${2:-}" = "hold" ]; then "$0" hold "$X" "$Y" "${3:-1200}"; else "$0" tap "$X" "$Y"; fi;;
  at)
    p=$(js "__wp.screen($1, $2, $3).join(' ')")
    read -r X Y <<< "$p"
    if [ "${4:-}" = "hold" ]; then "$0" hold "$X" "$Y" "${5:-1200}"; else "$0" tap "$X" "$Y"; fi;;
  *) echo "usage: tools/touch.sh cal|tap|hold|swipe|el|at"; exit 1;;
esac
