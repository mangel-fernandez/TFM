import { test, expect } from '@playwright/test';

test.describe('F-025 Smoke E2E', () => {
    test('Navegación crítica (Login -> Guest -> Portfolio) sin fallos estructurales', async ({ page }) => {
        // 1. Landing Page Root
        await page.goto('/');
        await expect(page.locator('body')).toBeVisible();

        // 2. Ruta de autenticación: Verifica si useSearchParams está protegido por Suspense
        // Precedentes de error 2026-07-02 obligan a esta aserción
        await page.goto('/login');
        const emailInput = page.locator('input[type="email"]');
        await expect(emailInput).toBeVisible();

        // 3. Guest Mode Dashboard / Home
        await page.goto('/?guest=true');
        await expect(page.locator('main')).toBeVisible();

        // 4. Portfolio Workspace
        // Precedente 2026-07-06: useSearchParams sin suspense en /portfolio
        await page.goto('/portfolio');
        await expect(page.locator('body')).toBeVisible();

        // Verificamos que la UI general monta un elemento con layout "flex" o similar, asegurando render
        // Comprueba que no hay un div simple id="__next_error__" o algo similar que indica colapso
        const errorBoundary = page.locator('text="Internal Server Error"');
        await expect(errorBoundary).toHaveCount(0);
    });
});
