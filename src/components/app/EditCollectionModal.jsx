import React, { useState, useEffect } from 'react'
import { booksService } from '../../services/booksService'
import { validateRequired } from '../../utils/formValidation'

/**
 * EditCollectionModal - Modal para editar el nombre de una colección
 *
 * Este componente permite al usuario modificar el nombre de una colección existente.
 *
 * Props:
 * @param {boolean} show - Si el modal debe mostrarse o no
 * @param {Function} onHide - Callback para cerrar el modal
 * @param {Object} collection - La colección a editar (con id y name)
 * @param {Function} onCollectionUpdated - Callback que se ejecuta cuando se actualiza la colección exitosamente
 */
function EditCollectionModal({ show, onHide, collection, onCollectionUpdated }) {
  // ============================================================
  // ESTADO DEL COMPONENTE
  // ============================================================

  // formData: Almacena el nuevo nombre de la colección
  const [formData, setFormData] = useState({
    name: ''
  })

  // errors: Almacena los mensajes de error de validación
  const [errors, setErrors] = useState({})

  // isLoading: Indica si se está enviando el formulario al backend
  const [isLoading, setIsLoading] = useState(false)

  // ============================================================
  // EFECTOS
  // ============================================================

  /**
   * Cuando se abre el modal o cambia la colección, cargamos el nombre actual
   */
  useEffect(() => {
    if (show && collection) {
      setFormData({ name: collection.name || '' })
      setErrors({})
    }
  }, [show, collection])

  // ============================================================
  // FUNCIONES AUXILIARES
  // ============================================================

  /**
   * Resetea el formulario
   */
  const resetForm = () => {
    setFormData({ name: collection?.name || '' })
    setErrors({})
  }

  // ============================================================
  // MANEJADORES DE EVENTOS
  // ============================================================

  /**
   * Maneja los cambios en el input del nombre
   */
  const handleChange = (e) => {
    const { value } = e.target

    setFormData({ name: value })

    // Limpiar error si existía
    if (errors.name) {
      setErrors({ ...errors, name: '' })
    }
  }

  /**
   * Valida el formulario
   */
  const validateForm = () => {
    const newErrors = {}

    if (!validateRequired(formData.name)) {
      newErrors.name = 'El nombre de la colección es requerido'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  /**
   * Maneja el envío del formulario
   */
  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!validateForm()) return

    setIsLoading(true)
    try {
      const collectionData = {
        name: formData.name.trim()
      }

      const result = await booksService.updateCollection(collection.id, collectionData)

      if (result.success) {
        // Llamar al callback con la colección actualizada
        onCollectionUpdated(result.data)
        onHide()
        resetForm()
      } else {
        setErrors({ general: result.error })
      }
    } catch (error) {
      console.error('Update collection error:', error)
      setErrors({ general: 'Error al actualizar la colección' })
    } finally {
      setIsLoading(false)
    }
  }

  // ============================================================
  // RENDERIZADO
  // ============================================================

  if (!show || !collection) return null

  return (
    <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div className="modal-dialog">
        <div className="modal-content">

          {/* ENCABEZADO */}
          <div className="modal-header">
            <h5 className="modal-title">Editar colección</h5>
            <button
              type="button"
              className="btn-close"
              onClick={() => {
                onHide()
                resetForm()
              }}
              aria-label="Cerrar"
            ></button>
          </div>

          {/* FORMULARIO */}
          <form onSubmit={handleSubmit}>
            <div className="modal-body">

              {/* Mensaje de error general */}
              {errors.general && (
                <div className="alert alert-danger" role="alert">
                  {errors.general}
                </div>
              )}

              {/* CAMPO: NOMBRE */}
              <div className="mb-3">
                <label htmlFor="editCollectionName" className="form-label">
                  Nombre de la colección <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  className={`form-control ${errors.name ? 'is-invalid' : ''}`}
                  id="editCollectionName"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Ej: Ciencia ficción, Reto 2024, Favoritos..."
                  required
                  maxLength={100}
                  autoFocus
                />
                {errors.name && (
                  <div className="invalid-feedback">{errors.name}</div>
                )}
              </div>
            </div>

            {/* FOOTER CON BOTONES */}
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => {
                  onHide()
                  resetForm()
                }}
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
                  <>
                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                    Guardando...
                  </>
                ) : (
                  <>
                    <i className="bi-check-circle me-2"></i>
                    Guardar cambios
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

export default EditCollectionModal

