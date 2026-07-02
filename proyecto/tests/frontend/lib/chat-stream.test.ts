/**
 * Tests F-014 R-008 — Cliente SSE del chat agentic (lib/chat-stream.ts)
 *
 * Spec: proyecto/docs/specs/agentic-chat.md — Escenario R-008
 * El stream se mockea con ReadableStream sintético — nunca red real.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const mocks = {
  getSession: vi.fn(),
  signOut: vi.fn(),
}

vi.mock("@/lib/supabase", () => ({
  supabase: {
    auth: {
      getSession: (...args: unknown[]) => mocks.getSession(...args),
      signOut: (...args: unknown[]) => mocks.signOut(...args),
    },
  },
}))

let fetchSpy: ReturnType<typeof vi.spyOn>

function sseResponse(chunks: string[]): Response {
  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    start(controller) {
      for (const c of chunks) controller.enqueue(encoder.encode(c))
      controller.close()
    },
  })
  return new Response(stream, {
    status: 200,
    headers: { "Content-Type": "text/event-stream" },
  })
}

beforeEach(() => {
  mocks.getSession.mockResolvedValue({ data: { session: null } })
  mocks.signOut.mockResolvedValue({})
  fetchSpy = vi.spyOn(globalThis, "fetch")
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe("R-008 — chatStream (parser SSE)", () => {
  it("R-008 entrega deltas incrementalmente, tool y done", async () => {
    const { chatStream } = await import("@/lib/chat-stream")
    fetchSpy.mockResolvedValue(
      sseResponse([
        'event: delta\ndata: {"text":"Hola"}\n\n',
        'event: tool\ndata: {"name":"get_asset_detail","label":"Consultando AAPL…"}\n\n',
        'event: delta\ndata: {"text":" mundo"}\n\n',
        'event: done\ndata: {"is_guest":true}\n\n',
      ]),
    )

    const onDelta = vi.fn()
    const onTool = vi.fn()
    const onDone = vi.fn()
    const onError = vi.fn()
    await chatStream("hola", [], { onDelta, onTool, onDone, onError })

    expect(onDelta.mock.calls.map((c) => c[0])).toEqual(["Hola", " mundo"])
    expect(onTool).toHaveBeenCalledWith("get_asset_detail", "Consultando AAPL…")
    expect(onDone).toHaveBeenCalledWith({ is_guest: true })
    expect(onError).not.toHaveBeenCalled()
  })

  it("R-008 reensambla eventos partidos entre chunks", async () => {
    const { chatStream } = await import("@/lib/chat-stream")
    fetchSpy.mockResolvedValue(
      sseResponse([
        'event: delta\ndata: {"te',
        'xt":"Hola"}\n\nevent: done\ndata: {"is_g',
        'uest":false}\n\n',
      ]),
    )

    const onDelta = vi.fn()
    const onDone = vi.fn()
    await chatStream("hola", [], { onDelta, onDone })

    expect(onDelta).toHaveBeenCalledWith("Hola")
    expect(onDone).toHaveBeenCalledWith({ is_guest: false })
  })

  it("R-008 event error dispara onError con el mensaje", async () => {
    const { chatStream } = await import("@/lib/chat-stream")
    fetchSpy.mockResolvedValue(
      sseResponse(['event: error\ndata: {"message":"El asistente está saturado."}\n\n']),
    )

    const onDelta = vi.fn()
    const onError = vi.fn()
    await chatStream("hola", [], { onDelta, onError })

    expect(onError).toHaveBeenCalledWith("El asistente está saturado.")
    expect(onDelta).not.toHaveBeenCalled()
  })

  it("R-008 adjunta Bearer si hay sesión y llama a /chat/stream", async () => {
    mocks.getSession.mockResolvedValue({
      data: { session: { access_token: "jwt-123" } },
    })
    const { chatStream } = await import("@/lib/chat-stream")
    fetchSpy.mockResolvedValue(sseResponse(['event: done\ndata: {"is_guest":false}\n\n']))

    await chatStream("hola", [], { onDelta: vi.fn() })

    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit]
    expect(String(url)).toContain("/chat/stream")
    expect((init.headers as Record<string, string>)["Authorization"]).toBe("Bearer jwt-123")
  })
})
