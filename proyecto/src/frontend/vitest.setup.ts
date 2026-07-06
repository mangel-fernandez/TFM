import "@testing-library/jest-dom"

// jsdom no implementa URL.createObjectURL / revokeObjectURL, pero tests R-008.4
// (F-012) los espían para verificar el flujo de descarga blob. Añadimos stubs
// no-op para que `vi.spyOn(URL, "createObjectURL")` encuentre la propiedad.
if (typeof URL.createObjectURL !== "function") {
  URL.createObjectURL = () => ""
}
if (typeof URL.revokeObjectURL !== "function") {
  URL.revokeObjectURL = () => undefined
}

// jsdom no implementa scrollIntoView (usado por la página de chat para
// auto-scroll). Stub no-op para F-014 R-008.
if (typeof Element !== "undefined" && !Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = () => undefined
}

// jsdom no implementa ResizeObserver (requerido por recharts
// ResponsiveContainer en PerformanceChart). Stub no-op.
if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}
