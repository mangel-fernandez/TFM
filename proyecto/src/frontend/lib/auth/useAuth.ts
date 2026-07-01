"use client"

import { useContext } from "react"
import { AuthContext, type AuthContextValue } from "./AuthProvider"

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (ctx === null) {
    throw new Error("useAuth must be used within AuthProvider")
  }
  return ctx
}

export default useAuth
