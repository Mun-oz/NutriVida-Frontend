import { test, expect } from '@playwright/test';

test.describe('Navegacion publica NutriVida', () => {
  test('entra desde inicio al formulario de login', async ({ page }) => {
    await page.goto('/#/');
    await expect(page.getByRole('heading', { name: /CLÍNICA NUTRIVIDA/i })).toBeVisible();
    await page.getByRole('link', { name: /Iniciar sesión/i }).click();
    await expect(page).toHaveURL(/#\/login$/);
    await expect(page.locator('#emailLogin')).toBeVisible();
    await expect(page.locator('#passwordLogin')).toBeVisible();
  });

  test('la seccion Nosotros incluye el reproductor HTML5', async ({ page }) => {
    await page.goto('/#/nosotros');
    await expect(page.getByRole('heading', { name: 'Conoce nuestra plataforma' })).toBeVisible();
    await expect(page.locator('video source')).toHaveAttribute('src', '/videos/nutrivida-presentacion.mp4');
  });
});
