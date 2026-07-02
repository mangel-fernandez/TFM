/**
 * Tests F-014 R-008 — Página de chat con render incremental
 *
 * Spec: proyecto/docs/specs/agentic-chat.md — Escenario R-008
 * `@/lib/chat-stream` se mockea: los callbacks se invocan de forma controlada.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react"

type Callbacks = {
  onDelta: (t: string) => void
  onTool?: (name: string, label: string) => void
  onDone?: (meta: { is_guest: boolean }) => void
  onError?: (message: string) => void
}

const mocks = {
  chatStream: vi.fn<(m: string, h: unknown[], cb: Callbacks) => Promise<void>>(),
  chatSend: vi.fn(),
}

vi.mock("@/lib/chat-stream", () => ({
  chatStream: (...args: Parameters<typeof mocks.chatStream>) => mocks.chatStream(...args),
}))

vi.mock("@/lib/api", () => ({
  api: {
    chatSend: (...args: unknown[]) => mocks.chatSend(...args),
  },
}))

import ChatPage from "@/app/chat/page"

beforeEach(() => {
  vi.clearAllMocks()
})

afterEach(() => {
  cleanup()
})

async function sendMessage(text: string) {
  fireEvent.change(screen.getByPlaceholderText(/escribe tu pregunta/i), {
    target: { value: text },
  })
  fireEvent.click(screen.getByRole("button", { name: /enviar/i }))
}

describe("R-008 — página de chat", () => {
  it("R-008 renderiza el texto incrementalmente según llegan deltas", async () => {
    let cbs: Callbacks | undefined
    let finish: () => void = () => {}
    mocks.chatStream.mockImplementation((_m, _h, cb) => {
      cbs = cb
      return new Promise<void>((resolve) => {
        finish = resolve
      })
    })

    render(<ChatPage />)
    await sendMessage("precio de AAPL")

    await waitFor(() => expect(mocks.chatStream).toHaveBeenCalled())
    cbs!.onDelta("AAPL cotiza")
    await waitFor(() => expect(screen.getByText(/AAPL cotiza/)).toBeInTheDocument())

    cbs!.onDelta(" a 123 USD")
    await waitFor(() =>
      expect(screen.getByText(/AAPL cotiza a 123 USD/)).toBeInTheDocument(),
    )

    cbs!.onDone?.({ is_guest: true })
    finish()
  })

  it("R-008 muestra indicador con label mientras ejecuta una tool", async () => {
    let cbs: Callbacks | undefined
    mocks.chatStream.mockImplementation((_m, _h, cb) => {
      cbs = cb
      return new Promise<void>(() => {})
    })

    render(<ChatPage />)
    await sendMessage("precio de AAPL")

    await waitFor(() => expect(mocks.chatStream).toHaveBeenCalled())
    cbs!.onTool?.("get_asset_detail", "Consultando AAPL…")

    await waitFor(() =>
      expect(screen.getByText(/Consultando AAPL…/)).toBeInTheDocument(),
    )
  })

  it("R-008 muestra el error del stream conservando el historial local", async () => {
    mocks.chatStream.mockImplementation(async (_m, _h, cb) => {
      cb.onError?.("El asistente está saturado.")
    })

    render(<ChatPage />)
    await sendMessage("hola")

    await waitFor(() =>
      expect(screen.getByText(/El asistente está saturado\./)).toBeInTheDocument(),
    )
    // El mensaje del usuario sigue en pantalla
    expect(screen.getByText("hola")).toBeInTheDocument()
  })

  it("R-008 hace fallback a chatSend si el stream falla por completo", async () => {
    mocks.chatStream.mockRejectedValue(new TypeError("network"))
    mocks.chatSend.mockResolvedValue({ reply: "respuesta sin streaming", is_guest: true })

    render(<ChatPage />)
    await sendMessage("hola")

    await waitFor(() =>
      expect(screen.getByText(/respuesta sin streaming/)).toBeInTheDocument(),
    )
    expect(mocks.chatSend).toHaveBeenCalled()
  })
})
