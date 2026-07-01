"use client"

import React from "react"
import { useAuth } from "@/lib/auth/useAuth"
import LoginLink from "./LoginLink"
import UserMenu from "./UserMenu"

/**
 * Condicional Guest / User según estado de sesión.
 */
export default function AuthAction() {
  const { user } = useAuth()
  if (!user) {
    return <LoginLink />
  }
  return <UserMenu email={user.email ?? null} />
}
