# 3. 단위 작업 명세서 — 청소 도우미 앱 (MVP)

> 상태: 초안 v0.4 (2026-12-21)
> 기준 문서: [1_PRD.md](1_PRD.md), [2_TECH_SPEC.md](2_TECH_SPEC.md)

## 1. 진행 규칙

1. **한 단위 = 한 세션(대화창) = 한 브랜치 = 한 PR.** 단위가 끝나면 새 세션에서 다음 단위를 시작한다.
   - 브랜치 이름: `unit/U<번호>-<짧은 이름>` (예: `unit/U3-ai-module`). 항상 최신 `main`에서 만든다.
   - 동시에 도는 단위(§2)는 서로 다른 작업 폴더(git worktree)에서 진행한다.
2. **세션 시작 시 읽을 것** (CLAUDE.md에도 같은 규칙):
   1. `docs/README.md` (문서 목록과 진행 현황)
   2. 이번 단위의 항목 (이 문서)
   3. 직전 단위의 인계 파일 `docs/handoff/U<번호>.md`
   4. 필요한 부분만 PRD, 기술명세서
3. **세션 끝날 때 할 일**:
   1. 이 단위의 "완료 확인"을 모두 통과시킨다. 통과하지 못한 것은 인계 파일에 적는다.
   2. 인계 파일 `docs/handoff/U<번호>.md`를 쓴다 (§4 양식).
   3. `docs/README.md`의 진행 현황 표를 갱신한다.
   4. 커밋 → push → `gh pr create` (제목 `U<번호>: <이름>`, 본문에 완료 확인 결과).
   5. 사용자가 확인하면 squash merge 하고, 로컬 `main`을 최신으로 당긴다. 다음 단위는 merge 후에 시작한다.
4. **범위를 지킨다.** 이 단위의 "범위 밖"에 있는 일은 하지 않고 인계 파일의 "다음 단위에 넘길 것"에 적는다.
5. **AI 비용 절약**: `MOCK_AI=1`이면 백엔드가 Claude를 부르지 않고 고정된 가짜 체크리스트를 돌려준다 (U4에서 만듦). 실제 Claude 호출은 U3와 U8에서만 한다.

## 2. 한눈에 보기

| 단위 | 이름 | 선행 | 예상 | 테스트 방법 |
|---|---|---|---|---|
| U1 | 로컬 DB와 Auth 설정 | Docker 설치 ✅ | 30분 | 마이그레이션 적용, 두 사용자 RLS 확인 |
| U3 | AI 분석 모듈 (**U1과 동시 진행**) | API 키 | 40분 | `node --test` + 실제 사진으로 1회 호출 |
| U2 | 백엔드 뼈대 | U1, U3 | 20분 | curl: `/config.js`, 토큰 없는 요청 401 |
| U4 | 분석 API 완성 (횟수 제한, 저장, 가짜 AI) | U2 | 30분 | curl + `MOCK_AI=1`: 생성 5회 성공, 6회째 429 |
| U5 | 프론트 뼈대 + 로그인 | U2 | 35분 | 브라우저: 가입, 로그인, 새로고침 후 유지, 로그아웃 |
| U5.5 | 첫 클라우드 배포 (배포 경로 뚫기) | U4, U5 | 30분 | Render 주소(HTTPS)에서 가입·로그인, 가짜 AI로 분석 API 응답 |
| U6 | 사진 + 기한 입력 화면 | U5.5 | 30분 | 브라우저 + `MOCK_AI=1`: 사진 선택 → 체크리스트 생성 |
| U7a | 체크리스트 보기 · 체크 · 포인트 | U6 | 25분 | 브라우저: 날짜별 그룹, 체크/해제, 포인트 ±10 |
| U7b | 체크리스트 편집 (수정·삭제·추가) | U7a | 25분 | 브라우저: 수정·삭제·추가가 새로고침 후 유지 |
| U8 | PWA + 로컬 실전 통합 | U7b | 25분 | 실제 Claude로 전체 흐름, 휴대폰(같은 Wi-Fi) |
| U9 | 최종 배포와 시연 확인 | U8 | 15분 | Render 주소에서 시연 시나리오 6단계, advisor 경고 0 |
| U11 | 최종 점검 | U9 | 45분 | [4_FINAL_CHECKLIST.md](4_FINAL_CHECKLIST.md)의 🔴 항목 전부 |

- 전체(U1~U11) 작업량 합계는 약 5시간 50분이고, **U1과 U3를 동시에 진행**해서 걸리는 시간은 **약 5시간 20분**이다.
- 꿀팁(F7)은 U11 시간을 확보하려고 MVP에서 뺐다.
- U3가 `back/package.json`을 처음 만든다. 그래서 U2는 U1과 U3가 둘 다 merge된 뒤 시작한다 (같은 파일 충돌 방지).
- 더 줄여야 하면: U4(`back/`)와 U5(`front/`)도 서로 다른 폴더만 건드리므로 동시에 진행할 수 있다 (약 30분 절약).
- 배포는 두 번에 나눈다. **U5.5**에서 배포 경로(Supabase 클라우드, Render 빌드, Auth 주소 설정)를 미리 뚫고, **U9**에서는 실제 AI를 켜고 다시 배포만 한다. 처음 해 보는 설정에서 막혀도 고칠 시간이 남는다.

```
U1 (DB) ─┐
         ├─▶ U2 ─┬─▶ U4 ─┬─▶ U5.5 ─▶ U6 ─▶ U7a ─▶ U7b ─▶ U8 ─▶ U9 ─▶ U11
U3 (AI) ─┘       └─▶ U5 ─┘
```

## 3. 단위별 명세

### U1. 로컬 DB와 Auth 설정
- **목표**: 로컬 Supabase에 테이블·RLS·Auth 설정이 들어가 있다.
- **선행**: Docker Desktop 설치와 실행 (사용자가 직접).
- **할 일**:
  - `supabase init --workdir DB`
  - `DB/supabase/config.toml`의 `[auth]`, `[auth.email]` 값 설정 ([기술명세서 §8.5](2_TECH_SPEC.md#85-supabase-설정-dbsupabaseconfigtoml-로컬과-클라우드-공통))
  - `DB/supabase/migrations/0001_init.sql` ([기술명세서 §5](2_TECH_SPEC.md#5-데이터-모델-dbsupabasemigrations0001_initsql))
  - `DB/README.md`: 실행·초기화·키 확인 명령
  - `DB/supabase/seed.sql`: 없음 (테스트 사용자는 가입으로 만든다)
- **완료 확인**:
  - `supabase start --workdir DB`, `supabase db reset --workdir DB`가 오류 없이 끝난다.
  - Studio(`http://127.0.0.1:54323`) SQL 편집기에서 두 사용자 확인 (`DB/README.md`에 SQL 기록):
    - 사용자 A가 만든 체크리스트를 사용자 B로 조회하면 0행.
    - B가 A의 체크리스트에 항목을 추가하면 실패.
    - `checklists` 삭제는 본인 것도 실패.
  - 비밀번호 `abc12345`로 가입하면 거절된다 (대문자·기호 없음).
- **범위 밖**: 클라우드 프로젝트 (U5.5).

### U2. 백엔드 뼈대
- **목표**: Express가 정적 파일, `/config.js`, 인증이 필요한 `/api/*` 틀을 제공한다.
- **선행**: U1 (로컬 Supabase URL과 공개 키), U3 (`back/package.json`).
- **할 일**:
  - `back/package.json`에 `express`, `@supabase/supabase-js` 추가, `dev`·`start` 스크립트 추가. `back/.env.example`
  - `back/server.js`:
    - `express.json({ limit: '10mb' })`
    - `GET /config.js` → `window.APP_CONFIG = {...}`
    - `front/dist` 정적 제공 (폴더가 없으면 건너뜀)
    - 인증 미들웨어: `Authorization: Bearer` JWT를 `supabase.auth.getUser`로 확인하고, 사용자 JWT를 담은 Supabase 클라이언트를 `req.db`에 둔다.
    - `POST /api/analyze` 자리만 (501 응답)
    - [기술명세서 §6 공통 처리](2_TECH_SPEC.md#공통-처리): 보안 헤더 3개, 없는 `/api/*`는 404 JSON, 그 외 경로는 `index.html`, 오류 응답에 내부 정보 없음
  - 루트 `.gitignore`에 `front/dist/` 추가
- **완료 확인**:
  - `curl localhost:3000/config.js` → URL과 공개 키만 나온다 (비밀 키 없음).
  - `curl -X POST localhost:3000/api/analyze` → 401.
  - 로컬 Auth로 가입한 사용자의 토큰을 붙이면 → 501 (인증 통과). 가짜 토큰 → 401.
  - `curl -I localhost:3000/` → 보안 헤더 3개가 보인다. `curl localhost:3000/api/xyz` → 404 JSON.
- **범위 밖**: 분석 로직 (U3, U4).

### U3. AI 분석 모듈
- **목표**: 사진과 기한을 넣으면 검증·보정된 체크리스트 데이터가 나오는 함수.
- **선행**: 없음 (Node만 필요). U1과 다른 세션·다른 작업 폴더에서 동시에 진행한다. **실제 호출 확인에는 `ANTHROPIC_API_KEY` 필요.**
- **할 일**:
  - `back/package.json` 생성: `"type": "module"`, 의존성 `@anthropic-ai/sdk`, `zod`, 스크립트 `"test": "node --test"`.
  - `back/.env`(git 제외)에 `ANTHROPIC_API_KEY`, `CLAUDE_MODEL`.
    - U3는 별도 작업 폴더(worktree)에서 돌기 때문에 `.env`가 따라오지 않는다. **키는 사용자가 그 폴더의 `back/.env`에 직접 넣는다.** 키를 대화창에 붙여넣지 않는다.
    - merge 후에는 원래 폴더의 `back/.env`에도 같은 값을 넣는다.
  - `back/analyze.js`:
    - `analyzeRoom({ images, deadline, spaceType, now })` → `{ usable, reason, summary, items: [{ title, due_date, minutes, position }] }`
    - 프롬프트 ([기술명세서 §7](2_TECH_SPEC.md#7-ai-연동-backanalyzejs)): 한국 시간 현재 시각, 순서 규칙, 배분 규칙, 안전 규칙
    - zod 출력 스키마, `client.messages.parse`, refusal 처리, 서버 측 fallback
    - 구현 전에 `claude-api` 스킬로 SDK 호출 형태를 확인한다.
  - 보정 함수 `normalize(result, today)`: 날짜 범위(오늘~기한, 최대 30일), 분(1~240), 항목 수(1~40), `position` 부여
  - 한국 시간 "오늘" 계산 함수 `todayKST(now)`
  - `back/analyze.test.js`: 보정 함수와 날짜 계산 점검 (Claude 호출 없음)
  - `back/try-analyze.js`: 사진 파일 경로와 기한을 받아 실제로 한 번 호출하고 결과를 출력하는 스크립트
- **완료 확인**:
  - `npm test` 통과.
  - 방 사진 3장 + "금요일까지"로 `try-analyze.js` 1회 실행 (약 $0.05~0.09): 항목이 오늘~금요일에 고르게 나뉘고, 순서가 쓰레기 → 바닥 → 표면 → 먼지 흐름이다.
  - "30분 안에"로 1회 더 실행: 모두 오늘 날짜, 분의 합 30 이하.
- **범위 밖**: Express 연결, DB 저장 (U4).

### U4. 분석 API 완성
- **목표**: `POST /api/analyze`가 횟수 제한, AI 호출, DB 저장까지 한다.
- **선행**: U2, U3.
- **할 일**:
  - 입력 검사 (이미지 1~5장, 장당 2MB 이하, 기한 1~100자) → 400
  - 오늘(한국 시간) 내 `checklists` 수 ≥ 5 → 429 `daily_limit`
  - `MOCK_AI=1`이면 `analyzeRoom` 대신 고정된 가짜 결과 (오늘~+2일, 항목 6개)
  - `usable=false` → 422, AI 실패 → 502
  - `checklists` 1행 + `checklist_items` N행 저장 (`req.db`, 사용자 JWT) → 200 `{ checklist_id }`
- **완료 확인** (`MOCK_AI=1`, curl):
  - 5번 연속 200, 6번째 429.
  - 이미지 0장 → 400, 토큰 없음 → 401.
  - Studio에서 저장된 행 확인. 다른 사용자 토큰으로는 조회되지 않음.
- **범위 밖**: 프론트엔드.

### U5. 프론트 뼈대 + 로그인
- **목표**: React 앱에서 가입·로그인·로그아웃이 된다.
- **선행**: U2 (`/config.js`).
- **할 일**:
  - `npm create vite@latest front -- --template react` 후 불필요한 예제 파일 삭제
  - `vite.config.js`: `/api`, `/config.js` → `localhost:3000` 프록시, `server.host: true`
  - `index.html`에 `<script src="/config.js">`
  - `src/supabase.js`, `src/App.jsx` (세션 상태에 따라 로그인 화면 / 홈 화면)
  - `screens/Login.jsx`: 가입·로그인 전환, 비밀번호 규칙 안내, Supabase 오류 메시지를 한국어로
  - `screens/Home.jsx`: 자리만 (로그아웃 버튼, "새 체크리스트" 버튼)
  - 모바일 세로 화면 기본 스타일
- **완료 확인** (브라우저 `localhost:5173`):
  - 가입 → 바로 로그인 상태.
  - 새로고침해도 로그인 유지. 로그아웃 → 로그인 화면.
  - 규칙에 안 맞는 비밀번호 → 한국어 오류 표시.
- **범위 밖**: 사진 입력, 체크리스트.

### U5.5. 첫 클라우드 배포 (배포 경로 뚫기)
- **목표**: 지금까지 만든 것(로그인 + 분석 API)이 Render 주소에서 동작한다. 이후 단위는 push만 하면 배포된다.
- **선행**: U4, U5.
- **할 일** ([기술명세서 §8.3~8.5](2_TECH_SPEC.md#83-mcp와-cli-사용-구분)):
  - Supabase MCP: 클라우드 프로젝트 생성 (무료, 지역은 서울 또는 가장 가까운 곳) → `apply_migration`으로 0001 적용 → URL·공개 키 조회
  - Render MCP: Web Service 생성 ([기술명세서 §8.4](2_TECH_SPEC.md#84-render-설정)). 환경변수는 `SUPABASE_URL`, `SUPABASE_ANON_KEY`, **`MOCK_AI=1`** (Claude 키는 아직 넣지 않음 → 비용 0)
  - Supabase CLI: `supabase link` → `config.toml`의 `site_url`·리디렉션 목록에 Render 주소 추가 → `supabase config push`
  - Supabase MCP `get_advisors`(security) 실행
  - 배포 방법과 주소를 `DB/README.md`와 인계 파일에 기록
- **완료 확인**:
  - 휴대폰에서 Render 주소(HTTPS) → 가입 → 로그인 → 새로고침 후 유지.
  - 토큰을 붙인 `POST /api/analyze` → 가짜 체크리스트 200 (클라우드 DB에 행 생성).
  - `/config.js`에 비밀 키 없음. advisor 보안 경고 확인 (남은 것은 사유를 적음).
  - `main`에 merge 후 Render가 자동으로 다시 배포된다.
- **범위 밖**: 실제 AI (U9), PWA 아이콘 (U8).

### U6. 사진 + 기한 입력 화면
- **목표**: 사진을 고르고 기한을 넣으면 체크리스트가 만들어지고 그 화면으로 이동한다.
- **선행**: U5.5.
- **할 일**:
  - `src/shrink.js` (긴 변 1500px, JPEG 0.8)
  - `screens/NewChecklist.jsx`:
    - `<input type="file" accept="image/*" multiple>` (`capture` 없음), 1~5장, 미리보기 썸네일
    - 촬영 안내 문구, 기한 입력 + 빠른 선택 버튼 ("30분", "1시간", "오늘", "이번 주")
    - 분석 중 진행 표시와 버튼 잠금
    - 오류 안내: 401(다시 로그인), 422(이유 표시), 429(오늘 5회 다 씀), 502(잠시 후 다시)
  - 성공하면 `checklist_id`로 체크리스트 화면 이동 (U7a 전까지는 id만 표시하는 자리)
- **완료 확인** (`MOCK_AI=1`):
  - 사진 6장 선택 → 막힘. 3장 → 썸네일 3개.
  - 축소 후 장당 크기가 수백 KB 수준 (개발자 도구 네트워크 탭).
  - 생성 → 이동. 6번째 생성 → "오늘 5회 다 씀" 안내.
- **범위 밖**: 체크리스트 표시와 편집.

### U7a. 체크리스트 보기 · 체크 · 포인트
- **목표**: 체크리스트를 날짜별로 보고 체크할 수 있다. 포인트가 보인다. (시연의 핵심)
- **선행**: U6 (가짜 AI로 만든 체크리스트 사용).
- **할 일**:
  - `screens/Checklist.jsx`:
    - 날짜별 그룹 (오늘/내일/요일 표시), 날짜마다 총 분, 항목마다 분
    - 체크/해제 (`done`, `done_at` 갱신)
  - `screens/Home.jsx`: 내 포인트 (완료 수 × 10), 내 체크리스트 목록 (최신순, 진행률), 목록에서 체크리스트 열기
  - 모든 데이터 변경은 supabase-js로 직접 (RLS)
- **완료 확인**:
  - 체크 → 포인트 +10, 해제 → −10, 새로고침 후에도 유지.
  - 다른 사용자로 로그인하면 이 체크리스트가 보이지 않음.
- **범위 밖**: 항목 수정·삭제·추가 (U7b).

### U7b. 체크리스트 편집 (수정·삭제·추가)
- **목표**: AI가 틀린 항목을 사용자가 고칠 수 있다.
- **선행**: U7a.
- **할 일** (`screens/Checklist.jsx`):
  - 항목 수정: 이름, 날짜, 분
  - 항목 삭제: 확인 후
  - 항목 추가: 날짜 기본 오늘, 그 날짜 그룹 맨 끝 (`position` = 그 체크리스트의 최댓값 + 1)
- **완료 확인**:
  - 수정·삭제·추가가 새로고침 후에도 유지. 추가한 항목이 그 날짜 맨 끝에 보임.
  - 완료한 항목을 삭제하면 포인트가 10 줄어듦.
  - 분에 0이나 300을 넣으면 막힘 (1~240).
- **범위 밖**: 순서 변경, 체크리스트 삭제.

### U8. PWA + 로컬 실전 통합
- **목표**: 실제 Claude로 처음부터 끝까지 동작하고, 휴대폰에서 쓸 수 있는 모양이다.
- **선행**: U7b.
- **할 일**:
  - `public/manifest.webmanifest`, 아이콘 192·512, `apple-touch-icon` 180, `index.html` 메타 태그 (`theme-color`, `apple-mobile-web-app-capable`)
  - `MOCK_AI` 끄고 실제 사진으로 전체 흐름
  - `npm run build` 후 `localhost:3000`에서 Express가 빌드 결과를 제공하는지 확인
  - 휴대폰(같은 Wi-Fi)에서 확인 ([기술명세서 §8.2](2_TECH_SPEC.md#82-로컬-실행))
- **완료 확인**:
  - 실제 사진 3장 + "금요일까지" → 그럴듯한 체크리스트 (약 $0.05~0.09).
  - 아이폰에서 사진 보관함 선택이 되고, HEIC 사진도 분석된다.
  - `localhost:3000` (빌드 결과)에서 전체 흐름 동작.
- **범위 밖**: 클라우드.

### U9. 최종 배포와 시연 확인
- **목표**: Render 주소에서 실제 AI로 시연 시나리오가 동작한다.
- **선행**: U8. 배포 경로는 U5.5에서 이미 뚫려 있다.
- **할 일**:
  - Render MCP: 환경변수에 `ANTHROPIC_API_KEY`, `CLAUDE_MODEL` 추가, `MOCK_AI` 삭제 → 다시 배포
  - Supabase CLI: `config.toml`의 리디렉션 허용 목록에서 localhost를 빼고 Render 주소만 남겨 `supabase config push`
    - 로컬 개발은 로컬 Supabase를 쓰므로 영향 없음. `config.toml`은 로컬용 값을 유지하고, 클라우드용 값은 push할 때만 바꾸는 방법을 인계 파일에 적는다.
  - U5.5 이후 새 마이그레이션이 있으면 Supabase MCP `apply_migration`으로 적용
  - Supabase MCP `get_advisors`(security) 다시 실행
  - 시연 전에 한 번 접속해 서버를 깨워 둔다 (콜드 스타트)
- **완료 확인**:
  - 휴대폰에서 Render 주소 → 홈 화면 추가 → [PRD §3](1_PRD.md#3-mvp-목표와-완료-기준) 시연 시나리오 6단계 통과.
  - `/config.js`에 비밀 키 없음. git 기록에 `.env` 없음.
  - advisor 보안 경고 0개 (남은 것은 사유를 적음).
- **범위 밖**: 자체 도메인, SMTP, CAPTCHA.

### U11. 최종 점검
- **목표**: 배포된 앱이 [4_FINAL_CHECKLIST.md](4_FINAL_CHECKLIST.md)의 🔴 항목을 모두 통과한다.
- **선행**: U9.
- **할 일**:
  - 최종 체크리스트 §1~§5의 🔴 항목을 순서대로 확인하고 결과를 §7 표에 기록
  - 사용자 A, B 두 계정으로 직접 요청(curl) 점검 (§3.3 RLS, §3.4 API)
  - 실패한 항목: 10분 안에 고칠 수 있으면 고치고 다시 확인, 아니면 §6 알려진 위험에 추가
  - 저장소 `README.md`에 서비스 소개, 배포 주소, 로컬 실행 방법 정리
- **완료 확인**: 🔴 항목 전부 통과 또는 사유가 기록됨. `docs/README.md` 진행 현황 전부 완료.
- **범위 밖**: 새 기능. 🟡 항목은 시간이 남으면.

## 4. 인계 파일 양식 (`docs/handoff/U<번호>.md`)

```markdown
# U<번호> 인계 — <이름>

## 한 일
- (파일과 핵심 변경 1줄씩)

## 실행·확인 방법
- (다음 세션이 그대로 따라 할 명령)

## 완료 확인 결과
- [x] … / [ ] … (실패했다면 이유)

## 정한 것 (문서와 달라진 점 포함)
-

## 다음 단위에 넘길 것 / 주의
-
```

## 5. 결정 기록
| # | 항목 | 결정 |
|---|---|---|
| W1 | 시간 맞추기 | U3를 U1과 동시에 별도 세션에서 진행 (필요하면 U4와 U5도 동시에) |
| W2 | 커밋·push | 단위마다 브랜치 + PR, 확인 후 squash merge |
| W3 | 인계 파일 | 단위마다 항상, 짧게 |
| W4 | `ANTHROPIC_API_KEY` 준비 | U3 시작 전 (Console 워크스페이스·월 한도·자동 충전 끔 포함) |
| W5 | 배포 시점 | 두 번: U5.5 첫 배포(가짜 AI), U9 최종 배포(실제 AI) |
| W6 | 큰 단위 나누기 | U7 → U7a(보기·체크·포인트), U7b(편집) |
| W7 | RLS 확인 위치 | U1에서 Studio SQL로 직접 확인 |
| W8 | 최종 점검 | U11 (45분, 🔴 항목). 그 대신 U10 꿀팁은 MVP에서 뺌 |
| W9 | 보안 헤더·없는 경로 처리 | U2에서 Express에 직접 추가 |
| W10 | 리디렉션 목록의 localhost | U9에서 클라우드 설정에서 제거 |
