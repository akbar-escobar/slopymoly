const env = import.meta.env;

export const CONFIG = {
  SUPABASE_URL: env.VITE_SUPABASE_URL || "",
  SUPABASE_KEY: env.VITE_SUPABASE_KEY || "",
  MAPBOX_TOKEN: env.VITE_MAPBOX_TOKEN || "",
};

export const CONFIG_READY = Boolean(CONFIG.SUPABASE_URL && CONFIG.SUPABASE_KEY);
export const MAP_READY = Boolean(CONFIG.MAPBOX_TOKEN);