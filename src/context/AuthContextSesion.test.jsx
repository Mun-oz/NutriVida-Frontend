import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from './AuthContext';
import { apiRequest } from '../services/api';

vi.mock('../services/api', () => ({ apiRequest: vi.fn() }));

function EstadoAutenticacion() {
  const { user, accessToken, cargandoSesion } = useAuth();
  return (
    <section>
      <span data-testid="usuario">{user?.email || 'invitado'}</span>
      <span data-testid="rol">{user?.rol || 'sin-rol'}</span>
      <span data-testid="token">{accessToken || 'sin-token'}</span>
      <span data-testid="cargando">{String(cargandoSesion)}</span>
    </section>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
  localStorage.clear();
});

describe('Recuperación de sesión con refresh token', () => {
  it('no llama a la API si no existe refresh token', async () => {
    render(<AuthProvider><EstadoAutenticacion /></AuthProvider>);
    await waitFor(() => expect(screen.getByTestId('cargando')).toHaveTextContent('false'));
    expect(screen.getByTestId('usuario')).toHaveTextContent('invitado');
    expect(apiRequest).not.toHaveBeenCalled();
  });

  it('recupera la sesión administrativa tras recargar', async () => {
    sessionStorage.setItem('nutrivida_refresh_token', 'refresh-anterior');
    vi.mocked(apiRequest).mockResolvedValueOnce({
      email: 'admin@ejemplo.cl', roles: ['ROLE_ADMIN'],
      accessToken: 'nuevo-access', refreshToken: 'refresh-nuevo',
    });
    render(<AuthProvider><EstadoAutenticacion /></AuthProvider>);
    await waitFor(() => expect(screen.getByTestId('cargando')).toHaveTextContent('false'));
    expect(apiRequest).toHaveBeenCalledWith('/api/v1/auth/refresh', {
      method: 'POST', body: '{"refreshToken":"refresh-anterior"}',
    });
    expect(screen.getByTestId('rol')).toHaveTextContent('admin');
    expect(screen.getByTestId('token')).toHaveTextContent('nuevo-access');
    expect(sessionStorage.getItem('nutrivida_refresh_token')).toBe('refresh-nuevo');
  });

  it('reconoce el rol nutricionista si el servidor lo devuelve', async () => {
    sessionStorage.setItem('nutrivida_refresh_token', 'refresh');
    vi.mocked(apiRequest).mockResolvedValueOnce({
      email: 'nutri@ejemplo.cl', roles: ['ROLE_NUTRICIONISTA'],
      accessToken: 'access', refreshToken: 'refresh2',
    });
    render(<AuthProvider><EstadoAutenticacion /></AuthProvider>);
    await waitFor(() => expect(screen.getByTestId('rol')).toHaveTextContent('nutricionista'));
  });

  it('reconoce el rol de paciente si el servidor no envía roles', async () => {
    sessionStorage.setItem('nutrivida_refresh_token', 'refresh');
    vi.mocked(apiRequest).mockResolvedValueOnce({
      email: 'paciente@ejemplo.cl', accessToken: 'access', refreshToken: 'refresh2',
    });
    render(<AuthProvider><EstadoAutenticacion /></AuthProvider>);
    await waitFor(() => expect(screen.getByTestId('rol')).toHaveTextContent('paciente'));
  });

  it('elimina la sesión local si el refresh token vence o falla', async () => {
    sessionStorage.setItem('nutrivida_refresh_token', 'expirado');
    localStorage.setItem('nutrivida_user', 'sesion-antigua');
    vi.mocked(apiRequest).mockRejectedValueOnce(Object.assign(new Error('Expirado'), { status: 401 }));
    render(<AuthProvider><EstadoAutenticacion /></AuthProvider>);
    await waitFor(() => expect(screen.getByTestId('cargando')).toHaveTextContent('false'));
    expect(screen.getByTestId('usuario')).toHaveTextContent('invitado');
    expect(sessionStorage.getItem('nutrivida_refresh_token')).toBeNull();
    expect(localStorage.getItem('nutrivida_user')).toBeNull();
  });
});
