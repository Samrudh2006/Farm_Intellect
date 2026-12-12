import { createClient } from '@supabase/supabase-js';
import { getScopedEnv } from './environment.js';

const supabaseUrl = getScopedEnv('SUPABASE_URL') || process.env.VITE_SUPABASE_URL;
// The client accepts the anon key under two names, and a project configured with only
// VITE_SUPABASE_ANON_KEY would leave the server without auth config: sign-in works in the
// browser and every authenticated API call comes back 401 "Invalid token".
const supabaseAnonKey = getScopedEnv('SUPABASE_ANON_KEY')
  || process.env.VITE_SUPABASE_ANON_KEY
  || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const supabaseServiceRoleKey = getScopedEnv('SUPABASE_SERVICE_ROLE_KEY') || process.env.SUPABASE_SERVICE_ROLE_KEY;

export const hasSupabaseAuthConfig = Boolean(supabaseUrl && supabaseAnonKey);

export const supabaseAuthClient = hasSupabaseAuthConfig
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })
  : null;

export const hasSupabaseServiceConfig = Boolean(supabaseUrl && supabaseServiceRoleKey);

export const supabaseAdminClient = hasSupabaseServiceConfig
  ? createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })
  : null;
