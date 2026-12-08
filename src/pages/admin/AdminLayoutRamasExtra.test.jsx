import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import AdminLayout from './AdminLayout';

const { navegar, logout } = vi.hoisted(() => ({ navegar: vi.fn(), logout: vi.fn() }));
vi.mock('react-router', async () => ({
  ...(await vi.importActual('react-router')),
  useNavigate: () => navegar,
}));
vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({ logout }),
}));

beforeEach(() => vi.clearAllMocks());

const enlaces = [
  ['/admin/home', 'Dashboard'],
  ['/admin/citas', 'Gestión de Citas'],
  ['/admin/catalogo', 'Catálogo de Servicios'],
  ['/admin/usuario', 'Pacientes y Staff'],
  ['/admin/reportes', 'Reportes'],
  ['/admin/perfil', 'Mi Perfil'],
];

describe('Menú de administrador: rutas y elementos activos', () => {
  it.each(enlaces)('activa y permite navegar a %s', (ruta, etiqueta) => {
    render(<MemoryRouter initialEntries={[ruta]}><AdminLayout /></MemoryRouter>);
    const elemento = screen.getByText(etiqueta).closest('li');
    expect(elemento).toHaveClass('active');
    fireEvent.click(elemento);
    expect(navegar).toHaveBeenCalledWith(ruta);
  });

  it('no marca como activa una opción que no corresponde a la ruta', () => {
    render(<MemoryRouter initialEntries={['/admin/home']}><AdminLayout /></MemoryRouter>);
    expect(screen.getByText('Gestión de Citas').closest('li')).not.toHaveClass('active');
    expect(screen.getByText('Catálogo de Servicios').closest('li')).not.toHaveClass('active');
  });

  it('permite volver al sitio público', () => {
    render(<MemoryRouter initialEntries={['/admin/home']}><AdminLayout /></MemoryRouter>);
    fireEvent.click(screen.getByText('Ver sitio web').closest('li'));
    expect(navegar).toHaveBeenCalledWith('/');
  });

  it('cierra sesión y navega al login', () => {
    render(<MemoryRouter initialEntries={['/admin/home']}><AdminLayout /></MemoryRouter>);
    fireEvent.click(screen.getByText('Cerrar Sesión').closest('li'));
    expect(logout).toHaveBeenCalledOnce();
    expect(navegar).toHaveBeenCalledWith('/login');
  });
});
