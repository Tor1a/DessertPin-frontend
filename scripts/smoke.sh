#!/usr/bin/env bash
# 전체 흐름 확인: Next.js(3000)를 통해서만 호출한다.
# 필요한 환경변수: SMOKE_ADMIN_USERNAME, SMOKE_ADMIN_PASSWORD (선택: BASE_URL)
set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:3000}"
: "${SMOKE_ADMIN_USERNAME:?SMOKE_ADMIN_USERNAME이 필요합니다}"
: "${SMOKE_ADMIN_PASSWORD:?SMOKE_ADMIN_PASSWORD가 필요합니다}"

JAR="$(mktemp)"
BODY="$(mktemp)"
trap 'rm -f "$JAR" "$BODY"' EXIT

TS="$(date +%s)"
NAME="스모크-$TS"
SLUG="smoke-$TS"
STEP=""

fail() {
  echo "FAIL [$STEP] $1" >&2
  exit 1
}
ok() { echo "ok   [$STEP]"; }

# http METHOD PATH [옵션...]: 상태 코드를 STATUS에, 본문을 $BODY에 남긴다.
http() {
  local method="$1" path="$2"
  shift 2
  if ! STATUS="$(curl -sS --max-time 15 -o "$BODY" -w '%{http_code}' -X "$method" -b "$JAR" -c "$JAR" "$@" "$BASE_URL$path")"; then
    STATUS=000
    # 폴링 중에는 호출 쪽이 실패한 시도로 센다(SOFT=1). 그 밖에는 단계 이름과 함께 종료한다.
    [ -n "${SOFT:-}" ] && return 1
    fail "요청 실패(연결 거부, 시간 초과 등): $method $BASE_URL$path"
  fi
}
expect_status() { [ "$STATUS" = "$1" ] || fail "상태 코드 $STATUS (기대 $1): $(head -c 300 "$BODY")"; }
xsrf() { awk '$6=="XSRF-TOKEN"{print $7}' "$JAR" | tail -n 1; }
json_login() {
  printf '{"username":"%s","password":"%s"}' "$SMOKE_ADMIN_USERNAME" "$SMOKE_ADMIN_PASSWORD"
}

STEP="1 로그인 전 /api/admin/me"
http GET /api/admin/me
expect_status 401; ok

STEP="2 CSRF 토큰 발급"
http GET /api/admin/csrf
expect_status 204
[ -n "$(xsrf)" ] || fail "쿠키 파일에 XSRF-TOKEN이 없습니다"; ok

STEP="3 CSRF 헤더 없는 로그인"
http POST /api/admin/login -H 'Content-Type: application/json' --data-binary @- <<<"$(json_login)"
expect_status 403; ok

STEP="4 로그인"
http POST /api/admin/login -H 'Content-Type: application/json' -H "X-XSRF-TOKEN: $(xsrf)" --data-binary @- <<<"$(json_login)"
expect_status 204; ok

STEP="5 로그인 뒤 CSRF 재발급"
http GET /api/admin/csrf
expect_status 204
[ -n "$(xsrf)" ] || fail "재발급된 XSRF-TOKEN이 없습니다"; ok

STEP="6 메뉴 등록"
http POST /api/admin/menus -H 'Content-Type: application/json' -H "X-XSRF-TOKEN: $(xsrf)" \
  --data-binary "{\"name\":\"$NAME\",\"slug\":\"$SLUG\"}"
expect_status 201
ID="$(sed -n 's/.*"id"[[:space:]]*:[[:space:]]*\([0-9][0-9]*\).*/\1/p' "$BODY" | head -n 1)"
[ -n "$ID" ] || fail "응답에서 id를 찾지 못했습니다: $(head -c 300 "$BODY")"; ok

STEP="7 홈에 CANDIDATE 메뉴가 보이지 않음"
http GET /
expect_status 200
! grep -q "$NAME" "$BODY" || fail "후보 메뉴가 홈에 노출됨"; ok

STEP="8 메뉴 페이지 404"
http GET "/menus/$SLUG"
expect_status 404; ok

STEP="9 TRENDING 승격"
http PATCH "/api/admin/menus/$ID/status" -H 'Content-Type: application/json' -H "X-XSRF-TOKEN: $(xsrf)" \
  --data-binary '{"status":"TRENDING"}'
expect_status 200; ok

STEP="10 홈에 메뉴 반영(최대 10초)"
found=""
for _ in 1 2 3 4 5 6 7 8 9 10; do
  SOFT=1 http GET / || STATUS=000
  if [ "$STATUS" = "200" ] && grep -q "$NAME" "$BODY"; then found=1; break; fi
  sleep 1
done
[ -n "$found" ] || fail "10초 안에 홈에 메뉴가 나타나지 않음 (마지막 상태 $STATUS)"; ok

STEP="11 메뉴 페이지 반영(최대 10초)"
found=""
for _ in 1 2 3 4 5 6 7 8 9 10; do
  SOFT=1 http GET "/menus/$SLUG" || STATUS=000
  if [ "$STATUS" = "200" ] && grep -q "$NAME" "$BODY"; then found=1; break; fi
  sleep 1
done
[ -n "$found" ] || fail "10초 안에 메뉴 페이지가 200으로 바뀌지 않음 (마지막 상태 $STATUS)"; ok

STEP="12 비밀키 없는 /internal/revalidate"
http POST /internal/revalidate -H 'Content-Type: application/json' --data-binary '{"paths":["/"]}'
expect_status 401; ok

STEP="13 로그아웃 뒤 me"
http POST /api/admin/logout -H "X-XSRF-TOKEN: $(xsrf)"
case "$STATUS" in 2??) ;; *) fail "로그아웃 상태 코드 $STATUS" ;; esac
http GET /api/admin/me
expect_status 401; ok

echo "SMOKE OK"
