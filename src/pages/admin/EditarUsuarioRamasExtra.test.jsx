import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import EditarUsuarioAdmin from './EditarUsuarioAdmin';
import { obtenerUsuario, actualizarUsuario } from '../../services/usuariosService';

const { navegar } = vi.hoisted(() => ({ navegar: vi.fn() }));
vi.mock('react-router', async () => ({
  ...(await vi.importActual('react-router')),
  useNavigate: () => navegar,
}));
vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({ accessToken: 'jwt-admin' }),
}));
vi.mock('../../services/usuariosService', () => ({
  obtenerUsuario: vi.fn(),
  actualizarUsuario: vi.fn(),
}));

const usuario = {
  id: 5, nombre: 'Paciente Prueba', email: 'paciente@ejemplo.cl',
  rol: 'PACIENTE', run: '12345678-5', region: 'Metropolitana',
  comuna: 'Santiago', direccion: 'Calle de prueba 123',
};
const errorHttp = (status) => Object.assign(new Error('Error simulado'), { status });

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(obtenerUsuario).mockResolvedValue(usuario);
  vi.mocked(actualizarUsuario).mockResolvedValue(usuario);
});

function abrirEditor() {
  render(
    <MemoryRouter initialEntries={['/admin/usuario/editar/5']}>
      <Routes>
        <Route path="/admin/usuario/editar/:id" element={<EditarUsuarioAdmin />} />
      </Routes>
    </MemoryRouter>
  );
}
async function enviarCambios() {
  const boton = await screen.findByRole('button', { name: /Guardar Cambios/i });
  fireEvent.submit(boton.closest('form'));
}

describe('Carga de usuario y tratamiento de errores HTTP', () => {
  it.each([
    [404, /Usuario no encontrado/i],
    [401, /Tu sesión expiró/i],
    [500, /No se pudo cargar el usuario: Error simulado/i],
  ])('maneja error HTTP %s al obtener un usuario', async (status, mensaje) => {
    vi.mocked(obtenerUsuario).mockRejectedValueOnce(errorHttp(status));
    abrirEditor();
    expect(await screen.findByRole('alert')).toHaveTextContent(mensaje);
    expect(obtenerUsuario).toHaveBeenCalledWith('5', 'jwt-admin');
  });
});

describe('Edición de usuario: validaciones, éxito y errores', () => {
  it.each([
    [409, /Error simulado/i],
    [400, /Revisa los datos ingresados/i],
    [401, /Tu sesión expiró/i],
    [403, /No tienes permisos para editar usuarios/i],
    [500, /No se pudo actualizar el usuario: Error simulado/i],
  ])('maneja error HTTP %s al guardar', async (status, mensaje) => {
    vi.mocked(actualizarUsuario).mockRejectedValueOnce(errorHttp(status));
    abrirEditor();
    await enviarCambios();
    expect(await screen.findByRole('alert')).toHaveTextContent(mensaje);
    expect(actualizarUsuario).toHaveBeenCalledWith(
      '5', expect.objectContaining({ rol: 'PACIENTE' }), 'jwt-admin'
    );
  });

  it('rechaza una contraseña nueva con menos de ocho caracteres', async () => {
    abrirEditor();
    await screen.findByRole('button', { name: /Guardar Cambios/i });
    fireEvent.change(document.querySelector('input[name="password"]'), {
      target: { value: 'abc' },
    });
    await enviarCambios();
    expect(await screen.findByRole('alert')).toHaveTextContent(/al menos 8 caracteres/i);
    expect(actualizarUsuario).not.toHaveBeenCalled();
  });

  it('envía una contraseña nueva válida y permite cambiar de rol', async () => {
    abrirEditor();
    await screen.findByRole('button', { name: /Guardar Cambios/i });
    fireEvent.change(document.querySelector('input[name="password"]'), {
      target: { value: 'ClaveNueva123' },
    });
    fireEvent.change(document.querySelector('select[name="rol"]'), {
      target: { value: 'ADMIN' },
    });
    await enviarCambios();
    await waitFor(() => expect(actualizarUsuario).toHaveBeenCalledWith(
      '5', expect.objectContaining({ password: 'ClaveNueva123', rol: 'ADMIN' }), 'jwt-admin'
    ));
    expect(navegar).toHaveBeenCalledWith('/admin/usuario');
  });
});
