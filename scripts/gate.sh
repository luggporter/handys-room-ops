#!/usr/bin/env bash
set -uo pipefail
cd "$(dirname "$0")/.."
RUN_VERIFY=0; [ "${1:-}" = "--verify" ] && RUN_VERIFY=1
fail=0
step(){ printf '\n▶ %s\n' "$1"; }
bad(){ echo "  ❌ $1"; fail=$((fail+1)); }
ok(){ echo "  ✅ $1"; }

step "type-check (api + web)"
if npm run --silent type-check; then ok "타입 통과"; else bad "타입 에러"; fi

step "arch (경계 규칙)"
if bash scripts/lint-arch.sh; then ok "경계 통과"; else bad "경계 위반"; fi

step "format (prettier --check)"
if npm run --silent format:check; then ok "포맷 통과"; else bad "포맷 위반 (npm run format 로 수정)"; fi

step "gitleaks (시크릿 스캔)"
if command -v gitleaks >/dev/null 2>&1; then
  if gitleaks dir . --redact --no-banner --exit-code 1; then ok "시크릿 없음"; else bad "시크릿 발견"; fi
else
  echo "  ⚠️ gitleaks 미설치 — 로컬 스캔 생략(CI 에서 강제). PASS 아님."
fi

step "public-secrets (커스텀 규칙 — NEXT_PUBLIC_ 시크릿 이름 금지)"
if node scripts/check-public-secrets.mjs; then ok "공개 시크릿 없음"; else bad "NEXT_PUBLIC_ 시크릿 이름"; fi

if [ "$RUN_VERIFY" = 1 ]; then
  step "verify (오프라인 격리 유저 플로우)"
  if [ -x ./.claude/skills/verify-room-ops/verify.sh ]; then
    if ./.claude/skills/verify-room-ops/verify.sh; then ok "verify 통과"; else bad "verify 실패"; fi
  else
    echo "  ⚠️ verify 스킬 미구축(PR1). --verify 생략."
  fi
fi

echo
if [ "$fail" = 0 ]; then echo "🟢 GATE PASS"; exit 0
else echo "🔴 GATE FAIL ($fail) — 고치고 재실행. 커밋 금지"; exit 1; fi
