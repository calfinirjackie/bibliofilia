import React, { useState } from 'react'
import { booksService } from '../../services/booksService'
import { validateRequired } from '../../utils/formValidation'

/**
 * CreateCollectionModal - Modal para crear una nueva colección
 *
 * Este componente es un formulario modal que permite al usuario
 * crear una nueva colección especificando:
 * - Nombre (obligatorio)
 * - Descripción (opcional)
 *
 * Props:
 * @param {boolean} show - Si el modal debe mostrarse o no
 * @param {Function} onHide - Callback para cerrar el modal
 * @param {Function} onCollectionCreated - Callback que se ejecuta cuando se crea la colección exitosamente
 */
function CreateCollectionModal({ show, onHide, onCollectionCreated }) {
  // ============================================================
  // ESTADO DEL COMPONENTE
  // ============================================================

  // formData: Almacena los valores del formulario
  const [formData, setFormData] = useState({
    name: '',         // Nombre de la colección
    description: ''   // Descripción de la colección
  })

  // errors: Almacena los mensajes de error de validación
  // Cada campo puede tener su propio mensaje de error
  const [errors, setErrors] = useState({})

  // isLoading: Indica si se está enviando el formulario al backend
  const [isLoading, setIsLoading] = useState(false)

  // ============================================================
  // FUNCIONES AUXILIARES
  // ============================================================

  /**
   * Resetea el formulario a su estado inicial
   * Se usa cuando se crea la colección exitosamente o se cancela
   */
  const resetForm = () => {
    setFormData({ name: '', description: '' })
    setErrors({})
  }

  // ============================================================
  // MANEJADORES DE EVENTOS (HANDLERS)
  // ============================================================

  /**
   * Maneja los cambios en los inputs del formulario
   *
   * @param {Event} e - Evento del input
   *
   * Flujo:
   * 1. Extraer el nombre y valor del input que cambió
   * 2. Actualizar el estado formData con el nuevo valor
   * 3. Si ese campo tenía un error, limpiarlo
   */
  const handleChange = (e) => {
    const { name, value } = e.target

    // Actualizamos el valor del campo que cambió
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))

    // Si el campo tenía un error de validación, lo limpiamos
    // Esto da feedback inmediato al usuario mientras escribe
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }))
    }
  }

  /**
   * Valida el formulario antes de enviarlo
   *
   * Reglas de validación:
   * - El nombre es obligatorio (no puede estar vacío)
   * - La descripción es opcional
   *
   * @returns {boolean} true si el formulario es válido, false si tiene errores
   */
  const validateForm = () => {
    const newErrors = {}

    // Validamos que el nombre no esté vacío
    if (!validateRequired(formData.name)) {
      newErrors.name = 'El nombre de la colección es requerido'
    }

    // Guardamos los errores en el estado
    setErrors(newErrors)

    // Si no hay errores, retornamos true
    return Object.keys(newErrors).length === 0
  }

  /**
   * Maneja el envío del formulario
   *
   * @param {Event} e - Evento del formulario
   *
   * Flujo:
   * 1. Prevenir el comportamiento por defecto (recarga de página)
   * 2. Validar el formulario
   * 3. Si no es válido, no hacer nada
   * 4. Si es válido, preparar los datos
   * 5. Llamar al servicio createCollection()
   * 6. Si tiene éxito, llamar al callback onCollectionCreated
   * 7. Cerrar el modal y resetear el formulario
   * 8. Si falla, mostrar el error
   */
  const handleSubmit = async (e) => {
    e.preventDefault() // Evita que la página se recargue

    // Validamos el formulario antes de enviar
    if (!validateForm()) return

    setIsLoading(true)
    try {
      // Preparamos los datos para enviar
      // trim() elimina espacios en blanco al inicio y final
      const collectionData = {
        name: formData.name.trim(),
        description: formData.description.trim() || null  // Si está vacío, enviamos null
      }

      // Llamamos al servicio para crear la colección en el backend
      const result = await booksService.createCollection(collectionData)
      
      if (result.success) {
        // Si se creó correctamente, ejecutamos el callback con la colección creada
        onCollectionCreated(result.data)

        // Cerramos el modal
        onHide()

        // Limpiamos el formulario para la próxima vez
        resetForm()
      } else {
        // Si hubo un error, lo mostramos en el formulario
        setErrors({ general: result.error })
      }
    } catch (error) {
      // Si hay un error de conexión o código, lo capturamos aquí
      console.error('Create collection error:', error)
      setErrors({ general: 'Error al crear la colección' })
    } finally {
      // Siempre desactivamos el loading al terminar
      setIsLoading(false)
    }
  }

  // ============================================================
  // RENDERIZADO CONDICIONAL
  // ============================================================

  // Si show es false, no renderizamos nada
  // Si show es false, no renderizamos nada
  if (!show) return null

  // ============================================================
  // RENDERIZADO DEL MODAL
  // ============================================================

  return (
    // Modal con fondo oscuro semitransparente
    <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div className="modal-dialog">
        <div className="modal-content">

          {/* ========== ENCABEZADO DEL MODAL ========== */}
          <div className="modal-header">
            <h5 className="modal-title">Crear nueva colección</h5>
            {/* Botón X para cerrar el modal */}
            <button
              type="button" 
              className="btn-close" 
              onClick={() => {
                onHide()
                resetForm()  // Limpiamos el formulario al cerrar
              }}
              aria-label="Cerrar"
            ></button>
          </div>
          
          {/* ========== FORMULARIO ========== */}
          {/* onSubmit se ejecuta cuando se hace clic en "Crear colección" */}
          <form onSubmit={handleSubmit}>
            <div className="modal-body">

              {/* Mensaje de error general (si existe) */}
              {errors.general && (
                <div className="alert alert-danger" role="alert">
                  {errors.general}
                </div>
              )}

              {/* ========== CAMPO: NOMBRE ========== */}
              <div className="mb-3">
                <label htmlFor="collectionName" className="form-label">
                  Nombre de la colección <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  className={`form-control ${errors.name ? 'is-invalid' : ''}`}
                  id="collectionName"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Ej: Ciencia ficción, Reto 2024, Favoritos..."
                  required
                  maxLength={100}  // Límite de caracteres
                />
                {/* Mensaje de error específico del campo */}
                {errors.name && (
                  <div className="invalid-feedback">{errors.name}</div>
                )}
              </div>

              {/* ========== CAMPO: DESCRIPCIÓN ========== */}
              <div className="mb-3">
                <label htmlFor="collectionDescription" className="form-label">
                  Descripción (opcional)
                </label>
                <textarea
                  className="form-control"
                  id="collectionDescription"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Describe brevemente esta colección..."
                  rows="3"
                  maxLength={500}  // Límite de caracteres
                ></textarea>
                {/* Contador de caracteres */}
                <div className="form-text">
                  {formData.description.length}/500 caracteres
                </div>
              </div>
            </div>

            {/* ========== FOOTER CON BOTONES ========== */}
            <div className="modal-footer">
              {/* Botón Cancelar */}
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => {
                  onHide()
                  resetForm()
                }}
                disabled={isLoading}  // Se deshabilita mientras se envía
              >
                Cancelar
              </button>

              {/* Botón Crear colección */}
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isLoading}  // Se deshabilita mientras se envía
              >
                {/* Mostramos diferente contenido según el estado de carga */}
                {isLoading ? (
                  <div>
                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                    Creando...
                  </div>
                ) : (
                  <div>
                    <i className="bi-plus-circle me-2"></i>
                    Crear colección
                  </div>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

export default CreateCollectionModal
