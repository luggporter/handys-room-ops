// PROBE (정상). 이 파일은 check-public-secrets 가 "절대 잡으면 안 됨"(false positive 금지).
// NEXT_PUBLIC_ 이지만 시크릿형 이름이 아닌 공개용 설정값은 허용.
export const graphqlUrl = process.env.NEXT_PUBLIC_GRAPHQL_URL;
export const appName = process.env.NEXT_PUBLIC_APP_NAME;
