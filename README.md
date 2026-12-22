# 클린-업!

방 사진과 청소 기한을 넣으면, AI가 방 상태를 보고 청소할 일을 순서·날짜·분 단위로 나눈 체크리스트를 만들어 주는 웹앱(PWA)입니다. AIFFEL Agent 4기 MQ1 프로젝트입니다.

# 1. 배포 URL

**https://aiffel-cleaning-app.onrender.com**

15분 넘게 접속이 없으면 첫 화면이 열리는 데 1분쯤 걸립니다.

# 2. APP 소개

방을 치워야 하는데 어디서부터 손대야 할지 모르는 사람을 위한 앱입니다. 청소 순서를 정하고 기한 안에 나눠 배치하는 일을 AI가 대신합니다.

- **사진으로 방 상태 파악**: 방 사진 1~5장을 보고 필요한 청소를 찾습니다. 사진은 분석에만 쓰고 저장하지 않습니다.
- **기한에 맞춘 계획**: "금요일까지"처럼 여러 날이면 날짜별로 나누고, "30분 안에"처럼 짧으면 오늘 할 일만 고릅니다.
- **직접 편집**: AI가 만든 항목을 수정·삭제하고, 빠진 항목을 추가할 수 있습니다.
- **포인트와 레벨**: 청소를 마친 항목 하나에 10포인트가 쌓이고, 200·500·1,000점에서 레벨이 오릅니다.
- **하루 5회 제한**: AI 비용이 지나치게 늘지 않도록 사용자마다 하루 5번까지 분석합니다.

| 구분 | 사용 기술 |
|---|---|
| 화면 | React, Vite, PWA |
| 서버 | Node.js, Express |
| DB·로그인 | Supabase (Postgres, Auth, RLS) |
| AI | Claude API |
| 배포 | Render |

# 3. APP 사용 방법

> 아래 화면은 로컬에서 고정된 예시 결과(`MOCK_AI=1`)로 캡처했습니다. 그래서 요약에 "(가짜 AI)"가 표시되며, 방 사진 자리에는 그림을 넣었습니다. 배포 앱에서는 Claude가 실제 사진을 분석합니다.

### 1) 가입하고, 방 사진과 기한 넣기

| ① 가입·로그인 | ② 사진과 기한 입력 | ③ AI 분석 |
|:---:|:---:|:---:|
| <img src="docs/screenshots/1-login.png" width="240" alt="이메일과 비밀번호로 가입하는 화면"> | <img src="docs/screenshots/2-new.png" width="240" alt="방 사진 3장과 금요일까지라는 기한을 넣은 화면"> | <img src="docs/screenshots/3-scan.png" width="240" alt="AI가 방을 분석하는 동안 보이는 화면"> |

1. 이메일과 비밀번호로 가입합니다. 비밀번호는 8자 이상이며 영문 대문자·소문자·숫자·기호가 모두 필요합니다.
2. 홈에서 **+ 새 청소 퀘스트 만들기**를 누르고 방 사진을 고릅니다. 방 모서리에서 대각선 방향으로 3~5장 찍으면 좋습니다.
3. 기한을 적거나 "30분", "이번 주" 같은 버튼을 고른 뒤 **체크리스트 만들기**를 누릅니다.

### 2) 청소하고 체크하기

| ④ 체크리스트 | ⑤ 항목 수정 |
|:---:|:---:|
| <img src="docs/screenshots/4-checklist.png" width="240" alt="날짜별로 묶인 청소 체크리스트"> | <img src="docs/screenshots/5-edit.png" width="240" alt="할 일, 날짜, 걸리는 시간을 고치는 화면"> |

4. 위쪽 파란 카드에서 지금 할 일을 확인합니다. 청소를 마치고 체크하면 10포인트를 얻고, 체크를 풀면 10포인트가 빠집니다.
5. **수정**을 누르면 할 일·날짜·시간을 바꾸거나 항목을 삭제할 수 있습니다. 빠진 일은 맨 아래 **+ 항목 추가**로 넣습니다.

### 3) 진행률과 레벨 확인하기

| ⑥ 홈 | ⑦ 모두 완료 |
|:---:|:---:|
| <img src="docs/screenshots/6-home.png" width="240" alt="레벨과 포인트, 체크리스트 진행률이 보이는 홈"> | <img src="docs/screenshots/7-clear.png" width="240" alt="모든 항목을 완료했을 때의 화면"> |

6. 홈에서 레벨과 포인트, 체크리스트별 진행률을 볼 수 있습니다.
7. 모든 항목을 체크하면 완료 카드가 나타납니다.

### 휴대폰 홈 화면에 추가하기

배포 주소를 연 뒤 아래 순서로 추가하면 앱처럼 주소창 없이 열립니다.

- **아이폰 (Safari)**: 공유 버튼 → "홈 화면에 추가" → "추가"
- **안드로이드 (Chrome)**: 오른쪽 위 ⋮ 메뉴 → "홈 화면에 추가" 또는 "앱 설치" → 안내에 따라 추가

아이폰에서는 동작을 확인했습니다. 안드로이드는 테스트 기기가 없어 실제로 확인하지 못했으며, 메뉴 이름은 Chrome 버전에 따라 다를 수 있습니다.

# 4. GitHub 폴더 구조

```text
.
├── front/                  # 화면 (React + Vite)
│   ├── public/             # PWA 설정, 앱 아이콘, 로봇 그림
│   └── src/
│       ├── screens/        # 로그인, 홈, 새 체크리스트, 체크리스트 화면
│       ├── App.jsx         # 로그인 상태에 따른 화면 전환
│       ├── game.js         # 레벨과 퀘스트 종류
│       └── shrink.js       # 업로드 전 사진 축소
├── back/                   # Express 서버
│   ├── server.js           # 분석 API, 하루 5회 제한, 화면 파일 제공
│   ├── analyze.js          # Claude API 호출과 프롬프트
│   └── .env.example        # 환경변수 예시
├── DB/
│   └── supabase/
│       └── migrations/     # 표와 접근 권한(RLS) 정의
├── docs/                   # 계획 문서
│   ├── 1_PRD.md            # 무엇을 만드나
│   ├── 2_TECH_SPEC.md      # 어떻게 만드나
│   ├── 3_WORK_UNITS.md     # 작업 단위와 순서
│   ├── 4_FINAL_CHECKLIST.md # 최종 점검 목록과 결과
│   ├── handoff/            # 작업 단위별 인계 기록
│   └── screenshots/        # README에 쓰는 화면 캡처
├── retrospective.md        # 회고록
└── README.md
```

주요 문서: [PRD](docs/1_PRD.md) · [기술 명세](docs/2_TECH_SPEC.md) · [작업 단위](docs/3_WORK_UNITS.md) · [최종 점검 결과](docs/4_FINAL_CHECKLIST.md#7-점검-결과-기록) · [회고록](retrospective.md)

# 5. 로컬 실행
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
