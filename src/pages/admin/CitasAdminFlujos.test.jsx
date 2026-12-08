import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import CitasAdmin from './CitasAdmin';
import { listarCitas, crearCita, actualizarCita, cambiarEstadoCita, eliminarCita } from '../../services/citasService';
import { listarServicios } from '../../services/serviciosService';
import { validarDatosCita } from '../../utils/validacionCitas';

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({ accessToken: 'jwt-admin' }),
}));
vi.mock('../../services/citasService', () => ({
  listarCitas: vi.fn(), crearCita: vi.fn(), actualizarCita: vi.fn(),
  cambiarEstadoCita: vi.fn(), eliminarCita: vi.fn(),
}));
vi.mock('../../services/serviciosService', () => ({ listarServicios: vi.fn() }));
vi.mock('../../utils/validacionCitas', async () => ({
  ...(await vi.importActual('../../utils/validacionCitas')),
  validarDatosCita: vi.fn(),
}));

const cita = {
  id: 6, servicioId: 1, servicioNombre: 'Consulta nutricional',
  nombrePaciente: 'Paciente Prueba', runPaciente: '12345678-5',
  emailPaciente: 'paciente@ejemplo.cl', fecha: '2027-01-08',
  hora: '10:00', modalidad: 'ONLINE', estado: 'PENDIENTE',
};
const falla = (status, message = 'Error backend') => Object.assign(new Error(message), { status });

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(listarCitas).mockResolvedValue([cita]);
  vi.mocked(listarServicios).mockResolvedValue([{ id: 1, nombre: 'Consulta nutricional' }]);
  vi.mocked(crearCita).mockResolvedValue({ ...cita, id: 7, nombrePaciente: 'Nuevo Paciente' });
  vi.mocked(actualizarCita).mockResolvedValue({ ...cita, nombrePaciente: 'Paciente Actualizado' });
  vi.mocked(cambiarEstadoCita).mockResolvedValue({ ...cita, estado: 'CONFIRMADA' });
  vi.mocked(eliminarCita).mockResolvedValue(null);
  vi.mocked(validarDatosCita).mockReturnValue(null);
});

afterEach(() => vi.restoreAllMocks());

function rellenarFormulario() {
  const form = document.querySelector('form');
  if (!form) throw new Error('No se abrió el formulario de citas');
  const inputs = form.querySelectorAll('input');
  // El formulario original tiene 5 entradas, en este orden: nombre, RUN, correo, fecha, hora.
  fireEvent.change(inputs[0], { target: { value: 'Nuevo Paciente' } });
  fireEvent.change(inputs[1], { target: { value: '12345678-5' } });
  fireEvent.change(inputs[2], { target: { value: 'paciente@ejemplo.cl' } });
  fireEvent.change(inputs[3], { target: { value: '2027-01-08' } });
  fireEvent.change(inputs[4], { target: { value: '10:00' } });
  const selects = form.querySelectorAll('select');
  fireEvent.change(selects[0], { target: { value: '1' } });
  fireEvent.change(selects[1], { target: { value: 'ONLINE' } });
  return form;
}

describe('CitasAdmin: acciones de gestión mediante API simulada', () => {
  it('carga las citas y muestra sus datos', async () => {
    render(<CitasAdmin />);
    expect(await screen.findByText('Paciente Prueba')).toBeInTheDocument();
    expect(listarCitas).toHaveBeenCalledWith('jwt-admin');
    expect(listarServicios).toHaveBeenCalled();
  });

  it('muestra lista vacía cuando no existen citas', async () => {
    vi.mocked(listarCitas).mockResolvedValueOnce([]);
    render(<CitasAdmin />);
    expect(await screen.findByText(/No hay citas registradas/i)).toBeInTheDocument();
  });

  it.each([
    [401, /sesión expiró/i],
    [403, /no tienes permisos de administrador/i],
    [500, /no se pudieron cargar/i],
  ])('maneja error HTTP %s durante la carga', async (status, mensaje) => {
    vi.mocked(listarCitas).mockRejectedValueOnce(falla(status));
    render(<CitasAdmin />);
    expect(await screen.findByRole('alert')).toHaveTextContent(mensaje);
  });

  it('abre y cancela el formulario sin guardar', async () => {
    render(<CitasAdmin />);
    fireEvent.click(screen.getByRole('button', { name: /Nueva Cita Manual/i }));
    expect(screen.getByText('Registrar Nueva Cita Manual')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByText('Registrar Nueva Cita Manual')).not.toBeInTheDocument();
    expect(crearCita).not.toHaveBeenCalled();
  });

  it('valida antes de crear y no envía datos rechazados', async () => {
    vi.mocked(validarDatosCita).mockReturnValueOnce('El RUN no es válido');
    render(<CitasAdmin />);
    fireEvent.click(screen.getByRole('button', { name: /Nueva Cita Manual/i }));
    fireEvent.submit(rellenarFormulario());
    expect(await screen.findByRole('alert')).toHaveTextContent('El RUN no es válido');
    expect(crearCita).not.toHaveBeenCalled();
  });

  it('crea una cita y muestra confirmación', async () => {
    render(<CitasAdmin />);
    fireEvent.click(screen.getByRole('button', { name: /Nueva Cita Manual/i }));
    // Esperamos a que los servicios lleguen desde la API simulada antes de seleccionar uno.
    await screen.findByRole('option', { name: 'Consulta nutricional' });
    const formulario = rellenarFormulario();
    expect(formulario.querySelector('select')).toHaveValue('1');
    fireEvent.submit(formulario);
    await waitFor(() => expect(crearCita).toHaveBeenCalledWith(expect.objectContaining({
      servicioId: 1, nombrePaciente: 'Nuevo Paciente',
      runPaciente: '12345678-5', emailPaciente: 'paciente@ejemplo.cl',
      modalidad: 'ONLINE', fecha: '2027-01-08', hora: '10:00',
    }), 'jwt-admin'));
    expect(await screen.findByText(/Cita registrada correctamente/i)).toBeInTheDocument();
  });

  it('abre una cita existente y la actualiza con PUT', async () => {
    render(<CitasAdmin />);
    await screen.findByText('Paciente Prueba');
    fireEvent.click(screen.getByRole('button', { name: 'Editar' }));
    expect(screen.getByText(/Editar Cita #6/i)).toBeInTheDocument();
    fireEvent.submit(rellenarFormulario());
    await waitFor(() => expect(actualizarCita).toHaveBeenCalledWith(6,
      expect.objectContaining({ servicioId: 1, nombrePaciente: 'Nuevo Paciente' }), 'jwt-admin'));
    expect(await screen.findByText(/Cita actualizada correctamente/i)).toBeInTheDocument();
  });

  it.each([
    [409, /Ya existe una cita/i],
    [400, /Revisa el RUN/i],
    [401, /sesión expiró/i],
    [403, /No tienes permisos/i],
    [500, /No se pudo guardar/i],
  ])('muestra error HTTP %s al guardar', async (status, mensaje) => {
    vi.mocked(crearCita).mockRejectedValueOnce(falla(status, status === 500 ? 'Sin red' : 'Error HTTP ' + status));
    render(<CitasAdmin />);
    fireEvent.click(screen.getByRole('button', { name: /Nueva Cita Manual/i }));
    fireEvent.submit(rellenarFormulario());
    expect(await screen.findByRole('alert')).toHaveTextContent(mensaje);
  });

  it('cambia el estado de una cita mediante PATCH', async () => {
    render(<CitasAdmin />);
    await screen.findByText('Paciente Prueba');
    const selectorEstado = document.querySelector('tbody select');
    fireEvent.change(selectorEstado, { target: { value: 'CONFIRMADA' } });
    await waitFor(() => expect(cambiarEstadoCita).toHaveBeenCalledWith(6, 'CONFIRMADA', 'jwt-admin'));
    expect(await screen.findByText(/actualizado a CONFIRMADA/i)).toBeInTheDocument();
  });

  it.each([
    [401, /sesión expiró/i],
    [403, /No tienes permisos/i],
    [409, /Transición de estado no permitida/i],
  ])('muestra error HTTP %s al cambiar estado', async (status, mensaje) => {
    vi.mocked(cambiarEstadoCita).mockRejectedValueOnce(falla(status, 'Error HTTP ' + status));
    render(<CitasAdmin />);
    await screen.findByText('Paciente Prueba');
    fireEvent.change(document.querySelector('tbody select'), { target: { value: 'CONFIRMADA' } });
    expect(await screen.findByRole('alert')).toHaveTextContent(mensaje);
  });

  it('no elimina sin confirmación', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    render(<CitasAdmin />);
    await screen.findByText('Paciente Prueba');
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));
    expect(eliminarCita).not.toHaveBeenCalled();
  });

  it('elimina una cita confirmada', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<CitasAdmin />);
    await screen.findByText('Paciente Prueba');
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));
    await waitFor(() => expect(eliminarCita).toHaveBeenCalledWith(6, 'jwt-admin'));
    expect(await screen.findByText(/Cita eliminada correctamente/i)).toBeInTheDocument();
    expect(screen.queryByText('Paciente Prueba')).not.toBeInTheDocument();
  });

  it.each([
    [401, /sesión expiró/i],
    [403, /No tienes permisos/i],
    [500, /No se pudo eliminar/i],
  ])('muestra error HTTP %s al eliminar cita', async (status, mensaje) => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    vi.mocked(eliminarCita).mockRejectedValueOnce(falla(status));
    render(<CitasAdmin />);
    await screen.findByText('Paciente Prueba');
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(mensaje);
  });
});
