#!/usr/bin/env bash
set -uo pipefail
cd "$(git rev-parse --show-toplevel)"
SKILL_DIR=".claude/skills/verify-room-ops"
WEB="apps/web"
OUT_BASE=".verify-out"

echo "▶ doctor preflight"
if ! node scripts/doctor.mjs; then
  echo "🚧 verify: doctor BLOCKED/FAIL — 구동 중단(이것은 verify FAIL 이 아니라 환경 문제)."
  exit 2
fi

PORT=$(node -e '
const net=require("net");
(function find(p){const s=net.createServer();s.once("error",()=>find(p+1));
s.once("listening",()=>s.close(()=>process.stdout.write(String(p))));s.listen(p,"127.0.0.1");})(3400);
')
echo "▶ 빈 포트: $PORT"

echo "▶ codegen + next build"
npm run --silent codegen >/dev/null 2>&1 || { echo "❌ codegen 실패"; exit 1; }
( cd "$WEB" && npx next build >/tmp/verify-build.log 2>&1 ) || {
  echo "❌ next build 실패 — 아래 로그 마지막:"; tail -20 /tmp/verify-build.log; exit 1;
}
echo "  ✅ build 통과"

TS=$(date +%Y%m%d-%H%M%S)
OUT="$OUT_BASE/smoke-$TS"
mkdir -p "$OUT"
echo "▶ next start (격리) → $OUT"
( cd "$WEB" && env -i PATH="$PATH" HOME="$HOME" NODE_ENV=production \
  NEXT_PUBLIC_GRAPHQL_URL="http://127.0.0.1:1/graphql" \
  npx next start -p "$PORT" ) >"$OUT/server.log" 2>&1 &
APP_PID=$!
cleanup(){ kill "$APP_PID" 2>/dev/null; wait "$APP_PID" 2>/dev/null; }
trap cleanup EXIT

echo "▶ 서버 준비 대기"
ready=0
for i in $(seq 1 60); do
  if curl -s -o /dev/null "http://127.0.0.1:$PORT"; then ready=1; break; fi
  sleep 0.5
done
if [ "$ready" != 1 ]; then
  echo "❌ 서버가 안 뜸 — server.log 마지막:"; tail -20 "$OUT/server.log"; exit 1;
fi
echo "  ✅ 서버 준비됨 (pid=$APP_PID)"

echo "▶ check.mjs 구동 (오프라인 격리 journey)"
BASE_URL="http://127.0.0.1:$PORT" OUT_DIR="$OUT" node "$SKILL_DIR/check.mjs"
RC=$?

git rev-parse HEAD > "$OUT/revision.txt" 2>/dev/null || true
( cd "$WEB/src" && find . -type f \( -name '*.ts' -o -name '*.tsx' \) -exec shasum -a 256 {} \; ) \
  > "$OUT/files.sha256" 2>/dev/null || true
echo "▶ 프로비넌스: $OUT/revision.txt, files.sha256"

if [ "$RC" = 0 ]; then echo "🟢 verify PASS — 증거: $OUT (스크린샷 PNG 를 눈으로 열어 확인)"; else echo "🔴 verify FAIL ($RC) — 증거: $OUT"; fi
exit $RC
