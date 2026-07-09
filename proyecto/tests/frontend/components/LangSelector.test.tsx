import { render, screen, fireEvent, waitFor } from "@testing-library/react"
import { vi, describe, it, expect, beforeEach } from "vitest"
import LangSelector from "@/components/topbar/LangSelector"
import { api } from "@/lib/api"
import * as localeLib from "@/lib/locale"

// Mock the API
vi.mock("@/lib/api", () => ({
    api: {
        userMe: vi.fn(),
        updatePreferences: vi.fn(),
    },
}))

// Mock the server action / locale setter
vi.mock("@/lib/locale", () => ({
    setUserLocale: vi.fn(),
}))

// F-023: LangSelector usa useRouter().refresh() tras cambiar el locale.
vi.mock("next/navigation", () => ({
    useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
}))

describe("LangSelector components (R-018.1 / R-018.2)", () => {
    beforeEach(() => {
        vi.clearAllMocks()
        vi.mocked(api.userMe).mockResolvedValue({
            id: "u1",
            email: "test@test.com",
            created_at: "",
            preferences: { language: "es" }
        })
    })

    it("should display the current language and handle changing it", async () => {
        render(<LangSelector isAuthenticated={true} />)

        // F-023: el idioma actual llega vía useLocale() (cookie next-intl),
        // ya no se carga con api.userMe() al montar.

        // Open dropdown
        const button = screen.getByRole("button", { name: /seleccionar idioma/i })
        fireEvent.click(button)

        // Select English
        const enButton = screen.getByText("English")
        expect(enButton).toBeInTheDocument()
        fireEvent.click(enButton)

        // Expect cookie + preference persistence
        await waitFor(() => {
            expect(localeLib.setUserLocale).toHaveBeenCalledWith("en")
            expect(api.updatePreferences).toHaveBeenCalledWith({ language: "en" })
        })
    })
})
