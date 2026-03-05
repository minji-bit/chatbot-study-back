# Memo CRUD 테스트 (한글 UTF-8)
$Base = "http://localhost:3000/api/memos"

Write-Host "=== 1. 메모 생성 ==="
$res = Invoke-RestMethod -Uri $Base -Method POST -ContentType "application/json; charset=utf-8" -InFile "test-memo.json"
$res | ConvertTo-Json
$id = $res.id
Write-Host "생성된 ID: $id"

Write-Host "`n=== 2. 전체 메모 조회 ==="
Invoke-RestMethod -Uri $Base | ConvertTo-Json -Depth 5

Write-Host "`n=== 3. 단일 메모 조회 ==="
Invoke-RestMethod -Uri "$Base/$id" | ConvertTo-Json

Write-Host "`n=== 4. 메모 수정 ==="
Invoke-RestMethod -Uri "$Base/$id" -Method PATCH -ContentType "application/json; charset=utf-8" -InFile "test-memo-update.json" | ConvertTo-Json

Write-Host "`n=== 5. 수정 후 조회 ==="
Invoke-RestMethod -Uri "$Base/$id" | ConvertTo-Json

Write-Host "`n=== 6. 메모 삭제 ==="
Invoke-RestMethod -Uri "$Base/$id" -Method DELETE

Write-Host "삭제 완료 (204 No Content)"
