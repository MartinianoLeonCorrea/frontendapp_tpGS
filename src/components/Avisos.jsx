import { useCallback, useEffect, useState } from 'react';
import { useUser } from '../context/UserContext';

function formatFecha(fecha) {
  if (!fecha) return '';
  return new Date(fecha).toLocaleString('es-AR');
}

export default function Avisos({ dictadoId, editable = false }) {
  const { dni } = useUser();
  const [avisos, setAvisos] = useState([]);
  const [form, setForm] = useState({ titulo: '', contenido: '' });
  const [avisoEditando, setAvisoEditando] = useState(null);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  const cargarAvisos = useCallback(async () => {
    setCargando(true);
    setError('');

    try {
      const obtenerAvisos = async (ruta) => {
        const respuesta = await fetch(`/api/avisos${ruta}`);
        const resultado = await respuesta.json();
        if (!respuesta.ok) {
          throw new Error(resultado.message || 'No se pudieron cargar los avisos');
        }
        return resultado.data || [];
      };

      let avisosCargados;
      if (dictadoId) {
        avisosCargados = await obtenerAvisos(`/dictado/${dictadoId}`);
      } else {
        avisosCargados = await obtenerAvisos('/generales');
      }

      setAvisos(avisosCargados);
    } catch (fetchError) {
      setError(fetchError.message);
    } finally {
      setCargando(false);
    }
  }, [dictadoId]);

  useEffect(() => {
    cargarAvisos();
  }, [cargarAvisos]);

  const cancelarEdicion = () => {
    setForm({ titulo: '', contenido: '' });
    setAvisoEditando(null);
    setMostrarForm(false);
    setError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setGuardando(true);
    setError('');

    try {
      const editando = avisoEditando !== null;
      const respuesta = await fetch(
        editando ? `/api/avisos/${avisoEditando}` : '/api/avisos',
        {
          method: editando ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(
            editando
              ? form
              : { ...form, autorDni: dni, ...(dictadoId ? { dictadoId } : {}) },
          ),
        },
      );
      const resultado = await respuesta.json();
      if (!respuesta.ok) {
        throw new Error(resultado.message || 'No se pudo guardar el aviso');
      }
      cancelarEdicion();
      await cargarAvisos();
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setGuardando(false);
    }
  };

  const handleEditar = (aviso) => {
    setAvisoEditando(aviso.id);
    setForm({ titulo: aviso.titulo, contenido: aviso.contenido });
    setMostrarForm(true);
  };

  const handleEliminar = async (id) => {
    if (!confirm('¿Eliminar este aviso?')) return;
    setError('');
    try {
      const respuesta = await fetch(`/api/avisos/${id}`, { method: 'DELETE' });
      const resultado = await respuesta.json();
      if (!respuesta.ok) {
        throw new Error(resultado.message || 'No se pudo eliminar el aviso');
      }
      await cargarAvisos();
    } catch (deleteError) {
      setError(deleteError.message);
    }
  };

  return (
    <div className="examenes-section">
      <div className="examenes-header">
        <h3 className="subtitle">
          {dictadoId ? 'Avisos del dictado' : 'Avisos generales'}
        </h3>
        {editable && (
          <button
            className="btn-nuevo-examen"
            onClick={() => {
              if (mostrarForm) {
                cancelarEdicion();
              } else {
                setMostrarForm(true);
              }
            }}
          >
            {mostrarForm ? 'Cancelar' : '+ Nuevo aviso'}
          </button>
        )}
      </div>

      {error && <p className="error-message">{error}</p>}

      {mostrarForm && editable && (
        <form
          className="examen-card"
          style={{ flexDirection: 'column', gap: '8px' }}
          onSubmit={handleSubmit}
        >
          <input
            value={form.titulo}
            onChange={(event) => setForm({ ...form, titulo: event.target.value })}
            placeholder="Título"
            maxLength={150}
            required
            style={{
              padding: '8px',
              borderRadius: '6px',
              border: '1px solid #ccc',
              width: '100%',
            }}
          />
          <textarea
            value={form.contenido}
            onChange={(event) => setForm({ ...form, contenido: event.target.value })}
            placeholder="Contenido del aviso"
            maxLength={2000}
            required
            style={{
              padding: '8px',
              borderRadius: '6px',
              border: '1px solid #ccc',
              width: '100%',
              minHeight: '100px',
            }}
          />
          <button className="btn-nuevo-examen" type="submit" disabled={guardando}>
            {guardando ? 'Guardando...' : avisoEditando ? 'Guardar cambios' : 'Publicar aviso'}
          </button>
        </form>
      )}

      {cargando ? (
        <p className="info-placeholder">Cargando avisos...</p>
      ) : avisos.length === 0 ? (
        <p className="info-placeholder">No hay avisos disponibles.</p>
      ) : (
        <div className="examenes-list">
          {avisos.map((aviso) => (
            <article key={aviso.id} className="examen-card">
              <div className="examen-info">
                <h4 className="examen-fecha">{aviso.titulo}</h4>
                <p className="examen-temas">{aviso.contenido}</p>
                <p className="info-placeholder">
                  {aviso.autor?.nombre} {aviso.autor?.apellido} · {formatFecha(aviso.createdAt)}
                </p>
              </div>
              {editable && (
                <div className="examen-actions">
                  <button className="btn-editar" onClick={() => handleEditar(aviso)}>
                    Editar
                  </button>
                  <button
                    className="btn-subir-notas"
                    onClick={() => handleEliminar(aviso.id)}
                  >
                    Eliminar
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
