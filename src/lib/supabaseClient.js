import { createClient } from '@supabase/supabase-js'

// PKCE: Google sends the user back to the app with a one-time ?code= that the
// client swaps for a session (detectSessionInUrl), instead of tokens in the
// URL fragment.
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
  { auth: { flowType: 'pkce' } },
)
