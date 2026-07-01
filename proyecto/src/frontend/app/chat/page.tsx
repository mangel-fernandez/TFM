"use client"

import { useState, useRef, useEffect } from "react"
import { api } from "@/lib/api"

interface Message {
  role: "user" | "assistant"
  content: string
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, loading])

  const send = async () => {
    if (!input.trim() || loading) return
    const userMsg: Message = { role: "user", content: input }
    setMessages((prev) => [...prev, userMsg])
    setInput("")
    setLoading(true)

    try {
      const history = messages.map((m) => ({ role: m.role, content: m.content }))
      const data = await api.chatSend(input, history)
      setMessages((prev) => [...prev, { role: "assistant", content: data.reply }])
    } catch (e) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: e instanceof Error ? e.message : "Error al conectar con el asistente" },
      ])
    } finally {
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
        {messages.map((m, i) => (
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
            <div className="card rounded-xl px-4 py-3 text-sm text-on-surface-variant">
              <span className="inline-flex gap-1">
                <span className="h-2 w-2 animate-bounce rounded-full bg-outline [animation-delay:0ms]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-outline [animation-delay:150ms]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-outline [animation-delay:300ms]" />
              </span>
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
