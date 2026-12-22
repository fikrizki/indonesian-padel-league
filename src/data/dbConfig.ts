/**
 * Supabase connection. Both values are public by design: every visitor's browser receives them,
 * and the row level security rules in supabase/schema.sql decide what they allow.
 * Never put the database password or a secret / service_role key here.
 *
 * Dashboard > Project Settings > API Keys > Publishable key (starts with sb_publishable_).
 * While the key is empty the app runs on its bundled data and local storage only.
 */
export const SUPABASE_URL: string =
  import.meta.env.VITE_SUPABASE_URL || 'https://uxtfqxzsebqfnliauske.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY: string =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_LnjkV4Tdomgnf9he_MGbQw_f3Pnvecv';
