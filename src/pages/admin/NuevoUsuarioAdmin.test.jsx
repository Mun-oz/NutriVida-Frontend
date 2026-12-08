import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { MemoryRouter } from 'react-router';
import NuevoUsuarioAdmin from './NuevoUsuarioAdmin';
import { crearUsuario } from '../../services/usuariosService';

const mockedNavigate = vi.fn();
vi.mock('react-router', async () => {
  const actual = await vi.importActual('react-router');
  return { ...actual, useNavigate: () => mockedNavigate };
});
vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({ accessToken: 'token-admin-prueba' })
}));
vi.mock('../../services/usuariosService', () => ({ crearUsuario: vi.fn() }));

const renderFormulario = () => render(<MemoryRouter><NuevoUsuarioAdmin /></MemoryRouter>);

// Las etiquetas de este formulario aún no usan htmlFor; aquí consultamos por name.
const campo = (name) => document.querySelector(`[name="${name}"]`);

beforeEach(() => vi.clearAllMocks());

describe('NuevoUsuarioAdmin con API REST', () => {
  it('renderiza los campos del formulario', () => {
    renderFormulario();
    expect(screen.getByRole('heading', { name: 'Nuevo Usuario' })).toBeInTheDocument();
    expect(campo('nombre')).toBeInTheDocument();
    expect(campo('email')).toBeInTheDocument();
    expect(campo('password')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Crear Usuario' })).toBeInTheDocument();
  });

  it('actualiza el campo de nombre al escribir', () => {
    renderFormulario();
    fireEvent.change(campo('nombre'), { target: { value: 'Paciente Prueba' } });
    expect(campo('nombre')).toHaveValue('Paciente Prueba');
  });

  it('valida la contraseña antes de enviar', async () => {
    renderFormulario();
    fireEvent.change(campo('nombre'), { target: { value: 'Paciente Prueba' } });
    fireEvent.change(campo('email'), { target: { value: 'paciente@ejemplo.cl' } });
    fireEvent.change(campo('password'), { target: { value: '1234' } });
    fireEvent.submit(document.querySelector('form'));
    expect(await screen.findByRole('alert')).toHaveTextContent('La contraseña debe tener al menos 8 caracteres.');
    expect(crearUsuario).not.toHaveBeenCalled();
  });

  it('crea un usuario en la API y redirige al listado', async () => {
    crearUsuario.mockResolvedValue({ id: 5 });
    renderFormulario();
    fireEvent.change(campo('nombre'), { target: { value: 'Paciente Prueba' } });
    fireEvent.change(campo('email'), { target: { value: 'paciente@ejemplo.cl' } });
    fireEvent.change(campo('password'), { target: { value: 'ClaveSegura123' } });
    fireEvent.submit(document.querySelector('form'));
    await waitFor(() => {
      expect(crearUsuario).toHaveBeenCalledWith(
        expect.objectContaining({ nombre: 'Paciente Prueba', email: 'paciente@ejemplo.cl', rol: 'PACIENTE' }),
        'token-admin-prueba'
      );
      expect(mockedNavigate).toHaveBeenCalledWith('/admin/usuario');
    });
  });
});
