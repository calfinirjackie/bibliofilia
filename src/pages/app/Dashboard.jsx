import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { booksService } from '../../services/booksService'

function Dashboard({ user }) {
  const [stats, setStats] = useState(null)
  const [recentSession, setRecentSession] = useState(null)
  const [collections, setCollections] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    loadDashboardData()
  }, [])

  const loadDashboardData = async () => {
    setIsLoading(true)
    setError('')

    try {
      const [statsResult, sessionsResult, collectionsResult] = await Promise.all([
        booksService.getUserStatistics(),
        booksService.getUserSessions(),
        booksService.getUserCollections()
      ])

      if (statsResult.success) {
        setStats(statsResult.data)
      }

      if (sessionsResult.success && sessionsResult.data.length > 0) {
        // Get most recent session
        const recent = sessionsResult.data
          .filter(session => session.status === 'in_progress')
          .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))[0]
        setRecentSession(recent)
      }

      if (collectionsResult.success) {
        setCollections(collectionsResult.data.slice(0, 3)) // Show only first 3
      }

    } catch (error) {
      console.error('Dashboard load error:', error)
      setError('Error al cargar el dashboard')
    } finally {
      setIsLoading(false)
    }
  }

  const formatTime = (seconds) => {
    if (!seconds) return '0 min'
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    
    if (hours > 0) {
      return `${hours}h ${minutes}min`
    }
    return `${minutes}min`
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
    <div className="dashboard py-4">
      <div className="container-fluid">
        {/* Welcome section */}
        <div className="row mb-4">
          <div className="col-12">
            <h1 className="h2 mb-1">
              Hola, {(user && user.name) || 'Usuario'} 👋
            </h1>
            <p className="text-muted">Aquí tienes un resumen de tu actividad de lectura</p>
          </div>
        </div>

        {error && (
          <div className="alert alert-danger" role="alert">
            <i className="bi-exclamation-triangle me-2"></i>
            {error}
          </div>
        )}

        {/* Stats cards */}
        <div className="row mb-5">
          <div className="col-md-4 mb-3">
            <div className="card h-100 border-0 shadow-sm">
              <div className="card-body text-center">
                <div className="text-primary mb-2">
                  <i className="bi-clock-history display-4"></i>
                </div>
                <h3 className="h4 mb-1">{formatTime(stats && stats.totalReadingTime || 0)}</h3>
                <p className="text-muted mb-0">Tiempo total de lectura</p>
              </div>
            </div>
          </div>
          
          <div className="col-md-4 mb-3">
            <div className="card h-100 border-0 shadow-sm">
              <div className="card-body text-center">
                <div className="text-secondary mb-2">
                  <i className="bi-book display-4"></i>
                </div>
                <h3 className="h4 mb-1">{stats && stats.booksInProgress || 0}</h3>
                <p className="text-muted mb-0">Libros en curso</p>
              </div>
            </div>
          </div>
          
          <div className="col-md-4 mb-3">
            <div className="card h-100 border-0 shadow-sm">
              <div className="card-body text-center">
                <div className="text-secondary mb-2">
                  <i className="bi-check-circle display-4"></i>
                </div>
                <h3 className="h4 mb-1">{stats && stats.booksCompleted || 0}</h3>
                <p className="text-muted mb-0">Libros terminados</p>
              </div>
            </div>
          </div>
        </div>

        <div className="row">
          {/* Continue reading */}
          <div className="col-lg-8 mb-4">
            <div className="card border-0 shadow-sm">
              <div className="card-header bg-transparent border-0 pb-0">
                <h2 className="h5 mb-0">Continuar leyendo</h2>
              </div>
              <div className="card-body">
                {recentSession ? (
                  <div className="d-flex align-items-center">
                    <div className="flex-shrink-0 me-3">
                      <div className="bg-secondary bg-opacity-10 rounded p-3">
                        <i className="bi-book text-secondary fs-4"></i>
                      </div>
                    </div>
                    <div className="flex-grow-1">
                      <h3 className="h6 mb-1">{recentSession.book && recentSession.book.title}</h3>
                      <p className="text-muted mb-1">por {recentSession.book && recentSession.book.author}</p>
                      <small className="text-muted">
                        Página {recentSession.currentPage} • {formatTime(recentSession.totalTime)}
                      </small>
                    </div>
                    <div className="flex-shrink-0">
                      <Link 
                        to="/app/sessions" 
                        className="btn btn-primary"
                      >
                        Continuar
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <div className="text-muted mb-3">
                      <i className="bi-book display-1 opacity-25"></i>
                    </div>
                    <p className="text-muted mb-3">Aún no tienes sesiones de lectura registradas</p>
                    <Link to="/app/library" className="btn btn-outline-primary">
                      Agregar libros a tu biblioteca
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Collections */}
          <div className="col-lg-4 mb-4">
            <div className="card border-0 shadow-sm">
              <div className="card-header bg-transparent border-0 pb-0 d-flex justify-content-between align-items-center">
                <h2 className="h5 mb-0">Colecciones</h2>
                <Link to="/app/collections" className="btn btn-sm btn-outline-primary">
                  Ver todas
                </Link>
              </div>
              <div className="card-body">
                {collections.length > 0 ? (
                  <div className="list-group list-group-flush">
                    {collections.map((collection) => (
                      <Link
                        key={collection.id}
                        to={`/app/collections/${collection.id}`}
                        className="list-group-item list-group-item-action border-0 px-0"
                      >
                        <div className="d-flex justify-content-between align-items-center">
                          <div>
                            <h6 className="mb-1">{collection.name}</h6>
                            <small className="text-muted">
                              {collection.bookCount || 0} libros
                            </small>
                          </div>
                          <i className="bi-chevron-right text-muted"></i>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-3">
                    <div className="text-muted mb-2">
                      <i className="bi-collection fs-1 opacity-25"></i>
                    </div>
                    <p className="text-muted mb-2">Sin colecciones aún</p>
                    <Link to="/app/collections" className="btn btn-sm btn-outline-primary">
                      Crear primera colección
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard
