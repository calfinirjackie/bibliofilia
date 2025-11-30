import React, { useState } from 'react'
import { booksService } from '../../services/booksService'
import { authService } from '../../services/authService'
import { validateRequired } from '../../utils/formValidation'

function AddBookModal({ show, onHide, onBookAdded }) {
  const [step, setStep] = useState('search') // 'search' or 'manual'
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [isSearching, setIsSearching] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  
  // Manual book form
  const [bookForm, setBookForm] = useState({
    title: '',
    author: '',
    totalPages: '',
    format: 'physical',
    isbn: '',
    publishYear: ''
  })
  const [formErrors, setFormErrors] = useState({})

  const resetModal = () => {
    setStep('search')
    setSearchQuery('')
    setSearchResults([])
    setBookForm({
      title: '',
      author: '',
      totalPages: '',
      format: 'physical',
      isbn: '',
      publishYear: ''
    })
    setFormErrors({})
  }

  const handleSearch = async () => {
    if (!searchQuery.trim()) return

    setIsSearching(true)
    try {
      // Obtener todos los libros de la base de datos
      const result = await booksService.getAllBooks()

      if (result.success) {
        // Filtrar localmente por el término de búsqueda
        const query = searchQuery.trim().toLowerCase()
        const filtered = result.data.filter(book =>
          book.title.toLowerCase().includes(query) ||
          book.author.toLowerCase().includes(query)
        )
        setSearchResults(filtered)
      } else {
        setSearchResults([])
        console.error('Search error:', result.error)
      }
    } catch (error) {
      console.error('Search books error:', error)
      setSearchResults([])
    } finally {
      setIsSearching(false)
    }
  }

  const handleAddExistingBook = async (book) => {
    setIsCreating(true)
    try {
      // Obtener el ID del usuario actual
      const userId = authService.getCurrentUserId()

      if (!userId) {
        alert('No se pudo obtener el ID del usuario')
        setIsCreating(false)
        return
      }

      const result = await booksService.linkUserToBook(book.id, userId)

      if (result.success) {
        onBookAdded(result.data)
        onHide()
        resetModal()
      } else {
        alert('Error al agregar el libro: ' + result.error)
      }
    } catch (error) {
      console.error('Add existing book error:', error)
      alert('Error al agregar el libro')
    } finally {
      setIsCreating(false)
    }
  }

  const handleFormChange = (e) => {
    const { name, value } = e.target
    setBookForm(prev => ({
      ...prev,
      [name]: value
    }))

    // Clear field error
    if (formErrors[name]) {
      setFormErrors(prev => ({
        ...prev,
        [name]: ''
      }))
    }
  }

  const validateBookForm = () => {
    const errors = {}

    if (!validateRequired(bookForm.title)) {
      errors.title = 'El título es requerido'
    }

    if (!validateRequired(bookForm.author)) {
      errors.author = 'El autor es requerido'
    }

    if (!validateRequired(bookForm.totalPages)) {
      errors.totalPages = 'El número de páginas es requerido'
    } else if (isNaN(bookForm.totalPages) || parseInt(bookForm.totalPages) <= 0) {
      errors.totalPages = 'Debe ser un número mayor a 0'
    }

    if (!validateRequired(bookForm.isbn)) {
      errors.isbn = 'El ISBN es requerido'
    }

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleCreateBook = async (e) => {
    e.preventDefault()
    
    if (!validateBookForm()) return

    setIsCreating(true)
    try {
      // Obtener el ID del usuario actual
      const userId = authService.getCurrentUserId()

      if (!userId) {
        alert('No se pudo obtener el ID del usuario')
        setIsCreating(false)
        return
      }

      // Crear el libro en la API
      const bookData = {
        title: bookForm.title.trim(),
        author: bookForm.author.trim(),
        totalPages: parseInt(bookForm.totalPages),
        format: bookForm.format,
        isbn: bookForm.isbn.trim()
      }

      const createResult = await booksService.createBookInAPI(bookData)

      if (createResult.success) {
        // Vincular el libro al usuario
        const linkResult = await booksService.linkUserToBook(createResult.data.id, userId)

        if (linkResult.success) {
          onBookAdded(linkResult.data)
          onHide()
          resetModal()
        } else {
          alert('Libro creado pero error al agregarlo a tu biblioteca: ' + linkResult.error)
        }
      } else {
        alert('Error al crear el libro: ' + createResult.error)
      }
    } catch (error) {
      console.error('Create book error:', error)
      alert('Error al crear el libro')
    } finally {
      setIsCreating(false)
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && step === 'search') {
      e.preventDefault()
      handleSearch()
    }
  }

  if (!show) return null

  return (
    <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div className="modal-dialog modal-lg">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">
              {step === 'search' ? 'Agregar libro' : 'Crear libro manualmente'}
            </h5>
            <button 
              type="button" 
              className="btn-close" 
              onClick={() => {
                onHide()
                resetModal()
              }}
              aria-label="Cerrar"
            ></button>
          </div>
          
          <div className="modal-body">
            {step === 'search' ? (
              <div>
                {/* Search step */}
                <div className="mb-4">
                  <label htmlFor="searchQuery" className="form-label">
                    Buscar libro por título o autor
                  </label>
                  <div className="input-group">
                    <input
                      type="text"
                      className="form-control"
                      id="searchQuery"
                      placeholder="Ej: Cien años de soledad, Gabriel García Márquez"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyPress={handleKeyPress}
                    />
                    <button 
                      className="btn btn-outline-primary"
                      type="button"
                      onClick={handleSearch}
                      disabled={isSearching || !searchQuery.trim()}
                    >
                      {isSearching ? (
                        <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                      ) : (
                        <i className="bi-search"></i>
                      )}
                    </button>
                  </div>
                </div>

                {/* Search results */}
                {searchResults.length > 0 && (
                  <div className="mb-4">
                    <h6>Resultados encontrados:</h6>
                    <div className="list-group">
                      {searchResults.map((book) => (
                        <div key={book.id} className="list-group-item d-flex justify-content-between align-items-center">
                          <div>
                            <h6 className="mb-1">{book.title}</h6>
                            <p className="mb-1 text-muted">por {book.author}</p>
                            <small className="text-muted">
                              {book.totalPages} páginas
                              {book.publishYear && ` • ${book.publishYear}`}
                            </small>
                          </div>
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => handleAddExistingBook(book)}
                            disabled={isCreating}
                          >
                            {isCreating ? (
                              <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                            ) : (
                              'Agregar'
                            )}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* No results message */}
                {searchQuery && searchResults.length === 0 && !isSearching && (
                  <div className="alert alert-info">
                    <i className="bi-info-circle me-2"></i>
                    No encontramos este libro en nuestra base de datos.
                  </div>
                )}

                {/* Manual creation option */}
                <div className="text-center">
                  <button 
                    className="btn btn-outline-secondary"
                    onClick={() => setStep('manual')}
                  >
                    <i className="bi-plus-circle me-2"></i>
                    Crear libro manualmente
                  </button>
                </div>
              </div>
            ) : (
              <div>
                {/* Manual creation step */}
                <form onSubmit={handleCreateBook}>
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label htmlFor="title" className="form-label">
                        Título <span className="text-danger">*</span>
                      </label>
                      <input
                        type="text"
                        className={`form-control ${formErrors.title ? 'is-invalid' : ''}`}
                        id="title"
                        name="title"
                        value={bookForm.title}
                        onChange={handleFormChange}
                        placeholder="Título del libro"
                        required
                      />
                      {formErrors.title && (
                        <div className="invalid-feedback">{formErrors.title}</div>
                      )}
                    </div>

                    <div className="col-md-6 mb-3">
                      <label htmlFor="author" className="form-label">
                        Autor <span className="text-danger">*</span>
                      </label>
                      <input
                        type="text"
                        className={`form-control ${formErrors.author ? 'is-invalid' : ''}`}
                        id="author"
                        name="author"
                        value={bookForm.author}
                        onChange={handleFormChange}
                        placeholder="Nombre del autor"
                        required
                      />
                      {formErrors.author && (
                        <div className="invalid-feedback">{formErrors.author}</div>
                      )}
                    </div>
                  </div>

                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label htmlFor="totalPages" className="form-label">
                        Número de páginas <span className="text-danger">*</span>
                      </label>
                      <input
                        type="number"
                        className={`form-control ${formErrors.totalPages ? 'is-invalid' : ''}`}
                        id="totalPages"
                        name="totalPages"
                        value={bookForm.totalPages}
                        onChange={handleFormChange}
                        placeholder="350"
                        min="1"
                        required
                      />
                      {formErrors.totalPages && (
                        <div className="invalid-feedback">{formErrors.totalPages}</div>
                      )}
                    </div>

                    <div className="col-md-6 mb-3">
                      <label htmlFor="format" className="form-label">
                        Formato
                      </label>
                      <select
                        className="form-select"
                        id="format"
                        name="format"
                        value={bookForm.format}
                        onChange={handleFormChange}
                      >
                        <option value="physical">Físico</option>
                        <option value="digital">Digital</option>
                      </select>
                    </div>
                  </div>

                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label htmlFor="isbn" className="form-label">
                        ISBN <span className="text-danger">*</span>
                      </label>
                      <input
                        type="text"
                        className={`form-control ${formErrors.isbn ? 'is-invalid' : ''}`}
                        id="isbn"
                        name="isbn"
                        value={bookForm.isbn}
                        onChange={handleFormChange}
                        placeholder="978-3-16-148410-0"
                        required
                      />
                      {formErrors.isbn && (
                        <div className="invalid-feedback">{formErrors.isbn}</div>
                      )}
                    </div>

                    <div className="col-md-6 mb-3">
                      <label htmlFor="publishYear" className="form-label">
                        Año de publicación (opcional)
                      </label>
                      <input
                        type="number"
                        className="form-control"
                        id="publishYear"
                        name="publishYear"
                        value={bookForm.publishYear}
                        onChange={handleFormChange}
                        placeholder="2023"
                        min="1000"
                        max={new Date().getFullYear()}
                      />
                    </div>
                  </div>

                  <div className="d-flex gap-2">
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => setStep('search')}
                    >
                      <i className="bi-arrow-left me-2"></i>
                      Volver a búsqueda
                    </button>
                    <button
                      type="submit"
                      className="btn btn-primary flex-grow-1"
                      disabled={isCreating}
                    >
                      {isCreating ? (
                        <div>
                          <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                          Creando libro...
                        </div>
                      ) : (
                        <div>
                          <i className="bi-plus-circle me-2"></i>
                          Crear y agregar libro
                        </div>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default AddBookModal
