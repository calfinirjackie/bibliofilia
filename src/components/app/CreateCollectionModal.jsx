import React, { useState } from 'react'
import { booksService } from '../../services/booksService'
import { validateRequired } from '../../utils/formValidation'

function CreateCollectionModal({ show, onHide, onCollectionCreated }) {
  const [formData, setFormData] = useState({
    name: '',
    description: ''
  })
  const [errors, setErrors] = useState({})
  const [isLoading, setIsLoading] = useState(false)

  const resetForm = () => {
    setFormData({ name: '', description: '' })
    setErrors({})
  }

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
  }

  const validateForm = () => {
    const newErrors = {}

    if (!validateRequired(formData.name)) {
      newErrors.name = 'El nombre de la colección es requerido'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!validateForm()) return

    setIsLoading(true)
    try {
      const collectionData = {
        name: formData.name.trim(),
        description: formData.description.trim() || null
      }

      const result = await booksService.createCollection(collectionData)
      
      if (result.success) {
        onCollectionCreated(result.data)
        onHide()
        resetForm()
      } else {
        setErrors({ general: result.error })
      }
    } catch (error) {
      console.error('Create collection error:', error)
      setErrors({ general: 'Error al crear la colección' })
    } finally {
      setIsLoading(false)
    }
  }

  if (!show) return null

  return (
    <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div className="modal-dialog">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">Crear nueva colección</h5>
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
          
          <form onSubmit={handleSubmit}>
            <div className="modal-body">
              {errors.general && (
                <div className="alert alert-danger" role="alert">
                  {errors.general}
                </div>
              )}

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
                  maxLength={100}
                />
                {errors.name && (
                  <div className="invalid-feedback">{errors.name}</div>
                )}
              </div>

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
                  maxLength={500}
                ></textarea>
                <div className="form-text">
                  {formData.description.length}/500 caracteres
                </div>
              </div>
            </div>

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
