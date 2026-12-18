import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Server-only Supabase client using the service-role key.
 *
 * This key bypasses RLS, so it must never reach the browser. It is the intended
 * production path for privileged work: pricing/order transactions, storage
 * uploads, notification jobs and admin reads.
 */
let cached: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function supabaseAdmin(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local (see .env.example)."
    );
  }
  if (!cached) {
    cached = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  }
  return cached;
}

/**
 * Uploads an image to a public Supabase Storage bucket and returns its URL.
 * Validates MIME type and size before the request leaves the server.
 */
export async function uploadImage(input: {
  bucket?: string;
  path: string;
  file: File;
}): Promise<{ url: string }> {
  const allowed = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/svg+xml"];
  if (!allowed.includes(input.file.type)) throw new Error("Only JPEG, PNG, WebP, AVIF or SVG images are allowed.");
  if (input.file.size > 5 * 1024 * 1024) throw new Error("Images must be under 5 MB.");

  const bucket = input.bucket ?? "restaurant-media";
  const supabase = supabaseAdmin();
  const bytes = new Uint8Array(await input.file.arrayBuffer());
  const { error } = await supabase.storage.from(bucket).upload(input.path, bytes, {
    contentType: input.file.type,
    upsert: true,
  });
  if (error) throw new Error(error.message);
  const { data } = supabase.storage.from(bucket).getPublicUrl(input.path);
  return { url: data.publicUrl };
}
