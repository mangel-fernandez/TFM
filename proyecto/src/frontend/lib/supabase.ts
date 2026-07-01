import { createBrowserClient } from "@supabase/ssr"
import type { SupabaseClient } from "@supabase/supabase-js"

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!url) {
  throw new Error("NEXT_PUBLIC_SUPABASE_URL is required")
}
if (!anonKey) {
  throw new Error("NEXT_PUBLIC_SUPABASE_ANON_KEY is required")
}

export const supabase: SupabaseClient = createBrowserClient(url, anonKey)

// Spec R-001.3: el cliente browser no debe exponer `auth.admin` (anon key only).
// El SDK lo expone por herencia de GoTrueClient; lo retiramos explícitamente.
delete (supabase.auth as unknown as { admin?: unknown }).admin

export default supabase
