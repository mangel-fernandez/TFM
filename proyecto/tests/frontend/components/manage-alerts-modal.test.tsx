/**
 * Tests F-034 — ManageAlertsModal (listar/crear/borrar alertas desde la campana)
 */
import React from "react"
import { describe, expect, it, vi, beforeEach } from "vitest"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"

const apiMocks = {
  listAlerts: vi.fn(),
  createAlert: vi.fn(),
  deleteAlert: vi.fn(),
  searchAssets: vi.fn(),
}

vi.mock("@/lib/api", () => ({
  api: {
    listAlerts: (...args: unknown[]) => apiMocks.listAlerts(...args),
    createAlert: (...args: unknown[]) => apiMocks.createAlert(...args),
    deleteAlert: (...args: unknown[]) => apiMocks.deleteAlert(...args),
    searchAssets: (...args: unknown[]) => apiMocks.searchAssets(...args),
  },
}))

import ManageAlertsModal from "@/components/alerts/ManageAlertsModal"

const SAMPLE_ALERT = {
  id: "a1", symbol: "AAPL", alert_type: "price_above", threshold: 200,
  is_active: true, triggered_at: null, created_at: "2026-07-01T00:00:00Z",
}

describe("ManageAlertsModal", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    apiMocks.listAlerts.mockResolvedValue([SAMPLE_ALERT])
    apiMocks.searchAssets.mockResolvedValue({ query: "", results: [] })
  })

  it("no renderiza nada si open=false", () => {
    render(<ManageAlertsModal open={false} onClose={() => {}} />)
    expect(screen.queryByText(/Gestionar alertas/)).not.toBeInTheDocument()
  })

  it("carga y lista las alertas existentes al abrir", async () => {
    render(<ManageAlertsModal open={true} onClose={() => {}} />)
    await waitFor(() => expect(apiMocks.listAlerts).toHaveBeenCalled())
    expect(await screen.findByText("AAPL")).toBeInTheDocument()
  })

  it("muestra estado vacío cuando no hay alertas", async () => {
    apiMocks.listAlerts.mockResolvedValue([])
    render(<ManageAlertsModal open={true} onClose={() => {}} />)
    expect(await screen.findByText(/No tienes alertas creadas/)).toBeInTheDocument()
  })

  it("busca por nombre/ticker y crea la alerta con el activo seleccionado de la lista", async () => {
    apiMocks.searchAssets.mockResolvedValue({
      query: "tesla",
      results: [{ ticker: "TSLA", name: "Tesla Inc", type: "stock", price: 280, currency: "USD", change_pct: -0.001 }],
    })
    apiMocks.createAlert.mockResolvedValue({ ...SAMPLE_ALERT, id: "a2", symbol: "TSLA" })
    const onChanged = vi.fn()
    render(<ManageAlertsModal open={true} onClose={() => {}} onChanged={onChanged} />)
    await waitFor(() => expect(apiMocks.listAlerts).toHaveBeenCalledTimes(1))

    fireEvent.change(screen.getByPlaceholderText(/busca por nombre o ticker/i), { target: { value: "tesla" } })
    await waitFor(() => expect(apiMocks.searchAssets).toHaveBeenCalledWith("tesla"))

    fireEvent.click(await screen.findByText("Tesla Inc"))
    fireEvent.change(screen.getByPlaceholderText(/umbral/i), { target: { value: "300" } })
    fireEvent.click(screen.getByRole("button", { name: /nueva alerta/i }))

    await waitFor(() => {
      expect(apiMocks.createAlert).toHaveBeenCalledWith({ symbol: "TSLA", alert_type: "price_above", threshold: 300 })
      expect(onChanged).toHaveBeenCalled()
    })
    expect(apiMocks.listAlerts).toHaveBeenCalledTimes(2) // recarga tras crear
  })

  it("el botón de crear queda deshabilitado mientras no se haya seleccionado un activo de la búsqueda", async () => {
    render(<ManageAlertsModal open={true} onClose={() => {}} />)
    await waitFor(() => expect(apiMocks.listAlerts).toHaveBeenCalledTimes(1))

    fireEvent.change(screen.getByPlaceholderText(/busca por nombre o ticker/i), { target: { value: "asdkjasd" } })
    fireEvent.change(screen.getByPlaceholderText(/umbral/i), { target: { value: "10" } })

    expect(screen.getByRole("button", { name: /nueva alerta/i })).toBeDisabled()
    expect(apiMocks.createAlert).not.toHaveBeenCalled()
  })

  it("elimina una alerta y la quita de la lista", async () => {
    apiMocks.deleteAlert.mockResolvedValue(undefined)
    const onChanged = vi.fn()
    render(<ManageAlertsModal open={true} onClose={() => {}} onChanged={onChanged} />)
    await screen.findByText("AAPL")

    fireEvent.click(screen.getByLabelText(/Eliminar alerta AAPL/i))

    await waitFor(() => {
      expect(apiMocks.deleteAlert).toHaveBeenCalledWith("a1")
      expect(onChanged).toHaveBeenCalled()
    })
    expect(screen.queryByText("AAPL")).not.toBeInTheDocument()
  })

  it("deshabilita el botón mientras borra y lo reactiva si falla, mostrando el error", async () => {
    let rejectDelete: (e: Error) => void = () => {}
    apiMocks.deleteAlert.mockReturnValue(
      new Promise((_, reject) => { rejectDelete = reject }),
    )
    render(<ManageAlertsModal open={true} onClose={() => {}} />)
    await screen.findByText("AAPL")

    const deleteBtn = screen.getByLabelText(/Eliminar alerta AAPL/i)
    fireEvent.click(deleteBtn)

    // Mientras la petición está en curso: deshabilitado (feedback visual)
    await waitFor(() => expect(deleteBtn).toBeDisabled())

    rejectDelete(new Error("Error de red"))

    await waitFor(() => {
      expect(screen.getByText("Error de red")).toBeInTheDocument()
      expect(deleteBtn).not.toBeDisabled()
    })
    // La alerta sigue en la lista porque el borrado falló
    expect(screen.getByText("AAPL")).toBeInTheDocument()
  })
})
