import { describe, expect, it } from 'vitest';
import { mensajeErrorApi } from './mensajesApi';

describe('mensajeErrorApi: presentar errores comprensibles', () => {
  it('prefiere un error específico del backend', () => {
    expect(mensajeErrorApi(new Error('El RUN ya existe'), 'Error general')).toBe('El RUN ya existe');
  });
  it.each(['Datos de entrada invalidos', 'Datos de entrada inválidos', 'Bad Request', 'Error HTTP 400'])
  ('reemplaza mensajes genéricos: %s', (mensaje) => {
    expect(mensajeErrorApi({ message: mensaje }, 'Revisa tus datos')).toBe('Revisa tus datos');
  });
  it('usa el mensaje alternativo cuando falta error o message', () => {
    expect(mensajeErrorApi(null, 'Intenta nuevamente')).toBe('Intenta nuevamente');
    expect(mensajeErrorApi({}, 'Intenta nuevamente')).toBe('Intenta nuevamente');
  });
  it('recorta los espacios en mensajes útiles', () => {
    expect(mensajeErrorApi({ message: '  Horario ocupado  ' }, 'Error')).toBe('Horario ocupado');
  });
});
