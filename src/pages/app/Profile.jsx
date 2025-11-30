import React, { useState } from 'react'
import { authService } from '../../services/authService'
import { validateEmail, validateName } from '../../utils/formValidation'

function Profile({ user, token, onLogout, onUpdateUser }) {
  const [isEditing, setIsEditing] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || ''
  })
  const [errors, setErrors] = useState({})

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))

    // Clear field error
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }))
    }

    // Clear messages
    if (error) setError('')
    if (success) setSuccess('')
  }

  const validateForm = () => {
    const newErrors = {}

    if (!validateName(formData.name)) {
      newErrors.name = 'Indica nombre y apellido'
    }

    if (!validateEmail(formData.email)) {
      newErrors.email = 'Ingresa un email válido'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!validateForm()) return

    setIsLoading(true)
    setError('')
    setSuccess('')

    try {
      const userData = {
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase()
      }

      const result = await authService.updateUser(token, userData)
      
      if (result.success) {
        onUpdateUser(result.data)
        setSuccess('Perfil actualizado correctamente')
        setIsEditing(false)
      } else {
        setError(result.error)
      }
    } catch (error) {
      console.error('Update profile error:', error)
      setError('Error al actualizar el perfil')
    } finally {
      setIsLoading(false)
    }
  }

  const handleCancel = () => {
    setFormData({
      name: user?.name || '',
      email: user?.email || ''
    })
    setErrors({})
    setError('')
    setSuccess('')
    setIsEditing(false)
  }

  const handleLogout = () => {
    if (window.confirm('¿Estás seguro de que quieres cerrar sesión?')) {
      onLogout()
    }
  }

  return (
    <div className="profile py-4">
      <div className="container-fluid">
        <div className="row justify-content-center">
          <div className="col-lg-8">
            {/* Header */}
            <div className="mb-4">
              <h1 className="h2 mb-1">Mi perfil</h1>
              <p className="text-muted mb-0">
                Gestiona tu información personal
              </p>
            </div>

            {/* Profile card */}
            <div className="card border-0 shadow-sm">
              <div className="card-body p-4">
                {/* Avatar section */}
                <div className="text-center mb-4">
                  <div className="avatar-placeholder bg-primary bg-opacity-10 rounded-circle d-inline-flex align-items-center justify-content-center mb-3">
                    <i className="bi-person-fill text-primary display-4"></i>
                  </div>
                  <h3 className="h4 mb-1">{user && user.name}</h3>
                  <p className="text-muted mb-0">{user && user.email}</p>
                </div>

                {/* Messages */}
                {error && (
                  <div className="alert alert-danger" role="alert">
                    <i className="bi-exclamation-triangle me-2"></i>
                    {error}
                  </div>
                )}

                {success && (
                  <div className="alert alert-success" role="alert">
                    <i className="bi-check-circle me-2"></i>
                    {success}
                  </div>
                )}

                {/* Profile form */}
                <form onSubmit={handleSubmit}>
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label htmlFor="name" className="form-label">
                        Nombre completo
                      </label>
                      <input
                        type="text"
                        className={`form-control ${errors.name ? 'is-invalid' : ''}`}
                        id="name"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        disabled={!isEditing}
                        required
                      />
                      {errors.name && (
                        <div className="invalid-feedback">{errors.name}</div>
                      )}
                    </div>

                    <div className="col-md-6 mb-3">
                      <label htmlFor="email" className="form-label">
                        Email
                      </label>
                      <input
                        type="email"
                        className={`form-control ${errors.email ? 'is-invalid' : ''}`}
                        id="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        disabled={!isEditing}
                        required
                      />
                      {errors.email && (
                        <div className="invalid-feedback">{errors.email}</div>
                      )}
                    </div>
                  </div>

                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Rol</label>
                      <input
                        type="text"
                        className="form-control"
                        value={user && user.role || 'Usuario'}
                        disabled
                        readOnly
                      />
                      <div className="form-text">
                        El rol no se puede modificar
                      </div>
                    </div>

                    <div className="col-md-6 mb-3">
                      <label className="form-label">Miembro desde</label>
                      <input
                        type="text"
                        className="form-control"
                        value={user && user.createdAt ? new Date(user.createdAt).toLocaleDateString('es-ES') : 'No disponible'}
                        disabled
                        readOnly
                      />
                    </div>
                  </div>

                  {/* Action buttons */}
                  <div className="d-flex gap-2 justify-content-end">
                    {isEditing ? (
                      <div>
                        <button
                          type="button"
                          className="btn btn-outline-secondary"
                          onClick={handleCancel}
                          disabled={isLoading}
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          className="btn btn-primary"
                          disabled={isLoading}
                        >
                          {isLoading ? (
                            <div>
                              <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                              Guardando...
                            </div>
                          ) : (
                            <div>
                              <i className="bi-check-lg me-2"></i>
                              Guardar cambios
                            </div>
                          )}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => setIsEditing(true)}
                      >
                        <i className="bi-pencil me-2"></i>
                        Editar perfil
                      </button>
                    )}
                  </div>
                </form>
              </div>
            </div>

            {/* Account actions */}
            <div className="card border-0 shadow-sm mt-4">
              <div className="card-header bg-transparent border-0">
                <h2 className="h5 mb-0">Acciones de cuenta</h2>
              </div>
              <div className="card-body">
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <h6 className="mb-1">Cerrar sesión</h6>
                    <p className="text-muted mb-0">
                      Cierra tu sesión actual en este dispositivo
                    </p>
                  </div>
                  <button
                    className="btn btn-outline-danger"
                    onClick={handleLogout}
                  >
                    <i className="bi-box-arrow-right me-2"></i>
                    Cerrar sesión
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Profile
