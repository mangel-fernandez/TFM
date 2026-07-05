"use client"

import { useState, useRef, useEffect } from "react"
import { api } from "@/lib/api"
import { chatStream } from "@/lib/chat-stream"

interface Message {
  role: "user" | "assistant"
  content: string
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [toolLabel, setToolLabel] = useState<string | null>(null)
  const [toolHistory, setToolHistory] = useState<string[]>([])
  const [elapsed, setElapsed] = useState(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, loading, toolLabel])

  // Añade texto al último mensaje del asistente (render incremental R-008)
  const appendToAssistant = (text: string) => {
    setMessages((prev) => {
      const next = [...prev]
      const last = next[next.length - 1]
      if (last && last.role === "assistant") {
        next[next.length - 1] = { ...last, content: last.content + text }
      }
      return next
    })
  }

  const send = async () => {
    if (!input.trim() || loading) return
    const userMsg: Message = { role: "user", content: input }
    const history = messages.map((m) => ({ role: m.role, content: m.content }))
    setMessages((prev) => [...prev, userMsg, { role: "assistant", content: "" }])
    setInput("")
    setLoading(true)
    setToolLabel(null)
    setToolHistory([])
    setElapsed(0)
    const t0 = Date.now()
    timerRef.current = setInterval(() => setElapsed(Math.floor((Date.now() - t0) / 1000)), 1000)

    try {
      await chatStream(userMsg.content, history, {
        onDelta: (text) => {
          setToolLabel(null)
          appendToAssistant(text)
        },
        onTool: (_name, label) => {
          setToolLabel((prev) => {
            if (prev) setToolHistory((h) => [...h, prev])
            return label
          })
        },
        onError: (message) => {
          setToolLabel(null)
          appendToAssistant(message)
        },
        onDone: () => setToolLabel(null),
      })
    } catch {
      // Fallback no-streaming si el stream falla por completo (R-008)
      try {
        const data = await api.chatSend(userMsg.content, history)
        setMessages((prev) => {
          const next = [...prev]
          next[next.length - 1] = { role: "assistant", content: data.reply }
          return next
        })
      } catch (e) {
        setMessages((prev) => {
          const next = [...prev]
          next[next.length - 1] = {
            role: "assistant",
            content: e instanceof Error ? e.message : "Error al conectar con el asistente",
          }
          return next
        })
      }
    } finally {
      if (timerRef.current) clearInterval(timerRef.current)
      setToolLabel(null)
      setToolHistory([])
      setElapsed(0)
      setLoading(false)
    }
  }

  return (
    <div className="flex h-[calc(100vh-7rem)] flex-col animate-fade-in">
      <header className="mb-6">
        <h1 className="font-headline-md text-headline-md text-ink-primary">Asistente IA</h1>
        <p className="mt-1 font-body-md text-body-md text-on-surface-variant">Pregunta sobre activos, carteras y noticias</p>
      </header>

      <div className="flex-1 space-y-4 overflow-y-auto pr-2">
        {messages.length === 0 && (
          <div className="card p-5">
            <p className="font-body-md text-body-md font-medium text-on-surface">¿Qué deseas consultar?</p>
            <ul className="mt-3 space-y-2">
              {[
                "¿Cuál es el precio de AAPL?",
                "Analiza mi cartera: 50% AAPL, 30% MSFT, 20% GOOGL",
                "Últimas noticias sobre inteligencia artificial",
                "¿Cómo está el mercado hoy?",
              ].map((suggestion) => (
                <li key={suggestion}>
                  <button
                    onClick={() => {
                      setInput(suggestion)
                    }}
                    className="text-left font-body-md text-body-md text-on-surface-variant transition-colors hover:text-accent-terra"
                  >
                    &ldquo;{suggestion}&rdquo;
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {messages
          .filter((m) => m.content !== "")
          .map((m, i) => (
            <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[80%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  m.role === "user"
                    ? "bg-accent-terra text-white"
                    : "card text-on-surface"
                }`}
              >
                {m.content}
              </div>
            </div>
          ))}
        {loading && (
          <div className="flex justify-start">
            <div className="card rounded-xl px-4 py-3 text-sm text-on-surface-variant space-y-1.5">
              {toolHistory.length > 0 && (
                <div className="space-y-1 text-xs text-on-surface-variant/60">
                  {toolHistory.map((step, i) => (
                    <span key={i} className="flex items-center gap-1.5">
                      <span className="text-green-500">&#10003;</span> {step}
                    </span>
                  ))}
                </div>
              )}
              {toolLabel ? (
                <span className="inline-flex items-center gap-2">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-accent-terra" />
                  {toolLabel}
                </span>
              ) : (
                <span className="inline-flex items-center gap-2">
                  <span className="inline-flex gap-1">
                    <span className="h-2 w-2 animate-bounce rounded-full bg-outline [animation-delay:0ms]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-outline [animation-delay:150ms]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-outline [animation-delay:300ms]" />
                  </span>
                  <span className="animate-pulse">Pensando…</span>
                </span>
              )}
              {elapsed >= 5 && (
                <p className="text-[11px] text-on-surface-variant/40">{elapsed}s</p>
              )}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="mt-4 flex gap-3 border-t border-divider pt-4">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder="Escribe tu pregunta..."
          className="input"
        />
        <button onClick={send} disabled={loading || !input.trim()} className="btn-primary">
          Enviar
        </button>
      </div>
    </div>
  )
}
