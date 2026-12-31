#!/usr/bin/env bash
set -uo pipefail
cd "$(dirname "$0")/.."

BASE="${BASE:-verify-system}"
branch="$(git branch --show-current)"

case "$branch" in
develop | main | master | verify-system)
  echo "🔴 '$branch' 에선 ship 금지 — feature 브랜치에서만 PR 올린다."
  exit 1
  ;;
"")
  echo "🔴 detached HEAD — 브랜치를 체크아웃하고 실행."
  exit 1
  ;;
esac

if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
  echo "🔴 커밋 안 된 변경이 있다. 게이트 green 커밋 후 ship."
  git status --short
  exit 1
fi

echo "▶ push: origin/$branch"
git push -u origin "$branch" || {
  echo "🔴 push 실패."
  exit 1
}

if url="$(gh pr view --json url --jq .url 2>/dev/null)" && [ -n "$url" ]; then
  echo "🟢 기존 PR 갱신(push 반영): $url"
  echo "   CI 가 서버에서 재검사한다. 머지는 사람이(fail-closed)."
  exit 0
fi

echo "▶ PR 생성 (base=$BASE ← head=$branch)"
if gh pr create --base "$BASE" --head "$branch" --fill; then
  echo "🟢 PR 생성 완료. CI 가 돌기 시작한다. 머지는 사람이(fail-closed)."
else
  echo "🔴 PR 생성 실패."
  exit 1
fi
