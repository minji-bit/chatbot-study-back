#!/bin/bash
# Memo CRUD 테스트 (한글 UTF-8)

BASE="http://localhost:3000/api/memos"

echo "=== 1. 메모 생성 ==="
RES=$(curl -s -X POST "$BASE" -H "Content-Type: application/json; charset=utf-8" -d @test-memo.json)
echo "$RES"
ID=$(echo "$RES" | grep -o '"id":"[^"]*"' | cut -d'"' -f4)
echo "생성된 ID: $ID"

echo ""
echo "=== 2. 전체 메모 조회 ==="
curl -s "$BASE"

echo ""
echo "=== 3. 단일 메모 조회 ==="
curl -s "$BASE/$ID"

echo ""
echo "=== 4. 메모 수정 ==="
curl -s -X PATCH "$BASE/$ID" -H "Content-Type: application/json; charset=utf-8" -d @test-memo-update.json

echo ""
echo "=== 5. 수정 후 조회 ==="
curl -s "$BASE/$ID"

echo ""
echo "=== 6. 메모 삭제 ==="
curl -s -w "\nHTTP Status: %{http_code}\n" -X DELETE "$BASE/$ID"

echo ""
echo "=== 7. 삭제 확인 (404 예상) ==="
curl -s "$BASE/$ID"
