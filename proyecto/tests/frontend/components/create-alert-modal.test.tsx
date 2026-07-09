/**
 * Tests F-034 — CreateAlertModal (crear alerta de precio desde la ficha de activo)
 */
import React from "react"
import { describe, expect, it, vi, beforeEach } from "vitest"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"

const apiMocks = {
  createAlert: vi.fn(),
}

vi.mock("@/lib/api", () => ({
  api: {
    createAlert: (...args: unknown[]) => apiMocks.createAlert(...args),
  },
}))

import CreateAlertModal from "@/components/alerts/CreateAlertModal"

describe("CreateAlertModal", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("no renderiza nada si open=false", () => {
    render(<CreateAlertModal open={false} symbol="AAPL" onClose={() => {}} />)
    expect(screen.queryByText(/Crear alerta/)).not.toBeInTheDocument()
  })

  it("muestra el símbolo y el precio actual en el título/cuerpo", () => {
    render(<CreateAlertModal open={true} symbol="AAPL" currentPrice={195.5} onClose={() => {}} />)
    expect(screen.getByText(/Crear alerta — AAPL/)).toBeInTheDocument()
    expect(screen.getByText(/195.5/)).toBeInTheDocument()
  })

  it("crea la alerta con el tipo y umbral introducidos y cierra el modal", async () => {
    apiMocks.createAlert.mockResolvedValue({ id: "1", symbol: "AAPL", alert_type: "price_above", threshold: 200, is_active: true, triggered_at: null, created_at: "" })
    const onClose = vi.fn()
    const onCreated = vi.fn()

    render(<CreateAlertModal open={true} symbol="AAPL" onClose={onClose} onCreated={onCreated} />)

    fireEvent.click(screen.getByLabelText(/Baja por debajo de/i))
    fireEvent.change(screen.getByPlaceholderText(/precio umbral/i), { target: { value: "150" } })
    fireEvent.click(screen.getByRole("button", { name: /crear alerta/i }))

    await waitFor(() => {
      expect(apiMocks.createAlert).toHaveBeenCalledWith({ symbol: "AAPL", alert_type: "price_below", threshold: 150 })
      expect(onCreated).toHaveBeenCalled()
      expect(onClose).toHaveBeenCalled()
    })
  })

  it("muestra el error del backend (ej. límite alcanzado) sin cerrar el modal", async () => {
    apiMocks.createAlert.mockRejectedValue(new Error("Máximo de 10 alertas alcanzado"))
    const onClose = vi.fn()

    render(<CreateAlertModal open={true} symbol="AAPL" onClose={onClose} />)
    fireEvent.change(screen.getByPlaceholderText(/precio umbral/i), { target: { value: "200" } })
    fireEvent.click(screen.getByRole("button", { name: /crear alerta/i }))

    await waitFor(() => {
      expect(screen.getByText(/Máximo de 10 alertas alcanzado/)).toBeInTheDocument()
    })
    expect(onClose).not.toHaveBeenCalled()
  })
})
