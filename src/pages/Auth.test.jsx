import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router';
import userEvent from '@testing-library/user-event';
import Login from './Login';
import Registro from './Registro';
import { iniciarSesion, registrarPaciente } from '../services/api';

const mockedUseNavigate = vi.fn();
const mockLoginContext = vi.fn();

vi.mock('react-router', async () => {
  const actual = await vi.importActual('react-router');
  return { ...actual, useNavigate: () => mockedUseNavigate };
});
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ user: null, login: mockLoginContext, logout: vi.fn() })
}));
vi.mock('../services/api', () => ({
  iniciarSesion: vi.fn(),
  registrarPaciente: vi.fn()
}));

describe('Formularios de autenticación actuales', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('alert', vi.fn());
  });

  describe('Login con API y JWT', () => {
    it('exige correo y contraseña', async () => {
      const user = userEvent.setup();
      render(<MemoryRouter><Login /></MemoryRouter>);
      await user.type(screen.getByLabelText('Correo Electrónico'), 'correo@invalido.com');
      await user.click(screen.getByRole('button', { name: 'Ingresar' }));
      expect(screen.getByText('Ingresa tu correo y contraseña.')).toBeInTheDocument();
      expect(iniciarSesion).not.toHaveBeenCalled();
    });

    it('redirige a ADMIN cuando la API devuelve ROLE_ADMIN', async () => {
      const user = userEvent.setup();
      iniciarSesion.mockResolvedValue({
        email: 'admin@clinica.cl', roles: ['ROLE_ADMIN'],
        accessToken: 'access-admin', refreshToken: 'refresh-admin'
      });
      render(<MemoryRouter><Login /></MemoryRouter>);
      await user.type(screen.getByLabelText('Correo Electrónico'), 'admin@clinica.cl');
      await user.type(screen.getByLabelText('Contraseña'), 'ClaveSegura123');
      await user.click(screen.getByRole('button', { name: 'Ingresar' }));
      await waitFor(() => {
        expect(iniciarSesion).toHaveBeenCalledWith('admin@clinica.cl', 'ClaveSegura123');
        expect(mockLoginContext).toHaveBeenCalled();
        expect(mockedUseNavigate).toHaveBeenCalledWith('/admin/home', { replace: true });
      });
    });

    it('redirige al inicio cuando la API devuelve ROLE_PACIENTE', async () => {
      const user = userEvent.setup();
      iniciarSesion.mockResolvedValue({
        email: 'paciente@ejemplo.cl', roles: ['ROLE_PACIENTE'],
        accessToken: 'access-paciente', refreshToken: 'refresh-paciente'
      });
      render(<MemoryRouter><Login /></MemoryRouter>);
      await user.type(screen.getByLabelText('Correo Electrónico'), 'paciente@ejemplo.cl');
      await user.type(screen.getByLabelText('Contraseña'), 'ClaveSegura123');
      await user.click(screen.getByRole('button', { name: 'Ingresar' }));
      await waitFor(() => expect(mockedUseNavigate).toHaveBeenCalledWith('/', { replace: true }));
    });

    it('informa cuando las credenciales son rechazadas', async () => {
      const user = userEvent.setup();
      iniciarSesion.mockRejectedValue(Object.assign(new Error('Incorrecto'), { status: 401 }));
      render(<MemoryRouter><Login /></MemoryRouter>);
      await user.type(screen.getByLabelText('Correo Electrónico'), 'paciente@ejemplo.cl');
      await user.type(screen.getByLabelText('Contraseña'), 'ContraseñaIncorrecta');
      await user.click(screen.getByRole('button', { name: 'Ingresar' }));
      expect(await screen.findByText('Correo o contraseña incorrectos.')).toBeInTheDocument();
      expect(mockedUseNavigate).not.toHaveBeenCalled();
    });
  });

  describe('Registro con API', () => {
    it('habilita las comunas al seleccionar región', async () => {
      const user = userEvent.setup();
      render(<MemoryRouter><Registro /></MemoryRouter>);
      expect(screen.getByLabelText('Comuna:')).toBeDisabled();
      await user.selectOptions(screen.getByLabelText('Región:'), 'Región Metropolitana');
      expect(screen.getByLabelText('Comuna:')).not.toBeDisabled();
    });

    it('rechaza un RUN inválido sin enviar a la API', async () => {
      const user = userEvent.setup();
      render(<MemoryRouter><Registro /></MemoryRouter>);
      await user.type(screen.getByLabelText('RUN (Sin puntos ni guion):'), '123');
      await user.click(screen.getByRole('button', { name: 'Registrarse' }));
      expect(window.alert).toHaveBeenCalledWith('El RUN ingresado no es válido.');
      expect(registrarPaciente).not.toHaveBeenCalled();
    });

    it('rechaza contraseñas distintas con campos obligatorios completos', async () => {
      const user = userEvent.setup();
      render(<MemoryRouter><Registro /></MemoryRouter>);
      await user.type(screen.getByLabelText('RUN (Sin puntos ni guion):'), '11111114');
      await user.type(screen.getByLabelText('Nombre Completo:'), 'Paciente Prueba');
      await user.type(screen.getByLabelText('Correo Electrónico:'), 'paciente@ejemplo.cl');
      await user.type(screen.getByLabelText('Dirección:'), 'Calle Prueba 123');
      await user.selectOptions(screen.getByLabelText('Región:'), 'Región Metropolitana');
      await user.selectOptions(screen.getByLabelText('Comuna:'), 'Santiago');
      await user.type(screen.getByLabelText('Contraseña:'), 'ClaveSegura123');
      await user.type(screen.getByLabelText('Confirmar Contraseña:'), 'ClaveSegura456');
      await user.click(screen.getByRole('button', { name: 'Registrarse' }));
      expect(window.alert).toHaveBeenCalledWith('Las contraseñas no coinciden.');
      expect(registrarPaciente).not.toHaveBeenCalled();
    });

    it('registra al paciente mediante la API y navega al login', async () => {
      const user = userEvent.setup();
      registrarPaciente.mockResolvedValue({ mensaje: 'Paciente registrado correctamente.' });
      render(<MemoryRouter><Registro /></MemoryRouter>);
      await user.type(screen.getByLabelText('RUN (Sin puntos ni guion):'), '11111114');
      await user.type(screen.getByLabelText('Nombre Completo:'), 'Paciente Prueba');
      await user.type(screen.getByLabelText('Correo Electrónico:'), 'paciente@ejemplo.cl');
      await user.type(screen.getByLabelText('Dirección:'), 'Calle Prueba 123');
      await user.selectOptions(screen.getByLabelText('Región:'), 'Región Metropolitana');
      await user.selectOptions(screen.getByLabelText('Comuna:'), 'Santiago');
      await user.type(screen.getByLabelText('Contraseña:'), 'ClaveSegura123');
      await user.type(screen.getByLabelText('Confirmar Contraseña:'), 'ClaveSegura123');
      await user.click(screen.getByRole('button', { name: 'Registrarse' }));
      await waitFor(() => {
        expect(registrarPaciente).toHaveBeenCalledWith(expect.objectContaining({
          run: '11111114', email: 'paciente@ejemplo.cl', region: 'Región Metropolitana', comuna: 'Santiago'
        }));
        expect(window.alert).toHaveBeenCalledWith('Paciente registrado correctamente.');
        expect(mockedUseNavigate).toHaveBeenCalledWith('/login');
      });
    });
  });
});
