---
name: verify-room-ops
description: handys-room-ops(객실 운영 데스크)를 오프라인 격리로 띄워 최소 유저 journey 를 구동하고 증거(스크린샷/콘솔/네트워크)를 남긴다. verify, 유저플로우 검증, "실제로 되는지" 확인이 필요할 때.
---

# verify-room-ops

handys-room-ops 를 **오프라인 격리**로 구동해 "진짜 화면이 뜨고 crash 없이 동작"함을 증명한다.
로그의 PASS 가 아니라 **실제 산출물(스크린샷 PNG)** 을 증거로 삼는다(playbook §8.1).

> 데이터 흐름: 브라우저 → GraphQL → NestJS → MySQL. 라우팅은 `app/page.tsx` 한 페이지에서 해시 분기.

## Launch

```
bash scripts/gate.sh --verify          # 게이트의 일부로
bash .claude/skills/verify-room-ops/verify.sh   # 직접
```

`verify.sh` 가: ① doctor preflight ② 빈 포트 탐색 ③ codegen + `next build` ④ `env -i` 로 환경
격리 + 더미 `NEXT_PUBLIC_GRAPHQL_URL=http://127.0.0.1:1/graphql`(죽은 주소) 주입 후 `next start`
⑤ `check.mjs` 구동 ⑥ 프로비넌스(`revision.txt`·`files.sha256`) ⑦ 자기 PID 만 kill.

## Doctor

구동 전 `node scripts/doctor.mjs` 가 런타임·node_modules·Docker·브라우저·포트를 read-only 로 점검한다.
5-상태(PASS/FAIL/SKIPPED/BLOCKED/UNVERIFIED), **SKIPPED≠PASS**. 환경 결함은 FAIL 이 아니라 **BLOCKED**
이며, 그러면 verify 는 테스트를 돌리지 않고 멈춘다("환경 결함을 코드로 덮지 마라").

## Drive

`check.mjs`(Playwright) 가 `context.route('**/*')` 로 **모든 외부 호스트를 abort**, 127.0.0.1 로컬
앱 자원만 continue 한다(오프라인 보장). GraphQL 은 `HAR_PATH` 가 있으면 요청 본문의
`operationName` 키로 녹화 응답을 replay, 없으면 abort. journey 는 1440·390 두 뷰포트로 구동한다.

- journey 는 `journeys/<name>.mjs` 의 `drive(page, baseUrl, {step})` 를 구현한다.
- 첫 journey `smoke` = 공개 셸 렌더 + "Application error"/Next 오버레이 부재(인증·API 불필요).
- reader 처럼 보이는 텍스트/역할로만 조작. 스크립트로 상태 세팅 금지.

## Evidence

`.verify-out/<journey>-<ts>/` 에 남는다:

- `smoke-1440.png`, `smoke-390.png` — **눈으로 열어 확인**(로그 PASS 를 믿지 마라).
- `console.log` — 브라우저 콘솔 + pageerror.
- `network.log` — 가로챈 모든 요청(외부 abort 확인용).
- `result.json` — journey 단계·뷰포트별 ok/error.
- `revision.txt`, `files.sha256` — 어떤 리비전/소스로 검증했는지(프로비넌스).

`.verify-out/` 와 `*.har` 는 gitignored. **HAR 는 시크릿·PII 포함 가능 → raw 커밋 금지.**

## Cleanup

`verify.sh` 는 `trap cleanup EXIT` 로 자기가 띄운 `next start` PID 만 kill 한다. 다른 프로세스나
공유 DB 를 건드리지 않는다. 격리 DB 통합(journey #3)은 실행별 DB 를 만들고 자기 자원만 정리한다.

## Helpers

- `JOURNEY=smoke` (기본) — 다른 journey 를 돌리려면 `JOURNEY=<name>`.
- `HAR_PATH=/abs/x.har` — 데이터가 필요한 journey 의 GraphQL replay 소스(로컬 전용).
- `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` — 커스텀 크로미움 바이너리 경로.

## 기능 맵

`features/README.md` 참조. 각 기능의 what/도달/drive/관찰 가능한 end state 와 journey 로드맵.

## 상태 (정직성 — playbook §8.7)

- **이 스킬이 실제로 실행되려면** Docker(격리 DB용, 단 smoke 는 불필요)·Playwright 브라우저·정상
  `npm install` 이 필요하다. doctor 가 그중 하나라도 BLOCKED 면 verify 는 멈추고 "초안"으로 남는다.
- 첫 실제 run(+PNG 눈 확인)이 이 스킬을 "실행된 deliverable" 로 만든다. 그 전까지의 저작은 초안이다.
