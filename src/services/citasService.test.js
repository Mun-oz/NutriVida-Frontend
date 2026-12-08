import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from './api';
import {
  listarCitas, listarMisCitas, obtenerCita, crearCita,
  actualizarCita, cambiarEstadoCita, eliminarCita,
} from './citasService';

vi.mock('./api', () => ({ apiRequest: vi.fn() }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(apiRequest).mockResolvedValue({ id: 1 });
});

describe('citasService: rutas, métodos REST y uso de JWT', () => {
  it('lista todas las citas usando token', async () => {
    await listarCitas('jwt');
    expect(apiRequest).toHaveBeenCalledWith('/api/v1/citas', { token: 'jwt' });
  });
  it('lista solo las citas del paciente', async () => {
    await listarMisCitas('jwt');
    expect(apiRequest).toHaveBeenCalledWith('/api/v1/citas/mis-citas', { token: 'jwt' });
  });
  it('obtiene una cita por identificador', async () => {
    await obtenerCita(24, 'jwt');
    expect(apiRequest).toHaveBeenCalledWith('/api/v1/citas/24', { token: 'jwt' });
  });
  it('permite crear una cita pública sin token', async () => {
    const datos = { servicioId: 1, fecha: '2027-01-08' };
    await crearCita(datos);
    expect(apiRequest).toHaveBeenCalledWith('/api/v1/citas', {
      method: 'POST', body: JSON.stringify(datos),
    });
  });
  it('permite crear una cita autenticada', async () => {
    const datos = { servicioId: 1 };
    await crearCita(datos, 'jwt');
    expect(apiRequest).toHaveBeenCalledWith('/api/v1/citas', {
      method: 'POST', token: 'jwt', body: JSON.stringify(datos),
    });
  });
  it('actualiza una cita con PUT', async () => {
    const datos = { modalidad: 'ONLINE' };
    await actualizarCita(3, datos, 'jwt');
    expect(apiRequest).toHaveBeenCalledWith('/api/v1/citas/3', {
      method: 'PUT', token: 'jwt', body: JSON.stringify(datos),
    });
  });
  it('cambia solo el estado con PATCH', async () => {
    await cambiarEstadoCita(3, 'CONFIRMADA', 'jwt');
    expect(apiRequest).toHaveBeenCalledWith('/api/v1/citas/3/estado', {
      method: 'PATCH', token: 'jwt', body: '{"estado":"CONFIRMADA"}',
    });
  });
  it('elimina una cita con DELETE', async () => {
    await eliminarCita(3, 'jwt');
    expect(apiRequest).toHaveBeenCalledWith('/api/v1/citas/3', { method: 'DELETE', token: 'jwt' });
  });
  it('propaga un error HTTP: no lo oculta en el servicio', async () => {
    const error = Object.assign(new Error('Sin permisos'), { status: 403 });
    vi.mocked(apiRequest).mockRejectedValueOnce(error);
    await expect(eliminarCita(3, 'jwt')).rejects.toBe(error);
  });
});
