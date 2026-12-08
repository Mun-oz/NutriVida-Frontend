import { useNavigate, useLocation, Navigate } from 'react-router';

export default function MostrarCatalogoAdmin() {
  const navigate = useNavigate();
  const location = useLocation();
  const servicio = location.state?.servicio;

  if (!servicio) return <Navigate to="/admin/catalogo" replace />;

  return (
    <>
      <header className="content-header">
        <h2>Detalles del Servicio Nutricional</h2>
      </header>
      
      <div className="content-panel top-panel">
        <div style={{ background: '#ffffff', padding: '2rem', borderRadius: '8px', boxShadow: '0 4px 10px rgba(0,0,0,0.05)', maxWidth: '600px' }}>
          
          <div style={{ marginBottom: '1.5rem' }}>
            <label htmlFor="mostrarCodigo" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: 'var(--text-color)' }}>Código del Servicio:</label>
            <input id="mostrarCodigo" type="text" value={servicio.codigo || servicio.id} disabled style={{ width: '100%', padding: '0.8rem', border: '1px solid var(--border-color)', borderRadius: '4px', fontSize: '1rem', background: '#f0f0f0', color: '#666' }} />
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <label htmlFor="mostrarNombre" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: 'var(--text-color)' }}>Nombre del Servicio:</label>
            <input id="mostrarNombre" type="text" value={servicio.nombre} disabled style={{ width: '100%', padding: '0.8rem', border: '1px solid var(--border-color)', borderRadius: '4px', fontSize: '1rem', background: '#f0f0f0', color: '#666' }} />
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <label htmlFor="mostrarDescripcion" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: 'var(--text-color)' }}>Descripción:</label>
            <textarea id="mostrarDescripcion" value={servicio.descripcion} disabled rows="3" style={{ width: '100%', padding: '0.8rem', border: '1px solid var(--border-color)', borderRadius: '4px', fontSize: '1rem', background: '#f0f0f0', color: '#666', resize: 'vertical' }}></textarea>
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <label htmlFor="mostrarDuracion" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }} > Duración: </label>
            <input id="mostrarDuracion" type="text" value={servicio.duracion || 'No especificada'} disabled className="form-control" />
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <label htmlFor="mostrarPrecio" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: 'var(--text-color)' }}>Precio (CLP):</label>
            <input id="mostrarPrecio" type="text" value={`$${Number(servicio.precio).toLocaleString('es-CL')}`} disabled style={{ width: '100%', padding: '0.8rem', border: '1px solid var(--border-color)', borderRadius: '4px', fontSize: '1rem', background: '#f0f0f0', color: '#666' }} />
          </div>

          <div style={{ marginTop: '2rem' }}>
            <button type="button" className="btn-primary" onClick={() => navigate('/admin/catalogo')} style={{ width: '100%', margin: 0 }}>Volver a Gestión de Catálogos</button>
          </div>

        </div>
      </div>
    </>
  );
}