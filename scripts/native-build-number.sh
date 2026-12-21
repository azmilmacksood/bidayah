#!/usr/bin/env bash
set -euo pipefail

OFFSET=${NATIVE_BUILD_NUMBER_OFFSET:-}
RUN=${GITHUB_RUN_NUMBER:-}
for VALUE in "$OFFSET" "$RUN"; do
  if [[ ! "$VALUE" =~ ^[0-9]+$ || ${#VALUE} -gt 10 ]]; then
    echo "::error::NATIVE_BUILD_NUMBER_OFFSET and GITHUB_RUN_NUMBER must be decimal integers of at most 10 digits." >&2
    exit 1
  fi
done

OFFSET=$((10#$OFFSET))
RUN=$((10#$RUN))
BUILD=$((OFFSET + RUN))
if (( RUN < 1 || BUILD > 2100000000 )); then
  echo "::error::Native build number must not exceed 2100000000 and GITHUB_RUN_NUMBER must be positive." >&2
  exit 1
fi
echo "BIDAYAH_BUILD_NUMBER=$BUILD"
