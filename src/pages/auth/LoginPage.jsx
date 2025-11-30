import React, { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { authService } from '../../services/authService'
import { validateEmail } from '../../utils/formValidation'
import logo from '../../assets/img/logo.svg'

/**
 * LoginPage - Página de inicio de sesión de la aplicación
 *
 * Este componente muestra el formulario de login y maneja todo el proceso
 * de autenticación del usuario.
 *
 * Props:
 * - onLoginSuccess: función que se ejecuta cuando el login es exitoso.
 *   Recibe (userData, token) y actualiza el estado global de la app.
 *
 * Flujo:
 * 1. Usuario llena email y password
 * 2. Al enviar, se valida el formulario
 * 3. Se llama al authService.login() que hace la petición al backend
 * 4. Si es exitoso, se llama a onLoginSuccess() para guardar la sesión
 * 5. Se redirige al usuario a la página que intentaba acceder (o /app por defecto)
 */
function LoginPage({ onLoginSuccess }) {
  // Estado del formulario: guarda email y password que el usuario escribe
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  })

  // Estado de errores por campo: si hay un error en email o password, se guarda aquí
  const [errors, setErrors] = useState({})

  // Estado de carga: true mientras se está enviando la petición al servidor
  const [isLoading, setIsLoading] = useState(false)

  // Error general: mensajes como "credenciales incorrectas" o "error de conexión"
  const [generalError, setGeneralError] = useState('')

  // Hook para navegar a otras páginas después del login
  const navigate = useNavigate()

  // Hook para saber desde qué página llegó el usuario (para redirigirlo después del login)
  const location = useLocation()

  // Extraer la URL desde donde vino el usuario (o usar '/app' por defecto)
  // Esto permite que si intentó acceder a /app/collections sin estar logueado,
  // después del login lo llevemos directamente a /app/collections
  const from = (location.state && location.state.from && location.state.from.pathname) || '/app'

  /**
   * handleChange - Se ejecuta cada vez que el usuario escribe en un campo del formulario
   *
   * Parámetros:
   * - e: evento del input (contiene name y value del campo)
   *
   * Función:
   * - Actualiza el estado formData con el nuevo valor
   * - Limpia el error del campo cuando el usuario empieza a escribir (para mejor UX)
   * - Limpia el error general si existe
   */
  const handleChange = (e) => {
    const { name, value } = e.target

    // Actualizar el valor del campo en el estado
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))

    // Si había un error en este campo específico, lo limpiamos
    // Esto mejora la experiencia porque el error desaparece al empezar a corregir
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }))
    }

    // Si había un error general (como "credenciales incorrectas"), también lo limpiamos
    if (generalError) {
      setGeneralError('')
    }
  }

  /**
   * validateForm - Valida que los campos del formulario sean correctos
   *
   * Retorna: true si todo es válido, false si hay errores
   *
   * Validaciones:
   * - Email: no puede estar vacío y debe tener formato válido (algo@algo.com)
   * - Password: no puede estar vacío
   *
   * Los errores se guardan en el estado 'errors' para mostrarlos en el formulario
   */
  const validateForm = () => {
    const newErrors = {}

    // Validar email
    if (!formData.email.trim()) {
      newErrors.email = 'El email es requerido'
    } else if (!validateEmail(formData.email)) {
      // validateEmail() viene de formValidation.js y valida el formato
      newErrors.email = 'Ingresa un email válido'
    }

    // Validar password
    if (!formData.password.trim()) {
      newErrors.password = 'La contraseña es requerida'
    }

    // Guardar los errores en el estado para mostrarlos en el UI
    setErrors(newErrors)

    // Si no hay errores (objeto vacío), retorna true
    return Object.keys(newErrors).length === 0
  }

  /**
   * handleSubmit - Se ejecuta cuando el usuario hace clic en "Iniciar sesión"
   *
   * Parámetros:
   * - e: evento del formulario (lo usamos para prevenir el comportamiento por defecto)
   *
   * Flujo completo:
   * 1. Prevenir que el navegador recargue la página (comportamiento por defecto de forms)
   * 2. Validar que los campos sean correctos
   * 3. Activar el estado de carga (para mostrar spinner)
   * 4. Llamar al authService.login() que hace la petición al backend
   * 5. Si el login es exitoso:
   *    - Llamar a onLoginSuccess() para guardar la sesión en el estado global
   *    - Navegar a la página que el usuario intentaba acceder
   * 6. Si falla, mostrar un mensaje de error
   * 7. Desactivar el estado de carga
   */
  const handleSubmit = async (e) => {
    // Prevenir que el formulario recargue la página (comportamiento por defecto de HTML)
    e.preventDefault()
    
    // Validar el formulario antes de enviar
    if (!validateForm()) {
      return // Si hay errores, no continuamos
    }

    // Activar estado de carga (se muestra un spinner en el botón)
    setIsLoading(true)

    // Limpiar cualquier error previo
    setGeneralError('')

    try {
      // Llamar al servicio de autenticación que hace la petición POST al backend
      // authService.login() está en services/authService.js
      const result = await authService.login(formData.email, formData.password)

      // Si el login fue exitoso
      if (result.success) {
        // Llamar a la función que viene por props desde App.jsx
        // Esta función actualiza el estado global (user, token, isAuthenticated)
        // y guarda la sesión en localStorage
        onLoginSuccess(result.data.user, result.data.token)

        // Navegar a la página que el usuario intentaba acceder
        // 'replace: true' reemplaza la entrada en el historial para que el botón
        // "atrás" no lo devuelva a la página de login
        navigate(from, { replace: true })
      } else {
        // Si el backend respondió pero las credenciales son incorrectas
        setGeneralError(result.error || 'Email o contraseña incorrectos')
      }
    } catch (error) {
      // Si hubo un error de red o el servidor no responde
      console.error('Login error:', error)
      setGeneralError('Error de conexión. Inténtalo de nuevo.')
    } finally {
      // Siempre desactivar el estado de carga (tanto si fue exitoso como si falló)
      setIsLoading(false)
    }
  }

  return (
    <div className="auth-page min-vh-100 d-flex align-items-center">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-md-6 col-lg-5">
            <div className="card shadow-sm border-0">
              <div className="card-body p-5">

                {/* Logo y título de la aplicación */}
                <div className="text-center mb-4">
                  <Link to="/" className="text-decoration-none">
                    <img src={logo} alt="Bibliofilia" width="48" height="48" className="mb-3" />
                    <h1 className="h3 text-primary fw-bold">Bibliofilia</h1>
                  </Link>
                  <h2 className="h4 text-dark mb-0">Iniciar sesión</h2>
                  <p className="text-muted">Accede a tu biblioteca personal</p>
                </div>

                {/* Mensaje de error general - Solo se muestra si generalError tiene contenido */}
                {/* Este error aparece cuando las credenciales son incorrectas o hay problemas de conexión */}
                {generalError && (
                  <div className="alert alert-danger" role="alert">
                    <i className="bi-exclamation-triangle me-2"></i>
                    {generalError}
                  </div>
                )}

                {/* Formulario de login */}
                <form onSubmit={handleSubmit} noValidate>

                  {/* Campo de email */}
                  <div className="mb-3">
                    <label htmlFor="email" className="form-label">
                      Email <span className="text-danger">*</span>
                    </label>
                    <input
                      type="email"
                      className={`form-control ${errors.email ? 'is-invalid' : ''}`}
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange} // Se ejecuta cada vez que el usuario escribe
                      placeholder="tu@correo.com"
                      required
                      autoComplete="email"
                    />
                    {/* Mostrar mensaje de error específico de email si existe */}
                    {errors.email && (
                      <div className="invalid-feedback">
                        {errors.email}
                      </div>
                    )}
                  </div>

                  {/* Campo de contraseña */}
                  <div className="mb-4">
                    <label htmlFor="password" className="form-label">
                      Contraseña <span className="text-danger">*</span>
                    </label>
                    <input
                      type="password"
                      className={`form-control ${errors.password ? 'is-invalid' : ''}`}
                      id="password"
                      name="password"
                      value={formData.password}
                      onChange={handleChange} // Se ejecuta cada vez que el usuario escribe
                      placeholder="Tu contraseña"
                      required
                      autoComplete="current-password"
                    />
                    {/* Mostrar mensaje de error específico de password si existe */}
                    {errors.password && (
                      <div className="invalid-feedback">
                        {errors.password}
                      </div>
                    )}
                  </div>

                  {/* Botón de enviar */}
                  {/* El botón se deshabilita mientras isLoading es true (durante la petición al servidor) */}
                  <button
                    type="submit"
                    className="btn btn-primary w-100 mb-3"
                    disabled={isLoading}
                  >
                    {/* Mostrar spinner y texto diferente mientras se está cargando */}
                    {isLoading ? (
                      <React.Fragment>
                        <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                        Iniciando sesión...
                      </React.Fragment>
                    ) : (
                      'Iniciar sesión'
                    )}
                  </button>

                  {/* Enlace de "olvidaste contraseña" (deshabilitado, funcionalidad no implementada) */}
                  <div className="text-center mb-3">
                    <button type="button" className="btn btn-link text-decoration-none p-0" disabled>
                      ¿Olvidaste tu contraseña?
                    </button>
                  </div>
                </form>

                {/* Enlace para ir a la página de registro */}
                <div className="text-center">
                  <p className="mb-0">
                    ¿Aún no tienes cuenta?{' '}
                    <Link to="/signup" className="text-decoration-none fw-medium">
                      Regístrate
                    </Link>
                  </p>
                </div>
              </div>
            </div>

            {/* Enlace para volver a la página de inicio (landing) */}
            <div className="text-center mt-3">
              <Link to="/" className="text-muted text-decoration-none">
                <i className="bi-arrow-left me-2"></i>
                Volver al inicio
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default LoginPage
