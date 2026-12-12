import { createClient } from "@supabase/supabase-js";
import { config } from "./config.js";

if (!config.supabase.url || !config.supabase.secretKey) {
  throw new Error("Supabase is not configured");
}

export const supabase = createClient(
  config.supabase.url,
  config.supabase.secretKey,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  }
);
