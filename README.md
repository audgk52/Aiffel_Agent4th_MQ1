# 청소 도우미

방 사진과 청소 기한을 넣으면, AI가 방 상태를 보고 청소할 일을 순서·날짜·분 단위로 나눈 체크리스트를 만들어 주는 웹앱(PWA)입니다. AIFFEL Agent 4기 MQ1 프로젝트입니다.

**배포 주소: https://aiffel-cleaning-app.onrender.com** (15분 넘게 접속이 없으면 첫 화면이 열리는 데 1분쯤 걸립니다)

## 할 수 있는 일
- 이메일과 비밀번호로 가입·로그인
- 방 사진 1~5장 + 기한("금요일까지", "30분 안에")으로 체크리스트 생성 (하루 5회)
- 항목 수정·삭제·추가
- 청소를 마친 항목을 체크하면 10포인트, 해제하면 10포인트 감소
- 휴대폰 홈 화면에 추가해 앱처럼 실행

사진은 분석에만 쓰고 저장하지 않습니다.

## 휴대폰 홈 화면에 추가하기
배포 주소를 연 뒤 아래 순서로 추가하면 앱처럼 주소창 없이 열립니다.

- **아이폰 (Safari)**: 공유 버튼 → "홈 화면에 추가" → "추가"
- **안드로이드 (Chrome)**: 오른쪽 위 ⋮ 메뉴 → "홈 화면에 추가" 또는 "앱 설치" → 안내에 따라 추가

아이폰에서는 동작을 확인했습니다. 안드로이드는 테스트 기기가 없어 실제로 확인하지 못했으며, 메뉴 이름은 Chrome 버전에 따라 다를 수 있습니다.

## 구성
| 폴더 | 내용 |
|---|---|
| `front/` | 화면 (React + Vite) |
| `back/` | Express 서버. 분석 API와 `front/dist` 제공 |
| `DB/` | Supabase 설정과 마이그레이션 (Postgres, Auth, RLS) |
| `docs/` | 기획·기술 명세, 작업 단위, [최종 점검 결과](docs/4_FINAL_CHECKLIST.md#7-점검-결과-기록) |

AI는 Claude API, 배포는 Render, 클라우드 DB는 Supabase를 씁니다.

## 로컬 실행
준비물: Node.js 22 이상, Docker Desktop(실행 중), [Supabase CLI](https://supabase.com/docs/guides/local-development)

1. DB를 켜고 공개 키(`ANON_KEY` 또는 `PUBLISHABLE_KEY`)를 확인합니다.
   ```bash
   supabase start --workdir DB
   supabase status --workdir DB
   ```
2. 환경변수 파일을 만들고 `SUPABASE_ANON_KEY`에 위의 공개 키를 넣습니다. 기본값 `MOCK_AI=1`은 Claude를 부르지 않고 고정된 예시 결과를 돌려주므로 API 키와 비용이 필요 없습니다.
   ```bash
   cp back/.env.example back/.env
   ```
3. 터미널 두 개에서 서버와 화면을 각각 실행하고 http://localhost:5173 을 엽니다.
   ```bash
   cd back && npm install && npm run dev
   ```
   ```bash
   cd front && npm install && npm run dev
   ```

실제 AI를 쓰려면 `back/.env`에서 `ANTHROPIC_API_KEY`를 넣고 `MOCK_AI`를 지웁니다. 분석할 때마다 비용이 발생합니다. `back/.env`는 커밋하지 않습니다.

테스트는 `back/`과 `front/`에서 각각 `npm test`로 실행합니다. DB 초기화와 클라우드 설정은 [DB/README.md](DB/README.md)에 있습니다.
