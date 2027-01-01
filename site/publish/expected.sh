#!/bin/bash
# After checks.sh: did every check pass, and none stop early? bash publish/expected.sh LOGS   (the numbers are in expected.txt; more is fine, raise them when you add checks)
bad=0; while read -r name n; do f="${1:-/tmp/rabat-checks}/check-$name.log"; ok=$(grep -c '^ok' "$f" 2>/dev/null); ok=${ok:-0}
  if [ "$ok" -lt "$n" ] || grep -qE '^(FAIL|CRASH)' "$f"; then echo "FAIL $name: $ok of $n"; bad=1; fi
done < "$(dirname "$0")/expected.txt"; [ $bad = 0 ] && echo "all checks passed"; exit $bad
