import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import CatalogoAdmin from './CatalogoAdmin';
import UsuarioAdmin from './UsuarioAdmin';
import { listarServicios, eliminarServicio } from '../../services/serviciosService';
import { listarUsuarios, eliminarUsuario } from '../../services/usuariosService';

const { navegar } = vi.hoisted(() => ({ navegar: vi.fn() }));

vi.mock('react-router', async () => ({
  ...(await vi.importActual('react-router')),
  useNavigate: () => navegar,
}));
vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({ accessToken: 'jwt-admin', user: { email: 'admin@nutrivida.cl' } }),
}));
vi.mock('../../services/serviciosService', () => ({
  listarServicios: vi.fn(), eliminarServicio: vi.fn(),
  formatearPrecio: (precio) => `$${precio}`,
}));
vi.mock('../../services/usuariosService', () => ({
  listarUsuarios: vi.fn(), eliminarUsuario: vi.fn(),
}));

const servicio = { id: 1, codigo: 'NV001', nombre: 'Evaluación nutricional', precio: 25000 };
const usuario = { id: 2, nombre: 'Paciente Prueba', email: 'paciente@ejemplo.cl', rol: 'PACIENTE', run: '12345678-5' };
const administrador = { id: 1, nombre: 'Admin', email: 'admin@nutrivida.cl', rol: 'ADMIN' };
const falla = (status, message = 'Error del servidor') => Object.assign(new Error(message), { status });

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(listarServicios).mockResolvedValue([servicio]);
  vi.mocked(eliminarServicio).mockResolvedValue(null);
  vi.mocked(listarUsuarios).mockResolvedValue([usuario, administrador]);
  vi.mocked(eliminarUsuario).mockResolvedValue(null);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const pagina = (componente) => render(<MemoryRouter>{componente}</MemoryRouter>);

describe('Catálogo Admin: carga y acciones verificables', () => {
  it('muestra un servicio y navega hacia sus acciones', async () => {
    pagina(<CatalogoAdmin />);
    expect(await screen.findByText('Evaluación nutricional')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Ver' }));
    expect(navegar).toHaveBeenCalledWith('/admin/catalogo/mostrar', { state: { servicio } });
    fireEvent.click(screen.getByRole('button', { name: 'Editar' }));
    expect(navegar).toHaveBeenCalledWith('/admin/catalogo/editar', { state: { servicio } });
    fireEvent.click(screen.getByRole('button', { name: /Nuevo Servicio/i }));
    expect(navegar).toHaveBeenCalledWith('/admin/catalogo/nuevo');
  });

  it('muestra una lista vacía si el backend no tiene servicios', async () => {
    vi.mocked(listarServicios).mockResolvedValueOnce([]);
    pagina(<CatalogoAdmin />);
    expect(await screen.findByText(/No hay servicios registrados/i)).toBeInTheDocument();
  });

  it('muestra error de carga si falla la API', async () => {
    vi.mocked(listarServicios).mockRejectedValueOnce(new Error('Sin conexión'));
    pagina(<CatalogoAdmin />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Sin conexión');
  });

  it('no borra sin confirmación del administrador', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    pagina(<CatalogoAdmin />);
    await screen.findByText('Evaluación nutricional');
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));
    expect(eliminarServicio).not.toHaveBeenCalled();
    expect(screen.getByText('Evaluación nutricional')).toBeInTheDocument();
  });

  it('borra el servicio confirmado y actualiza la tabla', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    pagina(<CatalogoAdmin />);
    await screen.findByText('Evaluación nutricional');
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));
    await waitFor(() => expect(eliminarServicio).toHaveBeenCalledWith(1, 'jwt-admin'));
    expect(await screen.findByText(/Servicio eliminado correctamente/i)).toBeInTheDocument();
    expect(screen.queryByText('Evaluación nutricional')).not.toBeInTheDocument();
  });

  it.each([
    [409, /citas asociadas/i],
    [401, /sesión expiró/i],
    [403, /no tienes permisos/i],
    [500, /No se pudo eliminar/i],
  ])('muestra error HTTP %s al eliminar servicio', async (status, mensaje) => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    vi.mocked(eliminarServicio).mockRejectedValueOnce(falla(status));
    pagina(<CatalogoAdmin />);
    await screen.findByText('Evaluación nutricional');
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(mensaje);
  });
});

describe('Usuarios Admin: protección y eliminación', () => {
  it('carga usuarios reales simulados y protege la cuenta activa', async () => {
    pagina(<UsuarioAdmin />);
    expect(await screen.findByText('Paciente Prueba')).toBeInTheDocument();
    expect(screen.getByText('Admin')).toBeInTheDocument();
    const botones = screen.getAllByRole('button', { name: 'Eliminar' });
    expect(botones[0]).not.toBeDisabled();
    expect(botones[1]).toBeDisabled();
  });

  it('muestra listado vacío', async () => {
    vi.mocked(listarUsuarios).mockResolvedValueOnce([]);
    pagina(<UsuarioAdmin />);
    expect(await screen.findByText(/No hay usuarios registrados/i)).toBeInTheDocument();
  });

  it.each([
    [401, /sesión expiró/i],
    [403, /no tienes permisos de administrador/i],
    [500, /No se pudieron cargar/i],
  ])('muestra error HTTP %s al cargar usuarios', async (status, mensaje) => {
    vi.mocked(listarUsuarios).mockRejectedValueOnce(falla(status));
    pagina(<UsuarioAdmin />);
    expect(await screen.findByRole('alert')).toHaveTextContent(mensaje);
  });

  it('respeta la cancelación del borrado', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    pagina(<UsuarioAdmin />);
    await screen.findByText('Paciente Prueba');
    fireEvent.click(screen.getAllByRole('button', { name: 'Eliminar' })[0]);
    expect(eliminarUsuario).not.toHaveBeenCalled();
  });

  it('borra un usuario desde la API y lo retira de la tabla', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    pagina(<UsuarioAdmin />);
    await screen.findByText('Paciente Prueba');
    fireEvent.click(screen.getAllByRole('button', { name: 'Eliminar' })[0]);
    await waitFor(() => expect(eliminarUsuario).toHaveBeenCalledWith(2, 'jwt-admin'));
    expect(await screen.findByText(/Usuario eliminado correctamente/i)).toBeInTheDocument();
    expect(screen.queryByText('Paciente Prueba')).not.toBeInTheDocument();
  });

  it.each([
    [409, /citas asociadas/i],
    [401, /sesión expiró/i],
    [403, /No tienes permisos/i],
    [500, /No se pudo eliminar/i],
  ])('muestra error HTTP %s al eliminar usuario', async (status, mensaje) => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    vi.mocked(eliminarUsuario).mockRejectedValueOnce(falla(status, status === 409 ? 'Tiene citas asociadas' : 'Error del servidor'));
    pagina(<UsuarioAdmin />);
    await screen.findByText('Paciente Prueba');
    fireEvent.click(screen.getAllByRole('button', { name: 'Eliminar' })[0]);
    expect(await screen.findByRole('alert')).toHaveTextContent(mensaje);
  });
});
