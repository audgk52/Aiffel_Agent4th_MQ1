# 문서 목록과 작업 인덱스

> 모든 세션은 **이 파일부터** 읽는다. 여기서 이번 작업에 필요한 문서와 섹션만 골라 읽는다. 문서 전체를 다 읽을 필요는 없다.
> 상태: 초안 v0.2 (2026-12-21)

## 1. 문서 목록

| 문서 | 무엇이 들어 있나 | 언제 보나 |
|---|---|---|
| [1_PRD.md](1_PRD.md) | **무엇을** 만드나: 서비스 요약, MVP 완료 기준, 만들 기능 / 안 만들 기능, 기능별 요구사항 | 기능의 동작·문구·범위가 헷갈릴 때 |
| [2_TECH_SPEC.md](2_TECH_SPEC.md) | **어떻게** 만드나: 스택, 아키텍처, 폴더 구조, DB·RLS, API, AI 프롬프트, 환경변수, 배포, 보안 점검표 | 코드를 쓰기 전 (해당 섹션만) |
| [3_WORK_UNITS.md](3_WORK_UNITS.md) | **어떤 순서로** 만드나: 단위 U1~U11의 목표, 선행, 할 일, 범위 밖, 완료 확인. 진행 규칙과 인계 파일 양식 | 모든 세션 시작 시 (이번 단위 항목) |
| [4_FINAL_CHECKLIST.md](4_FINAL_CHECKLIST.md) | **잘 만들었나**: 전체 완성 후 정상 동작, 의도하지 않은 사용, 보안, 비용, 배포 점검 목록 | U11, 그리고 보안 관련 코드를 쓸 때 참고 |
| `handoff/U<번호>.md` | 단위별 인계: 한 일, 실행 방법, 결과, 달라진 점, 다음 단위에 넘길 것 | 다음 단위 시작 시 (직전 단위 것) |
| [../CLAUDE.md](../CLAUDE.md) | 모든 세션의 작업 규칙 (이 파일을 먼저 읽으라는 규칙 포함) | 자동으로 읽힘 |

**문서끼리 내용이 다르면**: 가장 최근 인계 파일 > 3_WORK_UNITS > 2_TECH_SPEC > 1_PRD 순으로 따르고, 다른 점을 인계 파일에 적는다. 계획 문서 자체를 고쳐야 하면 사용자에게 먼저 묻는다.

## 2. 작업별로 읽을 것

모든 단위 공통: **이 파일 → [3_WORK_UNITS.md](3_WORK_UNITS.md) §1 진행 규칙 + 이번 단위 항목 → 직전 인계 파일.** 그다음 아래 표의 섹션만 읽는다.

| 단위 | 직전 인계 파일 | 꼭 읽을 섹션 | 필요하면 |
|---|---|---|---|
| U1 로컬 DB·Auth | (없음) | 기술명세서 §5 데이터 모델, §8.2 로컬 실행, §8.5 Supabase 설정 | PRD §6 F1 (비밀번호 정책) |
| U3 AI 모듈 | (없음, U1과 동시) | 기술명세서 §7 AI 연동, PRD §6 F3 | `claude-api` 스킬 (SDK 호출 형태) |
| U2 백엔드 뼈대 | U1, U3 | 기술명세서 §3 아키텍처, §4 폴더 구조, §6 API(공통 처리 포함), §8.1 환경변수 | 최종 체크리스트 §3.2 인증, §3.7 헤더 |
| U4 분석 API | U2 | 기술명세서 §5 계산 규칙, §6 `POST /api/analyze` | PRD §6 F6, 최종 체크리스트 §3.4 |
| U5 프론트+로그인 | U2 (U4와 동시면 U2) | 기술명세서 §2 스택, §4 폴더 구조, §8.2 로컬 실행, PRD §6 F1 | 최종 체크리스트 §2.1, §2.2 |
| U5.5 첫 배포 | U4, U5 | 기술명세서 §8.3 MCP·CLI 구분, §8.4 Render, §8.5 Supabase | 최종 체크리스트 §3.1 비밀 키 |
| U6 사진·기한 입력 | U5.5 | PRD §6 F2, 기술명세서 §6 응답 코드 | 최종 체크리스트 §2.3 |
| U7a 보기·체크·포인트 | U6 | PRD §6 F5, 기술명세서 §5 계산 규칙 | 최종 체크리스트 §3.3 |
| U7b 편집 | U7a | PRD §6 F4, 기술명세서 §5 (항목 제약 조건) | 최종 체크리스트 §2.4, §3.6 XSS |
| U8 PWA·로컬 실전 | U7b | PRD §7 비기능, 기술명세서 §4 (`public/`), §8.2 휴대폰 테스트 | PRD §8 AI가 틀리기 쉬운 것 |
| U9 최종 배포 | U8, U5.5 | 기술명세서 §8.3~8.5, §9 보안 점검표 | 최종 체크리스트 §4 비용 |
| U11 최종 점검 | U9 | 최종 체크리스트 전체 | PRD §3 완료 기준 |

## 3. 진행 현황

단위를 시작할 때와 끝낼 때 그 세션이 이 표를 갱신한다 (시각은 `HH:MM`, 한국 시간).
- **시간 예산**: 전체 6시간. 단위가 예상 시간([3_WORK_UNITS.md §2](3_WORK_UNITS.md#2-한눈에-보기))보다 15분 이상 늦어지면, 세션은 계속하기 전에 사용자에게 알리고 줄일 범위를 먼저 제안한다.

상태: ⬜ 대기 · 🔄 진행 중 · ✅ 완료 · ⚠️ 완료(남은 문제 있음, 인계 파일 참고)

| 단위 | 상태 | 브랜치 | PR | 인계 파일 | 시작 | 끝 |
|---|---|---|---|---|---|---|
| U0 계획 문서 | ✅ | `main` | — | — | 12-21 | 12-21 16:38 |
| U1 로컬 DB·Auth | ✅ | `unit/U1-local-db` | [#1](https://github.com/audgk52/Aiffel_Agent4th_MQ1/pull/1) | [U1](handoff/U1.md) | 12-21 16:40 | 12-21 16:45 |
| U3 AI 모듈 | ✅ | `unit/U3-ai-module` | [#2](https://github.com/audgk52/Aiffel_Agent4th_MQ1/pull/2) | [U3](handoff/U3.md) | 12-21 16:40 | 12-21 16:52 |
| U2 백엔드 뼈대 | ✅ | `unit/U2-backend-skeleton` | [#3](https://github.com/audgk52/Aiffel_Agent4th_MQ1/pull/3) | [U2](handoff/U2.md) | 12-21 17:20 | 12-21 17:21 |
| U4 분석 API | ✅ | `unit/U4-analyze-api` | [#4](https://github.com/audgk52/Aiffel_Agent4th_MQ1/pull/4) | [U4](handoff/U4.md) | 12-21 17:28 | 12-21 17:31 |
| U5 프론트+로그인 | ✅ | `unit/U5-front-login` | [#5](https://github.com/audgk52/Aiffel_Agent4th_MQ1/pull/5) | [U5](handoff/U5.md) | 12-21 17:49 | 12-21 17:52 |
| U5.5 첫 배포 | ✅ | `unit/U5.5-first-deploy` | [#6](https://github.com/audgk52/Aiffel_Agent4th_MQ1/pull/6) | [U5.5](handoff/U5.5.md) | 12-22 14:07 | 12-22 14:15 |
| U6 사진·기한 입력 | ✅ | `unit/U6-photo-input` | [#9](https://github.com/audgk52/Aiffel_Agent4th_MQ1/pull/9) | [U6](handoff/U6.md) | 12-22 14:28 | 12-22 14:31 |
| U7a 보기·체크·포인트 | ✅ | `unit/U7a-checklist-view` | [#10](https://github.com/audgk52/Aiffel_Agent4th_MQ1/pull/10) | [U7a](handoff/U7a.md) | 12-22 14:36 | 12-22 14:38 |
| U7b 편집 | ✅ | `unit/U7b-checklist-edit` | [#11](https://github.com/audgk52/Aiffel_Agent4th_MQ1/pull/11) | [U7b](handoff/U7b.md) | 12-22 18:32 | 12-22 18:34 |
| U8 PWA·로컬 실전 | ⚠️ | `unit/U8-pwa` | [#12](https://github.com/audgk52/Aiffel_Agent4th_MQ1/pull/12) | [U8](handoff/U8.md) | 12-22 18:41 | 12-22 19:35 |
| U9 최종 배포 | ⚠️ | `unit/U9-final-deploy` | [#13](https://github.com/audgk52/Aiffel_Agent4th_MQ1/pull/13) | [U9](handoff/U9.md) | 12-22 19:36 | 12-22 19:57 |
| U11 최종 점검 | ✅ | `unit/U11-final-check` | [#14](https://github.com/audgk52/Aiffel_Agent4th_MQ1/pull/14) | [U11](handoff/U11.md) | 12-22 20:01 | 12-22 20:22 |
| U12 분석 비용 줄이기 | ⚠️ | `unit/U12-ai-cost` | [#15](https://github.com/audgk52/Aiffel_Agent4th_MQ1/pull/15) | [U12](handoff/U12.md) | 12-22 20:26 | 12-22 20:35 |
| U13 화면 리디자인 | ⚠️ | `unit/U13-front-design` | [#16](https://github.com/audgk52/Aiffel_Agent4th_MQ1/pull/16) | [U13](handoff/U13.md) | 12-22 20:53 | 12-22 21:30 |
| U14 README 보완 | ✅ | `unit/U14-readme` | [#17](https://github.com/audgk52/Aiffel_Agent4th_MQ1/pull/17) | [U14](handoff/U14.md) | 12-22 21:56 | 12-22 21:58 |
| U15 회고록 | ✅ | `unit/U15-retrospective` | [#18](https://github.com/audgk52/Aiffel_Agent4th_MQ1/pull/18) | [U15](handoff/U15.md) | 12-22 22:02 | 12-22 22:18 |

- 배포 주소: https://aiffel-cleaning-app.onrender.com
- 저장소: https://github.com/audgk52/Aiffel_Agent4th_MQ1

## 4. 사전 준비 상태

| 항목 | 상태 |
|---|---|
| GitHub 저장소 (public) 연결 | ✅ |
| Docker Desktop 설치·실행 | ✅ |
| Supabase CLI (v3.7) | ✅ |
| Render CLI (v2.45) | ✅ |
| Supabase MCP · Render MCP | Supabase MCP ✅ · Render MCP는 인증 오류(`unauthorized`) → U5.5는 Render CLI로 진행 |
| Claude Console 워크스페이스 `cleaning-app`, 월 한도 $5, 자동 충전 꺼짐, API 키 발급 | ✅ (키는 각 작업 폴더의 `back/.env`에 사용자가 직접 넣음) |

## 5. 결정 기록
| # | 항목 | 결정 |
|---|---|---|
| R1 | 진행 현황 표에 시작·끝 시각 기록 | 기록. 예상보다 15분 이상 늦으면 줄일 범위를 먼저 제안 |
| R2 | 문서끼리 내용이 다를 때 | 최근 인계 파일 > 3_WORK_UNITS > 2_TECH_SPEC > 1_PRD. 다른 점은 인계 파일에 기록, 계획 문서를 고칠 때는 사용자에게 먼저 물음 |
