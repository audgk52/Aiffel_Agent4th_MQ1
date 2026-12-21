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
