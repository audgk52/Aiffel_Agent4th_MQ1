# CLAUDE.md — 청소 도우미 앱 (Aiffel_Agent4th_MQ1)

방 사진과 청소 기한을 받아, AI가 방의 청소 상태를 파악하고 청소 작업을 순서·날짜·분 단위로 나눈 체크리스트를 만들어 주는 PWA. 목표는 MVP 완성.

## 작업 전에 반드시 (모든 세션)

**코드를 읽거나 쓰기 전에, 아래 순서로 계획 문서를 읽는다. 읽기 전에는 어떤 작업도 시작하지 않는다.**

1. [docs/README.md](docs/README.md): 문서 목록, 작업별로 읽을 섹션, 진행 현황
2. [docs/3_WORK_UNITS.md](docs/3_WORK_UNITS.md): §1 진행 규칙 + **이번 단위** 항목
3. 직전 단위의 인계 파일 `docs/handoff/U<번호>.md`
4. docs/README.md §2 표에서 이번 단위가 "꼭 읽을 섹션"으로 정한 부분:
   - [docs/1_PRD.md](docs/1_PRD.md): 무엇을 만드나
   - [docs/2_TECH_SPEC.md](docs/2_TECH_SPEC.md): 어떻게 만드나
   - [docs/4_FINAL_CHECKLIST.md](docs/4_FINAL_CHECKLIST.md): 잘 만들었나

사용자가 어느 단위인지 말하지 않았으면, docs/README.md §3 진행 현황에서 다음 단위를 찾아 **사용자에게 확인한 뒤** 시작한다.

## 작업 규칙
- **한 단위 = 한 세션 = 한 브랜치(`unit/U<번호>-<이름>`) = 한 PR.** 항상 최신 `main`에서 브랜치를 만든다.
- **범위를 지킨다.** 이번 단위의 "범위 밖" 일은 하지 않고 인계 파일에 넘긴다.
- **문서끼리 다르면**: 최근 인계 파일 > 3_WORK_UNITS > 2_TECH_SPEC > 1_PRD 순으로 따르고 다른 점을 인계 파일에 적는다. 계획 문서를 고쳐야 하면 사용자에게 먼저 묻는다.
- **시간 예산**: 전체 6시간. 단위가 예상보다 15분 이상 늦어지면 계속하기 전에 사용자에게 알리고 줄일 범위를 제안한다.
- **Render·Supabase 작업은 MCP 먼저**, MCP에 없는 기능만 CLI (docs/2_TECH_SPEC.md §8.3).
- **Claude API 코드**는 쓰기 전에 `claude-api` 스킬로 SDK 호출 형태를 확인한다. 모델은 `CLAUDE_MODEL` 환경변수 (기본 `claude-sonnet-5-5`).
- **AI 비용**: 개발 중에는 `MOCK_AI=1`. 실제 Claude 호출은 U3·U8·U9에서만, 호출 전에 사용자에게 알린다.

## 보안 (절대 규칙)
- `ANTHROPIC_API_KEY`, Supabase 서비스 롤 키 등 **비밀 값은 `back/.env`와 Render 환경변수에만** 둔다. 코드, 커밋, 문서, 로그, 대화에 쓰지 않는다. 사용자에게 키를 대화창에 붙여넣으라고 하지 않는다.
- 브라우저에 가는 값은 Supabase URL과 공개 키뿐이다 (`/config.js`).
- 새 표를 만들면 **반드시 RLS를 켜고 정책을 쓴다.**
- 화면에서 막는 것은 보안이 아니다. 권한·입력 검사는 서버와 DB(RLS)에서 한다.
- `dangerouslySetInnerHTML`, `innerHTML`을 쓰지 않는다. CORS 허용 설정을 넣지 않는다.
- 사진은 어디에도 저장하지 않는다 (Storage, DB, 디스크, 로그 모두).

## 폴더
- `front/`: React + Vite · `back/`: Express (API + `front/dist` 제공) · `DB/`: Supabase CLI 작업 폴더 (`DB/supabase/migrations/`)
- `docs/`: 계획 문서 · `docs/handoff/`: 단위별 인계 파일

## 세션을 끝낼 때
1. 이번 단위의 "완료 확인"을 실제로 실행해 통과시킨다 (못 한 것은 그대로 적는다).
2. 인계 파일 `docs/handoff/U<번호>.md` 작성 (docs/3_WORK_UNITS.md §4 양식).
3. docs/README.md §3 진행 현황 갱신 (상태, 브랜치, PR, 끝 시각).
4. 커밋 → push → PR 생성. merge는 사용자가 확인한 뒤에.
