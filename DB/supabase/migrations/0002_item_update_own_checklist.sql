-- 항목을 수정할 때도 체크리스트가 본인 것이어야 한다 (추가 정책과 같은 조건).
-- 없으면 본인 항목의 checklist_id를 남의 체크리스트로 바꿀 수 있다.
alter policy "own update" on checklist_items
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from checklists c where c.id = checklist_id and c.user_id = (select auth.uid()))
  );
