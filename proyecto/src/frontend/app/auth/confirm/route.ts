import { type EmailOtpType } from "@supabase/supabase-js"
import { type NextRequest, NextResponse } from "next/server"
import { createSupabaseServerClient } from "@/lib/supabase-server"

/**
 * Ruta de confirmación server-side para el flujo PKCE de recuperación de
 * contraseña (email template usa `{{ .TokenHash }}`, no `{{ .ConfirmationURL }}`).
 * Distinta de /auth/callback (que solo maneja el `?code=` de signup/magic
 * link) — no se toca esa ruta para no afectar esos flujos, que ya funcionan.
 *
 * verifyOtp() en el servidor deja la sesión en una cookie de la respuesta,
 * a diferencia del flujo implícito anterior (token en el fragmento `#...`),
 * que se perdía entre el establecimiento de la sesión en el navegador y el
 * envío del formulario (bug reportado 2026-07-13, confirmado en logs de
 * Supabase Auth: la sesión creada por /verify ya no existía al llegar el
 * PUT /user con la nueva contraseña).
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const token_hash = searchParams.get("token_hash")
  const type = searchParams.get("type") as EmailOtpType | null
  const next = searchParams.get("next") || "/reset-password"

  const redirectTo = request.nextUrl.clone()
  redirectTo.pathname = next
  redirectTo.search = ""

  if (token_hash && type) {
    const supabase = await createSupabaseServerClient()
    await supabase.auth.verifyOtp({ type, token_hash })
    // Si falla, no se establece sesión — /reset-password ya muestra su
    // propio estado "invalid" cuando no encuentra sesión tras 3s, sin
    // necesitar una página de error dedicada.
  }

  return NextResponse.redirect(redirectTo)
}
