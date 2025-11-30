import React, { useState, useEffect } from 'react'
import { booksService } from '../../services/booksService'
import { authService } from '../../services/authService'
import BookCard from '../../components/app/BookCard'
import AddBookModal from '../../components/app/AddBookModal'
import { exportBooksToExcel } from '../../utils/excelExport'

/**
 * Library - Página de Biblioteca del usuario
 *
 * Esta página muestra todos los libros que el usuario ha agregado a su biblioteca.
 * Permite:
 * - Ver todos los libros del usuario
 * - Buscar por título o autor
 * - Filtrar por estado de lectura (no iniciado, en curso, terminado)
 * - Filtrar por formato (físico o digital)
 * - Agregar nuevos libros
 * - Exportar la lista a Excel
 * - Eliminar libros de la biblioteca
 * - Iniciar sesiones de lectura
 */
function Library() {
  // ============================================================
  // ESTADO DEL COMPONENTE
  // ============================================================

  // books: Array con todos los libros del usuario (sin filtrar)
  const [books, setBooks] = useState([])

  // filteredBooks: Array con los libros después de aplicar filtros de búsqueda/estado/formato
  const [filteredBooks, setFilteredBooks] = useState([])

  // isLoading: Indica si estamos cargando los libros desde la API
  const [isLoading, setIsLoading] = useState(true)

  // isExporting: Indica si se está generando el archivo Excel
  const [isExporting, setIsExporting] = useState(false)

  // error: Mensaje de error si algo falla (string vacío = sin error)
  const [error, setError] = useState('')

  // showAddModal: Controla si el modal de agregar libro está visible
  const [showAddModal, setShowAddModal] = useState(false)
  
  // Filtros activos
  const [filters, setFilters] = useState({
    status: 'all',      // Estado de lectura: 'all', 'not_started', 'in_progress', 'completed'
    format: 'all',      // Formato: 'all', 'FISICO', 'DIGITAL'
    search: ''          // Término de búsqueda (título o autor)
  })

  // ============================================================
  // EFECTOS (HOOKS DE CICLO DE VIDA)
  // ============================================================

  /**
   * Efecto que se ejecuta al montar el componente
   * Carga los libros del usuario desde la API
   */
  useEffect(() => {
    loadBooks()
  }, [])

  /**
   * Efecto que se ejecuta cada vez que cambian los libros o los filtros
   * Aplica los filtros a la lista de libros
   */
  useEffect(() => {
    applyFilters()
  }, [books, filters])

  // ============================================================
  // FUNCIONES DE CARGA DE DATOS
  // ============================================================

  /**
   * Carga los libros del usuario desde la API
   *
   * Flujo:
   * 1. Activar el indicador de carga
   * 2. Obtener el ID del usuario actual
   * 3. Llamar a la API para obtener sus libros
   * 4. Actualizar el estado con los libros recibidos
   * 5. Manejar errores si algo falla
   */
  const loadBooks = async () => {
    setIsLoading(true)
    setError('')

    try {
      // Obtener el ID del usuario actual desde el servicio de autenticación
      const userId = authService.getCurrentUserId()

      if (!userId) {
        setError('No se pudo obtener el ID del usuario')
        setIsLoading(false)
        return
      }

      // Llamar al servicio para obtener los libros del usuario
      const result = await booksService.getUserBooksByUserId(userId)

      if (result.success) {
        // Actualizar el estado con los libros recibidos
        setBooks(result.data)
      } else {
        // Mostrar el error si la petición falla
        setError(result.error)
      }
    } catch (error) {
      console.error('Load books error:', error)
      setError('Error al cargar la biblioteca')
    } finally {
      // Siempre desactivar el indicador de carga al final
      setIsLoading(false)
    }
  }

  // ============================================================
  // FUNCIONES DE FILTRADO
  // ============================================================

  /**
   * Aplica los filtros activos a la lista completa de libros
   *
   * Proceso:
   * 1. Copiar el array de libros completo
   * 2. Si hay filtro de estado, aplicarlo
   * 3. Si hay filtro de formato, aplicarlo
   * 4. Si hay texto de búsqueda, aplicarlo
   * 5. Actualizar filteredBooks con el resultado
   */
  const applyFilters = () => {
    // Comenzar con una copia de todos los libros
    let filtered = [...books]

    // Filtro por estado de lectura
    if (filters.status !== 'all') {
      filtered = filtered.filter(book => book.readingStatus === filters.status)
    }

    // Filtro por formato (físico o digital)
    if (filters.format !== 'all') {
      filtered = filtered.filter(book => book.format === filters.format)
    }

    // Filtro por búsqueda de texto (título o autor)
    if (filters.search.trim()) {
      const searchTerm = filters.search.toLowerCase().trim()
      filtered = filtered.filter(book => 
        book.title.toLowerCase().includes(searchTerm) ||
        book.author.toLowerCase().includes(searchTerm)
      )
    }

    // Actualizar el estado con los libros filtrados
    setFilteredBooks(filtered)
  }

  /**
   * Actualiza un filtro específico
   *
   * Esta función se llama cuando el usuario cambia:
   * - El texto de búsqueda
   * - El filtro de estado
   * - El filtro de formato
   *
   * @param {string} filterType - Tipo de filtro ('status', 'format', 'search')
   * @param {string} value - Nuevo valor del filtro
   */
  const handleFilterChange = (filterType, value) => {
    setFilters(prev => ({
      ...prev,
      [filterType]: value
    }))
  }

  // ============================================================
  // MANEJADORES DE EVENTOS (HANDLERS)
  // ============================================================

  /**
   * Se ejecuta cuando se agrega un nuevo libro exitosamente
   *
   * Flujo:
   * 1. Agregar el nuevo libro al inicio de la lista
   * 2. Cerrar el modal de agregar libro
   *
   * @param {Object} newBook - El libro recién agregado
   */
  const handleBookAdded = (newBook) => {
    // Agregar el nuevo libro al inicio del array (aparecerá primero)
    setBooks(prev => [newBook, ...prev])
    // Cerrar el modal
    setShowAddModal(false)
  }

  /**
   * Se ejecuta cuando se elimina un libro de la biblioteca
   *
   * Flujo:
   * 1. Filtrar el array de libros para quitar el eliminado
   *
   * @param {number} bookId - ID del libro eliminado
   */
  const handleBookRemoved = (bookId) => {
    // Filtrar para mantener solo los libros que NO tienen este ID
    setBooks(prev => prev.filter(book => book.id !== bookId))
  }

  /**
   * Se ejecuta cuando se actualiza la información de un libro
   *
   * Flujo:
   * 1. Buscar el libro en el array
   * 2. Reemplazarlo con la versión actualizada
   *
   * @param {Object} updatedBook - El libro con información actualizada
   */
  const handleBookUpdated = (updatedBook) => {
    // Mapear el array y reemplazar el libro que coincida con el ID
    setBooks(prev => prev.map(book =>
      book.id === updatedBook.id ? updatedBook : book
    ))
  }

  /**
   * Exporta la lista de libros filtrada a un archivo Excel
   *
   * Flujo:
   * 1. Activar indicador de exportación
   * 2. Llamar a la función de exportación con los libros filtrados
   * 3. Desactivar indicador
   * 4. Manejar errores si algo falla
   */
  const handleExportToExcel = () => {
    setIsExporting(true)
    try {
      // Llamar a la utilidad que genera el archivo Excel
      exportBooksToExcel(filteredBooks)
    } catch (error) {
      console.error('Error al exportar libros:', error)
      alert('Error al exportar libros a Excel')
    } finally {
      setIsExporting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Cargando...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="library py-4">
      <div className="container-fluid">
        {/* Header */}
        <div className="row mb-4">
          <div className="col-12">
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <h1 className="h2 mb-1">Tu biblioteca</h1>
                <p className="text-muted mb-0">
                  {books.length} {books.length === 1 ? 'libro' : 'libros'} en total
                </p>
              </div>
              <div className="d-flex gap-2">
                <button
                  className="btn btn-outline-success"
                  onClick={handleExportToExcel}
                  disabled={filteredBooks.length === 0 || isExporting}
                  title={filteredBooks.length === 0 ? 'No hay libros para exportar' : 'Exportar a Excel'}
                >
                  {isExporting ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                      Exportando...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-file-earmark-excel me-2"></i>
                      Exportar a Excel
                    </>
                  )}
                </button>
                <button
                  className="btn btn-primary"
                  onClick={() => setShowAddModal(true)}
                >
                  <i className="bi-plus-lg me-2"></i>
                  Agregar libro
                </button>
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div className="alert alert-danger" role="alert">
            <i className="bi-exclamation-triangle me-2"></i>
            {error}
          </div>
        )}

        {/* Filters */}
        <div className="row mb-4">
          <div className="col-12">
            <div className="card border-0 shadow-sm">
              <div className="card-body">
                <div className="row g-3">
                  {/* Search */}
                  <div className="col-md-4">
                    <label htmlFor="search" className="form-label visually-hidden">
                      Buscar
                    </label>
                    <div className="input-group">
                      <span className="input-group-text">
                        <i className="bi-search"></i>
                      </span>
                      <input
                        type="text"
                        className="form-control"
                        id="search"
                        placeholder="Buscar por título o autor..."
                        value={filters.search}
                        onChange={(e) => handleFilterChange('search', e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Status filter */}
                  <div className="col-md-4">
                    <label htmlFor="statusFilter" className="form-label visually-hidden">
                      Estado de lectura
                    </label>
                    <select
                      className="form-select"
                      id="statusFilter"
                      value={filters.status}
                      onChange={(e) => handleFilterChange('status', e.target.value)}
                    >
                      <option value="all">Todos los estados</option>
                      <option value="not_started">No iniciado</option>
                      <option value="in_progress">En curso</option>
                      <option value="completed">Terminado</option>
                    </select>
                  </div>

                  {/* Format filter */}
                  <div className="col-md-4">
                    <label htmlFor="formatFilter" className="form-label visually-hidden">
                      Formato
                    </label>
                    <select
                      className="form-select"
                      id="formatFilter"
                      value={filters.format}
                      onChange={(e) => handleFilterChange('format', e.target.value)}
                    >
                      <option value="all">Todos los formatos</option>
                      <option value="FISICO">Físico</option>
                      <option value="DIGITAL">Digital</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Books grid */}
        {filteredBooks.length > 0 ? (
          <div className="row">
            {filteredBooks.map((book) => (
              <div key={book.id} className="col-lg-4 col-md-6 mb-4">
                <BookCard 
                  book={book}
                  onRemove={handleBookRemoved}
                  onUpdate={handleBookUpdated}
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-5">
            <div className="text-muted mb-4">
              <i className="bi-book display-1 opacity-25"></i>
            </div>
            {books.length === 0 ? (
              <div>
                <h3 className="h4 mb-3">Tu biblioteca está vacía</h3>
                <p className="text-muted mb-4">
                  Agrega tu primer libro para comenzar a organizar tus lecturas
                </p>
                <button 
                  className="btn btn-primary"
                  onClick={() => setShowAddModal(true)}
                >
                  <i className="bi-plus-lg me-2"></i>
                  Agregar primer libro
                </button>
              </div>
            ) : (
              <div>
                <h3 className="h4 mb-3">No se encontraron libros</h3>
                <p className="text-muted mb-4">
                  Intenta ajustar los filtros de búsqueda
                </p>
                <button 
                  className="btn btn-outline-primary"
                  onClick={() => setFilters({ status: 'all', format: 'all', search: '' })}
                >
                  Limpiar filtros
                </button>
              </div>
            )}
          </div>
        )}

        {/* Add Book Modal */}
        <AddBookModal
          show={showAddModal}
          onHide={() => setShowAddModal(false)}
          onBookAdded={handleBookAdded}
        />
      </div>
    </div>
  )
}

export default Library
