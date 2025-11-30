import React, { useState, useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { loadSession, saveSession, clearSession } from './utils/sessionStorage'
// Landing components (existing)
import Header from './components/Header'
import Hero from './components/Hero'
import HowItWorks from './components/HowItWorks'
import Signup from './components/Signup'
import FAQ from './components/FAQ'
import Footer from './components/Footer'

// Auth components
import LoginPage from './pages/auth/LoginPage'
import SignupPage from './pages/auth/SignupPage'

// App components
import AppLayout from './components/app/AppLayout'
import Dashboard from './pages/app/Dashboard'
import Library from './pages/app/Library'
import Collections from './pages/app/Collections'
import CollectionDetail from './pages/app/CollectionDetail'
import Sessions from './pages/app/Sessions'
import Statistics from './pages/app/Statistics'
import Profile from './pages/app/Profile'
import data from './data.json'

// Route protection
import ProtectedRoute from './components/auth/ProtectedRoute'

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

function App() {
  // Estado de sesión
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  // Cargar sesión desde localStorage al montar la app
  useEffect(() => {
    const { token: savedToken, user: savedUser } = loadSession()

    if (savedToken && savedUser) {
      setToken(savedToken)
      setUser(savedUser)
      setIsAuthenticated(true)
    }

    setIsLoading(false)
  }, [])

  /**
   * Maneja el inicio de sesión exitoso
   * @param {object} userData - Datos del usuario
   * @param {string} authToken - Token de autenticación
   */
  const handleLoginSuccess = (userData, authToken) => {
    // Actualizar estado
    setUser(userData)
    setToken(authToken)
    setIsAuthenticated(true)

    // Persistir en localStorage
    saveSession(authToken, userData)
  }

  /**
   * Maneja el cierre de sesión
   */
  const handleLogout = () => {
    // Limpiar estado
    setUser(null)
    setToken(null)
    setIsAuthenticated(false)

    // Limpiar localStorage
    clearSession()
  }

  /**
   * Actualiza los datos del usuario
   * @param {object} updatedUser - Datos actualizados del usuario
   */
  const handleUpdateUser = (updatedUser) => {
    setUser(updatedUser)
    saveSession(token, updatedUser)
  }

  // Mostrar spinner mientras carga la sesión inicial
  if (isLoading) {
    return (
      <div className="d-flex justify-content-center align-items-center min-vh-100">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Cargando...</span>
        </div>
      </div>
    )
  }

  return (
    <Routes>
      {/* Landing page */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/terminos" element={<Navigate to="/terminos.html" replace />} />

      {/* Auth routes */}
      <Route
        path="/login"
        element={<LoginPage onLoginSuccess={handleLoginSuccess} />}
      />
      <Route path="/signup" element={<SignupPage />} />

      {/* Protected app routes */}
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
        <Route index element={<Navigate to="/app/library" replace />} />
        <Route
          path="library"
          element={<Library user={user} token={token} />}
        />
        <Route
          path="collections"
          element={<Collections user={user} token={token} />}
        />
        <Route
          path="collections/:id"
          element={<CollectionDetail user={user} token={token} />}
        />
        <Route
          path="sessions"
          element={<Sessions user={user} token={token} />}
        />
        <Route
          path="statistics"
          element={<Statistics user={user} token={token} />}
        />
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

      {/* Catch all - redirect to landing */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
