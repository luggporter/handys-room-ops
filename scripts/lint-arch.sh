#!/usr/bin/env bash
set -uo pipefail
cd "$(dirname "$0")/.."
fail=0

viol_web=$(grep -rnE "from ['\"][^'\"]*(apps/api|/api/src)" apps/web/src 2>/dev/null || true)
viol_api=$(grep -rnE "from ['\"][^'\"]*(apps/web|/web/src)" apps/api/src 2>/dev/null || true)

if [ -n "$viol_web" ]; then
  echo "❌ [arch] web 이 api 소스를 직접 import 함 (GraphQL 로만 대화해야 함):"
  echo "$viol_web" | sed 's/^/    /'
  fail=1
fi
if [ -n "$viol_api" ]; then
  echo "❌ [arch] api 가 web 소스를 직접 import 함:"
  echo "$viol_api" | sed 's/^/    /'
  fail=1
fi

[ "$fail" = 0 ] && echo "✅ [arch] 통과 (cross-app 소스 import 없음)"
exit "$fail"
