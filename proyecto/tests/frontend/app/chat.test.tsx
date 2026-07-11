/**
 * Tests F-014 R-008 — Chat con render incremental
 *
 * Spec: proyecto/docs/specs/agentic-chat.md — Escenario R-008
 * `@/lib/chat-stream` se mockea: los callbacks se invocan de forma controlada.
 *
 * Nota F-032 (2026-07-09): la página /chat fue eliminada (commit e5fbae4) y el
 * asistente vive ahora en el widget global FloatingAssistant — los escenarios
 * R-008 se portan al widget: mismo contrato (chatStream + fallback chatSend),
 * con el paso previo de abrir el FAB.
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

// F-037 añadió useAuth a FloatingAssistant y puso el chat detrás de login
// (muro "Asistente Premium" para invitados). Estos tests ejercitan la
// mecánica de streaming, no el acceso: sesión autenticada estable.
vi.mock("@/lib/auth", () => ({
  useAuth: () => ({
    user: { id: "u-test", email: "test@test.local" },
    session: { access_token: "tok-test" },
    loading: false,
  }),
}))

import FloatingAssistant from "@/components/chat/FloatingAssistant"

beforeEach(() => {
  vi.clearAllMocks()
})

afterEach(() => {
  cleanup()
})

function openAssistant() {
  fireEvent.click(screen.getByLabelText(/alternar asistente inteligente/i))
}

async function sendMessage(text: string) {
  const input = screen.getByPlaceholderText(/pregunta algo/i)
  fireEvent.change(input, { target: { value: text } })
  fireEvent.keyDown(input, { key: "Enter" })
}

describe("R-008 — asistente de chat (FloatingAssistant)", () => {
  it("R-008 renderiza el texto incrementalmente según llegan deltas", async () => {
    let cbs: Callbacks | undefined
    let finish: () => void = () => {}
    mocks.chatStream.mockImplementation((_m, _h, cb) => {
      cbs = cb
      return new Promise<void>((resolve) => {
        finish = resolve
      })
    })

    render(<FloatingAssistant />)
    openAssistant()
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

    render(<FloatingAssistant />)
    openAssistant()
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

    render(<FloatingAssistant />)
    openAssistant()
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

    render(<FloatingAssistant />)
    openAssistant()
    await sendMessage("hola")

    await waitFor(() =>
      expect(screen.getByText(/respuesta sin streaming/)).toBeInTheDocument(),
    )
    expect(mocks.chatSend).toHaveBeenCalled()
  })
})
