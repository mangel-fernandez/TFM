import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

export function middleware(request: NextRequest) {
  const { searchParams, pathname } = new URL(request.url)

  // Supabase email links land on /?code=... — forward to the auth callback handler
  if (pathname === "/" && searchParams.has("code")) {
    const url = new URL("/auth/callback", request.url)
    url.searchParams.set("code", searchParams.get("code")!)
    return NextResponse.redirect(url)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
}
