#!/usr/bin/env bash
# Builds once, then runs every spec file in its own instance with its own ports and state.
# GATE_JOBS limits how many run at once; each keeps about three cores busy.
cd "$(dirname "$0")/../.." || exit 1
mkdir -p .acceptance
node tests/acceptance/run.mjs --build-only || exit 1
port=4310 pids=() names=()
trap 'kill "${pids[@]}" 2>/dev/null; exit 1' INT TERM
start() { # spec shard
  while [ "$(jobs -rp | wc -l)" -ge "${GATE_JOBS:-3}" ]; do sleep 0.2; done
  local name="$1-${2/\//of}"
  GATE_PORT=$port node tests/acceptance/run.mjs --no-build "--shard=$2" "$1" > ".acceptance/$name.log" 2>&1 & pids+=($!); names+=("$name")
  port=$((port + 10))
}
for file in $(ls -r tests/acceptance/specs/*.mjs); do
  spec=$(basename "$file" .mjs)
  # core already runs four tests at a time; the others change the shared stub and run in order.
  if [ "$spec" = core ]; then start core 1/1; else start "$spec" 1/2; start "$spec" 2/2; fi
done
status=0
for i in "${!pids[@]}"; do
  if wait "${pids[$i]}"; then echo "ok    ${names[$i]}: $(grep -c '^pass' ".acceptance/${names[$i]}.log") passed"; grep -E '^(retry|flaky)' ".acceptance/${names[$i]}.log"
  else status=1; echo "FAIL  ${names[$i]}"; grep -vE '^pass' ".acceptance/${names[$i]}.log"; fi
done
exit $status
