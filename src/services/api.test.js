import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest, iniciarSesion, registrarPaciente } from './api';

const respuesta = (cuerpo, status = 200, ok = true) => ({
  ok,
  status,
  text: vi.fn().mockResolvedValue(cuerpo === null ? '' :
    typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo)),
});

describe('apiRequest: intercambio HTTP realista sin llamar al servidor', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('lee una respuesta JSON y envía cabeceras JSON', async () => {
    fetch.mockResolvedValueOnce(respuesta({ id: 1, nombre: 'Consulta' }));
    await expect(apiRequest('/api/v1/servicios')).resolves.toEqual({ id: 1, nombre: 'Consulta' });
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/v1/servicios'),
      expect.objectContaining({ headers: { 'Content-Type': 'application/json' } })
    );
  });

  it('agrega el JWT en Authorization y conserva las opciones HTTP', async () => {
    fetch.mockResolvedValueOnce(respuesta({ id: 2 }, 201));
    await apiRequest('/api/v1/citas', {
      method: 'POST', token: 'jwt-prueba',
      body: '{"servicioId":1}', headers: { 'X-Test': 'ok' },
    });
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining('/api/v1/citas'), {
      method: 'POST', body: '{"servicioId":1}',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer jwt-prueba',
        'X-Test': 'ok',
      },
    });
  });

  it('devuelve null con respuestas sin contenido, como HTTP 204', async () => {
    fetch.mockResolvedValueOnce(respuesta(null, 204));
    await expect(apiRequest('/api/v1/servicios/1', { method: 'DELETE' })).resolves.toBeNull();
  });

  it('conserva texto cuando la respuesta no es JSON', async () => {
    fetch.mockResolvedValueOnce(respuesta('respuesta plana'));
    await expect(apiRequest('/texto')).resolves.toBe('respuesta plana');
  });

  it('lanza error con message y código HTTP', async () => {
    fetch.mockResolvedValueOnce(respuesta({ message: 'RUN inválido' }, 400, false));
    await expect(apiRequest('/api/v1/citas')).rejects.toMatchObject({ message: 'RUN inválido', status: 400 });
  });

  it('usa error cuando el backend no envía message', async () => {
    fetch.mockResolvedValueOnce(respuesta({ error: 'Acceso denegado' }, 403, false));
    await expect(apiRequest('/privado')).rejects.toMatchObject({ message: 'Acceso denegado', status: 403 });
  });

  it('genera un mensaje alternativo si no recibe detalles del error', async () => {
    fetch.mockResolvedValueOnce(respuesta(null, 500, false));
    await expect(apiRequest('/error')).rejects.toMatchObject({ message: 'Error HTTP 500', status: 500 });
  });

  it('iniciarSesion utiliza POST y envía correo y contraseña', async () => {
    fetch.mockResolvedValueOnce(respuesta({ accessToken: 'abc', refreshToken: 'def' }));
    await iniciarSesion('correo@ejemplo.cl', 'clave-de-prueba');
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining('/api/v1/auth/login'),
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ email: 'correo@ejemplo.cl', password: 'clave-de-prueba' }) }));
  });

  it('registrarPaciente envía los datos al endpoint de registro', async () => {
    fetch.mockResolvedValueOnce(respuesta({ id: 3 }, 201));
    const paciente = { nombre: 'Paciente Prueba', email: 'prueba@ejemplo.cl' };
    await registrarPaciente(paciente);
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining('/api/v1/auth/register'),
      expect.objectContaining({ method: 'POST', body: JSON.stringify(paciente) }));
  });
});
