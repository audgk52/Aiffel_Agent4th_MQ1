# DB — 로컬 Supabase

Supabase CLI 작업 폴더. 마이그레이션은 `supabase/migrations/`, 설정은 `supabase/config.jsonc`.
모든 명령은 저장소 루트에서 실행한다 (Docker Desktop 실행 중이어야 함).

## 실행·초기화·키 확인
```bash
supabase start --workdir DB      # 시작. API http://127.0.0.1:54321, Studio http://127.0.0.1:54323
supabase db reset --workdir DB   # DB를 비우고 migrations 전체 다시 적용 (가입한 사용자도 지워짐)
supabase status --workdir DB     # URL, 공개 키(PUBLISHABLE_KEY / ANON_KEY) 확인
supabase stop --workdir DB       # 끄기
```
- 백엔드·프론트에 넣는 값은 API URL과 공개 키뿐이다. `SECRET_KEY`/`SERVICE_ROLE_KEY`는 쓰지 않는다.
- seed 없음. 테스트 사용자는 가입으로 만든다 (아래).

## 테스트 사용자 만들기 (가입 API)
```bash
K=$(supabase status --workdir DB -o env | grep '^ANON_KEY=' | cut -d= -f2- | tr -d '"')
signup(){ curl -s -X POST http://127.0.0.1:54321/auth/v1/signup -H "apikey: $K" \
  -H 'Content-Type: application/json' -d "{\"email\":\"$1\",\"password\":\"$2\"}"; echo; }
signup weak@test.local abc12345    # → "error_code":"weak_password" (대문자·기호 없음)
signup a@test.local 'Abcd123!'     # → 사용자 A
signup b@test.local 'Abcd123!'     # → 사용자 B
```

## RLS 확인 (두 사용자)
A·B를 가입시킨 뒤 Studio SQL 편집기에 붙여 넣거나
`docker exec -i supabase_db_DB psql -U postgres -q < 파일` 로 실행한다.
전부 `rollback`이라 데이터가 남지 않는다. 결과 5줄이 모두 PASS여야 한다.

```sql
begin;
do $$
declare
  a uuid := (select id from auth.users where email = 'a@test.local');
  b uuid := (select id from auth.users where email = 'b@test.local');
  a_list uuid; n int; res text := '';
begin
  -- 사용자 A로: 체크리스트 + 항목 1개 만들기
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  set local role authenticated;
  insert into checklists (deadline_text) values ('금요일까지') returning id into a_list;
  insert into checklist_items (checklist_id, title, due_date, minutes, position) values (a_list, '쓰레기 버리기', current_date, 10, 1);

  select count(*) into n from checklists where id = a_list;
  res := res || format('0) A가 본인 체크리스트 조회: %s행 → %s | ', n, case when n = 1 then 'PASS' else 'FAIL' end);

  -- A: 본인 체크리스트 삭제 → 0행 (삭제 정책 없음)
  delete from checklists where id = a_list; get diagnostics n = row_count;
  res := res || format('1) A가 본인 checklists 삭제: %s행 → %s | ', n, case when n = 0 then 'PASS' else 'FAIL' end);

  -- 사용자 B로
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from checklists where id = a_list;
  res := res || format('2) B가 A 체크리스트 조회: %s행 → %s | ', n, case when n = 0 then 'PASS' else 'FAIL' end);
  select count(*) into n from checklist_items where checklist_id = a_list;
  res := res || format('3) B가 A 항목 조회: %s행 → %s | ', n, case when n = 0 then 'PASS' else 'FAIL' end);
  begin
    insert into checklist_items (checklist_id, title, due_date, minutes, position) values (a_list, '끼어들기', current_date, 5, 2);
    res := res || '4) B가 A 체크리스트에 항목 추가: 성공 → FAIL';
  exception when insufficient_privilege then
    res := res || '4) B가 A 체크리스트에 항목 추가: 거절 → PASS';
  end;
  reset role;
  perform set_config('test.result', res, true);
end $$;
select unnest(string_to_array(current_setting('test.result'), ' | ')) as result;
rollback;
```

## 클라우드 (배포)
- 앱: https://aiffel-cleaning-app.onrender.com (Render 서비스 `srv-dcl0b3rl550s73ft61d0`, Free, Singapore)
- Supabase 프로젝트 `cleaning-app`: ref `afmqrdgwjduaitshhupa`, 서울(`ap-northeast-2`)
- **코드 배포**: `main`에 merge되면 Render가 자동으로 빌드·배포한다.
- **마이그레이션**: `migrations/`에 새 파일을 만들고 로컬에서 확인한 뒤 Supabase MCP `apply_migration`으로 적용한다.
- **Auth 설정**: `config.jsonc`의 `remotes.production`이 클라우드 전용 값(Render 주소 등)이다. 위쪽 로컬 값은 바꾸지 않는다.

```bash
supabase link --project-ref afmqrdgwjduaitshhupa --workdir DB   # 작업 폴더마다 처음 한 번
supabase config diff --workdir DB                               # 바뀔 값 확인
supabase config push --workdir DB
curl -s https://afmqrdgwjduaitshhupa.supabase.co/auth/v1/settings -H "apikey: <공개 키>"   # 실제 적용 확인
```
- `config diff`가 0건이어도 Auth 서버가 설정을 다시 읽지 않았을 수 있다. 마지막 명령에서 `mailer_autoconfirm`이 `true`인지 확인한다. `false`이면 리디렉션 목록을 잠시 바꿔 push하고, 되돌려 다시 push한다.
