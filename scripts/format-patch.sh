#!/usr/bin/env bash
set -euo pipefail

lint_status=0
pnpm lint --fix || lint_status=$?
if [ "$lint_status" -gt 1 ]; then exit "$lint_status"; fi
pnpm lint
git diff --binary --output="$RUNNER_TEMP/format.patch" HEAD -- . ':(exclude).github/workflows/**'
