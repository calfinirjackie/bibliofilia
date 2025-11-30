import React, { useState, useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { loadSession, saveSession, clearSession } from './utils/sessionStorage'

// Componentes de la landing page (página principal pública)
import Header from './components/Header'
import Hero from './components/Hero'
import HowItWorks from './components/HowItWorks'
import Signup from './components/Signup'
import FAQ from './components/FAQ'
import Footer from './components/Footer'

// Componentes de autenticación
import LoginPage from './pages/auth/LoginPage'
import SignupPage from './pages/auth/SignupPage'

// Componentes de la aplicación (área privada)
import AppLayout from './components/app/AppLayout'
import Dashboard from './pages/app/Dashboard'
import Library from './pages/app/Library'
import Collections from './pages/app/Collections'
import CollectionDetail from './pages/app/CollectionDetail'
import Sessions from './pages/app/Sessions'
import Statistics from './pages/app/Statistics'
import Profile from './pages/app/Profile'
import data from './data.json'

// Componente para proteger rutas privadas
import ProtectedRoute from './components/auth/ProtectedRoute'

/**
 * LandingPage - Página principal pública que ven los usuarios no autenticados
 *
 * Combina todos los componentes de marketing: header, hero, cómo funciona,
 * registro, FAQ y footer.
 */
function LandingPage() {
  return (
    <React.Fragment>
      <Header />
      <main id="main-content">
        <Hero />
        <HowItWorks steps={data.howItWorks} />
        <Signup />
        <FAQ faqs={data.faq} />
      </main>
      <Footer />
    </React.Fragment>
  )
}

/**
 * App - Componente principal de la aplicación
 *
 * Este componente maneja:
 * 1. El estado global de autenticación (usuario, token, isAuthenticated)
 * 2. La persistencia de la sesión en localStorage
 * 3. Las rutas públicas y privadas de la aplicación
 * 4. La carga inicial de la sesión al abrir la app
 *
 * Estructura de rutas:
 * - Públicas: / (landing), /login, /signup
 * - Privadas: /app/* (todas las páginas de la aplicación requieren login)
 */
function App() {
  // ===== ESTADO GLOBAL DE AUTENTICACIÓN =====

  // isAuthenticated: indica si el usuario ha iniciado sesión
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  // user: datos del usuario actual { id, name, email, role, password }
  const [user, setUser] = useState(null)

  // token: token JWT para autenticar peticiones al backend
  const [token, setToken] = useState(null)

  // isLoading: indica si estamos verificando la sesión guardada en localStorage
  // Esto evita mostrar contenido incorrecto mientras se carga la sesión inicial
  // isLoading: indica si estamos verificando la sesión guardada en localStorage
  // Esto evita mostrar contenido incorrecto mientras se carga la sesión inicial
  const [isLoading, setIsLoading] = useState(true)

  // ===== EFECTO: CARGAR SESIÓN AL INICIAR LA APP =====

  /**
   * Este useEffect se ejecuta UNA SOLA VEZ al montar el componente App
   * (cuando la aplicación se carga por primera vez o se recarga la página)
   *
   * Propósito:
   * Verificar si existe una sesión guardada en localStorage para mantener
   * al usuario logueado entre recargas de página.
   *
   * Flujo:
   * 1. Llama a loadSession() que lee token y user desde localStorage
   * 2. Si existen, actualiza el estado para marcar al usuario como autenticado
   * 3. Desactiva el estado de carga para mostrar la interfaz
   */
  useEffect(() => {
    // Intentar cargar la sesión desde localStorage
    const { token: savedToken, user: savedUser } = loadSession()

    // Si encontramos token y usuario guardados, restaurar la sesión
    if (savedToken && savedUser) {
      setToken(savedToken)
      setUser(savedUser)
      setIsAuthenticated(true)
    }

    // Terminar la carga inicial (ahora podemos mostrar la interfaz)
    setIsLoading(false)
  }, []) // Array vacío = solo se ejecuta al montar el componente

  // ===== FUNCIONES DE MANEJO DE AUTENTICACIÓN =====

  /**
   * handleLoginSuccess - Se ejecuta cuando el usuario inicia sesión exitosamente
   *
   * Parámetros:
   * - userData: objeto con los datos del usuario { id, name, email, role, password }
   * - authToken: token JWT recibido del backend
   *
   * Función:
   * 1. Actualiza el estado global de la app con los datos del usuario y el token
   * 2. Marca al usuario como autenticado
   * 3. Guarda la sesión en localStorage para mantenerla entre recargas
   *
   * Esta función se pasa como prop a LoginPage, que la llama después de
   * que el backend confirme las credenciales.
   */
  const handleLoginSuccess = (userData, authToken) => {
    // Actualizar estado de la aplicación
    setUser(userData)
    setToken(authToken)
    setIsAuthenticated(true)

    // Persistir la sesión en localStorage
    // Esto permite que la sesión persista aunque el usuario recargue la página
    saveSession(authToken, userData)
  }

  /**
   * handleLogout - Se ejecuta cuando el usuario cierra sesión
   *
   * Función:
   * 1. Limpia todo el estado de autenticación (user, token, isAuthenticated)
   * 2. Elimina la sesión guardada en localStorage
   *
   * Esta función se pasa como prop a AppLayout y Profile, donde hay botones
   * de "Cerrar sesión".
   *
   * Después de ejecutarse, el usuario será redirigido automáticamente al login
   * porque ProtectedRoute detectará que isAuthenticated es false.
   */
  const handleLogout = () => {
    // Limpiar estado de la aplicación
    setUser(null)
    setToken(null)
    setIsAuthenticated(false)

    // Limpiar localStorage
    clearSession()
  }

  /**
   * handleUpdateUser - Se ejecuta cuando el usuario actualiza su perfil
   *
   * Parámetros:
   * - updatedUser: objeto con los datos actualizados del usuario
   *
   * Función:
   * 1. Actualiza el estado del usuario en la aplicación
   * 2. Actualiza la sesión guardada en localStorage
   *
   * Esta función se pasa como prop a Profile, que la llama después de que
   * el backend confirme la actualización de datos.
   */
  const handleUpdateUser = (updatedUser) => {
    setUser(updatedUser)
    // Actualizar también en localStorage manteniendo el token actual
    saveSession(token, updatedUser)
  }

  // ===== SPINNER DE CARGA INICIAL =====

  // Mientras se verifica la sesión guardada, mostrar un spinner
  // Esto evita que el usuario vea un flash de contenido incorrecto
  if (isLoading) {
    return (
      <div className="d-flex justify-content-center align-items-center min-vh-100">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Cargando...</span>
        </div>
      </div>
    )
  }

  // ===== DEFINICIÓN DE RUTAS =====

  return (
    <Routes>
      {/* ===== RUTAS PÚBLICAS ===== */}

      {/* Ruta principal: Landing page con información de la app */}
      <Route path="/" element={<LandingPage />} />

      {/* Ruta de términos y condiciones (redirige al HTML estático) */}
      <Route path="/terminos" element={<Navigate to="/terminos.html" replace />} />

      {/* ===== RUTAS DE AUTENTICACIÓN ===== */}

      {/* Página de inicio de sesión
          Le pasamos handleLoginSuccess para que actualice el estado cuando el login sea exitoso */}
      <Route
        path="/login"
        element={<LoginPage onLoginSuccess={handleLoginSuccess} />}
      />

      {/* Página de registro de nuevos usuarios */}
      <Route path="/signup" element={<SignupPage />} />

      {/* ===== RUTAS PRIVADAS DE LA APLICACIÓN ===== */}

      {/* Todas las rutas bajo /app/* están protegidas por ProtectedRoute
          Solo usuarios autenticados pueden acceder a ellas

          AppLayout es el componente "envolvente" que muestra el header,
          sidebar y área de contenido de la aplicación.
          Las rutas hijas se renderizan dentro de AppLayout mediante <Outlet /> */}
      <Route
        path="/app"
        element={
          <ProtectedRoute isAuthenticated={isAuthenticated} isLoading={isLoading}>
            <AppLayout
              user={user}
              token={token}
              onLogout={handleLogout}
              onUpdateUser={handleUpdateUser}
            />
          </ProtectedRoute>
        }
      >
        {/* Ruta índice: al acceder a /app redirige a /app/library */}
        <Route index element={<Navigate to="/app/library" replace />} />

        {/* Biblioteca: muestra todos los libros del usuario */}
        <Route
          path="library"
          element={<Library user={user} token={token} />}
        />

        {/* Colecciones: muestra las colecciones de libros creadas por el usuario */}
        <Route
          path="collections"
          element={<Collections user={user} token={token} />}
        />

        {/* Detalle de una colección específica */}
        <Route
          path="collections/:id"
          element={<CollectionDetail user={user} token={token} />}
        />

        {/* Sesiones de lectura: muestra el historial de lecturas */}
        <Route
          path="sessions"
          element={<Sessions user={user} token={token} />}
        />

        {/* Estadísticas: muestra gráficos y métricas de lectura */}
        <Route
          path="statistics"
          element={<Statistics user={user} token={token} />}
        />

        {/* Perfil de usuario: permite editar datos y cerrar sesión */}
        <Route
          path="profile"
          element={
            <Profile
              user={user}
              token={token}
              onLogout={handleLogout}
              onUpdateUser={handleUpdateUser}
            />
          }
        />
      </Route>

      {/* ===== RUTA CATCH-ALL ===== */}

      {/* Cualquier ruta no definida redirige a la landing page */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
