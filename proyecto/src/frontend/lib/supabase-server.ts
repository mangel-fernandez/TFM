import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!url) {
  throw new Error("NEXT_PUBLIC_SUPABASE_URL is required")
}
if (!anonKey) {
  throw new Error("NEXT_PUBLIC_SUPABASE_ANON_KEY is required")
}

/**
 * Cliente de Supabase para Route Handlers (server-side). Distinto del
 * cliente de navegador en `lib/supabase.ts` — este persiste la sesión en
 * cookies de la respuesta HTTP, necesario para que verifyOtp() dentro de un
 * Route Handler deje la sesión ya disponible al navegar al cliente.
 */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies()

  return createServerClient(url!, anonKey!, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
      },
    },
  })
}
