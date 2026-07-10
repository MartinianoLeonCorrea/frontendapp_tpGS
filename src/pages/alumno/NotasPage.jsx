// src/pages/alumno/NotasPage.jsx
import React, { useEffect, useState } from 'react';
import { useUser } from '../../context/UserContext';

function getFechaExamen(examen) {
  return examen?.fecha_examen || examen?.fechaExamen || null;
}

function NotasPage() {
  const { dni } = useUser();
  const [evaluaciones, setEvaluaciones] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchEvaluaciones() {
      if (!dni) {
        console.log('DNI no disponible, no se pueden cargar las evaluaciones.');
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);

        // 1. Obtener alumno para resolver curso
        const alumnoRes = await fetch(`/api/personas/${dni}`);
        if (!alumnoRes.ok) throw new Error('Error al cargar el alumno');
        const alumnoData = await alumnoRes.json();
        const cursoId = alumnoData.data?.curso?.id;

        if (!cursoId) {
          console.error('No se encontró cursoId para el alumno');
          setEvaluaciones([]);
          return;
        }

        // 2. Obtener dictados y quedarse con los del curso del alumno
        const dictadosRes = await fetch('/api/dictados');
        if (!dictadosRes.ok) throw new Error('Error al cargar dictados');
        const dictadosData = await dictadosRes.json();
        const dictados = Array.isArray(dictadosData.data)
          ? dictadosData.data
          : [];
        const dictadosDelCurso = dictados.filter(
          (dictado) => Number(dictado?.curso?.id) === Number(cursoId),
        );

        // 3. Construir un mapa examenId -> metadata (materia, tema, fecha)
        const examenMetaMap = new Map();

        for (const dictado of dictadosDelCurso) {
          let examenesDictado = Array.isArray(dictado.examenes)
            ? dictado.examenes
            : [];

          if (examenesDictado.length === 0) {
            const examenesRes = await fetch(
              `/api/examenes?dictadoId=${dictado.id}`,
            );
            if (examenesRes.ok) {
              const examenesData = await examenesRes.json();
              examenesDictado = Array.isArray(examenesData.data)
                ? examenesData.data
                : [];
            }
          }

          examenesDictado.forEach((examen) => {
            examenMetaMap.set(Number(examen.id), {
              materiaNombre: dictado?.materia?.nombre || 'Sin materia',
              temas: examen?.temas || 'Sin tema',
              fechaExamen: getFechaExamen(examen),
            });
          });
        }

        // 4. Obtener evaluaciones del alumno desde el endpoint específico
        // para evitar el query endpoint general que actualmente falla.
        const evalRes = await fetch(`/api/evaluaciones/alumno/${dni}`);
        if (!evalRes.ok) throw new Error('Error al cargar evaluaciones');
        const evalData = await evalRes.json();
        const evals = Array.isArray(evalData.data) ? evalData.data : [];

        // 5. Enriquecer evaluaciones con metadata de exámenes del curso
        const evaluacionesNormalizadas = evals.map((evaluacion) => {
          const examenId = Number(
            evaluacion?.examen?.id ?? evaluacion?.examenId,
          );
          const meta = examenMetaMap.get(examenId);

          return {
            ...evaluacion,
            examen: {
              ...(evaluacion.examen || {}),
              temas: evaluacion?.examen?.temas || meta?.temas || 'Sin tema',
              fechaExamen:
                getFechaExamen(evaluacion?.examen) || meta?.fechaExamen || null,
              materiaNombre:
                evaluacion?.examen?.dictado?.materia?.nombre ||
                meta?.materiaNombre ||
                'Sin materia',
            },
          };
        });

        setEvaluaciones(evaluacionesNormalizadas);
      } catch (error) {
        console.error('Error al obtener las evaluaciones:', error);
        setEvaluaciones([]);
      } finally {
        setIsLoading(false);
      }
    }

    fetchEvaluaciones();
  }, [dni]);

  return (
    <div className="notas-page">
      <div className="notas-listado">
        {isLoading ? (
          <p>Cargando evaluaciones...</p>
        ) : evaluaciones.length === 0 ? (
          <p>No hay evaluaciones disponibles.</p>
        ) : (
          <ul>
            {evaluaciones.map((evaluacion) => (
              <li key={evaluacion.id} className="evaluacion-item">
                <strong>Materia:</strong>{' '}
                {evaluacion.examen?.materiaNombre || 'Sin materia'}
                <br />
                <strong>Tema:</strong> {evaluacion.examen?.temas || 'Sin tema'}
                <br />
                <strong>Nota:</strong> {evaluacion.nota ?? 'Sin nota'}
                <br />
                {evaluacion.observacion && (
                  <>
                    <strong>Observaciones:</strong> {evaluacion.observacion}
                    <br />
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default NotasPage;
