# 기능 맵 — handys-room-ops (객실 운영 데스크)

각 기능의 what / 어떻게 도달 / 어떻게 drive / 관찰 가능한 end state. journey 는 이 표에서 자란다.
라우팅은 App Router 한 페이지(`app/page.tsx`) 안에서 URL 해시(`#overview` 등)로 분기한다.

| 기능         | what                      | 어떻게 도달         | 어떻게 drive               | 관찰 가능한 end state                                                                             |
| ------------ | ------------------------- | ------------------- | -------------------------- | ------------------------------------------------------------------------------------------------- |
| **smoke**    | 공개 셸이 뜨고 crash 없음 | `/` 로드            | 페이지 로드만              | '운영 현황' 제목 렌더(1440·390) + Application error/Next 오버레이 부재 ✅ 구현·실행됨(journey #1) |
| overview     | 운영 현황 대시보드        | `/#overview` (기본) | 네비 "운영 현황" 클릭      | 현황 카드/수치 표시 — HAR replay 필요(journey #2 후보)                                            |
| blocks       | 객실 사용 중지 등록/목록  | `/#blocks`          | "사용 중지" 네비 → 폼 입력 | 중지 레코드가 목록에 나타남 — 격리 DB 통합 필요                                                   |
| actions      | 영향 예약 조치 기록       | `/#actions`         | 중지 상세 → 조치 모달 저장 | 조치 상태 반영 — 격리 DB 통합 필요                                                                |
| works        | 처리할 작업 목록          | `/#works`           | "작업" 네비                | 작업 행 표시 — HAR replay 필요                                                                    |
| reservations | 예약 현황 + 영향 표시     | `/#reservations`    | "예약" 네비                | 예약 목록 + 중지 영향 표식 — HAR replay 필요                                                      |

## journey 로드맵 (Laziness Protocol — 작은 것부터)

1. **smoke** (구현·실행됨): 인증·API 불필요. 오프라인에서 셸 렌더 + crash 부재. 1440/390.
2. overview/works/reservations: 데이터가 필요한 화면. GraphQL `operationName` 로 HAR replay.
   HAR 는 시크릿 포함 가능 → raw 커밋 금지(`.gitignore` 의 `*.har`). 로컬에서만 `HAR_PATH` 로 주입.
3. blocks/actions: 쓰기 부작용 → 별도 격리 MySQL 통합 검증(fixture 테스트로는 불충분, §2 계획).

## 드라이브 원칙

- reader 처럼 보이는 역할/텍스트로만 조작. 스크립트로 내부 상태를 세팅하지 않는다.
- 모든 외부 호스트는 `check.mjs` 가 abort(오프라인 보장). GraphQL 만 HAR 로 replay.
- 증거(스크린샷 PNG)를 **눈으로 열어** 확인한다. 로그의 PASS 를 믿지 않는다.
