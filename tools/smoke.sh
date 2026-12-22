#!/usr/bin/env bash
# CI smoke test (codemagic.yaml): builds for the simulator, opens the app with -smoke on an iPhone and an iPad simulator, and saves
# screenshots of 6 screens (first run, home, practice, simulation, full version, privacy) plus the app's log (web errors, storage/billing
# checks from Scripts/smoke.js) into smoke/.
# Everything it prints also goes to smoke/smoke-output.txt, and the simulator inventory to smoke/simulators.txt (both in the artifacts).
set -uo pipefail
cd "$(dirname "$0")/.."
mkdir -p smoke
exec > >(tee smoke/smoke-output.txt) 2>&1
if ! xcodebuild -project Mivchonan.xcodeproj -scheme Mivchonan -configuration Debug -sdk iphonesimulator \
     -derivedDataPath build/sim CODE_SIGNING_ALLOWED=NO build > smoke/xcodebuild-sim.log 2>&1; then
  grep -E "error:|warning: .*(nearly matches|never used)" smoke/xcodebuild-sim.log | head -40
  echo "simulator build failed — full log in smoke/xcodebuild-sim.log"
  exit 1
fi
APP=$(find build/sim/Build/Products -maxdepth 2 -name 'Mivchonan.app' | head -1)
[ -n "$APP" ] || { echo "no .app built"; exit 1; }
echo "built $APP"
{ xcrun simctl list runtimes; echo; xcrun simctl list devices available; } > smoke/simulators.txt 2>&1

pick() {   # newest available iOS simulator of product family $1 (iPhone / iPad)
  xcrun simctl list devices available -j | python3 -c '
import json, re, sys
kind, best = sys.argv[1], None
for rt, devs in json.load(sys.stdin)["devices"].items():
    m = re.search(r"\.iOS-(\d+)-(\d+)$", rt)   # standard runtimes only, not device-specific ones (…-iPhone19-4)
    if not m:
        continue
    for d in devs:
        if not (d.get("isAvailable") and d["name"].startswith(kind)):
            continue
        key = (int(m.group(1)), int(m.group(2)), "Pro" in d["name"] and "Max" not in d["name"])
        if best is None or key > best[0]:
            best = (key, d["udid"])
print(best[1] if best else "")' "$1"
}

create() {   # no such device yet: create one on the newest installed iOS runtime (prints its UDID, or nothing)
  local spec
  spec=$(xcrun simctl list runtimes -j | python3 -c '
import json, re, sys
kind = sys.argv[1]
rts = [r for r in json.load(sys.stdin)["runtimes"] if r.get("platform") == "iOS" and r.get("isAvailable") and re.search(r"\.iOS-\d+-\d+$", r["identifier"])]
if rts:
    rt = max(rts, key=lambda r: tuple(int(x) for x in r["version"].split(".") if x.isdigit()))
    types = [t for t in rt.get("supportedDeviceTypes", []) if t.get("productFamily") == kind or t.get("name", "").startswith(kind)]
    if types:
        print(rt["identifier"], types[-1]["identifier"])' "$1")
  [ -n "$spec" ] || return 0
  set -- $spec
  echo "creating a $kind simulator ($2 on $1)" >&2
  xcrun simctl create "smoke-$kind" "$2" "$1"
}

for kind in iPhone iPad; do
  UDID=$(pick "$kind")
  [ -n "$UDID" ] || UDID=$(create "$kind")
  if [ -z "$UDID" ]; then echo "no $kind simulator and no iOS runtime to create one (see smoke/simulators.txt)"; continue; fi
  echo "== $kind: $UDID"
  xcrun simctl boot "$UDID" 2>/dev/null
  xcrun simctl bootstatus "$UDID" -b > /dev/null
  xcrun simctl install "$UDID" "$APP" || { echo "install failed on $kind"; continue; }
  # smoke.js shows each screen for 14 s and logs "smoke loaded <screen>". Each shot waits for that line, then 2 s more. The lines come
  # from a `log stream` started before launch: polling `log show` took tens of seconds per call on a cold iPhone simulator (psycho,
  # build 1: iPhone shots 3 screens late, 3–6 all the privacy page).
  xcrun simctl spawn "$UDID" log stream --style compact --predicate 'subsystem == "com.mivchonan.psycho"' > "smoke/$kind-stream.txt" 2>&1 &
  STREAM=$!
  sleep 3
  xcrun simctl launch "$UDID" com.mivchonan.psycho -smoke
  for shot in "1-first:first screen" "2-home:home" "3-practice:practice" "4-simulation:simulation" "5-full:full version" "6-privacy:privacy"; do
    name="${shot%%:*}"; screen="${shot#*:}"
    for i in $(seq 1 40); do   # a cold simulator takes ~10 s to show the first page
      grep -q "smoke loaded $screen" "smoke/$kind-stream.txt" && break
      sleep 1
    done
    sleep 2
    xcrun simctl io "$UDID" screenshot "smoke/$kind-$name.png" > /dev/null 2> "smoke/$kind-$name.err" \
      && rm -f "smoke/$kind-$name.err" || { echo "screenshot $name failed: $(head -c 300 "smoke/$kind-$name.err")"; }
  done
  sleep 2
  kill "$STREAM" 2>/dev/null
  xcrun simctl spawn "$UDID" log show --last 4m --style compact \
    --predicate 'subsystem == "com.mivchonan.psycho"' > "smoke/$kind-log.txt" 2>&1
  xcrun simctl shutdown "$UDID"
  echo "== $kind log =="; grep -E "web |billing |serve |missing|not in bundle|terminated" "smoke/$kind-log.txt" | sed 's/^.*\] //' | head -60
done
exit 0
