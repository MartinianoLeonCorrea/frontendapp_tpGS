// src/context/UserProvider.jsx
import { useState, useEffect } from 'react';
import { UserContext } from './UserContext';

export const UserProvider = ({ children }) => {
  const [userId, setUserId] = useState(null);
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(false);

  const normalizeUserData = (data) => {
    if (!data) return null;

    const dni = data.persona?.dni ?? data.dni ?? null;

    return {
      ...data,
      dni,
    };
  };

  const login = (userOrDni, token = null, role = null) => {
    const isUserObject =
      userOrDni !== null &&
      typeof userOrDni === 'object' &&
      !Array.isArray(userOrDni);

    const resolvedUserData = isUserObject
      ? normalizeUserData(userOrDni)
      : normalizeUserData({
          id: typeof userOrDni === 'number' ? userOrDni : null,
          dni: typeof userOrDni === 'number' ? userOrDni : null,
          persona: {
            dni: typeof userOrDni === 'number' ? userOrDni : null,
            tipo: role || null,
          },
        });

    setUserId(resolvedUserData?.id ?? resolvedUserData?.dni ?? null);
    setUserData(resolvedUserData);

    if (token) {
      localStorage.setItem('token', token);
    }

    if (resolvedUserData?.id !== undefined && resolvedUserData?.id !== null) {
      localStorage.setItem('userId', String(resolvedUserData.id));
    }

    if (resolvedUserData) {
      localStorage.setItem('userData', JSON.stringify(resolvedUserData));
    }

    const resolvedRole =
      resolvedUserData?.persona?.tipo || resolvedUserData?.tipo || role || null;

    if (resolvedRole) {
      localStorage.setItem('userRole', resolvedRole);
    }

    return resolvedUserData;
  };

  // Verificar si hay un usuario guardado al cargar la aplicación
  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    const savedUserData = localStorage.getItem('userData');

    if (savedToken && savedUserData) {
      try {
        const parsedData = JSON.parse(savedUserData);
        const normalizedData = normalizeUserData(parsedData);
        setUserId(normalizedData?.id ?? normalizedData?.dni ?? null);
        setUserData(normalizedData);
      } catch (error) {
        console.error('Error al cargar datos guardados:', error);
        logout();
      }
    }
  }, []);

  // Función para hacer logout
  const logout = () => {
    setUserId(null);
    setUserData(null);
    localStorage.removeItem('userId');
    localStorage.removeItem('userData');
    localStorage.removeItem('token');
    localStorage.removeItem('userRole');
  };

  const value = {
    userId,
    userData,
    dni: userData?.persona?.dni ?? userData?.dni ?? null,
    loading,
    login,
    logout,
    isLoggedIn: !!userId,
    isAlumno: userData?.persona?.tipo === 'alumno',
    isDocente: userData?.persona?.tipo === 'docente',
  };

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
};
