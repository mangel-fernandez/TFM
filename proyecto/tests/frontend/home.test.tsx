import { describe, it, expect } from "vitest"
import { render, screen } from "@testing-library/react"
import Page from "@/app/page"

describe("Home page", () => {
  it("renders the title", () => {
    render(<Page />)
    expect(screen.getByText("AI Portfolio Analyzer")).toBeDefined()
  })
})
