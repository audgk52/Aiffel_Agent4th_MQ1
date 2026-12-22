import { createClient } from '@supabase/supabase-js';

const { supabaseUrl, supabaseAnonKey } = window.APP_CONFIG;
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// 포인트 = 내 완료 항목 수 × 10 (내 것만 세는 일은 RLS가 한다)
export async function loadPoints() {
  const { count, error } = await supabase
    .from('checklist_items').select('*', { count: 'exact', head: true }).eq('done', true);
  if (error) throw error;
  return count * 10;
}
