import { createClient } from '@supabase/supabase-js';

const { supabaseUrl, supabaseAnonKey } = window.APP_CONFIG;
export const supabase = createClient(supabaseUrl, supabaseAnonKey);
