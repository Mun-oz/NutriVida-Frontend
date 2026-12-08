import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import NuevoCatalogoAdmin from './NuevoCatalogoAdmin';
import EditarCatalogoAdmin from './EditarCatalogoAdmin';
import { crearServicio, actualizarServicio } from '../../services/serviciosService';

const { navegar } = vi.hoisted(() => ({ navegar: vi.fn() }));

vi.mock('react-router', async () => ({
  ...(await vi.importActual('react-router')),
  useNavigate: () => navegar,
}));
vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({ accessToken: 'jwt-admin' }),
}));
vi.mock('../../services/serviciosService', () => ({
  crearServicio: vi.fn(),
  actualizarServicio: vi.fn(),
}));

const errorHttp = (status) => Object.assign(new Error('Error simulado'), { status });
const servicio = {
  id: 7,
  codigo: 'NV007',
  nombre: 'Servicio de prueba',
  descripcion: 'Descripción inicial',
  duracion: '45 minutos',
  precio: 25000,
  imagen: 'consulta_nutri.jpg',
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(crearServicio).mockResolvedValue({ id: 8 });
  vi.mocked(actualizarServicio).mockResolvedValue({ id: 7 });
});

function abrirNuevo() {
  render(<MemoryRouter><NuevoCatalogoAdmin /></MemoryRouter>);
}
function completarNuevo(imagen = '') {
  fireEvent.change(screen.getByLabelText(/Código del Servicio/i), { target: { value: ' nv020 ' } });
  fireEvent.change(screen.getByLabelText(/Nombre del Servicio/i), { target: { value: ' Nuevo servicio ' } });
  fireEvent.change(screen.getByLabelText(/Descripción/i), { target: { value: ' Atención nutricional ' } });
  fireEvent.change(screen.getByLabelText(/Duración/i), { target: { value: ' 30 minutos ' } });
  fireEvent.change(screen.getByLabelText(/Precio/i), { target: { value: '18000' } });
  if (imagen) {
    fireEvent.change(screen.getByLabelText(/Imagen/i), { target: { value: imagen } });
  }
  fireEvent.submit(screen.getByRole('button', { name: /Guardar Servicio/i }).closest('form'));
}
function abrirEditar() {
  render(
    <MemoryRouter initialEntries={[{
      pathname: '/admin/catalogo/editar', state: { servicio },
    }]}>
      <EditarCatalogoAdmin />
    </MemoryRouter>
  );
}
function guardarEdicion() {
  fireEvent.submit(screen.getByRole('button', { name: /Actualizar Servicio/i }).closest('form'));
}

describe('Cobertura adicional de creación de servicios', () => {
  it.each([
    [409, /Ya existe un servicio con ese código/i],
    [401, /Tu sesión expiró/i],
    [403, /No tienes permisos para registrar/i],
    [400, /Revisa los datos del formulario/i],
    [500, /No se pudo registrar: Error simulado/i],
  ])('muestra el error de creación HTTP %s', async (status, mensaje) => {
    vi.mocked(crearServicio).mockRejectedValueOnce(errorHttp(status));
    abrirNuevo();
    completarNuevo();
    expect(await screen.findByRole('alert')).toHaveTextContent(mensaje);
    expect(crearServicio).toHaveBeenCalledWith(
      expect.objectContaining({ codigo: 'NV020', precio: 18000, imagen: null }),
      'jwt-admin'
    );
  });

  it('envía una imagen cuando se proporciona y navega al catálogo', async () => {
    abrirNuevo();
    completarNuevo(' foto.jpg ');
    await waitFor(() => expect(crearServicio).toHaveBeenCalledWith(
      expect.objectContaining({ codigo: 'NV020', imagen: 'foto.jpg' }),
      'jwt-admin'
    ));
    expect(navegar).toHaveBeenCalledWith('/admin/catalogo', {
      state: { mensaje: 'Servicio registrado correctamente.' },
    });
  });

  it('permite cancelar el formulario sin llamar a la API', () => {
    abrirNuevo();
    fireEvent.click(screen.getByRole('button', { name: /Cancelar/i }));
    expect(navegar).toHaveBeenCalledWith('/admin/catalogo');
    expect(crearServicio).not.toHaveBeenCalled();
  });
});

describe('Cobertura adicional de edición de servicios', () => {
  it.each([
    [409, /Ese código ya pertenece a otro servicio/i],
    [401, /Tu sesión expiró/i],
    [403, /No tienes permisos para editar/i],
    [400, /Revisa los datos del formulario/i],
    [500, /No se pudo actualizar: Error simulado/i],
  ])('muestra el error de edición HTTP %s', async (status, mensaje) => {
    vi.mocked(actualizarServicio).mockRejectedValueOnce(errorHttp(status));
    abrirEditar();
    guardarEdicion();
    expect(await screen.findByRole('alert')).toHaveTextContent(mensaje);
    expect(actualizarServicio).toHaveBeenCalledWith(
      7, expect.objectContaining({ codigo: 'NV007', precio: 25000 }), 'jwt-admin'
    );
  });

  it('normaliza los campos modificados, permite borrar la imagen y navega', async () => {
    abrirEditar();
    fireEvent.change(screen.getByLabelText(/Código del Servicio/i), { target: { value: ' nv099 ' } });
    fireEvent.change(screen.getByLabelText(/Nombre del Servicio/i), { target: { value: ' Nombre nuevo ' } });
    fireEvent.change(screen.getByLabelText(/Imagen/i), { target: { value: '' } });
    guardarEdicion();
    await waitFor(() => expect(actualizarServicio).toHaveBeenCalledWith(
      7, expect.objectContaining({ codigo: 'NV099', nombre: 'Nombre nuevo', imagen: null }), 'jwt-admin'
    ));
    expect(navegar).toHaveBeenCalledWith('/admin/catalogo', {
      state: { mensaje: 'Servicio actualizado correctamente.' },
    });
  });

  it('permite cancelar la edición sin guardar', () => {
    abrirEditar();
    fireEvent.click(screen.getByRole('button', { name: /Cancelar/i }));
    expect(navegar).toHaveBeenCalledWith('/admin/catalogo');
    expect(actualizarServicio).not.toHaveBeenCalled();
  });
});
