import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import Agendar from './Agendar';
import { listarServicios } from '../services/serviciosService';
import { crearCita } from '../services/citasService';
import { validarDatosCita } from '../utils/validacionCitas';

const { navegar } = vi.hoisted(() => ({ navegar: vi.fn() }));
vi.mock('react-router', async () => ({
  ...(await vi.importActual('react-router')),
  useNavigate: () => navegar,
}));
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ user: { email: 'paciente@ejemplo.cl' }, accessToken: 'jwt-paciente' }),
}));
vi.mock('../services/serviciosService', () => ({ listarServicios: vi.fn() }));
vi.mock('../services/citasService', () => ({ crearCita: vi.fn() }));
vi.mock('../utils/validacionCitas', async () => ({
  ...(await vi.importActual('../utils/validacionCitas')),
  validarDatosCita: vi.fn(),
}));

const servicio = { id: 1, nombre: 'Consulta nutricional' };
const falla = (status, message = 'Error HTTP ' + status) => Object.assign(new Error(message), { status });

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(listarServicios).mockResolvedValue([servicio]);
  vi.mocked(crearCita).mockResolvedValue({ id: 1 });
  vi.mocked(validarDatosCita).mockReturnValue(null);
});

function abrir(state = undefined) {
  render(
    <MemoryRouter initialEntries={[{ pathname: '/agendar', state }]}>
      <Agendar />
    </MemoryRouter>
  );
}

async function completar() {
  await screen.findByRole('option', { name: 'Consulta nutricional' });
  fireEvent.change(screen.getByLabelText(/Nombre Completo/i), { target: { value: 'Paciente Prueba' } });
  fireEvent.change(screen.getByLabelText(/^RUT:/i), { target: { value: '12345678-5' } });
  fireEvent.change(screen.getByLabelText(/Correo Electrónico/i), { target: { value: 'paciente@ejemplo.cl' } });
  fireEvent.change(screen.getByLabelText(/Servicio a Reservar/i), { target: { value: '1' } });
  fireEvent.change(screen.getByLabelText(/Modalidad/i), { target: { value: 'ONLINE' } });
  fireEvent.change(screen.getByLabelText(/Fecha/i), { target: { value: '2027-01-08' } });
  fireEvent.change(screen.getByLabelText(/Hora/i), { target: { value: '10:00' } });
  return document.querySelector('form');
}

describe('Agendar: reservas desde React y comunicación REST', () => {
  it('carga servicios del backend y completa el correo del paciente', async () => {
    abrir();
    expect(await screen.findByRole('option', { name: 'Consulta nutricional' })).toBeInTheDocument();
    expect(screen.getByLabelText(/Correo Electrónico/i)).toHaveValue('paciente@ejemplo.cl');
  });

  it('preselecciona un servicio elegido desde el catálogo', async () => {
    abrir({ servicioSeleccionado: 'CONSULTA NUTRICIONAL' });
    expect(await screen.findByText(/Servicio pre-seleccionado/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Servicio a Reservar/i)).toHaveValue('1');
  });

  it('muestra error si la API no carga servicios', async () => {
    vi.mocked(listarServicios).mockRejectedValueOnce(new Error('Sin conexión'));
    abrir();
    expect(await screen.findByRole('alert')).toHaveTextContent('Sin conexión');
  });

  it('detecta campos vacíos antes de enviar a la API', async () => {
    abrir();
    await screen.findByRole('option', { name: 'Consulta nutricional' });
    fireEvent.submit(document.querySelector('form'));
    expect(screen.getByRole('alert')).toHaveTextContent(/campos obligatorios/i);
    expect(crearCita).not.toHaveBeenCalled();
  });

  it('rechaza una cita si sus reglas de validación fallan', async () => {
    vi.mocked(validarDatosCita).mockReturnValueOnce('La fecha debe ser futura');
    abrir();
    fireEvent.submit(await completar());
    expect(screen.getByRole('alert')).toHaveTextContent(/fecha debe ser futura/i);
    expect(crearCita).not.toHaveBeenCalled();
  });

  it('envía la reserva válida y navega al agradecimiento', async () => {
    abrir();
    fireEvent.submit(await completar());
    await waitFor(() => expect(crearCita).toHaveBeenCalledWith(expect.objectContaining({
      servicioId: 1, nombrePaciente: 'Paciente Prueba',
      runPaciente: '12345678-5', emailPaciente: 'paciente@ejemplo.cl',
      fecha: '2027-01-08', hora: '10:00', modalidad: 'ONLINE',
    }), 'jwt-paciente'));
    expect(navegar).toHaveBeenCalledWith('/gracias', { state: { tipo: 'reserva' } });
  });

  it.each([
    [409, /Ya existe una cita reservada/i],
    [400, /Revisa el RUN/i],
    [404, /ya no está disponible/i],
    [500, /No se pudo registrar/i],
  ])('muestra error HTTP %s al reservar', async (status, mensaje) => {
    vi.mocked(crearCita).mockRejectedValueOnce(falla(status));
    abrir();
    fireEvent.submit(await completar());
    expect(await screen.findByRole('alert')).toHaveTextContent(mensaje);
  });
});
