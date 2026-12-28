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
STORE_NAME="스모크매장-$TS"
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

STEP="9 신호 없이 TRENDING 승격은 거절"
http PATCH "/api/admin/menus/$ID/status" -H 'Content-Type: application/json' -H "X-XSRF-TOKEN: $(xsrf)" \
  --data-binary '{"status":"TRENDING"}'
expect_status 409
grep -q 'INSUFFICIENT_SIGNALS' "$BODY" || fail "본문에 INSUFFICIENT_SIGNALS가 없음: $(head -c 300 "$BODY")"; ok

# 미래 시각이 되지 않도록 한 시간 전으로 보낸다(GNU date와 BSD date 모두 지원).
OBSERVED_AT="$(date -u -d "@$((TS - 3600))" +%Y-%m-%dT%H:%M:%SZ 2>/dev/null || date -u -r "$((TS - 3600))" +%Y-%m-%dT%H:%M:%SZ)"

STEP="10 외부 수요 신호 등록"
http POST "/api/admin/menus/$ID/signals" -H 'Content-Type: application/json' -H "X-XSRF-TOKEN: $(xsrf)" \
  --data-binary "{\"signalType\":\"EXTERNAL_DEMAND\",\"observedAt\":\"$OBSERVED_AT\"}"
expect_status 201; ok

STEP="11 내부 수요 신호 등록"
http POST "/api/admin/menus/$ID/signals" -H 'Content-Type: application/json' -H "X-XSRF-TOKEN: $(xsrf)" \
  --data-binary "{\"signalType\":\"INTERNAL_DEMAND\",\"observedAt\":\"$OBSERVED_AT\"}"
expect_status 201; ok

STEP="12 TRENDING 승격"
http PATCH "/api/admin/menus/$ID/status" -H 'Content-Type: application/json' -H "X-XSRF-TOKEN: $(xsrf)" \
  --data-binary '{"status":"TRENDING"}'
expect_status 200; ok

STEP="13 검색 결과에 메뉴 표시"
http GET /search --get --data-urlencode "q=$NAME"
expect_status 200
grep -q "$NAME" "$BODY" || fail "검색 화면에 메뉴 이름이 없음"
# 검색창에도 검색어가 남으므로 결과 링크까지 확인한다.
grep -q "href=\"/menus/$SLUG\"" "$BODY" || fail "검색 결과에 메뉴 링크가 없음"; ok

STEP="14 판매처가 없는 메뉴의 판매처 API"
http GET "/api/public/menus/$SLUG/places"
expect_status 200
grep -q '"stores":\[\]' "$BODY" || fail "stores가 빈 배열이 아님: $(head -c 300 "$BODY")"; ok

STEP="15 공개 홈 API"
http GET /api/public/home
expect_status 200
grep -q '"tracking"' "$BODY" || fail "본문에 tracking이 없음: $(head -c 300 "$BODY")"; ok

STEP="16 홈에 메뉴 반영(최대 10초)"
found=""
for _ in 1 2 3 4 5 6 7 8 9 10; do
  SOFT=1 http GET / || STATUS=000
  if [ "$STATUS" = "200" ] && grep -q "$NAME" "$BODY"; then found=1; break; fi
  sleep 1
done
[ -n "$found" ] || fail "10초 안에 홈에 메뉴가 나타나지 않음 (마지막 상태 $STATUS)"; ok

STEP="17 메뉴 페이지 반영(최대 10초)"
found=""
for _ in 1 2 3 4 5 6 7 8 9 10; do
  SOFT=1 http GET "/menus/$SLUG" || STATUS=000
  if [ "$STATUS" = "200" ] && grep -q "$NAME" "$BODY"; then found=1; break; fi
  sleep 1
done
[ -n "$found" ] || fail "10초 안에 메뉴 페이지가 200으로 바뀌지 않음 (마지막 상태 $STATUS)"; ok

STEP="18 비밀키 없는 /internal/revalidate"
http POST /internal/revalidate -H 'Content-Type: application/json' --data-binary '{"paths":["/"]}'
expect_status 401; ok

STEP="19 상권 등록"
http POST /api/admin/areas -H 'Content-Type: application/json' -H "X-XSRF-TOKEN: $(xsrf)" \
  --data-binary "{\"slug\":\"$SLUG\",\"name\":\"$NAME\",\"centerLat\":37.5,\"centerLng\":127.0}"
expect_status 201
AREA_ID="$(sed -n 's/.*"id"[[:space:]]*:[[:space:]]*\([0-9][0-9]*\).*/\1/p' "$BODY" | head -n 1)"
[ -n "$AREA_ID" ] || fail "응답에서 상권 id를 찾지 못했습니다: $(head -c 300 "$BODY")"; ok

STEP="20 예약어 slug의 상권 등록은 거절"
http POST /api/admin/areas -H 'Content-Type: application/json' -H "X-XSRF-TOKEN: $(xsrf)" \
  --data-binary "{\"slug\":\"search\",\"name\":\"예약어-$TS\",\"centerLat\":37.5,\"centerLng\":127.0}"
expect_status 400
grep -q 'VALIDATION_FAILED' "$BODY" || fail "본문에 VALIDATION_FAILED가 없음: $(head -c 300 "$BODY")"; ok

STEP="21 상권 × 메뉴 페이지(판매처 없음)"
http GET "/$SLUG/$SLUG"
expect_status 200
grep -q '판매처를 확인하지 못했어요' "$BODY" || fail "판매처 없음 안내가 없음"; ok

STEP="22 매장 등록"
http POST /api/admin/stores -H 'Content-Type: application/json' -H "X-XSRF-TOKEN: $(xsrf)" \
  --data-binary "{\"name\":\"$STORE_NAME\",\"address\":\"서울 스모크로 $TS\",\"lat\":37.5,\"lng\":127.0,\"areaIds\":[$AREA_ID]}"
expect_status 201
STORE_ID="$(sed -n 's/.*"id"[[:space:]]*:[[:space:]]*"\{0,1\}\([0-9A-Za-z-][0-9A-Za-z-]*\)"\{0,1\}.*/\1/p' "$BODY" | head -n 1)"
[ -n "$STORE_ID" ] || fail "응답에서 매장 id를 찾지 못했습니다: $(head -c 300 "$BODY")"; ok

STEP="23 매장 주소 수정"
NEW_ADDRESS="서울 수정로 $TS"
http PATCH "/api/admin/stores/$STORE_ID" -H 'Content-Type: application/json' -H "X-XSRF-TOKEN: $(xsrf)" \
  --data-binary "{\"address\":\"$NEW_ADDRESS\"}"
expect_status 200
grep -q "\"address\":\"$NEW_ADDRESS\"" "$BODY" || fail "응답에 새 주소가 없음: $(head -c 300 "$BODY")"; ok

STEP="24 매장을 INDEPENDENT로 변경"
http PATCH "/api/admin/stores/$STORE_ID" -H 'Content-Type: application/json' -H "X-XSRF-TOKEN: $(xsrf)" \
  --data-binary '{"storeType":"INDEPENDENT"}'
expect_status 200; ok

SESSION_ID="$(uuidgen | tr 'A-Z' 'a-z')"
CHECK_BODY="{\"sessionId\":\"$SESSION_ID\",\"entries\":[{\"menuId\":$ID,\"result\":\"FOUND\",\"sourceType\":\"VISIT\",\"purchaseMode\":\"RESERVATION\",\"saleNote\":\"금·토만\"}]}"

STEP="25 조사 저장"
http POST "/api/admin/stores/$STORE_ID/checks" -H 'Content-Type: application/json' -H "X-XSRF-TOKEN: $(xsrf)" \
  --data-binary "$CHECK_BODY"
expect_status 200
grep -q '"alreadyRecorded":false' "$BODY" || fail "alreadyRecorded:false가 아님: $(head -c 300 "$BODY")"; ok

STEP="26 같은 조사 재전송"
http POST "/api/admin/stores/$STORE_ID/checks" -H 'Content-Type: application/json' -H "X-XSRF-TOKEN: $(xsrf)" \
  --data-binary "$CHECK_BODY"
expect_status 200
grep -q '"alreadyRecorded":true' "$BODY" || fail "alreadyRecorded:true가 아님: $(head -c 300 "$BODY")"; ok

STEP="27 조사 표에 결과 반영"
http GET "/api/admin/survey?areaId=$AREA_ID"
expect_status 200
grep -q "\"name\":\"$STORE_NAME\"" "$BODY" || fail "조사 표에 매장이 없음: $(head -c 300 "$BODY")"
grep -q '"result":"FOUND"' "$BODY" || fail "조사 표에 FOUND가 없음: $(head -c 300 "$BODY")"
grep -q '"purchaseMode":"RESERVATION"' "$BODY" || fail "조사 표에 purchaseMode RESERVATION이 없음: $(head -c 300 "$BODY")"
grep -q '"saleNote":"금·토만"' "$BODY" || fail "조사 표에 판매 조건이 없음: $(head -c 300 "$BODY")"; ok

STEP="28 매장 삭제"
http DELETE "/api/admin/stores/$STORE_ID" -H "X-XSRF-TOKEN: $(xsrf)"
expect_status 204; ok

STEP="29 상권 삭제"
http DELETE "/api/admin/areas/$AREA_ID" -H "X-XSRF-TOKEN: $(xsrf)"
expect_status 204; ok

STEP="30 메뉴를 FADING으로 변경"
http PATCH "/api/admin/menus/$ID/status" -H 'Content-Type: application/json' -H "X-XSRF-TOKEN: $(xsrf)" \
  --data-binary '{"status":"FADING"}'
expect_status 200; ok

STEP="31 메뉴를 ARCHIVED로 변경"
http PATCH "/api/admin/menus/$ID/status" -H 'Content-Type: application/json' -H "X-XSRF-TOKEN: $(xsrf)" \
  --data-binary '{"status":"ARCHIVED"}'
expect_status 200; ok

STEP="32 홈에서 메뉴 사라짐(최대 10초)"
gone=""
for _ in 1 2 3 4 5 6 7 8 9 10; do
  SOFT=1 http GET / || STATUS=000
  if [ "$STATUS" = "200" ] && ! grep -q "$NAME" "$BODY"; then gone=1; break; fi
  sleep 1
done
[ -n "$gone" ] || fail "10초 안에 홈에서 메뉴가 사라지지 않음 (마지막 상태 $STATUS)"; ok

STEP="33 새 후보 목록 조회"
http GET /api/admin/discoveries
expect_status 200
grep -q '"items"' "$BODY" || fail "본문에 items가 없음: $(head -c 300 "$BODY")"; ok

STEP="34 결과 없는 검색어가 관리자 목록에 반영"
# 검색어 정규화(소문자, 공백 제거)를 거쳐도 달라지지 않는 값을 쓴다.
NO_RESULT_QUERY="스모크없음$TS"
http GET /search --get --data-urlencode "q=$NO_RESULT_QUERY"
expect_status 200
http GET /api/admin/searches/unmatched
expect_status 200
grep -q "\"query\":\"$NO_RESULT_QUERY\"" "$BODY" || fail "미등록 검색어가 없음: $(head -c 300 "$BODY")"; ok

STEP="35 로그아웃 뒤 me"
http POST /api/admin/logout -H "X-XSRF-TOKEN: $(xsrf)"
case "$STATUS" in 2??) ;; *) fail "로그아웃 상태 코드 $STATUS" ;; esac
http GET /api/admin/me
expect_status 401; ok

echo "SMOKE OK"
