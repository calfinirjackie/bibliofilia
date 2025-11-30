import React, { useState, useEffect } from 'react'
import { booksService } from '../../services/booksService'
import { authService } from '../../services/authService'
import BookCard from '../../components/app/BookCard'
import AddBookModal from '../../components/app/AddBookModal'
import { exportBooksToExcel } from '../../utils/excelExport'

function Library() {
  const [books, setBooks] = useState([])
  const [filteredBooks, setFilteredBooks] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isExporting, setIsExporting] = useState(false)
  const [error, setError] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  
  // Filters
  const [filters, setFilters] = useState({
    status: 'all', // all, not_started, in_progress, completed
    format: 'all', // all, physical, digital
    search: ''
  })

  useEffect(() => {
    loadBooks()
  }, [])

  useEffect(() => {
    applyFilters()
  }, [books, filters])

  const loadBooks = async () => {
    setIsLoading(true)
    setError('')

    try {
      // Obtener el ID del usuario actual
      const userId = authService.getCurrentUserId()

      if (!userId) {
        setError('No se pudo obtener el ID del usuario')
        setIsLoading(false)
        return
      }

      const result = await booksService.getUserBooksByUserId(userId)

      if (result.success) {
        setBooks(result.data)
      } else {
        setError(result.error)
      }
    } catch (error) {
      console.error('Load books error:', error)
      setError('Error al cargar la biblioteca')
    } finally {
      setIsLoading(false)
    }
  }

  const applyFilters = () => {
    let filtered = [...books]

    // Status filter
    if (filters.status !== 'all') {
      filtered = filtered.filter(book => book.readingStatus === filters.status)
    }

    // Format filter
    if (filters.format !== 'all') {
      filtered = filtered.filter(book => book.format === filters.format)
    }

    // Search filter
    if (filters.search.trim()) {
      const searchTerm = filters.search.toLowerCase().trim()
      filtered = filtered.filter(book => 
        book.title.toLowerCase().includes(searchTerm) ||
        book.author.toLowerCase().includes(searchTerm)
      )
    }

    setFilteredBooks(filtered)
  }

  const handleFilterChange = (filterType, value) => {
    setFilters(prev => ({
      ...prev,
      [filterType]: value
    }))
  }

  const handleBookAdded = (newBook) => {
    setBooks(prev => [newBook, ...prev])
    setShowAddModal(false)
  }

  const handleBookRemoved = (bookId) => {
    setBooks(prev => prev.filter(book => book.id !== bookId))
  }

  const handleBookUpdated = (updatedBook) => {
    setBooks(prev => prev.map(book => 
      book.id === updatedBook.id ? updatedBook : book
    ))
  }

  const handleExportToExcel = () => {
    setIsExporting(true)
    try {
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
