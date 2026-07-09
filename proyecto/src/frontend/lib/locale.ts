"use server"

import { cookies } from "next/headers"

const COOKIE_NAME = "NEXT_LOCALE"

export async function getUserLocale() {
    const cookieStore = await cookies()
    return cookieStore.get(COOKIE_NAME)?.value || "es"
}

export async function setUserLocale(locale: string) {
    const cookieStore = await cookies()
    // Sin maxAge la cookie es de sesión y la preferencia de idioma se pierde
    // al cerrar el navegador — persistimos 1 año.
    cookieStore.set(COOKIE_NAME, locale, { maxAge: 60 * 60 * 24 * 365, path: "/" })
}
