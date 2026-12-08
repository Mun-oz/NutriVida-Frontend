import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from './api';
import {
  listarUsuarios, obtenerUsuario, crearUsuario, actualizarUsuario, eliminarUsuario,
} from './usuariosService';

vi.mock('./api', () => ({ apiRequest: vi.fn() }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(apiRequest).mockResolvedValue({ id: 5 });
});

describe('usuariosService: operaciones administrativas REST', () => {
  it('lista usuarios con token', async () => {
    await listarUsuarios('jwt');
    expect(apiRequest).toHaveBeenCalledWith('/api/v1/usuarios', { token: 'jwt' });
  });
  it('obtiene un usuario individual', async () => {
    await obtenerUsuario(5, 'jwt');
    expect(apiRequest).toHaveBeenCalledWith('/api/v1/usuarios/5', { token: 'jwt' });
  });
  it('crea un usuario con POST', async () => {
    const datos = { nombre: 'Ana', rol: 'PACIENTE' };
    await crearUsuario(datos, 'jwt');
    expect(apiRequest).toHaveBeenCalledWith('/api/v1/usuarios', {
      method: 'POST', token: 'jwt', body: JSON.stringify(datos),
    });
  });
  it('actualiza usuario con PUT', async () => {
    const datos = { nombre: 'Ana Modificada' };
    await actualizarUsuario(5, datos, 'jwt');
    expect(apiRequest).toHaveBeenCalledWith('/api/v1/usuarios/5', {
      method: 'PUT', token: 'jwt', body: JSON.stringify(datos),
    });
  });
  it('elimina usuario con DELETE', async () => {
    await eliminarUsuario(5, 'jwt');
    expect(apiRequest).toHaveBeenCalledWith('/api/v1/usuarios/5', {
      method: 'DELETE', token: 'jwt',
    });
  });
  it('propaga errores 409 del backend para que la interfaz los muestre', async () => {
    vi.mocked(apiRequest).mockRejectedValueOnce(Object.assign(new Error('Usuario con citas'), { status: 409 }));
    await expect(eliminarUsuario(5, 'jwt')).rejects.toMatchObject({ status: 409 });
  });
});
