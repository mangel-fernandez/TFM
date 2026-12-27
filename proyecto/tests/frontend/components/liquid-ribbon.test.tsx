/**
 * LiquidRibbon: fondo animado del hero de la Landing, una cinta brillante
 * dibujada con WebGL. Sustituye al vídeo HLS de Mux, que devuelve 403 desde
 * 2026-12, y a las curvas en canvas 2D que lo reemplazaron unas horas.
 *
 * Contrato que fijan estos tests:
 *  - es decorativo: un <canvas> oculto a tecnologías de asistencia;
 *  - con `prefers-reduced-motion: reduce` pinta un único fotograma y no anima;
 *  - sin esa preferencia anima con requestAnimationFrame y lo cancela al
 *    desmontar (no deja bucles vivos al navegar);
 *  - sin WebGL (jsdom, GPU bloqueada) no rompe: marca el respaldo estático;
 *  - si el shader no compila, también cae al respaldo en vez de lanzar.
 */
import { render } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import LiquidRibbon from "@/components/LiquidRibbon"

function mockMatchMedia(reduce: boolean) {
    Object.defineProperty(window, "matchMedia", {
        configurable: true,
        writable: true,
        value: vi.fn().mockImplementation((query: string) => ({
            matches: reduce && query.includes("prefers-reduced-motion"),
            media: query,
            onchange: null,
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
            addListener: vi.fn(),
            removeListener: vi.fn(),
            dispatchEvent: vi.fn(),
        })),
    })
}

// WebGL falso: cualquier método devuelve un objeto truthy (shaders que
// compilan, programas que enlazan); `overrides` permite forzar fallos.
function fakeGl(overrides: Record<string, unknown> = {}) {
    const calls: string[] = []
    const gl = new Proxy(overrides, {
        get(target, prop: string) {
            if (prop in target) return target[prop]
            return (..._args: unknown[]) => {
                calls.push(prop)
                return {}
            }
        },
    })
    return { gl, calls }
}

describe("LiquidRibbon", () => {
    let rafSpy: ReturnType<typeof vi.spyOn>
    let cancelSpy: ReturnType<typeof vi.spyOn>
    let getContextSpy: ReturnType<typeof vi.spyOn>
    let drawCalls: string[]

    beforeEach(() => {
        rafSpy = vi.spyOn(window, "requestAnimationFrame").mockImplementation(() => 42)
        cancelSpy = vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {})
        const { gl, calls } = fakeGl()
        drawCalls = calls
        getContextSpy = vi
            .spyOn(HTMLCanvasElement.prototype, "getContext")
            .mockImplementation((() => gl) as never)
    })

    afterEach(() => {
        vi.restoreAllMocks()
    })

    it("R-001: renderiza un canvas decorativo, oculto a lectores de pantalla", () => {
        mockMatchMedia(false)
        const { container } = render(<LiquidRibbon className="absolute inset-0" />)
        const canvas = container.querySelector("canvas")
        expect(canvas).not.toBeNull()
        expect(canvas).toHaveAttribute("aria-hidden", "true")
        expect(canvas).toHaveClass("absolute", "inset-0")
    })

    it("R-002: con prefers-reduced-motion pinta un fotograma y no anima", () => {
        mockMatchMedia(true)
        render(<LiquidRibbon />)
        expect(getContextSpy).toHaveBeenCalledWith("webgl", expect.anything())
        expect(drawCalls).toContain("drawArrays")
        expect(rafSpy).not.toHaveBeenCalled()
    })

    it("R-003: sin reduced-motion anima con requestAnimationFrame y lo cancela al desmontar", () => {
        mockMatchMedia(false)
        const { unmount } = render(<LiquidRibbon />)
        expect(rafSpy).toHaveBeenCalled()
        unmount()
        expect(cancelSpy).toHaveBeenCalledWith(42)
    })

    it("R-004: sin WebGL no lanza, no anima y marca el respaldo estático", () => {
        mockMatchMedia(false)
        getContextSpy.mockImplementation((() => null) as never)
        const { container } = render(<LiquidRibbon />)
        expect(rafSpy).not.toHaveBeenCalled()
        expect(container.querySelector("canvas")).toHaveAttribute("data-fallback", "true")
    })

    it("R-005: si el shader no compila cae al respaldo en vez de lanzar", () => {
        mockMatchMedia(false)
        const { gl } = fakeGl({ getShaderParameter: () => false, getShaderInfoLog: () => "boom" })
        getContextSpy.mockImplementation((() => gl) as never)
        vi.spyOn(console, "error").mockImplementation(() => {})
        let container!: HTMLElement
        expect(() => ({ container } = render(<LiquidRibbon />))).not.toThrow()
        expect(rafSpy).not.toHaveBeenCalled()
        expect(container.querySelector("canvas")).toHaveAttribute("data-fallback", "true")
    })
})
