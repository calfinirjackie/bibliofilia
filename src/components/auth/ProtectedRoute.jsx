import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'

/**
 * ProtectedRoute - Componente que protege rutas de usuarios no autenticados
 *
 * Este componente actúa como un "guardia" en las rutas de la aplicación.
 * Solo permite acceder a su contenido si el usuario está autenticado.
 *
 * Props:
 * - children: El componente o contenido que se debe mostrar si el usuario está autenticado
 * - isAuthenticated: boolean que indica si el usuario inició sesión
 * - isLoading: boolean que indica si aún se está verificando la sesión
 *
 * Comportamiento:
 * 1. Si isLoading es true: Muestra un spinner mientras se carga la sesión
 * 2. Si isAuthenticated es false: Redirige al login guardando la URL que intentó acceder
 * 3. Si isAuthenticated es true: Muestra el contenido (children)
 *
 * Uso:
 * En App.jsx, este componente envuelve todas las rutas de /app/* para que
 * solo usuarios logueados puedan acceder a ellas.
 */
function ProtectedRoute({ children, isAuthenticated, isLoading }) {
  // Obtener la ubicación actual para guardarla y redirigir después del login
  const location = useLocation()

  // Si aún estamos verificando la sesión (ej: al cargar la app por primera vez)
  // mostramos un spinner de carga
  if (isLoading) {
    return (
      <div className="d-flex justify-content-center align-items-center min-vh-100">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Cargando...</span>
        </div>
      </div>
    )
  }

  // Si el usuario NO está autenticado, lo redirigimos al login
  if (!isAuthenticated) {
    // Guardamos la ubicación actual en 'state' para que LoginPage sepa
    // a dónde redirigir después de un login exitoso
    // Ejemplo: si intentó acceder a /app/collections, después del login
    // lo llevaremos directamente allí
    // 'replace: true' reemplaza la entrada del historial para que el botón
    // "atrás" no lo devuelva a esta página protegida
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  // Si el usuario está autenticado, mostramos el contenido
  return children
}

export default ProtectedRoute
