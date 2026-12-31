# AGENTS.md — 이 레포에서 코드를 바꾸는 규율

> 이 레포는 "AI가 됐다고 말하는 것"과 "실제로 됨"의 간극을 **사람 리뷰가 아니라 기계 게이트**로 메운다.
> 노력을 자동 검증(위층)에 몰고 사람 검사(아래층)는 최소화한다 = 역피라미드.
> 설계 전체: `docs/verification-plan.md` · 이론/출처: `../docs/00-pm/research/VERIFICATION-SYSTEM-PLAYBOOK.md`.

## 개발 루프 (예외 없음)

```
1. 변경 작성
2. bash scripts/gate.sh          (화면/유저플로우에 영향이면 --verify 추가)
3. 🔴 FAIL? → 근본 원인 수정 후 2로 (증상 덮기 금지, 반복)
4. 🟢 PASS 시에만 git commit     (pre-commit 이 한 번 더 막는다)
5. npm run ship (push + PR 자동 생성·갱신, base = verify-system. 없으면 생성, 있으면 멱등 갱신. develop/main/verify-system 에선 거부)
6. CI 가 ②③ 재실행
7. 사람 리뷰 · 머지
```

## 철칙

- **실패 상태로 PR 올리지 않는다.** 게이트 green 이 선행 조건.
- **`--no-verify` 우회 금지.** 훅은 안전망이지 장애물이 아니다.
- **`report.txt`/로그의 PASS 를 믿지 말고 실제 산출물(스크린샷 PNG)을 눈으로 열어봐라.**
- **SKIPPED ≠ PASS.** 미설치·미실행·BLOCKED 는 통과가 아니다.
- **브랜치**: 각 작업은 feature 브랜치 → `verify-system` 로 PR. 전부 green 된 뒤 operator 결정 시에만 develop 머지.
- **빅뱅 금지**: 검증 시스템은 PR 단위로 쌓는다(PR0→PR8). 각 PR 은 자체 증거로 green 된 뒤 다음.

## 게이트가 검사하는 것 (PR0 현재)

| 층                                | 명령                                 | 강제 위치                                                                          |
| --------------------------------- | ------------------------------------ | ---------------------------------------------------------------------------------- |
| type-check (api+web)              | `npm run type-check`                 | pre-commit + gate.sh + (CI 예정)                                                   |
| 경계 규칙 (cross-app import 금지) | `npm run arch`                       | pre-commit + gate.sh + (CI 예정)                                                   |
| 포맷                              | `npm run format:check`               | gate.sh + pre-commit(staged)                                                       |
| 시크릿                            | `gitleaks`                           | gate.sh + pre-commit — **미설치면 생략, CI 가 강제 예정**                          |
| verify (오프라인 유저플로우)      | `bash scripts/gate.sh --verify`      | PR1 에서 구축                                                                      |
| 커밋 트레일러 (검증 정직성)       | `node scripts/verification-gate.mjs` | `.githooks/commit-msg` — 기본 observe(경고), `VERIFY_TRAILER_MODE=enforce` 면 차단 |
| doctor (구동 전 preflight)        | `npm run doctor`                     | 수동 — 5상태(PASS/FAIL/SKIPPED/BLOCKED/UNVERIFIED), SKIPPED≠PASS                   |
| done_when 계약                    | `npm run done-when -- <task.json>`   | 수동 — strict 스키마, done_when 0개면 REJECT(fail-closed)                          |
| repro (변경 후 통과 절반)         | `npm run repro-check -- <task.json>` | 수동 — named 테스트 존재+green 확인. "변경 전 실패"는 실제 diff 시 붙임(DRAFT)     |

## done_when 계약 (PR3)

태스크의 완료 조건을 태스크 파일 자체에 strict 스키마로 고정한다(`tasks/*.task.json`).

```
TaskFile = { id:string, done_when: DoneWhen[](min 1), frozen?:string[], hidden?:string[] }
DoneWhen = {command}|{test}|{suite:'changed'|'full'}|{manual}|{repro:boolean}|{browser}  # 정확히 하나
```

`done_when` 이 0개면 영원히 ready 가 아니다 → REJECT(fail-closed). 샘플: `tasks/example.task.json`. `repro:true` 는 "변경 전 실패 / 후 통과"를 요구하며, `repro-check` 가 지금은 "후 통과" 절반(api 단위 테스트 green)만 실제 실행하고 "전 실패"는 실제 diff 가 생길 때 붙인다(DRAFT).

## 커밋 메시지 규율 (PR4)

커밋 메시지에 검증 주장을 트레일러로 남긴다(둘 중 하나):

```
Verified-By: <check|e2e|gate|verify|manual>   # 무엇으로 검증했는지
Unverified-Reason: <사유>                      # 아직 검증 못 한 솔직한 이유
```

`VERIFY_TRAILER_MODE` 로 강도 조절: `off` / `observe`(기본, 경고만) / `enforce`(차단). enforce 는 "2회 연속 차단 후 1회 escape hatch" 로 자동화가 영구히 끼이지 않게 한다. **침묵은 통과가 아니다**(enforce 에서 fail-closed).

## 환경

- Node 22.15+ 권장(검증 환경은 20.18, codegen 하위 의존성이 상위 Node 경고). npm workspaces.
- 로컬 실행: `npm install && docker compose up -d --wait && npm run codegen && npm run dev`
- `.env` 는 `.env.example` 복사. 실제 시크릿 커밋 금지.
- 격리 검증은 전용 DB/오프라인 API 로만. 데모 DB 볼륨에 쓰지 않는다.
