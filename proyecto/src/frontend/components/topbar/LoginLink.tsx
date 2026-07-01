"use client"

import React from "react"
import Link from "next/link"

export default function LoginLink() {
  return (
    <Link href="/login" className="btn-secondary text-sm py-1.5">
      Iniciar sesión
    </Link>
  )
}
