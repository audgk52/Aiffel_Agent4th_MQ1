# 2. 기술명세서 — 청소 도우미 앱 (MVP)

> 상태: 초안 v0.2 (2026-12-21) · 기능 정의는 [1_PRD.md](1_PRD.md)

## 1. 원칙
- **로그인은 직접 만들지 않는다.** Supabase Auth를 쓴다.
- **처음에는 내 컴퓨터에서** 프론트엔드·백엔드·DB(로컬 Supabase, Docker)를 모두 실행하고, 그다음 **프론트엔드·백엔드는 Render, DB는 Supabase 클라우드로 옮긴다.**
  - 옮길 때 코드는 바꾸지 않고 환경변수만 바꾼다.
- **Render와 Supabase 작업은 MCP를 먼저 쓴다.** MCP로 안 되는 것만 CLI로 한다 (§8.3).
- 폴더: 프론트엔드 `front/`, 백엔드 `back/`, DB `DB/`.
- 최소 구성: 의존성은 꼭 필요한 것만. 라우터·상태관리·UI 라이브러리 없이 시작한다.

## 2. 스택
| 영역 | 선택 | 비고 |
|---|---|---|
| 프론트엔드 | **React + Vite** (JavaScript, JSX) | 화면 전환은 `useState`로. react-router 없음 |
| 프론트엔드 의존성 | `react`, `react-dom`, `@supabase/supabase-js` v2 | 개발: `vite`, `@vitejs/plugin-react` |
| 백엔드 | Node.js (로컬 v25, Render는 LTS 22 이상) + Express | |
| 백엔드 의존성 | `express`, `@supabase/supabase-js`, `@anthropic-ai/sdk`, `zod` | `.env`는 Node 내장 `--env-file`로 읽음 (dotenv 불필요) |
| 인증 / DB | Supabase Auth (이메일+비밀번호), Postgres + RLS | Storage는 쓰지 않음. 로컬은 Supabase CLI + Docker |
| AI | Claude API, 모델 `process.env.CLAUDE_MODEL` (기본 `claude-sonnet-5-5`) | 비교용 `claude-haiku-5-5` |
| 배포 | Render **Web Service 1개** (Express가 `front/dist` 빌드 결과와 API를 함께 제공) | |

### 왜 Render 서비스 1개인가
- 같은 주소라 CORS 설정이 필요 없다.
- 공개 설정값(Supabase URL, 공개 키)을 서버가 `/config.js`로 내려주므로, 프론트엔드에 환경별 값을 하드코딩하지 않는다.
- 콜드 스타트를 한 곳만 깨우면 된다.

## 3. 아키텍처
```
휴대폰 브라우저 / 홈 화면 PWA
  │  ① 로그인 · 체크리스트 조회/수정/체크 (supabase-js, 사용자 JWT, RLS 적용)
  ├──────────────────────────────▶ Supabase (Auth + Postgres)
  │  ② POST /api/analyze (사진 base64 + 기한, Authorization: Bearer <JWT>)
  └──▶ Render: Express (back/)
         ├─ front/dist (Vite 빌드 결과) + /config.js 제공
         ├─ JWT 확인 → 오늘 횟수 확인 → Claude 호출 → 결과 검증 → DB 저장 (사용자 JWT로, RLS 적용)
         └─ ANTHROPIC_API_KEY 보관 (서버에만)
```

- **항목 수정·삭제·추가·체크는 브라우저가 Supabase에 직접 요청한다.** RLS가 본인 행만 허용하므로 별도 API가 필요 없다.
- **백엔드는 사용자 JWT로 Supabase에 접속한다** (공개 키 + `Authorization` 헤더). 그래서 MVP 핵심 기능에는 서비스 롤(secret) 키가 필요 없다.
  - MVP에서는 서비스 롤 키를 어디에도 두지 않는다. (MVP에서 뺀 F7 꿀팁을 나중에 만들 때만 서버에 둔다.)

## 4. 폴더 구조
```
/
├─ CLAUDE.md
├─ docs/                      계획 문서
├─ front/                     React + Vite
│  ├─ package.json
│  ├─ vite.config.js          개발 중 /api, /config.js 요청을 localhost:3000으로 프록시
│  ├─ index.html              <script src="/config.js">를 앱보다 먼저 로드
│  ├─ public/
│  │  ├─ manifest.webmanifest
│  │  └─ icons/               192px, 512px, apple-touch-icon 180px
│  └─ src/
│     ├─ main.jsx
│     ├─ App.jsx              로그인 여부와 현재 화면 상태 (로그인 / 홈 / 새 체크리스트 / 체크리스트)
│     ├─ supabase.js          createClient(window.APP_CONFIG …)
│     ├─ shrink.js            이미지 축소
│     ├─ screens/             Login.jsx, Home.jsx, NewChecklist.jsx, Checklist.jsx
│     └─ style.css
├─ back/
│  ├─ package.json
│  ├─ server.js               Express: 정적 파일, /config.js, /api/*
│  ├─ analyze.js              Claude 호출, 프롬프트, 출력 스키마
│  ├─ analyze.test.js         결과 검증·날짜 계산 자체 점검 (node --test)
│  └─ .env.example            키 이름만 (값 없음)
└─ DB/                        `supabase init --workdir DB`로 생성
   ├─ supabase/
   │  ├─ config.toml          로컬 Supabase 설정 + Auth 설정 (클라우드에는 config push)
   │  └─ migrations/          0001_init.sql …  (로컬: supabase db reset / 클라우드: MCP apply_migration)
   └─ README.md               적용 순서와 방법
```

## 5. 데이터 모델 (`DB/supabase/migrations/0001_init.sql`)

```sql
create table checklists (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users on delete cascade,
  space_type    text not null default 'room',
  deadline_text text not null,              -- 사용자가 입력한 원문 ("금요일까지")
  summary       text,                       -- AI가 쓴 한 줄 요약
  created_at    timestamptz not null default now()
);

create table checklist_items (
  id           uuid primary key default gen_random_uuid(),
  checklist_id uuid not null references checklists on delete cascade,
  user_id      uuid not null default auth.uid() references auth.users on delete cascade,
  title        text not null check (char_length(title) between 1 and 200),
  due_date     date not null,
  minutes      int  not null check (minutes between 1 and 240),
  position     int  not null,               -- AI가 정한 순서. 추가 항목은 max+1
  done         boolean not null default false,
  done_at      timestamptz,
  created_at   timestamptz not null default now()
);
create index on checklist_items (checklist_id, due_date, position);
create index on checklists (user_id, created_at);

alter table checklists      enable row level security;
alter table checklist_items enable row level security;

-- checklists: 본인 것만 조회·생성. 수정·삭제 정책 없음 (하루 5회 제한이 행 수에 기대므로)
create policy "own select" on checklists for select to authenticated using (user_id = (select auth.uid()));
create policy "own insert" on checklists for insert to authenticated with check (user_id = (select auth.uid()));

-- checklist_items: 본인 것 전부 허용. 추가 시 체크리스트도 본인 것이어야 함
create policy "own select" on checklist_items for select to authenticated using (user_id = (select auth.uid()));
create policy "own insert" on checklist_items for insert to authenticated with check (
  user_id = (select auth.uid())
  and exists (select 1 from checklists c where c.id = checklist_id and c.user_id = (select auth.uid()))
);
create policy "own update" on checklist_items for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own delete" on checklist_items for delete to authenticated using (user_id = (select auth.uid()));
```

### 계산 규칙
- **포인트**: `checklist_items`에서 `done = true`인 내 행 수 × 10. 별도 표 없음.
  - `supabase.from('checklist_items').select('*', { count: 'exact', head: true }).eq('done', true)`
- **오늘 분석 횟수**: 한국 시간 오늘 00:00 이후 생성된 내 `checklists` 행 수.
  - ponytail: 체크리스트 삭제를 열면 이 계산이 깨진다 → 그때 별도 `analysis_log` 표를 만든다.
  - ponytail: 동시에 여러 요청을 보내면 5회를 살짝 넘을 수 있다 → 문제가 되면 DB 함수로 원자적으로 센다.

### F7 꿀팁 표 (`0002_tips.sql`, MVP 제외 · 이후 참고용)
```sql
create table daily_tips (
  tip_date   date primary key,              -- 하루 하나 (한국 날짜)
  title      text not null,
  body       text not null,
  created_at timestamptz not null default now()
);
alter table daily_tips enable row level security;
create policy "read all" on daily_tips for select to authenticated using (true);
-- insert 정책 없음: 서버가 서비스 롤 키로만 저장
```

## 6. API (back/server.js)

| 메서드 · 경로 | 인증 | 설명 |
|---|---|---|
| `GET /` 등 정적 파일 | 없음 | `front/dist` 제공 (Vite 빌드 결과) |
| `GET /config.js` | 없음 | `window.APP_CONFIG = { supabaseUrl, supabaseAnonKey }` (공개 값만) |
| `POST /api/analyze` | Bearer JWT | 체크리스트 생성 |
| `/api/*` 그 외 | — | 404 JSON `{ "error": "not_found" }` |
| 그 외 모든 경로 (`/abc` 등) | 없음 | `front/dist/index.html` → 앱 첫 화면. 화면별 주소는 없음 |
| (MVP 제외) `GET /api/tip` | Bearer JWT | F7. 오늘 팁 반환, 없으면 생성 후 반환 |

### 공통 처리
- **보안 헤더** (모든 응답, 의존성 없이 미들웨어 몇 줄):
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `X-Frame-Options: DENY` (다른 사이트가 프레임으로 넣지 못하게)
- **CORS 허용 설정을 두지 않는다** (같은 주소에서만 호출).
- **오류 응답**: `{ "error": "<코드>" }`만 돌려준다. 스택 트레이스·내부 메시지는 서버 로그에만 남긴다.
- **로그**: 사진 base64, 토큰, 요청 본문 전체를 로그에 남기지 않는다.

### `POST /api/analyze`
요청 (JSON, `express.json({ limit: '10mb' })`):
```json
{ "images": ["<base64 jpeg>", "..."], "deadline": "금요일까지", "space_type": "room" }
```
처리 순서:
1. `Authorization` 헤더의 JWT로 사용자 확인 (`supabase.auth.getUser(jwt)`). 실패 → **401**
2. 입력 검사: 이미지 1~5장, 장당 base64 2MB 이하, `deadline`은 1~100자. 실패 → **400**
3. 오늘(한국 시간) 내 `checklists` 수가 5 이상 → **429** `{ "error": "daily_limit" }`
4. Claude 호출 (§7). 거절(refusal)이나 형식 오류 → **502** `{ "error": "ai_failed" }`
   - AI가 "방 사진이 아님 / 기한 해석 불가"라고 답하면 → **422** `{ "error": "unusable", "reason": "..." }`
5. 결과 검증과 보정:
   - `due_date`는 오늘~기한 날짜 범위 안으로, 최대 오늘+30일.
   - `minutes`는 1~240.
   - 항목 수는 1~40.
6. `checklists` 1행 + `checklist_items` N행 저장 (사용자 JWT로). 응답 **200** `{ "checklist_id": "..." }`
7. 사진은 어디에도 저장하지 않는다 (요청 처리 후 메모리에서 사라짐).

실패한 요청은 체크리스트를 만들지 않으므로 하루 횟수에 들어가지 않는다.

## 7. AI 연동 (back/analyze.js)

- SDK: `@anthropic-ai/sdk`. 클라이언트는 `new Anthropic()` (키는 `ANTHROPIC_API_KEY` 환경변수).
- 모델: `process.env.CLAUDE_MODEL ?? 'claude-sonnet-5-5'`.
- 이미지: `{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data } }` 블록을 사진 수만큼 넣고, 마지막에 텍스트 지시 블록을 넣는다.
- 출력 형식: 구조화 출력 (`client.messages.parse` + `zodOutputFormat`). JSON을 직접 파싱하지 않는다.
- `max_tokens`: 16000 (스트리밍 없이 1회 요청).
- 거절 처리: 응답의 `stop_reason === 'refusal'`이면 502.
  - Sonnet 5.5에서는 서버 측 fallback(`fallbacks: "default"`, 베타 `server-side-fallback-2026-07-01`)을 켜는 것을 기본으로 한다.
  - 정확한 SDK 호출 형태는 구현할 때 `claude-api` 스킬 문서로 확인한다.

### 출력 스키마 (zod)
```js
const Result = z.object({
  usable: z.boolean(),                 // 방 사진이고 기한을 해석할 수 있으면 true
  reason: z.string(),                  // usable=false일 때 사용자에게 보여줄 이유
  deadline_date: z.string(),           // 기한 날짜 YYYY-MM-DD
  summary: z.string(),                 // 한 줄 요약
  items: z.array(z.object({
    title: z.string(),                 // "책상 위 컵과 병 모아 부엌으로 옮기기"
    due_date: z.string(),              // YYYY-MM-DD
    minutes: z.number().int(),
  })),                                 // 배열 순서 = 작업 순서
});
```

### 프롬프트에 넣을 것
- **현재 시각**: 한국 시간 날짜, 요일, 시각. 서버가 매 요청마다 넣는다 → "금요일까지"를 실제 날짜로 바꾸는 데 필요.
- **사용자 기한 원문**과 `space_type`.
- **인식 대상**: 옷 더미, 컵과 병, 택배 상자, 책과 서류, 케이블, 정리 안 된 침구 등. 보이지 않는 곳(서랍, 옷장 속, 침대 밑)은 추측하지 않는다.
- **순서 규칙**: 쓰레기 → 다른 방으로 갈 물건 → 옷 → 바닥 → 표면 → 침구 → 먼지 → 청소기 ([PRD §6 F3](1_PRD.md#f3-ai-체크리스트-생성)의 8단계).
- **크기 규칙**: 항목 하나는 대체로 5~15분. 한 항목에는 하나의 행동만.
- **배분 규칙**:
  - 기한이 오늘 안이면 모든 항목이 오늘, 분의 합은 남은 시간 이하.
  - 시간이 모자라면 항목 수만 줄인다. 항목을 합치거나 분을 줄이지 않는다 (이유: [PRD §11](1_PRD.md#11-결정-사례-짧은-기한의-할-일-목록)).
  - 기한이 여러 날이면 오늘~기한 날까지 하루 분량이 비슷하게. 날짜를 넘어도 순서 흐름 유지.
- **안전 규칙**: 세제를 섞으라는 조언 금지 (예: 락스 + 산성 세제 → 유독가스). 위험한 화학 조합이나 다칠 수 있는 방법 금지.
- 출력 언어: 한국어. 항목 이름은 동사로 끝나는 짧은 문장.

### F7 꿀팁 생성 (MVP 제외 · 이후 참고용)
- `daily_tips`에 오늘 행이 없으면 생성한다. 최근 30일 제목을 프롬프트에 넣어 겹치지 않게 하고, 안전 규칙을 같은 문구로 넣는다.
- 서비스 롤 키로 `insert … on conflict (tip_date) do nothing` 후 다시 조회한다 → 동시에 요청이 와도 하루 1개.

## 8. 환경과 배포

### 8.1 환경변수 (`back/.env`, git에 올리지 않음)
| 이름 | 공개 여부 | 설명 |
|---|---|---|
| `SUPABASE_URL` | 공개 | `/config.js`로 브라우저에 전달. 로컬은 `http://127.0.0.1:54321` |
| `SUPABASE_ANON_KEY` | 공개 (publishable) | 위와 같음. RLS가 보호. 로컬 값은 `supabase status --workdir DB` |
| `ANTHROPIC_API_KEY` | **비밀** | 서버 전용. 별도 Console 워크스페이스에서 발급 |
| `CLAUDE_MODEL` | 서버 | 기본 `claude-sonnet-5-5` |
| `MOCK_AI` | 서버 | `1`이면 Claude를 부르지 않고 고정된 가짜 체크리스트를 돌려줌 (개발·첫 배포용, 비용 0). 최종 배포에서는 삭제 |
| `SUPABASE_SERVICE_ROLE_KEY` | **비밀** | MVP에서는 쓰지 않음 (F7을 만들 때만, 서버 전용) |
| `PORT` | 서버 | Render가 지정. 로컬 기본 3000 |

프론트엔드는 환경변수를 갖지 않는다. 공개 설정값은 모두 서버의 `/config.js`에서 받는다 → Vite 빌드 시점에 값을 넣지 않아도 되고, 값의 출처가 `back/.env` 하나뿐이다.

### 8.2 로컬 실행
1. **Docker Desktop 설치** (사용자가 직접): https://www.docker.com/products/docker-desktop/ → 설치 후 실행.
2. **로컬 Supabase**:
   - `supabase init --workdir DB` (처음 한 번)
   - `supabase start --workdir DB` → API `http://127.0.0.1:54321`, Studio `http://127.0.0.1:54323`
   - `supabase db reset --workdir DB` → `DB/supabase/migrations/` 전체 적용
   - `supabase status --workdir DB` → 로컬 공개 키 확인
3. **백엔드**: `cd back && npm install && npm run dev`
   - `dev` = `node --env-file=.env --watch server.js` → http://localhost:3000
4. **프론트엔드**: `cd front && npm install && npm run dev` → http://localhost:5173
   - Vite가 `/api`, `/config.js`를 localhost:3000으로 프록시한다.
5. **배포 형태 확인**: `cd front && npm run build` 후 http://localhost:3000 에서 Express가 `front/dist`를 제공하는지 본다.

휴대폰 테스트:
- 같은 Wi-Fi에서 `http://<맥 IP>:5173` (Vite는 `--host` 옵션).
- 휴대폰에서 로컬 Supabase에 닿아야 하므로 `SUPABASE_URL`도 `http://<맥 IP>:54321`로 바꾼다.
- 홈 화면 추가와 실제 PWA 동작은 HTTPS인 Render 배포 후에 확인한다.

### 8.3 MCP와 CLI 사용 구분
| 작업 | 도구 |
|---|---|
| 로컬 Supabase 실행·초기화, 로컬 키 확인 | **Supabase CLI** (로컬 전용, MCP 대상 아님) |
| 클라우드 Supabase 프로젝트 생성, 마이그레이션 적용, 테이블 확인, 공개 키·URL 조회, 보안 점검(advisor), 로그 | **Supabase MCP** (`create_project`, `apply_migration`, `list_tables`, `get_project_url`, `get_publishable_keys`, `get_advisors`, `get_logs`) |
| 클라우드 Auth 설정 (이메일 확인 끄기, 비밀번호 정책, Site URL과 리디렉션 허용 목록) | MCP에 해당 도구 없음 → **Supabase CLI** `supabase link` + `supabase config push --workdir DB` (`config.toml`의 `[auth]` 값을 그대로 올림) |
| Render 웹 서비스 생성, 환경변수 설정, 배포 상태·로그 확인 | **Render MCP** (`create_web_service`, `update_environment_variables`, `list_deploys`, `list_logs`) |
| GitHub 저장소 | 이미 연결됨: `audgk52/Aiffel_Agent4th_MQ1` (public) |

### 8.4 Render 설정
- 종류: Web Service, Free 플랜, 지역 Singapore (한국에서 가장 가까움), 런타임 Node.
- 저장소: `audgk52/Aiffel_Agent4th_MQ1`, 브랜치 `main`, push 때 자동 배포.
- 빌드: `npm ci --prefix front && npm run build --prefix front && npm ci --prefix back`
- 시작: `node back/server.js`
- 환경변수: §8.1 (`PORT` 제외). `SUPABASE_URL`과 `SUPABASE_ANON_KEY`는 클라우드 프로젝트 값.

### 8.5 Supabase 설정 (`DB/supabase/config.toml`, 로컬과 클라우드 공통)
```toml
[auth]
site_url = "http://localhost:5173"            # 클라우드에 올릴 때 Render 주소로
additional_redirect_urls = ["http://localhost:5173", "http://localhost:3000"]
minimum_password_length = 8
password_requirements = "lower_upper_letters_digits_symbols"

[auth.email]
enable_signup = true
enable_confirmations = false                  # MVP: 인증 메일 없음
```
- 구글 등 외부 로그인: 끔.
- Storage: 사용하지 않음.

## 9. 운영 전 보안·운영 점검
| 항목 | 해야 할 일 | MVP 적용 |
|---|---|---|
| 비밀 키·토큰 재발급과 서버 전용 보관 | 브라우저에는 Supabase URL과 공개 키만. `ANTHROPIC_API_KEY`·서비스 롤 키는 Render 환경변수에만. git에 `.env` 금지. 한 번이라도 새어 나갔다면 즉시 재발급 | ✅ 적용 |
| 이메일 확인 + 커스텀 SMTP | 실사용에선 확인을 켜고 Resend 등 SMTP 연결 | ❌ MVP는 확인 끔, SMTP 없음 (남의 이메일로 가입 가능 → 운영 전 반드시 켤 것) |
| 비밀번호 정책과 유출 검사 | 길이·문자 규칙 + 유출 비밀번호 차단(HaveIBeenPwned) | ⚠️ 길이·문자 규칙만 (8자 + 대소문자·숫자·기호) |
| 남용 방어 | 가입·분석에 CAPTCHA, 요청 제한 | ❌ 생략 (하루 5회 분석 제한만 있음) |
| 접근 제어 재점검 | 모든 표 RLS 켬, 서버 권한 함수 최소화, `get_advisors`로 보안 점검 | ✅ 적용 (배포 직후 advisor 실행) |
| 도메인·주소 설정 | HTTPS, Site URL과 리디렉션 허용 목록을 배포 주소로 | ⚠️ Render 기본 도메인(HTTPS)만, 자체 도메인 없음 |
| 운영 기본기 | 백업, 로그·모니터링, 이메일 등 개인정보 보관·파기 정책 | ❌ MVP 생략 (Render·Supabase 기본 로그만) |
| 무료 티어 한계 | 콜드 스타트, 용량·발송 한도. 실사용 규모가 되면 유료 전환 | ⚠️ 무료로 시작, 시연 전 미리 접속 |
| AI 비용 상한 | 별도 Console 워크스페이스, 월 한도, 메일 알림, 자동 충전 끔 | ✅ 적용 |

## 10. 테스트
- `back/analyze.test.js` (`node --test`): Claude를 부르지 않고 결과 검증·보정 함수만 점검.
  - 날짜 범위 보정, 분 범위, 빈 항목, 한국 시간 "오늘" 계산.
- 나머지는 시연 시나리오([1_PRD.md §3](1_PRD.md#3-mvp-목표와-완료-기준))를 휴대폰에서 직접 확인.

## 11. 결정 기록
| # | 항목 | 결정 |
|---|---|---|
| T1 | 프론트엔드 | React + Vite (라우터·UI 라이브러리 없음) |
| T2 | 로컬 DB | Docker Desktop 설치 후 로컬 Supabase. 배포 때 클라우드에 마이그레이션 재적용 |
| T3 | Render 구성 | Web Service 1개 (Express가 `front/dist` + API 제공) |
| T4 | 비밀번호 정책 | 최소 8자 + 대문자·소문자·숫자·기호 |
| T5 | 짧은 기한 규칙의 적용 방법 | 프롬프트만 수정 (서버 검사, AI 두 번 호출은 하지 않음). 과정은 [PRD §11](1_PRD.md#11-결정-사례-짧은-기한의-할-일-목록) |
| T6 | 분석 모델 | Sonnet 5.5 유지. 규칙을 고쳐도 같은 문제가 반복되면 모델만 바꿔 비교 |
