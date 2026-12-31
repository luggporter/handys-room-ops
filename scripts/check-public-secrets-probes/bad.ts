// PROBE (의도적 위반). 이 파일은 check-public-secrets 가 "반드시 잡아야" 한다.
// NEXT_PUBLIC_ 접두사에 시크릿형 이름(SECRET/TOKEN)을 붙이면 공개 번들로 새므로 금지.
// 실제 앱 코드 아님 — 검사기 자가검증용 fixture.
export const apiSecret = process.env.NEXT_PUBLIC_API_SECRET;
export const authToken = process.env.NEXT_PUBLIC_AUTH_TOKEN;
