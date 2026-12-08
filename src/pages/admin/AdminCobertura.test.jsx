import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router';

import DashboardAdmin from './DashboardAdmin';
import AdminLayout from './AdminLayout';
import CatalogoAdmin from './CatalogoAdmin';
import CitasAdmin from './CitasAdmin';
import PerfilAdmin from './PerfilAdmin';
import ReportesAdmin from './ReportesAdmin';
import UsuarioAdmin from './UsuarioAdmin';
import EditarCatalogoAdmin from './EditarCatalogoAdmin';
import EditarUsuarioAdmin from './EditarUsuarioAdmin';
import MostrarCatalogoAdmin from './MostrarCatalogoAdmin';
import MostrarUsuarioAdmin from './MostrarUsuarioAdmin';
import { obtenerUsuario, actualizarUsuario } from '../../services/usuariosService';

const mockedUseNavigate = vi.fn();
vi.mock('react-router', async () => {
  const actual = await vi.importActual('react-router');
  return { ...actual, useNavigate: () => mockedUseNavigate };
});
vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    user: { email: 'admin@clinica.cl', rol: 'admin', roles: ['ROLE_ADMIN'] },
    accessToken: 'token-admin-prueba',
    logout: vi.fn()
  })
}));
vi.mock('../../services/usuariosService', async () => {
  const actual = await vi.importActual('../../services/usuariosService');
  return { ...actual, obtenerUsuario: vi.fn(), actualizarUsuario: vi.fn() };
});

const mockUsuario = { id: 1, nombre: 'Paciente Prueba', email: 'paciente@ejemplo.cl', rol: 'PACIENTE' };

beforeEach(() => {
  vi.clearAllMocks();
  obtenerUsuario.mockResolvedValue(mockUsuario);
  actualizarUsuario.mockResolvedValue(mockUsuario);
});

describe('Cobertura de vistas administrativas', () => {
  it('renderiza vistas estáticas y permite cerrar sesión en AdminLayout', () => {
    render(<MemoryRouter><AdminLayout /></MemoryRouter>);
    fireEvent.click(screen.getByText(/Cerrar Sesión/i));
    render(<MemoryRouter><DashboardAdmin /></MemoryRouter>);
    render(<MemoryRouter><CatalogoAdmin /></MemoryRouter>);
    render(<MemoryRouter><CitasAdmin /></MemoryRouter>);
    render(<MemoryRouter><PerfilAdmin /></MemoryRouter>);
    render(<MemoryRouter><ReportesAdmin /></MemoryRouter>);
    render(<MemoryRouter><UsuarioAdmin /></MemoryRouter>);
  });

  it('edita un usuario después de cargarlo desde la API', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/usuario/editar/1']}>
        <Routes><Route path="/admin/usuario/editar/:id" element={<EditarUsuarioAdmin />} /></Routes>
      </MemoryRouter>
    );
    expect(await screen.findByRole('button', { name: /Guardar Cambios/i })).toBeInTheDocument();
    expect(obtenerUsuario).toHaveBeenCalledWith('1', 'token-admin-prueba');
    fireEvent.change(document.querySelector('select[name="rol"]'), { target: { value: 'ADMIN' } });
    fireEvent.click(screen.getByRole('button', { name: /Guardar Cambios/i }));
    await waitFor(() => {
      expect(actualizarUsuario).toHaveBeenCalledWith(
        '1', expect.objectContaining({ rol: 'ADMIN' }), 'token-admin-prueba'
      );
      expect(mockedUseNavigate).toHaveBeenCalledWith('/admin/usuario');
    });
  });

  it('muestra los datos de un usuario obtenidos desde la API', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/usuario/mostrar/1']}>
        <Routes><Route path="/admin/usuario/mostrar/:id" element={<MostrarUsuarioAdmin />} /></Routes>
      </MemoryRouter>
    );
    expect(await screen.findByText('Paciente Prueba')).toBeInTheDocument();
    expect(obtenerUsuario).toHaveBeenCalledWith('1', 'token-admin-prueba');
  });

  it('ejecuta las vistas dinámicas de catálogo', () => {
    const mockServicio = { id: 'C01', nombre: 'Plan', descripcion: 'Desc', precio: 1000, imagen: '' };
    render(
      <MemoryRouter initialEntries={[{ pathname: '/editar-cat', state: { servicio: mockServicio } }]}>
        <EditarCatalogoAdmin />
      </MemoryRouter>
    );
    fireEvent.change(screen.getByLabelText(/Nombre del Servicio/i), { target: { value: 'Plan Modificado' } });
    fireEvent.click(screen.getByRole('button', { name: /Actualizar Servicio/i }));
    fireEvent.click(screen.getByRole('button', { name: /Cancelar/i }));
    render(
      <MemoryRouter initialEntries={[{ pathname: '/mostrar-cat', state: { servicio: mockServicio } }]}>
        <MostrarCatalogoAdmin />
      </MemoryRouter>
    );
  });
});
