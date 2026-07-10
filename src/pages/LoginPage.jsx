import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import '../App.css';

export default function LoginPage() {
  const [legajo, setLegajo] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useUser();

  useEffect(() => {
    const savedToken = localStorage.getItem('token');

    if (savedToken) {
      const savedUserRole = localStorage.getItem('userRole');
      navigate(
        savedUserRole === 'alumno' ? '/alumno/dashboard' : '/docente/dashboard',
      );
    }
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!legajo || !password) {
      setError('Por favor completá todos los campos.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: legajo, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Credenciales incorrectas.');
      } else {
        const userRole = data.user.persona.tipo;

        login(data.user, data.token);

        console.log('Login exitoso:', data);

        // Redirigir al dashboard correspondiente
        navigate(
          userRole === 'alumno' ? '/alumno/dashboard' : '/docente/dashboard',
        );
      }
    } catch {
      setError('Error de conexión. Intentá de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-main">
      <section className="login-banner" aria-label="Acceso al sistema">
        <p className="login-banner__eyebrow">Gestión Tu Secundaria</p>
        <h2 className="login-banner__title">Bienvenido/a</h2>
        <p className="login-banner__desc">
          Ingresá con tu legajo y contraseña para acceder a toda la información
          que necesitas sobre tu escuela.
        </p>

        <div className="login-banner__chips" aria-hidden="true">
          <span>Alumno</span>
          <span>Docente</span>
          <span>Acceso seguro</span>
        </div>
      </section>
      <div className="login-card">
        <h2 className="login-card__title">Iniciar sesión</h2>
        <div className="login-divider" aria-hidden="true" />
        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <div className="login-form__group">
            <label className="login-form__label" htmlFor="legajo">
              Legajo
            </label>
            <input
              id="legajo"
              className="login-form__input"
              type="text"
              placeholder="25123"
              value={legajo}
              onChange={(e) => setLegajo(e.target.value)}
              disabled={loading}
              autoComplete="off"
            />
          </div>

          <div className="login-form__group">
            <label className="login-form__label" htmlFor="password">
              Contraseña
            </label>
            <input
              id="password"
              className="login-form__input"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              disabled={loading}
            />
          </div>

          {error && <p className="login-form__error">{error}</p>}

          <button
            type="submit"
            className="login-form__submit"
            disabled={loading}
          >
            {loading ? 'Iniciando sesión...' : 'Iniciar Sesión'}
          </button>
        </form>
        <div
          style={{
            marginTop: '20px',
            paddingTop: '15px',
            borderTop: '1px solid #e0e0e0',
          }}
        >
          <p style={{ fontSize: '12px', color: '#666', marginBottom: '8px' }}>
            <strong>Credenciales de prueba:</strong>
          </p>
          <p style={{ fontSize: '11px', color: '#666', margin: '4px 0' }}>
            👤 <strong>Alumno:</strong> legajo 26001
          </p>
          <p style={{ fontSize: '11px', color: '#666', margin: '4px 0' }}>
            🔐 <strong>Contraseña:</strong> alumno123
          </p>
          <hr
            style={{
              margin: '8px 0',
              border: 'none',
              borderTop: '1px solid #e0e0e0',
            }}
          />
          <p style={{ fontSize: '11px', color: '#666', margin: '4px 0' }}>
            👨‍🏫 <strong>Docente:</strong> legajo 2601
          </p>
          <p style={{ fontSize: '11px', color: '#666', margin: '4px 0' }}>
            🔐 <strong>Contraseña:</strong> docente123
          </p>
        </div>
      </div>
    </main>
  );
}
