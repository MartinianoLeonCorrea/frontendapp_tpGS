import { useState, useEffect, useCallback, useRef } from 'react';
import { useUser } from '../context/UserContext';

function formatFecha(fecha) {
  const date = new Date(fecha);
  const dia = String(date.getDate()).padStart(2, '0');
  const mes = String(date.getMonth() + 1).padStart(2, '0');
  const anio = date.getFullYear();
  const horas = String(date.getHours()).padStart(2, '0');
  const minutos = String(date.getMinutes()).padStart(2, '0');

  return `${dia}/${mes}/${anio} ${horas}:${minutos}`;
}

function ordenarMensajes(mensajes) {
  return [...mensajes].sort((a, b) => {
    const diferenciaFecha =
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();

    return diferenciaFecha || a.id - b.id;
  });
}

const authHeaders = (extra = {}) => ({
  ...extra,
  Authorization: `Bearer ${localStorage.getItem('token') || ''}`,
});

export default function Foro({
  dictadoId,
  className = '',
  puedeModerar = false,
}) {
  const [mensaje, setMensaje] = useState('');
  const [mensajes, setMensajes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [publicando, setPublicando] = useState(false);
  const [error, setError] = useState('');
  const [editandoId, setEditandoId] = useState(null);
  const [textoEdicion, setTextoEdicion] = useState('');
  const [guardandoEdicion, setGuardandoEdicion] = useState(false);
  const mensajesContainerRef = useRef(null);
  const { dni } = useUser();

  useEffect(() => {
    const mensajesContainer = mensajesContainerRef.current;
    if (mensajesContainer) {
      mensajesContainer.scrollTop = mensajesContainer.scrollHeight;
    }
  }, [mensajes]);

  const fetchMensajes = useCallback(async () => {
    if (!dictadoId) return;
    setCargando(true);
    setError('');
    try {
      const response = await fetch(`/api/foros/dictado/${dictadoId}`, {
        headers: authHeaders(),
      });
      const data = await response.json();
      if (response.status === 401) return;
      if (!response.ok)
        throw new Error(data.message || 'No se pudo cargar el foro');
      setMensajes(ordenarMensajes(data.data || []));
    } catch (fetchError) {
      setError(fetchError.message);
    } finally {
      setCargando(false);
    }
  }, [dictadoId]);

  useEffect(() => {
    fetchMensajes();
  }, [fetchMensajes, dni]);

  const handlePublicar = async () => {
    if (!mensaje.trim() || publicando) return;
    setPublicando(true);
    setError('');
    try {
      const response = await fetch(`/api/foros/dictado/${dictadoId}`, {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ texto: mensaje }),
      });
      const data = await response.json();
      if (response.status === 401) return;
      if (!response.ok)
        throw new Error(data.message || 'No se pudo publicar el mensaje');
      setMensajes((current) => [...current, data.data]);
      setMensaje('');
    } catch (publishError) {
      setError(publishError.message);
    } finally {
      setPublicando(false);
    }
  };

  const iniciarEdicion = (msg) => {
    setEditandoId(msg.id);
    setTextoEdicion(msg.texto);
    setError('');
  };

  const cancelarEdicion = () => {
    setEditandoId(null);
    setTextoEdicion('');
  };

  const handleGuardarEdicion = async () => {
    if (!textoEdicion.trim() || guardandoEdicion) return;
    setGuardandoEdicion(true);
    setError('');
    try {
      const response = await fetch(
        `/api/foros/dictado/${dictadoId}/${editandoId}`,
        {
          method: 'PUT',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ texto: textoEdicion }),
        },
      );
      const data = await response.json();
      if (response.status === 401) return;
      if (!response.ok)
        throw new Error(data.message || 'No se pudo editar el mensaje');
      setMensajes((current) =>
        current.map((m) => (m.id === editandoId ? data.data : m)),
      );
      cancelarEdicion();
    } catch (editError) {
      setError(editError.message);
    } finally {
      setGuardandoEdicion(false);
    }
  };

  const handleEliminar = async (id) => {
    if (!confirm('¿Eliminar este mensaje?')) return;
    setError('');
    try {
      const response = await fetch(`/api/foros/dictado/${dictadoId}/${id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      const data = await response.json();
      if (response.status === 401) return;
      if (!response.ok)
        throw new Error(data.message || 'No se pudo eliminar el mensaje');
      setMensajes((current) => current.filter((m) => m.id !== id));
    } catch (deleteError) {
      setError(deleteError.message);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handlePublicar();
    }
  };

  const esAutor = (msg) => Number(msg.autor?.dni) === Number(dni);

  return (
    <div className={`foro-container ${className}`}>
      <div className="foro-header">
        <h3>Foro</h3>
      </div>

      <div className="foro-content">
        {error && <p className="foro-error">{error}</p>}
        <div ref={mensajesContainerRef} className="foro-messages">
          {cargando ? (
            <div className="no-messages">
              <p>Cargando mensajes...</p>
            </div>
          ) : mensajes.length === 0 ? (
            <div className="no-messages">
              <p>No hay mensajes aún. ¡Sé el primero en participar!</p>
            </div>
          ) : (
            mensajes.map((msg, idx) => (
              <div key={msg.id || idx} className="foro-message">
                <div className="foro-message-header">
                  <span className="foro-user">
                    {msg.autor.nombre} {msg.autor.apellido}
                  </span>
                  <span className="foro-time">
                    {' '}
                    - {formatFecha(msg.createdAt)}
                    {msg.updatedAt && ' (editado)'}
                  </span>
                </div>

                {editandoId === msg.id ? (
                  <>
                    <textarea
                      className="foro-textarea"
                      value={textoEdicion}
                      onChange={(e) => setTextoEdicion(e.target.value)}
                      rows={3}
                    />
                    <button
                      className="foro-publish-button"
                      onClick={handleGuardarEdicion}
                      disabled={!textoEdicion.trim() || guardandoEdicion}
                    >
                      {guardandoEdicion ? 'Guardando...' : 'Guardar'}
                    </button>
                    <button
                      className="foro-publish-button"
                      onClick={cancelarEdicion}
                    >
                      Cancelar
                    </button>
                  </>
                ) : (
                  <>
                    <div className="foro-text">{msg.texto}</div>
                    {(esAutor(msg) || puedeModerar) && (
                      <div className="foro-message-actions">
                        {esAutor(msg) && (
                          <button onClick={() => iniciarEdicion(msg)}>
                            Editar
                          </button>
                        )}
                        <button onClick={() => handleEliminar(msg.id)}>
                          Eliminar
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            ))
          )}
        </div>

        <div className="foro-input-section">
          <textarea
            className="foro-textarea"
            placeholder="Escribir..."
            value={mensaje}
            onChange={(e) => setMensaje(e.target.value)}
            onKeyDown={handleKeyPress}
            rows={3}
          />
          <button
            className="foro-publish-button"
            onClick={handlePublicar}
            disabled={!mensaje.trim() || publicando}
          >
            {publicando ? 'Publicando...' : 'Publicar'}
          </button>
        </div>
      </div>
    </div>
  );
}
