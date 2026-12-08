import { Link } from 'react-router';
import { useAuth } from '../../context/AuthContext';

export default function PerfilAdmin() {
  const { user } = useAuth();
  const nombre = user?.email?.split('@')[0] || 'Administrador';

  return (
    <>
      <header className="content-header">
        <h2>Mi Perfil</h2>
      </header>

      <section className="content-panel top-panel" style={{ maxWidth: 600, margin: '0 auto' }}>
        <div className="text-center mb-4">
          <span style={{ fontSize: '3rem' }} aria-hidden="true">👤</span>
          <h3 className="mt-2">{nombre.toUpperCase()}</h3>
          <p className="text-muted">
            {user?.rol === 'admin' ? 'Administrador del sistema' : 'Usuario'}
          </p>
        </div>

        <div className="mb-4">
          <label className="form-label fw-bold" htmlFor="perfilCorreo">Correo electrónico</label>
          <input id="perfilCorreo" type="email" className="form-control"
            value={user?.email || ''} readOnly />
        </div>

        <p className="text-muted">
          Para actualizar los datos de tu cuenta o cambiar la contraseña, abre
          la gestión de usuarios, busca tu cuenta y selecciona «Editar».
        </p>
        <Link to="/admin/usuario" className="btn btn-success w-100">
          Ir a gestión de usuarios
        </Link>
      </section>
    </>
  );
}
