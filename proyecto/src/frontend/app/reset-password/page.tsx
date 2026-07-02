"use client"

import React from "react"
import ResetPasswordForm from "@/components/auth/ResetPasswordForm"

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-gutter relative overflow-hidden">
      {/* Ambient concentric circles */}
      <div className="fixed inset-0 pointer-events-none flex items-center justify-center opacity-[0.03]">
        <div className="w-[80vw] h-[80vw] rounded-full border border-ink-primary border-dashed" />
        <div className="absolute w-[60vw] h-[60vw] rounded-full border border-ink-primary border-dashed" />
        <div className="absolute w-[40vw] h-[40vw] rounded-full border border-ink-primary border-dashed" />
      </div>
      <ResetPasswordForm />
    </div>
  )
}
