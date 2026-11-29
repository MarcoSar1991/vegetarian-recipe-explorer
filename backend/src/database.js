import { createClient } from "@supabase/supabase-js";
import { config } from "./config.js";

export const createDatabaseClient = () => {
  if (!config.supabase.url || !config.supabase.secretKey) {
    throw new Error("Supabase is not configured");
  }

  return createClient(config.supabase.url, config.supabase.secretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });
};
