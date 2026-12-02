import "server-only";
import { createClient } from "@supabase/supabase-js";

export type Summary = {
  id: number;
  url: string;
  title: string | null;
  summary: string;
  created_at: string;
};

// Server-only client. The secret key bypasses Row Level Security,
// so it must never reach the browser.
export function db() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("SUPABASE_URL and SUPABASE_SECRET_KEY must be set");
  return createClient(url, key, { auth: { persistSession: false } });
}
