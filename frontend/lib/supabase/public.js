import { createClient } from "@supabase/supabase-js";

/**
 * Cookie-less, anonymous Supabase client for public reads on the server.
 * Uses only the public anon key, so RLS limits it to published rows. Because it
 * never touches cookies(), pages that use it can be statically rendered and
 * revalidated (ISR). Requests time out quickly so a Supabase outage falls back
 * to static content instead of hanging the render.
 */
export function createPublicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(5000) }) },
  });
}
