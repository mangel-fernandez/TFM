/**
 * Cliente SSE del chat agentic (F-014 R-008).
 *
 * Consume POST /chat/stream con el mismo interceptor JWT que lib/api.ts
 * (Bearer si hay sesión, signOut en 401) y entrega los eventos del stream
 * vía callbacks. Parser SSE propio, sin dependencias nuevas.
 */
import { supabase } from "./supabase"
import { API_BASE } from "./api"

export interface ChatStreamCallbacks {
  onDelta: (text: string) => void
  onTool?: (name: string, label: string) => void
  onDone?: (meta: { is_guest: boolean }) => void
  onError?: (message: string) => void
}

interface SseEvent {
  type: string
  data: Record<string, unknown>
}

export async function chatStream(
  message: string,
  history: { role: string; content: string }[],
  callbacks: ChatStreamCallbacks,
): Promise<void> {
  const { data: { session } } = await supabase.auth.getSession()
  const headers: Record<string, string> = { "Content-Type": "application/json" }
  if (session?.access_token) {
    headers["Authorization"] = `Bearer ${session.access_token}`
  }

  const res = await fetch(`${API_BASE}/chat/stream`, {
    method: "POST",
    headers,
    body: JSON.stringify({ message, history }),
  })

  if (res.status === 401) {
    await supabase.auth.signOut()
    throw new Error("Unauthorized")
  }
  if (!res.ok || !res.body) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error((err as { detail?: string }).detail || `API error: ${res.status}`)
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ""

  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })

    let separator: number
    while ((separator = buffer.indexOf("\n\n")) >= 0) {
      const raw = buffer.slice(0, separator)
      buffer = buffer.slice(separator + 2)
      const event = parseSseEvent(raw)
      if (event) dispatch(event, callbacks)
    }
  }
}

function parseSseEvent(raw: string): SseEvent | null {
  let type = "message"
  const dataLines: string[] = []
  for (const line of raw.split("\n")) {
    if (line.startsWith("event:")) type = line.slice(6).trim()
    else if (line.startsWith("data:")) dataLines.push(line.slice(5).trim())
  }
  if (dataLines.length === 0) return null
  try {
    return { type, data: JSON.parse(dataLines.join("\n")) }
  } catch {
    return null
  }
}

function dispatch(event: SseEvent, cb: ChatStreamCallbacks) {
  switch (event.type) {
    case "delta":
      cb.onDelta(String(event.data.text ?? ""))
      break
    case "tool":
      cb.onTool?.(String(event.data.name ?? ""), String(event.data.label ?? ""))
      break
    case "done":
      cb.onDone?.({ is_guest: Boolean(event.data.is_guest) })
      break
    case "error":
      cb.onError?.(String(event.data.message ?? "Error del asistente"))
      break
  }
}
