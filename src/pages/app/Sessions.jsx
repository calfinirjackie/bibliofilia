import React, { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { booksService } from '../../services/booksService'
import SessionCard from '../../components/app/SessionCard'
import { exportSessionsToExcel } from '../../utils/excelExport'

/**
 * Componente Sessions
 *
 * Esta página muestra todas las sesiones de lectura del usuario.
 * Una sesión de lectura es un registro de cuándo el usuario lee un libro,
 * cuánto tiempo le dedica y en qué página se queda.
 *
 * Funcionalidades principales:
 * - Mostrar lista de sesiones de lectura con su estado (no iniciado, en curso, terminado)
 * - Buscar libros para iniciar nuevas sesiones
 * - Filtrar sesiones por estado
 * - Exportar estadísticas de sesiones a Excel
 * - Actualizar el progreso de lectura en tiempo real
 */
function Sessions() {
  // Estado para almacenar todas las sesiones del usuario
  const [sessions, setSessions] = useState([])

  // Estado para almacenar todos los libros del usuario (usado en el buscador)
  const [allBooks, setAllBooks] = useState([])

  // Estado para indicar si está cargando las sesiones desde la API
  const [isLoading, setIsLoading] = useState(true)

  // Estado para indicar si está cargando los libros (al buscar o iniciar sesión)
  const [isLoadingBooks, setIsLoadingBooks] = useState(false)

  // Estado para indicar si está exportando a Excel
  const [isExporting, setIsExporting] = useState(false)

  // Estado para mostrar mensajes de error al usuario
  const [error, setError] = useState('')

  // Estado para el filtro seleccionado (todas, en curso, terminadas)
  const [filter, setFilter] = useState('all')

  // Estado para la consulta de búsqueda del usuario
  const [searchQuery, setSearchQuery] = useState('')

  // Estado para controlar si se muestra el dropdown de resultados de búsqueda
  const [showSearchResults, setShowSearchResults] = useState(false)

  // Hook de react-router-dom para acceder a parámetros de navegación
  // Por ejemplo, si venimos desde Library queriendo ver un libro específico
  // Hook de react-router-dom para acceder a parámetros de navegación
  // Por ejemplo, si venimos desde Library queriendo ver un libro específico
  const location = useLocation()

  /**
   * useEffect principal - Se ejecuta cuando el componente se monta
   *
   * Este efecto carga:
   * 1. Todas las sesiones de lectura del usuario
   * 2. Todos los libros del usuario (para el buscador)
   */
  useEffect(() => {
    loadSessions()
    loadUserBooks()
  }, [])

  /**
   * Carga todas las sesiones de lectura del usuario desde la API
   *
   * Flujo:
   * 1. Activar el indicador de carga
   * 2. Llamar al servicio getUserSessions()
   * 3. Si la respuesta es exitosa, guardar las sesiones en el estado
   * 4. Si venimos desde otra página con un libro específico (location.state.focusBook),
   *    hacer scroll automático a esa sesión
   * 5. Si hay error, mostrarlo al usuario
   */
  const loadSessions = async () => {
    setIsLoading(true)
    setError('')

    try {
      // Llamar a la API para obtener las sesiones del usuario
      const result = await booksService.getUserSessions()
      
      if (result.success) {
        // Guardar las sesiones en el estado
        setSessions(result.data)
        
        // Si venimos desde Library con un libro específico, hacer scroll a ese libro
        if (location && location.state && location.state.focusBook) {
          // Esperar un momento para que el DOM se renderice
          setTimeout(() => {
            const element = document.getElementById(`session-${location.state.focusBook}`)
            if (element) {
              // Hacer scroll suave al elemento
              element.scrollIntoView({ behavior: 'smooth', block: 'center' })
            }
          }, 100)
        }
      } else {
        // Mostrar el error al usuario
        setError(result.error)
      }
    } catch (error) {
      console.error('Load sessions error:', error)
      setError('Error al cargar las sesiones')
    } finally {
      // Desactivar el indicador de carga sin importar el resultado
      setIsLoading(false)
    }
  }

  /**
   * Carga todos los libros del usuario desde la API
   *
   * Esta función se usa para popular el buscador de libros.
   * El usuario puede buscar un libro y empezar una sesión de lectura directamente.
   *
   * Flujo:
   * 1. Obtener el usuario actual desde localStorage
   * 2. Llamar a la API para obtener los libros del usuario
   * 3. Guardar los libros en el estado allBooks
   */
  const loadUserBooks = async () => {
    setIsLoadingBooks(true)
    try {
      // Obtener el usuario desde localStorage
      const user = JSON.parse(localStorage.getItem('bibliofilia_user'))
      if (!user || !user.id) return

      // Llamar a la API para obtener los libros del usuario
      const result = await booksService.getUserBooksByUserId(user.id)

      if (result.success) {
        // Guardar los libros en el estado
        setAllBooks(result.data)
      }
    } catch (error) {
      console.error('Load user books error:', error)
    } finally {
      setIsLoadingBooks(false)
    }
  }

  /**
   * Inicia una sesión de lectura desde el buscador
   *
   * Cuando el usuario busca un libro y hace clic en él, esta función:
   * 1. Llama a la API para iniciar/obtener la sesión de lectura
   * 2. Agrega o actualiza la sesión en la lista de sesiones
   * 3. Cierra el buscador
   * 4. Hace scroll automático a la sesión del libro
   *
   * @param {Object} book - El libro seleccionado desde el buscador
   */
  const handleStartReadingFromSearch = async (book) => {
    setIsLoadingBooks(true)
    try {
      // Llamar a la API para iniciar la sesión de lectura
      const result = await booksService.startReadingSession(book.id)

      if (result.success) {
        // Actualizar la lista de sesiones
        // Si ya existe la sesión, la reemplazamos; si no, la agregamos
        setSessions(prev => {
          const existingIndex = prev.findIndex(s => s.book.id === book.id)
          if (existingIndex >= 0) {
            // Ya existe, actualizar
            const updated = [...prev]
            updated[existingIndex] = result.data
            return updated
          } else {
            // No existe, agregar al final
            return [...prev, result.data]
          }
        })

        // Limpiar el buscador y cerrar el dropdown
        setSearchQuery('')
        setShowSearchResults(false)

        // Hacer scroll a la sesión recién creada/actualizada
        setTimeout(() => {
          const element = document.getElementById(`session-${book.id}`)
          if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'center' })
          }
        }, 100)
      } else {
        // Mostrar error al usuario
        alert('Error al iniciar sesión: ' + result.error)
      }
    } catch (error) {
      console.error('Start reading error:', error)
      alert('Error al iniciar la sesión de lectura')
    } finally {
      setIsLoadingBooks(false)
    }
  }

  /**
   * Callback que se ejecuta cuando una sesión se actualiza desde SessionCard
   *
   * Cuando el usuario termina una sesión de lectura en el SessionCard,
   * ese componente llama a esta función para actualizar la sesión en la lista.
   *
   * @param {Object} updatedSession - La sesión actualizada con los nuevos datos
   */
  const handleSessionUpdated = (updatedSession) => {
    // Buscar la sesión en el array y reemplazarla con la versión actualizada
    setSessions(prev => prev.map(session =>
      session.id === updatedSession.id ? updatedSession : session
    ))
  }

  /**
   * Exporta todas las sesiones a un archivo Excel
   *
   * Esta función toma todas las sesiones (no las filtradas) y genera
   * un archivo Excel con estadísticas de lectura:
   * - Título del libro
   * - Autor
   * - Estado (no iniciado, en curso, terminado)
   * - Progreso en páginas
   * - Tiempo total de lectura
   * - etc.
   */
  const handleExportSessions = () => {
    setIsExporting(true)
    try {
      // Exportar TODAS las sesiones (no solo las filtradas)
      exportSessionsToExcel(sessions)
    } catch (error) {
      console.error('Error al exportar sesiones:', error)
      alert('Error al exportar sesiones a Excel')
    } finally {
      setIsExporting(false)
    }
  }

  /**
   * Obtiene los libros que no tienen sesiones iniciadas
   * Compara los libros del usuario con las sesiones existentes
   */
  const getBooksWithoutSessions = () => {
    const sessionBookIds = sessions.map(session => session.book.id)
    return allBooks.filter(book => !sessionBookIds.includes(book.id))
  }

  /**
   * Filtra las sesiones según el filtro seleccionado
   *
   * Filtros disponibles:
   * - 'all': Mostrar todas las sesiones
   * - 'not_started': Solo sesiones con estado 'not_started' + libros sin sesiones
   * - 'in_progress': Solo sesiones en curso
   * - 'completed': Solo sesiones terminadas
   */
  const filteredSessions = sessions.filter(session => {
    if (filter === 'all') return true
    if (filter === 'not_started') return session.status === 'not_started'
    if (filter === 'in_progress') return session.status === 'in_progress'
    if (filter === 'completed') return session.status === 'completed'
    return true
  })

  // Obtener libros sin sesiones para el filtro 'not_started'
  const booksWithoutSessions = filter === 'not_started' ? getBooksWithoutSessions() : []

  /**
   * Filtra los libros para mostrar en el buscador
   *
   * Reglas:
   * - Solo mostrar si el usuario escribió algo en el campo de búsqueda
   * - Buscar coincidencias en título o autor (case-insensitive)
   * - Limitar a 5 resultados para no saturar la UI
   */
  const searchResults = allBooks.filter(book => {
    // Si no hay texto de búsqueda, no mostrar nada
    if (!searchQuery.trim()) return false

    // Convertir todo a minúsculas para comparación insensible a mayúsculas
    const query = searchQuery.toLowerCase()
    const matchesSearch = book.title.toLowerCase().includes(query) ||
                         book.author.toLowerCase().includes(query)

    return matchesSearch
  }).slice(0, 5) // Limitar a 5 resultados

  // ============================================================
  // RENDERIZADO DEL COMPONENTE
  // ============================================================

  // Si está cargando, mostrar un spinner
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
                    id="filterNotStarted"
                    checked={filter === 'not_started'}
                    onChange={() => setFilter('not_started')}
                  />
                  <label className="btn btn-outline-primary" htmlFor="filterNotStarted">
                    No iniciadas ({sessions.filter(s => s.status === 'not_started').length + (allBooks.length - sessions.length)})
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

        {/* Sessions o libros sin iniciar */}
        {filter === 'not_started' ? (
          // Mostrar sesiones con estado 'not_started' + libros sin sesiones
          (filteredSessions.length > 0 || booksWithoutSessions.length > 0) ? (
            <div className="row">
              {/* Primero mostrar las sesiones con estado 'not_started' */}
              {filteredSessions.map((session) => (
                <div key={session.id} className="col-lg-6 mb-4">
                  <SessionCard
                    session={session}
                    onSessionUpdated={handleSessionUpdated}
                  />
                </div>
              ))}

              {/* Luego mostrar los libros sin sesiones */}
              {booksWithoutSessions.map((book) => (
                <div key={`book-${book.id}`} className="col-lg-6 mb-4">
                  <div className="card h-100 border-0 shadow-sm">
                    <div className="card-body">
                      <div className="d-flex justify-content-between align-items-start mb-3">
                        <div className="flex-grow-1">
                          <h5 className="card-title mb-2">{book.title}</h5>
                          <p className="text-muted mb-2">por {book.author}</p>
                          <small className="text-muted">
                            <i className="bi-book me-1"></i>
                            {book.totalPages} páginas
                          </small>
                        </div>
                        <span className="badge bg-secondary">No iniciado</span>
                      </div>
                      <button
                        className="btn btn-primary w-100"
                        onClick={() => handleStartReadingFromSearch(book)}
                        disabled={isLoadingBooks}
                      >
                        <i className="bi-play-circle me-2"></i>
                        Iniciar lectura
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-5">
              <div className="text-muted mb-4">
                <i className="bi-check-circle display-1 opacity-25"></i>
              </div>
              <h3 className="h4 mb-3">Todos tus libros están en curso o finalizados</h3>
              <p className="text-muted mb-4">
                ¡Excelente! Has comenzado a leer todos los libros de tu biblioteca.
              </p>
            </div>
          )
        ) : (
          // Mostrar sesiones filtradas (todas, en curso o finalizadas)
          filteredSessions.length > 0 ? (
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
          )
        )}
      </div>
    </div>
  )
}

export default Sessions
