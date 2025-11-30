import React, { useState } from 'react'
import { booksService } from '../../services/booksService'
import { authService } from '../../services/authService'
import { validateRequired } from '../../utils/formValidation'

/**
 * AddBookModal - Modal para agregar libros a la biblioteca
 *
 * Este modal tiene dos "pasos" o modos:
 * 1. BÚSQUEDA (step = 'search'):
 *    - El usuario busca si el libro ya existe en el sistema
 *    - Si lo encuentra, lo agrega directamente
 *
 * 2. CREACIÓN MANUAL (step = 'manual'):
 *    - Si el libro no existe, el usuario lo crea desde cero
 *    - Debe llenar un formulario con título, autor, páginas, etc.
 *
 * Props:
 * @param {boolean} show - Si el modal debe estar visible
 * @param {Function} onHide - Callback para cerrar el modal
 * @param {Function} onBookAdded - Callback que se ejecuta cuando se agrega un libro
 */
function AddBookModal({ show, onHide, onBookAdded }) {
  // ============================================================
  // ESTADO DEL COMPONENTE
  // ============================================================

  // step: Controla qué "pantalla" del modal se muestra ('search' o 'manual')
  const [step, setStep] = useState('search')

  // searchQuery: Texto que el usuario escribe en el buscador
  const [searchQuery, setSearchQuery] = useState('')

  // searchResults: Array con los libros encontrados en la búsqueda
  const [searchResults, setSearchResults] = useState([])

  // isSearching: Indica si estamos buscando libros en la API
  const [isSearching, setIsSearching] = useState(false)

  // isCreating: Indica si estamos creando/agregando un libro
  const [isCreating, setIsCreating] = useState(false)
  
  // Formulario para crear un libro manualmente
  const [bookForm, setBookForm] = useState({
    title: '',
    author: '',
    totalPages: '',
    format: 'physical',
    isbn: '',
    publishYear: ''
  })

  // formErrors: Objeto con los errores de validación del formulario
  const [formErrors, setFormErrors] = useState({})

  // ============================================================
  // FUNCIONES DE UTILIDAD
  // ============================================================

  /**
   * Resetea todos los estados del modal a sus valores iniciales
   *
   * Se llama cuando:
   * - Se cierra el modal
   * - Se agrega un libro exitosamente
   */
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

  // ============================================================
  // FUNCIONES DE BÚSQUEDA
  // ============================================================

  /**
   * Busca libros en la base de datos del sistema
   *
   * Flujo:
   * 1. Validar que haya texto en el buscador
   * 2. Llamar a getAllBooks() para obtener todos los libros
   * 3. Filtrar localmente los libros que coincidan con la búsqueda
   * 4. Actualizar searchResults con los libros encontrados
   *
   * NOTA: Se hace filtrado local porque la API no tiene endpoint de búsqueda
   */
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

  /**
   * Agrega un libro existente a la biblioteca del usuario
   *
   * Este método se usa cuando el usuario encuentra un libro
   * en los resultados de búsqueda y hace clic en "Agregar"
   *
   * Flujo:
   * 1. Obtener el ID del usuario actual
   * 2. Llamar a linkUserToBook() para crear la relación
   * 3. Si tiene éxito:
   *    - Llamar a onBookAdded() para actualizar la UI del padre
   *    - Cerrar el modal
   *    - Resetear los estados
   *
   * @param {Object} book - El libro a agregar
   */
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

      // Vincular el libro al usuario
      const result = await booksService.linkUserToBook(book.id, userId)

      if (result.success) {
        // Notificar al componente padre que se agregó el libro
        onBookAdded(result.data)
        // Cerrar el modal
        onHide()
        // Limpiar el estado del modal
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

  // ============================================================
  // FUNCIONES DE FORMULARIO (CREACIÓN MANUAL)
  // ============================================================

  /**
   * Maneja cambios en los campos del formulario
   *
   * Cuando el usuario escribe en cualquier campo:
   * 1. Actualizar el valor en el estado
   * 2. Limpiar el error de validación de ese campo (si existe)
   *
   * @param {Event} e - Evento del input
   */
  const handleFormChange = (e) => {
    const { name, value } = e.target

    // Actualizar el valor del campo
    setBookForm(prev => ({
      ...prev,
      [name]: value
    }))

    // Limpiar el error de este campo si existía
    if (formErrors[name]) {
      setFormErrors(prev => ({
        ...prev,
        [name]: ''
      }))
    }
  }

  /**
   * Valida el formulario de creación de libro
   *
   * Reglas de validación:
   * - Título: requerido
   * - Autor: requerido
   * - Páginas: requerido y debe ser un número mayor a 0
   * - ISBN: requerido
   *
   * @returns {boolean} true si el formulario es válido, false si tiene errores
   */
  const validateBookForm = () => {
    const errors = {}

    // Validar título
    if (!validateRequired(bookForm.title)) {
      errors.title = 'El título es requerido'
    }

    // Validar autor
    if (!validateRequired(bookForm.author)) {
      errors.author = 'El autor es requerido'
    }

    // Validar número de páginas
    if (!validateRequired(bookForm.totalPages)) {
      errors.totalPages = 'El número de páginas es requerido'
    } else if (isNaN(bookForm.totalPages) || parseInt(bookForm.totalPages) <= 0) {
      errors.totalPages = 'Debe ser un número mayor a 0'
    }

    // Validar ISBN
    if (!validateRequired(bookForm.isbn)) {
      errors.isbn = 'El ISBN es requerido'
    }

    // Actualizar el estado de errores
    setFormErrors(errors)

    // Retornar true si no hay errores
    return Object.keys(errors).length === 0
  }

  /**
   * Crea un nuevo libro y lo agrega a la biblioteca del usuario
   *
   * Este es un flujo de DOS PASOS:
   *
   * PASO 1: Crear el libro en el sistema
   * 1. Validar el formulario
   * 2. Obtener el ID del usuario actual
   * 3. Preparar los datos del libro
   * 4. Llamar a createBookInAPI() para crear el libro
   *
   * PASO 2: Vincular el libro al usuario
   * 5. Usar el ID del libro recién creado
   * 6. Llamar a linkUserToBook() para agregarlo a la biblioteca
   * 7. Si todo sale bien, notificar al padre y cerrar el modal
   *
   * @param {Event} e - Evento del submit del formulario
   */
  const handleCreateBook = async (e) => {
    e.preventDefault()
    
    // Validar que el formulario esté correcto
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

      // PASO 1: Crear el libro en la API
      const bookData = {
        title: bookForm.title.trim(),
        author: bookForm.author.trim(),
        totalPages: parseInt(bookForm.totalPages),
        format: bookForm.format,
        isbn: bookForm.isbn.trim()
      }

      const createResult = await booksService.createBookInAPI(bookData)

      if (createResult.success) {
        // PASO 2: Vincular el libro al usuario
        const linkResult = await booksService.linkUserToBook(createResult.data.id, userId)

        if (linkResult.success) {
          // Todo salió bien, notificar al padre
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

  /**
   * Maneja el evento de presionar Enter en el campo de búsqueda
   *
   * @param {KeyboardEvent} e - Evento del teclado
   */
  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && step === 'search') {
      e.preventDefault()
      handleSearch()
    }
  }

  // ============================================================
  // RENDERIZADO DEL COMPONENTE
  // ============================================================

  // Si el modal no debe mostrarse, no renderizar nada
  if (!show) return null

  return (
    <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div className="modal-dialog modal-lg">
        <div className="modal-content">
          {/* Header del modal - muestra el título según el paso actual */}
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
            {/* PASO 1: Búsqueda de libros existentes */}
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
