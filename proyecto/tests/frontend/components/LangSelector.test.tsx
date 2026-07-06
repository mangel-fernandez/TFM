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

        // Initially loads preferences
        await waitFor(() => {
            expect(api.userMe).toHaveBeenCalled()
        })

        // Open dropdown
        const button = screen.getByRole("button", { name: /seleccionar idioma/i })
        fireEvent.click(button)

        // Select English
        const enButton = screen.getByText("English")
        expect(enButton).toBeInTheDocument()
        fireEvent.click(enButton)

        // Expect API call
        await waitFor(() => {
            expect(api.updatePreferences).toHaveBeenCalledWith({ language: "en" })
            expect(localeLib.setUserLocale).toHaveBeenCalledWith("en")
        })
    })
})
