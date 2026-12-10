import { createClient } from '@supabase/supabase-js';

const envUrl = import.meta.env.VITE_SUPABASE_URL;
const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(
  envUrl &&
    envUrl.trim() !== '' &&
    envKey &&
    envKey.trim() !== '' &&
    envKey !== 'your-anon-key-here' &&
    !envKey.includes('your-anon-key'),
);

const supabaseUrl = isSupabaseConfigured
  ? envUrl.trim()
  : 'https://placeholder.supabase.co';
const supabaseAnonKey = isSupabaseConfigured
  ? envKey.trim()
  : 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.e30.placeholder';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
