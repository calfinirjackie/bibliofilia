import React, { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { authService } from '../../services/authService'
import { validateEmail } from '../../utils/formValidation'
import logo from '../../assets/img/logo.svg'

function LoginPage({ onLoginSuccess }) {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  })
  const [errors, setErrors] = useState({})
  const [isLoading, setIsLoading] = useState(false)
  const [generalError, setGeneralError] = useState('')

  const navigate = useNavigate()
  const location = useLocation()

  const from = (location.state && location.state.from && location.state.from.pathname) || '/app'

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))

    // Clear field error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }))
    }

    // Clear general error
    if (generalError) {
      setGeneralError('')
    }
  }

  const validateForm = () => {
    const newErrors = {}

    if (!formData.email.trim()) {
      newErrors.email = 'El email es requerido'
    } else if (!validateEmail(formData.email)) {
      newErrors.email = 'Ingresa un email válido'
    }

    if (!formData.password.trim()) {
      newErrors.password = 'La contraseña es requerida'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!validateForm()) {
      return
    }

    setIsLoading(true)
    setGeneralError('')

    try {
      const result = await authService.login(formData.email, formData.password)

      if (result.success) {
        // Llamar a la función de login exitoso pasada por props
        onLoginSuccess(result.data.user, result.data.token)
        // Navegar a la ruta protegida
        navigate(from, { replace: true })
      } else {
        setGeneralError(result.error || 'Email o contraseña incorrectos')
      }
    } catch (error) {
      console.error('Login error:', error)
      setGeneralError('Error de conexión. Inténtalo de nuevo.')
    } finally {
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
                {/* Logo and title */}
                <div className="text-center mb-4">
                  <Link to="/" className="text-decoration-none">
                    <img src={logo} alt="Bibliofilia" width="48" height="48" className="mb-3" />
                    <h1 className="h3 text-primary fw-bold">Bibliofilia</h1>
                  </Link>
                  <h2 className="h4 text-dark mb-0">Iniciar sesión</h2>
                  <p className="text-muted">Accede a tu biblioteca personal</p>
                </div>

                {/* General error */}
                {generalError && (
                  <div className="alert alert-danger" role="alert">
                    <i className="bi-exclamation-triangle me-2"></i>
                    {generalError}
                  </div>
                )}

                {/* Login form */}
                <form onSubmit={handleSubmit} noValidate>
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
                      onChange={handleChange}
                      placeholder="tu@correo.com"
                      required
                      autoComplete="email"
                    />
                    {errors.email && (
                      <div className="invalid-feedback">
                        {errors.email}
                      </div>
                    )}
                  </div>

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
                      onChange={handleChange}
                      placeholder="Tu contraseña"
                      required
                      autoComplete="current-password"
                    />
                    {errors.password && (
                      <div className="invalid-feedback">
                        {errors.password}
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="btn btn-primary w-100 mb-3"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <React.Fragment>
                        <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                        Iniciando sesión...
                      </React.Fragment>
                    ) : (
                      'Iniciar sesión'
                    )}
                  </button>

                  {/* Forgot password placeholder */}
                  <div className="text-center mb-3">
                    <button type="button" className="btn btn-link text-decoration-none p-0" disabled>
                      ¿Olvidaste tu contraseña?
                    </button>
                  </div>
                </form>

                {/* Sign up link */}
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

            {/* Back to home */}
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
