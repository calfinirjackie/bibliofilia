import React, { useState } from 'react'
import { authService } from '../../services/authService'
import { validateName } from '../../utils/formValidation'

/**
 * Profile - Componente de perfil de usuario
 *
 * Permite al usuario:
 * - Ver su información personal (nombre, email, rol, fecha de registro)
 * - Editar su nombre completo
 * - Cerrar sesión
 *
 * Props:
 * - user: objeto con los datos del usuario actual { id, name, email, role, createdAt }
 * - token: token JWT necesario para hacer peticiones autenticadas al backend
 * - onLogout: función callback para cerrar sesión (limpia estado y localStorage)
 * - onUpdateUser: función callback para actualizar los datos del usuario en App.jsx
 *
 * NOTA IMPORTANTE: El email NO es editable según las restricciones del backend.
 * Solo se puede modificar el nombre del usuario.
 */
function Profile({ user, token, onLogout, onUpdateUser }) {
  // ===== ESTADOS DEL COMPONENTE =====

  // isEditing: controla si el formulario está en modo edición o solo lectura
  const [isEditing, setIsEditing] = useState(false)

  // isLoading: indica si estamos esperando la respuesta del servidor al guardar
  const [isLoading, setIsLoading] = useState(false)

  // error: mensaje de error a mostrar (ej: "Error al actualizar el perfil")
  const [error, setError] = useState('')

  // success: mensaje de éxito a mostrar (ej: "Perfil actualizado correctamente")
  const [success, setSuccess] = useState('')
  
  // formData: contiene los valores actuales de los campos del formulario
  // NOTA: Aunque email está aquí, NO se puede modificar en el backend
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '' // Solo para mostrar, no para editar
  })

  // errors: objeto con los errores de validación por campo
  // Ejemplo: { name: "Indica nombre y apellido" }
  const [errors, setErrors] = useState({})

  // ===== MANEJADORES DE EVENTOS =====

  /**
   * handleChange - Se ejecuta cada vez que el usuario escribe en un campo
   *
   * Parámetros:
   * - e: evento del input con name (nombre del campo) y value (nuevo valor)
   *
   * Función:
   * 1. Actualiza el valor del campo en formData
   * 2. Limpia el error de ese campo si existía
   * 3. Limpia los mensajes generales de error/éxito
   */
  const handleChange = (e) => {
    const { name, value } = e.target

    // Actualizar el valor del campo en el estado
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))

    // Si había un error en este campo, limpiarlo
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }))
    }

    // Limpiar mensajes generales de feedback
    if (error) setError('')
    if (success) setSuccess('')
  }

  /**
   * validateForm - Valida los campos del formulario antes de enviar
   *
   * Retorna:
   * - true si todos los campos son válidos
   * - false si hay errores (y los guarda en el estado errors)
   *
   * Validaciones:
   * - Nombre: debe tener al menos 2 palabras (nombre y apellido)
   *
   * NOTA: No validamos email porque no se puede modificar
   */
  const validateForm = () => {
    const newErrors = {}

    // Validar que el nombre tenga al menos nombre y apellido (2 palabras)
    if (!validateName(formData.name)) {
      newErrors.name = 'Indica nombre y apellido'
    }

    // Guardar errores en el estado
    setErrors(newErrors)

    // Retornar true si no hay errores
    return Object.keys(newErrors).length === 0
  }

  /**
   * handleSubmit - Se ejecuta cuando el usuario hace clic en "Guardar cambios"
   *
   * Parámetros:
   * - e: evento del formulario
   *
   * Flujo completo:
   * 1. Prevenir el comportamiento por defecto del formulario (recargar la página)
   * 2. Validar los campos del formulario
   * 3. Si hay errores de validación, detener el proceso
   * 4. Activar estado de carga (mostrar spinner)
   * 5. Preparar los datos a enviar (limpiar espacios, etc.)
   * 6. Llamar al servicio authService.updateUser() que hace la petición al backend
   * 7. Si la actualización es exitosa:
   *    - Llamar a onUpdateUser() para actualizar el estado global de la app
   *    - Mostrar mensaje de éxito
   *    - Salir del modo edición
   * 8. Si hay error:
   *    - Mostrar el mensaje de error recibido
   * 9. Desactivar estado de carga
   */
  const handleSubmit = async (e) => {
    // Prevenir que el formulario recargue la página
    e.preventDefault()
    
    // Validar campos antes de enviar
    if (!validateForm()) return

    // Activar indicador de carga
    setIsLoading(true)
    setError('')
    setSuccess('')

    try {
      // Preparar datos para enviar al backend
      const userData = {
        name: formData.name.trim() // Eliminar espacios al inicio y final
      }

      // Llamar al servicio que hace la petición PUT al backend
      const result = await authService.updateUser(token, userData)
      
      // Verificar si la actualización fue exitosa
      if (result.success) {
        // Actualizar el usuario en el estado global de App.jsx
        // Esto hace que todos los componentes vean el nombre actualizado
        onUpdateUser(result.data)

        // Mostrar mensaje de éxito
        setSuccess('Perfil actualizado correctamente')

        // Salir del modo edición (volver a modo lectura)
        setIsEditing(false)
      } else {
        // Mostrar el error recibido del backend
        setError(result.error || 'Error al actualizar el perfil')
      }
    } catch (error) {
      // Si hubo un error inesperado (red caída, servidor no responde, etc.)
      console.error('Update profile error:', error)
      setError('Error al actualizar el perfil. Intenta nuevamente.')
    } finally {
      // Desactivar indicador de carga (ocurra error o éxito)
      setIsLoading(false)
    }
  }

  /**
   * handleCancel - Se ejecuta cuando el usuario hace clic en "Cancelar"
   *
   * Función:
   * 1. Restaurar los valores originales del formulario (datos del usuario actual)
   * 2. Limpiar todos los errores de validación
   * 3. Limpiar mensajes de error/éxito
   * 4. Salir del modo edición
   *
   * Esto descarta cualquier cambio que el usuario haya hecho en el formulario
   */
  const handleCancel = () => {
    // Restaurar valores originales del usuario
    setFormData({
      name: user?.name || '',
      email: user?.email || ''
    })

    // Limpiar todo el estado de feedback
    setErrors({})
    setError('')
    setSuccess('')

    // Salir del modo edición
    setIsEditing(false)
  }

  /**
   * handleLogout - Se ejecuta cuando el usuario hace clic en "Cerrar sesión"
   *
   * Función:
   * 1. Mostrar confirmación para evitar cierres accidentales
   * 2. Si el usuario confirma, llamar a onLogout() que:
   *    - Limpia el estado de autenticación en App.jsx
   *    - Limpia el localStorage
   *    - Redirige automáticamente al login (por ProtectedRoute)
   */
  const handleLogout = () => {
    // Pedir confirmación antes de cerrar sesión
    if (window.confirm('¿Estás seguro de que quieres cerrar sesión?')) {
      onLogout()
    }
  }

  // ===== RENDERIZADO DEL COMPONENTE =====

  return (
    <div className="profile py-4">
      <div className="container-fluid">
        <div className="row justify-content-center">
          <div className="col-lg-8">

            {/* ===== ENCABEZADO DE LA PÁGINA ===== */}
            <div className="mb-4">
              <h1 className="h2 mb-1">Mi perfil</h1>
              <p className="text-muted mb-0">
                Gestiona tu información personal
              </p>
            </div>

            {/* ===== TARJETA PRINCIPAL DEL PERFIL ===== */}
            <div className="card border-0 shadow-sm">
              <div className="card-body p-4">

                {/* Avatar y datos principales (solo lectura) */}
                <div className="text-center mb-4">
                  {/* Placeholder del avatar (ícono de persona) */}
                  <div className="avatar-placeholder bg-secondary bg-opacity-10 rounded-circle d-inline-flex align-items-center justify-content-center mb-3"
                       style={{ width: '100px', height: '100px' }}>
                    <i className="bi bi-person-fill text-secondary" style={{ fontSize: '3rem' }}></i>
                  </div>
                  <h3 className="h4 mb-1">{user?.name}</h3>
                  <p className="text-muted mb-0">{user?.email}</p>
                </div>

                {/* ===== MENSAJES DE FEEDBACK ===== */}

                {/* Mensaje de error (si hay algún problema al guardar) */}
                {error && (
                  <div className="alert alert-danger" role="alert">
                    <i className="bi bi-exclamation-triangle me-2"></i>
                    {error}
                  </div>
                )}

                {/* Mensaje de éxito (cuando se guarda correctamente) */}
                {success && (
                  <div className="alert alert-success" role="alert">
                    <i className="bi bi-check-circle me-2"></i>
                    {success}
                  </div>
                )}

                {/* ===== FORMULARIO DE EDICIÓN ===== */}
                <form onSubmit={handleSubmit}>
                  <div className="row">

                    {/* Campo: Nombre completo (EDITABLE) */}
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
                      {/* Mostrar error de validación si existe */}
                      {errors.name && (
                        <div className="invalid-feedback">{errors.name}</div>
                      )}
                    </div>

                    {/* Campo: Email (SOLO LECTURA - no se puede modificar) */}
                    <div className="col-md-6 mb-3">
                      <label htmlFor="email" className="form-label">
                        Email
                      </label>
                      <input
                        type="email"
                        className="form-control"
                        id="email"
                        name="email"
                        value={formData.email}
                        disabled
                        readOnly
                      />
                      <div className="form-text">
                        El email no se puede modificar
                      </div>
                    </div>
                  </div>

                  <div className="row">

                    {/* Campo: Rol (SOLO LECTURA) */}
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Rol</label>
                      <input
                        type="text"
                        className="form-control"
                        value={user?.role || 'Usuario'}
                        disabled
                        readOnly
                      />
                      <div className="form-text">
                        El rol no se puede modificar
                      </div>
                    </div>

                    {/* Campo: Fecha de registro (SOLO LECTURA) */}
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Miembro desde</label>
                      <input
                        type="text"
                        className="form-control"
                        value={user?.createdAt
                          ? new Date(user.createdAt).toLocaleDateString('es-ES')
                          : 'No disponible'
                        }
                        disabled
                        readOnly
                      />
                    </div>
                  </div>

                  {/* ===== BOTONES DE ACCIÓN ===== */}
                  <div className="d-flex gap-2 justify-content-end mt-3">
                    {isEditing ? (
                      // Modo edición: mostrar botones Cancelar y Guardar
                      <>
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
                            // Mostrar spinner mientras se guarda
                            <>
                              <span className="spinner-border spinner-border-sm me-2"
                                    role="status"
                                    aria-hidden="true">
                              </span>
                              Guardando...
                            </>
                          ) : (
                            // Mostrar texto normal cuando no está guardando
                            <>
                              <i className="bi bi-check-lg me-2"></i>
                              Guardar cambios
                            </>
                          )}
                        </button>
                      </>
                    ) : (
                      // Modo lectura: mostrar solo botón Editar
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => setIsEditing(true)}
                      >
                        <i className="bi bi-pencil me-2"></i>
                        Editar perfil
                      </button>
                    )}
                  </div>
                </form>
              </div>
            </div>

            {/* ===== TARJETA DE ACCIONES DE CUENTA ===== */}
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
                  {/* Botón para cerrar sesión */}
                  <button
                    className="btn btn-outline-danger"
                    onClick={handleLogout}
                  >
                    <i className="bi bi-box-arrow-right me-2"></i>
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
