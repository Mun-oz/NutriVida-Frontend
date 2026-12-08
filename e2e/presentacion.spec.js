import { test, expect } from '@playwright/test';

// Pruebas de navegador con API REST simulada. NO crean citas reales en MySQL.
const servicios = [{
  id: 1,
  codigo: 'NV001',
  nombre: 'Consulta nutricional',
  precio: 25000,
  duracion: '60 min',
  imagen: 'consulta_nutri.jpg',
}];

function siguienteDiaHabil() {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + 14);
  while ([0, 6].includes(fecha.getDay())) fecha.setDate(fecha.getDate() + 1);
  const dos = (n) => String(n).padStart(2, '0');
  return `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`;
}

test('explora catalogo, agenda mediante API y llega a confirmacion', async ({ page }) => {
  await page.route('**/api/v1/servicios', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(servicios) });
  });
  let citaRecibida = null;
  await page.route('**/api/v1/citas', async (route) => {
    if (route.request().method() !== 'POST') return route.fallback();
    citaRecibida = route.request().postDataJSON();
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ id: 51 }) });
  });

  await page.goto('/#/');
  await page.getByRole('link', { name: 'Productos', exact: true }).click();
  await expect(page.getByText('Consulta nutricional')).toBeVisible();
  await page.getByRole('link', { name: /Agendar Servicio/i }).first().click();
  await expect(page).toHaveURL(/#\/agendar$/);
  await expect(page.locator('#agendarServicio')).toHaveValue('1');

  await page.locator('#agendarNombre').fill('Paciente de prueba');
  await page.locator('#agendarRut').fill('12345678-5');
  await page.locator('#agendarEmail').fill('paciente@ejemplo.cl');
  await page.locator('#agendarFecha').fill(siguienteDiaHabil());
  await page.locator('#agendarHora').fill('10:00');
  await page.getByRole('button', { name: /Confirmar Reserva/i }).click();

  await expect(page).toHaveURL(/#\/gracias$/);
  await expect(page.getByRole('heading', { name: /Solicitud de cita registrada/i })).toBeVisible();
  expect(citaRecibida).toMatchObject({
    servicioId: 1,
    nombrePaciente: 'Paciente de prueba',
    runPaciente: '12345678-5',
    emailPaciente: 'paciente@ejemplo.cl',
    hora: '10:00',
  });
});
