import React, { useState, useEffect, useRef } from 'react'
import { booksService } from '../../services/booksService'

function SessionCard({ session, onSessionUpdated }) {
  const [isReading, setIsReading] = useState(false)
  const [currentPage, setCurrentPage] = useState(session.currentPage || 1)
  const [sessionTime, setSessionTime] = useState(0) // Current session time in seconds
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  
  const timerRef = useRef(null)
  const startTimeRef = useRef(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current)
      }
    }
  }, [])

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`
  }

  const formatTotalTime = (seconds) => {
    if (!seconds) return '0 min'
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    
    if (hours > 0) {
      return `${hours}h ${minutes}min`
    }
    return `${minutes}min`
  }

  const getStatusBadge = (status) => {
    const badges = {
      not_started: { class: 'bg-secondary', text: 'No iniciado' },
      in_progress: { class: 'bg-warning', text: 'En curso' },
      completed: { class: 'bg-success', text: 'Terminado' }
    }
    return badges[status] || badges.not_started
  }

  const startReading = async () => {
    setIsLoading(true)
    setError('')

    try {
      // Intentar obtener la sesión existente
      const sessionResult = await booksService.getSessionByBookId(session.book.id)

      if (sessionResult.success) {
        const existingSession = sessionResult.data

        // Verificar si el libro está completado
        if (existingSession.status === 'completed') {
          const restart = window.confirm(
            '¡Has completado este libro! ¿Deseas reiniciar la lectura desde la página 1?'
          )

          if (!restart) {
            setIsLoading(false)
            return
          }

          // Si reinicia, establecer página 1
          setCurrentPage(1)
        } else {
          // Continuar desde la última página leída
          setCurrentPage(existingSession.currentPage)
        }
      } else if (!sessionResult.notFound) {
        // Error que no es "no encontrado"
        setError(sessionResult.error)
        setIsLoading(false)
        return
      }

      // Iniciar o retornar sesión existente
      const result = await booksService.startReadingSession(session.book.id)

      if (result.success) {
        setIsReading(true)
        setSessionTime(0)
        startTimeRef.current = Date.now()

        timerRef.current = setInterval(() => {
          const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000)
          setSessionTime(elapsed)
        }, 1000)

        // Actualizar sesión con los datos más recientes
        onSessionUpdated(result.data)
      } else {
        setError(result.error)
      }
    } catch (error) {
      console.error('Start reading error:', error)
      setError('Error al iniciar la sesión de lectura')
    } finally {
      setIsLoading(false)
    }
  }

  const stopReading = () => {
    setIsReading(false)
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }

  const handleEndSession = async () => {
    if (!window.confirm('¿Quieres registrar el fin de esta sesión de lectura?')) {
      return
    }

    setIsLoading(true)
    setError('')

    try {
      const result = await booksService.endReadingSession(
        session.book.id,
        currentPage,
        sessionTime
      )
      
      if (result.success) {
        stopReading()
        onSessionUpdated(result.data)
        setSessionTime(0)

        // Mostrar mensaje de éxito si completó el libro
        if (result.data.status === 'completed') {
          alert('¡Felicidades! Has completado la lectura de este libro.')
        }
      } else {
        setError(result.error)
      }
    } catch (error) {
      console.error('End session error:', error)
      setError('Error al finalizar la sesión')
    } finally {
      setIsLoading(false)
    }
  }

  const getProgressPercentage = () => {
    if (!session.book.totalPages || !currentPage) return 0
    return Math.min(Math.round((currentPage / session.book.totalPages) * 100), 100)
  }

  return (
    <div 
      id={`session-${session.userBookId}`}
      className="card h-100 border-0 shadow-sm session-card"
    >
      <div className="card-body">
        {/* Book info */}
        <div className="d-flex align-items-start mb-3">
          <div className="flex-shrink-0 me-3">
            <div className="book-cover-mini bg-light rounded d-flex align-items-center justify-content-center">
              <i className="bi-book text-muted"></i>
            </div>
          </div>
          <div className="flex-grow-1">
            <h5 className="card-title mb-1">{session.book.title}</h5>
            <p className="text-muted mb-2">por {session.book.author}</p>
            <span className={`badge ${getStatusBadge(session.status).class} mb-2`}>
              {getStatusBadge(session.status).text}
            </span>
          </div>
        </div>

        {/* Progress */}
        <div className="mb-3">
          <div className="d-flex justify-content-between align-items-center mb-2">
            <small className="text-muted">Progreso</small>
            <small className="text-muted">{getProgressPercentage()}%</small>
          </div>
          <div className="progress mb-2" style={{ height: '6px' }}>
            <div 
              className="progress-bar bg-primary" 
              role="progressbar" 
              style={{ width: `${getProgressPercentage()}%` }}
              aria-valuenow={getProgressPercentage()}
              aria-valuemin="0" 
              aria-valuemax="100"
            ></div>
          </div>
          <small className="text-muted">
            Página {currentPage} de {session.book.totalPages || 0}
          </small>
        </div>

        {/* Time stats */}
        <div className="mb-3">
          <div className="row text-center">
            <div className="col-6">
              <div className="border-end">
                <div className="fw-bold text-primary">
                  {formatTotalTime(session.totalTime)}
                </div>
                <small className="text-muted">Tiempo total</small>
              </div>
            </div>
            <div className="col-6">
              <div className="fw-bold text-success">
                {formatTime(sessionTime)}
              </div>
              <small className="text-muted">Sesión actual</small>
            </div>
          </div>
        </div>

        {error && (
          <div className="alert alert-danger alert-sm" role="alert">
            <small>{error}</small>
          </div>
        )}

        {/* Reading mode */}
        {isReading ? (
          <div className="reading-mode border rounded p-3 mb-3 bg-light">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="mb-0">
                <i className="bi-play-circle-fill text-success me-2"></i>
                Leyendo ahora
              </h6>
              <div className="fw-bold text-success">
                {formatTime(sessionTime)}
              </div>
            </div>
            
            <div className="mb-3">
              <label htmlFor={`currentPage-${session.id}`} className="form-label">
                Página actual
              </label>
              <input
                type="number"
                className="form-control"
                id={`currentPage-${session.id}`}
                value={currentPage}
                onChange={(e) => setCurrentPage(parseInt(e.target.value) || 1)}
                min="1"
                max={session.book.totalPages || 9999}
              />
            </div>

            <div className="d-flex gap-2">
              <button
                className="btn btn-success flex-grow-1"
                onClick={handleEndSession}
                disabled={isLoading}
              >
                {isLoading ? (
                  <div>
                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                    Finalizando...
                  </div>
                ) : (
                  <div>
                    <i className="bi-stop-circle me-2"></i>
                    Registrar fin de sesión
                  </div>
                )}
              </button>
              <button
                className="btn btn-outline-secondary"
                onClick={stopReading}
                disabled={isLoading}
              >
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          /* Start reading button */
          <button
            className="btn btn-primary w-100"
            onClick={startReading}
            disabled={session.status === 'completed'}
          >
            <i className="bi-play-circle me-2"></i>
            {session.status === 'not_started' ? 'Iniciar lectura' : 'Continuar lectura'}
          </button>
        )}

        {/* Last activity */}
        {session.updatedAt && (
          <div className="text-center mt-3">
            <small className="text-muted">
              Última actividad: {new Date(session.updatedAt).toLocaleDateString('es-ES', {
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </small>
          </div>
        )}
      </div>
    </div>
  )
}

export default SessionCard
