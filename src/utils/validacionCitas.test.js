import { describe, expect, it } from 'vitest';
import { fechaHoraChile, validarDatosCita } from './validacionCitas';

// Fecha fija: permite probar horarios sin depender del reloj del computador.
const AHORA = new Date('2026-12-07T12:00:00Z'); // lunes 09:00 en Chile
const CITA = {
  run: '12.345.678-5',
  email: 'paciente@ejemplo.cl',
  fecha: '2027-01-08', // viernes
  hora: '10:00',
};

const validar = (cambios) => validarDatosCita({ ...CITA, ...cambios }, AHORA);

describe('validacionCitas: datos y horarios antes del envío a Spring Boot', () => {
  it('obtiene fecha y hora en zona America/Santiago', () => {
    expect(fechaHoraChile(AHORA)).toEqual({ fecha: '2026-12-07', hora: '09:00' });
  });
  it('acepta una cita futura válida', () => {
    expect(validar({})).toBeNull();
  });
  it.each(['', '12345678-1', 'abc', '1234'])('rechaza RUN inválido %s', (run) => {
    expect(validar({ run })).toMatch(/RUN no es válido/i);
  });
  it.each(['', 'sin-arroba', 'correo@'])('rechaza email inválido %s', (email) => {
    expect(validar({ email })).toMatch(/correo electrónico válido/i);
  });
  it('rechaza fecha u hora con formato incorrecto', () => {
    expect(validar({ fecha: '08-01-2027' })).toMatch(/fecha y hora válidas/i);
    expect(validar({ hora: '10' })).toMatch(/fecha y hora válidas/i);
  });
  it('rechaza una fecha inexistente', () => {
    expect(validar({ fecha: '2027-02-30' })).toMatch(/fecha válida/i);
  });
  it('rechaza sábados y domingos', () => {
    expect(validar({ fecha: '2027-01-09' })).toMatch(/sábados ni domingos/i);
    expect(validar({ fecha: '2027-01-10' })).toMatch(/sábados ni domingos/i);
  });
  it('rechaza fuera del horario de atención', () => {
    expect(validar({ hora: '08:59' })).toMatch(/horario de atención/i);
    expect(validar({ hora: '18:00' })).toMatch(/horario de atención/i);
  });
  it('rechaza fecha pasada y hora actual', () => {
    expect(validar({ fecha: '2026-12-04' })).toMatch(/deben ser futuras/i);
    expect(validar({ fecha: '2026-12-07', hora: '09:00' })).toMatch(/deben ser futuras/i);
  });
  it('permite una cita hoy después de la hora actual', () => {
    expect(validar({ fecha: '2026-12-07', hora: '09:30' })).toBeNull();
  });
});
