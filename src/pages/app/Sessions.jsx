import React, { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { booksService } from '../../services/booksService'
import SessionCard from '../../components/app/SessionCard'
import { exportSessionsToExcel } from '../../utils/excelExport'

function Sessions() {
  const [sessions, setSessions] = useState([])
  const [allBooks, setAllBooks] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingBooks, setIsLoadingBooks] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('all') // all, in_progress, completed
  const [searchQuery, setSearchQuery] = useState('')
  const [showSearchResults, setShowSearchResults] = useState(false)
  const location = useLocation()

  useEffect(() => {
    loadSessions()
    loadUserBooks()
  }, [])

  const loadSessions = async () => {
    setIsLoading(true)
    setError('')

    try {
      const result = await booksService.getUserSessions()
      
      if (result.success) {
        setSessions(result.data)
        
        // If coming from library with a specific book to focus
        if (location && location.state && location.state.focusBook) {
          // Scroll to the specific book session after a short delay
          setTimeout(() => {
            const element = document.getElementById(`session-${location.state.focusBook}`)
            if (element) {
              element.scrollIntoView({ behavior: 'smooth', block: 'center' })
            }
          }, 100)
        }
      } else {
        setError(result.error)
      }
    } catch (error) {
      console.error('Load sessions error:', error)
      setError('Error al cargar las sesiones')
    } finally {
      setIsLoading(false)
    }
  }

  const loadUserBooks = async () => {
    setIsLoadingBooks(true)
    try {
      const user = JSON.parse(localStorage.getItem('bibliofilia_user'))
      if (!user || !user.id) return

      const result = await booksService.getUserBooksByUserId(user.id)

      if (result.success) {
        setAllBooks(result.data)
      }
    } catch (error) {
      console.error('Load user books error:', error)
    } finally {
      setIsLoadingBooks(false)
    }
  }

  const handleStartReadingFromSearch = async (book) => {
    setIsLoadingBooks(true)
    try {
      const result = await booksService.startReadingSession(book.id)

      if (result.success) {
        // Agregar o actualizar la sesión en la lista
        setSessions(prev => {
          const existingIndex = prev.findIndex(s => s.book.id === book.id)
          if (existingIndex >= 0) {
            const updated = [...prev]
            updated[existingIndex] = result.data
            return updated
          } else {
            return [...prev, result.data]
          }
        })

        setSearchQuery('')
        setShowSearchResults(false)

        // Scroll a la sesión
        setTimeout(() => {
          const element = document.getElementById(`session-${book.id}`)
          if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'center' })
          }
        }, 100)
      } else {
        alert('Error al iniciar sesión: ' + result.error)
      }
    } catch (error) {
      console.error('Start reading error:', error)
      alert('Error al iniciar la sesión de lectura')
    } finally {
      setIsLoadingBooks(false)
    }
  }

  const handleSessionUpdated = (updatedSession) => {
    setSessions(prev => prev.map(session => 
      session.id === updatedSession.id ? updatedSession : session
    ))
  }

  const handleExportSessions = () => {
    setIsExporting(true)
    try {
      // Exportar todas las sesiones (no las filtradas)
      exportSessionsToExcel(sessions)
    } catch (error) {
      console.error('Error al exportar sesiones:', error)
      alert('Error al exportar sesiones a Excel')
    } finally {
      setIsExporting(false)
    }
  }

  const filteredSessions = sessions.filter(session => {
    if (filter === 'all') return true
    if (filter === 'in_progress') return session.status === 'in_progress'
    if (filter === 'completed') return session.status === 'completed'
    return true
  })

  // Filtrar libros para búsqueda (solo los que no tienen sesión o tienen sesión sin iniciar)
  const searchResults = allBooks.filter(book => {
    if (!searchQuery.trim()) return false

    const query = searchQuery.toLowerCase()
    const matchesSearch = book.title.toLowerCase().includes(query) ||
                         book.author.toLowerCase().includes(query)

    return matchesSearch
  }).slice(0, 5) // Limitar a 5 resultados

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
    <div className="sessions py-4">
      <div className="container-fluid">
        {/* Header */}
        <div className="row mb-4">
          <div className="col-12">
            <div className="d-flex justify-content-between align-items-start mb-3">
              <div>
                <h1 className="h2 mb-1">Sesiones de lectura</h1>
                <p className="text-muted mb-0">
                  Gestiona tu tiempo de lectura y progreso
                </p>
              </div>
            </div>

            {/* Search bar */}
            <div className="position-relative" style={{ maxWidth: '500px' }}>
              <div className="input-group">
                <span className="input-group-text">
                  <i className="bi-search"></i>
                </span>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Buscar libro para iniciar sesión..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value)
                    setShowSearchResults(e.target.value.trim().length > 0)
                  }}
                  onFocus={() => setShowSearchResults(searchQuery.trim().length > 0)}
                />
                {searchQuery && (
                  <button
                    className="btn btn-outline-secondary"
                    onClick={() => {
                      setSearchQuery('')
                      setShowSearchResults(false)
                    }}
                  >
                    <i className="bi-x"></i>
                  </button>
                )}
              </div>

              {/* Search results dropdown */}
              {showSearchResults && searchResults.length > 0 && (
                <div className="card position-absolute w-100 mt-1 shadow-lg" style={{ zIndex: 1000 }}>
                  <div className="list-group list-group-flush">
                    {searchResults.map(book => {
                      const hasSession = sessions.some(s => s.book.id === book.id)
                      return (
                        <button
                          key={book.id}
                          className="list-group-item list-group-item-action d-flex justify-content-between align-items-center"
                          onClick={() => handleStartReadingFromSearch(book)}
                          disabled={isLoadingBooks}
                        >
                          <div className="flex-grow-1">
                            <div className="fw-bold">{book.title}</div>
                            <small className="text-muted">{book.author}</small>
                          </div>
                          <div className="text-end ms-3">
                            {hasSession ? (
                              <span className="badge bg-info">
                                <i className="bi-arrow-right me-1"></i>
                                Ver sesión
                              </span>
                            ) : (
                              <span className="badge bg-primary">
                                <i className="bi-play-circle me-1"></i>
                                Iniciar
                              </span>
                            )}
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {showSearchResults && searchQuery.trim() && searchResults.length === 0 && (
                <div className="card position-absolute w-100 mt-1 shadow-lg" style={{ zIndex: 1000 }}>
                  <div className="card-body text-center text-muted py-3">
                    <i className="bi-search me-2"></i>
                    No se encontraron libros
                  </div>
                </div>
              )}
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
        {sessions.length > 0 && (
          <div className="row mb-4">
            <div className="col-12">
              <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
                <div className="btn-group" role="group" aria-label="Filtros de sesión">
                  <input
                    type="radio"
                    className="btn-check"
                    name="sessionFilter"
                    id="filterAll"
                    checked={filter === 'all'}
                    onChange={() => setFilter('all')}
                  />
                  <label className="btn btn-outline-primary" htmlFor="filterAll">
                    Todas ({sessions.length})
                  </label>

                  <input
                    type="radio"
                    className="btn-check"
                    name="sessionFilter"
                    id="filterInProgress"
                    checked={filter === 'in_progress'}
                    onChange={() => setFilter('in_progress')}
                  />
                  <label className="btn btn-outline-primary" htmlFor="filterInProgress">
                    En curso ({sessions.filter(s => s.status === 'in_progress').length})
                  </label>

                  <input
                    type="radio"
                    className="btn-check"
                    name="sessionFilter"
                    id="filterCompleted"
                    checked={filter === 'completed'}
                    onChange={() => setFilter('completed')}
                  />
                  <label className="btn btn-outline-primary" htmlFor="filterCompleted">
                    Finalizadas ({sessions.filter(s => s.status === 'completed').length})
                  </label>
                </div>

                <button
                  className="btn btn-outline-success"
                  onClick={handleExportSessions}
                  disabled={sessions.length === 0 || isExporting}
                  title={sessions.length === 0 ? 'No hay sesiones para exportar' : 'Exportar estadísticas de sesiones'}
                >
                  {isExporting ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                      Exportando...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-file-earmark-excel me-2"></i>
                      Exportar estadísticas
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Sessions */}
        {filteredSessions.length > 0 ? (
          <div className="row">
            {filteredSessions.map((session) => (
              <div key={session.id} className="col-lg-6 mb-4">
                <SessionCard 
                  session={session}
                  onSessionUpdated={handleSessionUpdated}
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-5">
            <div className="text-muted mb-4">
              <i className="bi-clock-history display-1 opacity-25"></i>
            </div>
            {sessions.length === 0 ? (
              <div>
                <h3 className="h4 mb-3">Aún no tienes sesiones de lectura</h3>
                <p className="text-muted mb-4">
                  Agrega libros a tu biblioteca y vuelve aquí para comenzar a registrar tu tiempo de lectura.
                </p>
                <a href="/app/library" className="btn btn-primary">
                  <i className="bi-book me-2"></i>
                  Ir a mi biblioteca
                </a>
              </div>
            ) : (
              <div>
                <h3 className="h4 mb-3">No hay sesiones con este filtro</h3>
                <p className="text-muted mb-4">
                  Intenta cambiar el filtro para ver otras sesiones
                </p>
                <button 
                  className="btn btn-outline-primary"
                  onClick={() => setFilter('all')}
                >
                  Ver todas las sesiones
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default Sessions
