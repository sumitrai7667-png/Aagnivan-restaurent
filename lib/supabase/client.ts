import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Browser-side Supabase client (public anon key only).
 *
 * Used for optional realtime reads (e.g. order status) when the project is
 * configured. It is never used for prices, coupon math or role checks — those
 * live on the server. Returns null when Supabase is not configured, and callers
 * fall back to the bundled runtime's API routes.
 */
let cached: SupabaseClient | null = null;

export function supabaseBrowser(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  if (!cached) cached = createClient(url, anonKey, { auth: { persistSession: true, autoRefreshToken: true } });
  return cached;
}
