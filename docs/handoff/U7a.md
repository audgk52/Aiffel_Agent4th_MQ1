# U7a 인계 — 체크리스트 보기 · 체크 · 포인트

## 한 일
- `front/src/screens/Checklist.jsx`: 날짜별 그룹, 날짜마다 총 분, 항목 체크/해제(`done`, `done_at`), 내 포인트
- `front/src/screens/Home.jsx`: 내 포인트, 체크리스트 목록(최신순, 진행률), 눌러서 열기
- `front/src/supabase.js`: `loadPoints()` (완료 항목 수 × 10)
- `front/src/dates.js` + `dates.test.js`: 한국 날짜, "오늘 · 12월 22일 (화)" 표시. `front`에 `npm test` 추가
- `front/src/App.jsx`: 홈에서 체크리스트 열기 연결

## 실행·확인 방법
```bash
supabase start --workdir DB
cd front && npm install && npm test && npm run build
cd ../back && npm run dev     # back/.env에 MOCK_AI=1 → http://localhost:3000
```
- **빌드한 뒤에 서버를 켠다.** `front/dist`가 없을 때 켠 서버는 나중에 빌드해도 화면이 404. 3000번이 사용 중이면 `PORT=3001 npm run dev`
- 테스트 계정: `u6@test.local` (체크리스트 5개), `b@test.local` (빈 계정). 비밀번호는 `DB/README.md`의 테스트 값

## 완료 확인 결과 (`MOCK_AI=1`, 빌드 결과를 Express로 제공, 데스크톱 앱 브라우저 375×812)
- [x] 체크 2개 → 0 → 20점, 1개 해제 → 10점. 새로고침 후에도 10점, 홈 진행률 6개 중 1개. DB의 `done`·`done_at`도 일치
- [x] 다른 사용자(`b@test.local`)로 로그인 → 체크리스트 0개, 0점
- [x] (추가) B 토큰으로 REST 직접 요청 → A의 체크리스트·항목 조회 빈 배열, 체크 시도 0행 변경. 토큰 없이 `checklists` 조회 → 빈 배열
- [x] (추가) 저장 실패 → 체크와 포인트가 되돌아가고 안내. 불러오기 실패 → 안내와 "다시 시도" (브라우저에서 실패 응답을 흉내 내 확인)
- [x] (추가) 같은 항목 연속 클릭 3번 → 저장 요청 1건
- [x] (추가) 날짜 테스트 2개 통과 (한국 자정, 해가 바뀌는 날)
- [ ] 실제 휴대폰은 확인 안 함 (U8)

## 정한 것 (문서와 달라진 점 포함)
- 누르면 화면을 먼저 바꾸고, 저장에 실패하면 되돌림
- 체크리스트 화면의 포인트는 화면에서 ±10. 다른 기기에서 동시에 체크하면 화면을 다시 열 때 맞춰짐
- 지난 날짜는 "어제 · 날짜" 또는 날짜만 표시하고, 밀린 항목을 따로 강조하지 않음
- 체크리스트에 이름이 없어서 홈 목록의 제목으로 `deadline_text`(입력한 기한 원문)를 씀

## 다음 단위에 넘길 것 / 주의
- **U7b**: `Checklist.jsx`의 `data.items`는 `due_date`, `position` 순으로 받아 온 배열. 날짜 수정·항목 추가 뒤에는 다시 정렬하거나 `refresh()`를 부를 것. 추가에 필요한 `position`은 지금 select에 없음
- **U7b**: 완료한 항목을 삭제하면 `data.points`도 10 줄여야 함
- `docs/README.md` §2 표의 U6 행이 진행 현황 내용으로 잘못 덮여 있던 것을 원래 내용으로 복구함 (U6에서 생긴 오류)
- 실제 Claude 호출: 이번 단위 0회 (누적 4회 / 100회)
