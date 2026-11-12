import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

// Read the project URL + anon key from the environment (.env).
// EXPO_PUBLIC_ prefixed vars are embedded into the app at build time.
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase env vars. Add EXPO_PUBLIC_SUPABASE_URL and ' +
      'EXPO_PUBLIC_SUPABASE_ANON_KEY to apps/mobile/.env, then restart the dev server.'
  );
}

// One shared client for the whole app.
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,        // keep the login session on the device
    autoRefreshToken: true,       // refresh the access token in the background
    persistSession: true,         // stay logged in across app restarts
    detectSessionInUrl: false,    // not a web-redirect app; ignore URL-based sessions
  },
});
