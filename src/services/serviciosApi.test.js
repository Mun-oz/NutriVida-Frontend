import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from './api';
import {
  listarServicios, obtenerServicio, crearServicio, actualizarServicio, eliminarServicio,
  obtenerImagenServicio, obtenerServicioPorId, filtrarServicios,
} from './serviciosService';

vi.mock('./api', () => ({ apiRequest: vi.fn() }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(apiRequest).mockResolvedValue({ id: 9 });
});

describe('API REST de servicios nutricionales', () => {
  it('consulta catálogo público', async () => {
    await listarServicios();
    expect(apiRequest).toHaveBeenCalledWith('/api/v1/servicios');
  });
  it('consulta un servicio', async () => {
    await obtenerServicio(9);
    expect(apiRequest).toHaveBeenCalledWith('/api/v1/servicios/9');
  });
  it('crea servicios usando el JWT', async () => {
    const datos = { nombre: 'Control nutricional' };
    await crearServicio(datos, 'jwt');
    expect(apiRequest).toHaveBeenCalledWith('/api/v1/servicios', {
      method: 'POST', token: 'jwt', body: JSON.stringify(datos),
    });
  });
  it('actualiza un servicio mediante PUT', async () => {
    const datos = { precio: 22000 };
    await actualizarServicio(9, datos, 'jwt');
    expect(apiRequest).toHaveBeenCalledWith('/api/v1/servicios/9', {
      method: 'PUT', token: 'jwt', body: JSON.stringify(datos),
    });
  });
  it('elimina un servicio mediante DELETE', async () => {
    await eliminarServicio(9, 'jwt');
    expect(apiRequest).toHaveBeenCalledWith('/api/v1/servicios/9', {
      method: 'DELETE', token: 'jwt',
    });
  });
});

describe('Catálogo: imágenes, códigos y búsquedas', () => {
  it('usa imagen predeterminada si el backend no devuelve nombre', () => {
    expect(obtenerImagenServicio({})).toContain('/assets/img/consulta_nutri.jpg');
  });
  it('respeta una URL externa de imagen', () => {
    expect(obtenerImagenServicio({ imagen: 'https://ejemplo.cl/servicio.jpg' }))
      .toBe('https://ejemplo.cl/servicio.jpg');
  });
  it('quita las carpetas locales del nombre de la imagen', () => {
    expect(obtenerImagenServicio({ imagen: 'imagenes\\control_nutri_seg.jpg' }))
      .toContain('/assets/img/control_nutri_seg.jpg');
  });
  it('encuentra servicios por código sin importar mayúsculas', () => {
    const data = [{ id: 1, codigo: 'NV001', nombre: 'Consulta' }];
    expect(obtenerServicioPorId(data, 'nv001')).toEqual(data[0]);
    expect(filtrarServicios(data, ' nv001 ')).toEqual(data);
  });
  it('filtra también por identificador numérico', () => {
    const data = [{ id: 123, nombre: 'Consulta' }];
    expect(filtrarServicios(data, '123')).toEqual(data);
  });
});
