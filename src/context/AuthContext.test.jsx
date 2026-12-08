import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, beforeEach } from 'vitest';
import userEvent from '@testing-library/user-event';
import { AuthProvider, useAuth } from './AuthContext';

function ConsumidorContexto() {
  const { user, login, logout, accessToken } = useAuth();

  return (
    <div>
      <span data-testid="usuario-actual">{user?.email || 'invitado'}</span>
      <span data-testid="token-actual">{accessToken || 'sin token'}</span>
      <button onClick={() => login({
        email: 'admin@clinica.cl',
        roles: ['ROLE_ADMIN'],
        accessToken: 'access-de-prueba',
        refreshToken: 'refresh-de-prueba'
      })}>Iniciar Sesión</button>
      <button onClick={logout}>Cerrar Sesión</button>
    </div>
  );
}

describe('AuthContext con JWT', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('permite iniciar sesión con tokens y cerrar sesión', async () => {
    const user = userEvent.setup();
    render(<AuthProvider><ConsumidorContexto /></AuthProvider>);

    expect(screen.getByTestId('usuario-actual')).toHaveTextContent('invitado');

    await user.click(screen.getByRole('button', { name: 'Iniciar Sesión' }));
    await waitFor(() => {
      expect(screen.getByTestId('usuario-actual')).toHaveTextContent('admin@clinica.cl');
      expect(screen.getByTestId('token-actual')).toHaveTextContent('access-de-prueba');
    });
    expect(sessionStorage.getItem('nutrivida_refresh_token')).toBe('refresh-de-prueba');

    await user.click(screen.getByRole('button', { name: 'Cerrar Sesión' }));
    expect(screen.getByTestId('usuario-actual')).toHaveTextContent('invitado');
    expect(sessionStorage.getItem('nutrivida_refresh_token')).toBeNull();
  });
});
