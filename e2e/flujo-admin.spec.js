import { test, expect } from '@playwright/test';

const respuestaAdmin = {
  accessToken: 'access-token-de-prueba',
  refreshToken: 'refresh-token-de-prueba',
  email: 'admin@ejemplo.cl',
  roles: ['ROLE_ADMIN'],
};

const respuestaPaciente = {
  accessToken: 'access-token-paciente',
  refreshToken: 'refresh-token-paciente',
  email: 'paciente@ejemplo.cl',
  roles: ['ROLE_PACIENTE'],
};

async function simularLogin(page, datos) {
  await page.route('**/api/v1/auth/login', async (route) => {
    if (route.request().method() !== 'POST') return route.fallback();
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(datos) });
  });
}

test.describe('JWT, roles y cierre de sesion', () => {
  test('sin sesion no se puede ingresar al panel admin', async ({ page }) => {
    await page.goto('/#/admin/home');
    await expect(page).toHaveURL(/#\/login$/);
    await expect(page.locator('#emailLogin')).toBeVisible();
  });

  test('admin inicia sesion con API, recupera sesion y la cierra', async ({ page }) => {
    await simularLogin(page, respuestaAdmin);
    await page.route('**/api/v1/auth/refresh', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(respuestaAdmin) });
    });

    await page.goto('/#/login');
    await page.locator('#emailLogin').fill('admin@ejemplo.cl');
    await page.locator('#passwordLogin').fill('clave-simulada');
    await page.getByRole('button', { name: 'Ingresar' }).click();

    await expect(page).toHaveURL(/#\/admin\/home$/);
    await expect(page.locator('.sidebar-nav li').filter({ hasText: 'Dashboard' }).first()).toBeVisible();
    await expect.poll(() => page.evaluate(() => sessionStorage.getItem('nutrivida_refresh_token')))
      .toBe('refresh-token-de-prueba');

    await page.reload();
    await expect(page.locator('.sidebar-nav li').filter({ hasText: 'Dashboard' }).first()).toBeVisible();
    await page.locator('.sidebar-nav li').filter({ hasText: 'Cerrar Sesión' }).click();

    await expect(page).toHaveURL(/#\/login$/);
    await expect.poll(() => page.evaluate(() => sessionStorage.getItem('nutrivida_refresh_token'))).toBeNull();
  });

  test('paciente autenticado no puede entrar en rutas ADMIN', async ({ page }) => {
    await simularLogin(page, respuestaPaciente);
    await page.goto('/#/login');
    await page.locator('#emailLogin').fill('paciente@ejemplo.cl');
    await page.locator('#passwordLogin').fill('clave-simulada');
    await page.getByRole('button', { name: 'Ingresar' }).click();

    await expect(page).toHaveURL(/#\/$/);
    await page.goto('/#/admin/home');
    await expect(page).toHaveURL(/#\/$/);
  });
});
