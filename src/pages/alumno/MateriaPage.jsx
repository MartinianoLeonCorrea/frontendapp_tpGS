import { useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import Foro from '../../components/Foro';
import Avisos from '../../components/Avisos';
import '../../App.css';

function MaterialSection({ dictadoId }) {
  const [materiales, setMateriales] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchMateriales = async () => {
      try {
        const res = await fetch(`/api/materiales/dictado/${dictadoId}`);
        const data = await res.json();
        setMateriales(data.data || []);
      } catch (error) {
        console.error('Error al cargar materiales:', error);
      } finally {
        setIsLoading(false);
      }
    };

    if (dictadoId) fetchMateriales();
  }, [dictadoId]);

  const iconoTipo = (tipo) => {
    const iconos = { pdf: '📄', video: '🎥', link: '🔗', otro: '📎' };
    return iconos[tipo] || '📎';
  };

  if (isLoading) {
    return (
      <div className="card material-section">
        <h3 className="material-title">Material:</h3>
        <p>Cargando materiales...</p>
      </div>
    );
  }

  return (
    <div className="card material-section">
      <h3 className="material-title">Material:</h3>
      {materiales.length === 0 ? (
        <p>No hay materiales disponibles.</p>
      ) : (
        <ul className="materiales-list">
          {materiales.map((material) => (
            <li key={material.id} className="material-item">
              <span className="material-icono">{iconoTipo(material.tipo)}</span>
              <div className="material-info">
                <a
                  href={material.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="material-titulo"
                >
                  {material.titulo}
                </a>
                {material.descripcion && (
                  <p className="material-descripcion">{material.descripcion}</p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function MateriaPage() {
  const { state } = useLocation();
  const subjectId = state?.subjectId;
  const dni = state?.dni;
  const [materia, setMateria] = useState(null);
  const [dictado, setDictado] = useState(null);
  const [examenes, setExamenes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const getFechaExamen = (examen) =>
    examen?.fecha_examen || examen?.fechaExamen;

  useEffect(() => {
    if (!subjectId || !dni) {
      setIsLoading(false);
      return;
    }

    const fetchData = async () => {
      try {
        // 1. Obtener el alumno y su curso
        const alumnoRes = await fetch(`/api/personas/${dni}`);
        const alumnoData = await alumnoRes.json();
        const cursoId = alumnoData.data?.curso?.id;

        if (!cursoId) {
          console.error('No se encontró cursoId para el alumno');
          setIsLoading(false);
          return;
        }

        // 2. Buscar el dictado de la materia para el curso del alumno
        const dictadoRes = await fetch(
          `/api/dictados/by-curso-materia?cursoId=${cursoId}&materiaId=${subjectId}`,
        );
        const dictadoData = await dictadoRes.json();
        const dictadoEncontrado = dictadoData.data?.[0];

        if (!dictadoEncontrado) {
          console.error('No se encontró dictado para esta materia y curso');
          setIsLoading(false);
          return;
        }

        setDictado(dictadoEncontrado);

        // 3. Obtener la materia
        const materiaRes = await fetch(`/api/materias/${subjectId}`);
        const materiaData = await materiaRes.json();
        setMateria(materiaData.data);

        // 4. Los exámenes ya vienen incluidos en el dictado
        console.log('Dictado completo:', dictadoEncontrado);
        console.log('Exámenes del dictado:', dictadoEncontrado.examenes);

        // Si los exámenes vienen en el dictado, usarlos directamente
        if (
          dictadoEncontrado.examenes &&
          Array.isArray(dictadoEncontrado.examenes)
        ) {
          setExamenes(dictadoEncontrado.examenes);
        } else {
          // Si no vienen, hacer petición adicional
          console.log(
            'Buscando exámenes para dictadoId:',
            dictadoEncontrado.id,
          );
          const examenesRes = await fetch(
            `/api/examenes?dictadoId=${dictadoEncontrado.id}`,
          );
          const examenesData = await examenesRes.json();

          console.log('Respuesta de exámenes:', examenesData);
          setExamenes(examenesData.data || []);
        }
      } catch (error) {
        console.error('Error al cargar datos:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [subjectId, dni]);

  if (!subjectId || !dni) {
    return <div>No se seleccionó materia o alumno.</div>;
  }

  if (isLoading) {
    return <div>Cargando materia...</div>;
  }

  if (!materia || !dictado) {
    return <div>No se encontró información de la materia.</div>;
  }

  function formatFecha(fechaISO) {
    if (!fechaISO) return '';
    const fecha = new Date(fechaISO);
    const dia = String(fecha.getDate()).padStart(2, '0');
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const anio = fecha.getFullYear();
    return `${dia}/${mes}/${anio}`;
  }

  return (
    <div className="materia-page">
      <div className="materia-content">
        {/* Información básica */}
        <div className="card profesor-info">
          <span className="profesor-label">Profesor: </span>
          <span className="profesor-name">
            {dictado.docente
              ? `${dictado.docente.nombre} ${dictado.docente.apellido}`
              : 'Sin docente asignado'}
          </span>
        </div>

        <div className="card descripcion-section">
          <label className="descripcion-label">Descripción:</label>
          <div className="descripcion-text">
            {materia.descripcion || 'Sin descripción'}
          </div>
        </div>

        {/* Exámenes */}
        <div className="card examenes-section">
          <h3 className="examenes-title">Exámenes:</h3>
          <ul className="examenes-list">
            {Array.isArray(examenes) && examenes.length > 0 ? (
              (() => {
                const proximos = examenes
                  .filter((ex) => {
                    const fecha = new Date(getFechaExamen(ex));
                    return (
                      !Number.isNaN(fecha.getTime()) && fecha >= new Date()
                    );
                  })
                  .sort(
                    (a, b) =>
                      new Date(getFechaExamen(a)) - new Date(getFechaExamen(b)),
                  );

                if (proximos.length === 0) {
                  return (
                    <li className="examen-item">
                      No hay exámenes programados.
                    </li>
                  );
                }

                return proximos.map((examen) => (
                  <li key={examen.id} className="examen-item">
                    {examen.temas} - {formatFecha(getFechaExamen(examen))}
                  </li>
                ));
              })()
            ) : (
              <li className="examen-item">No hay exámenes programados.</li>
            )}
          </ul>
        </div>

        {/* Material */}
        <MaterialSection dictadoId={dictado.id} />

        {/* Avisos del dictado */}
        <Avisos dictadoId={dictado.id} />
      </div>

      {/* Foro - Sidebar derecho */}
      <div className="foro-sidebar">
        <Foro dictadoId={dictado.id} />
      </div>
    </div>
  );
}

export default MateriaPage;
