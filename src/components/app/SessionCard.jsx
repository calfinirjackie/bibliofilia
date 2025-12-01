import React, { useState, useEffect, useRef } from 'react'
import { booksService } from '../../services/booksService'

/**
 * Componente SessionCard
 *
 * Muestra una tarjeta con la información de una sesión de lectura.
 * Incluye un cronómetro para registrar el tiempo de lectura en tiempo real.
 *
 * Funcionalidades:
 * - Mostrar información del libro (título, autor, progreso)
 * - Cronómetro para medir el tiempo de lectura actual
 * - Actualizar la página actual mientras se lee
 * - Registrar el fin de la sesión guardando el progreso
 * - Calcular automáticamente el porcentaje de progreso
 *
 * Props:
 * @param {Object} session - Sesión de lectura con información del libro
 * @param {Function} onSessionUpdated - Callback para notificar cambios en la sesión
 */
function SessionCard({ session, onSessionUpdated }) {
  // Estado que indica si el usuario está leyendo ahora (cronómetro activo)
  const [isReading, setIsReading] = useState(false)

  // Página actual en la que está el usuario (puede editarse mientras lee)
  const [currentPage, setCurrentPage] = useState(session.currentPage || 1)

  // Tiempo de la sesión actual en segundos (se actualiza cada segundo mientras lee)
  const [sessionTime, setSessionTime] = useState(0)

  // Indica si hay una operación en curso (iniciar/terminar sesión)
  const [isLoading, setIsLoading] = useState(false)

  // Mensaje de error para mostrar al usuario
  const [error, setError] = useState('')
  
  // Referencia al intervalo del cronómetro (para poder limpiarlo después)
  const timerRef = useRef(null)

  // Referencia al timestamp cuando empezó a leer (para calcular tiempo transcurrido)
  // Referencia al timestamp cuando empezó a leer (para calcular tiempo transcurrido)
  const startTimeRef = useRef(null)

  /**
   * useEffect de limpieza
   *
   * Cuando el componente se desmonta, limpiamos el intervalo del cronómetro
   * para evitar memory leaks (fugas de memoria).
   */
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current)
      }
    }
  }, [])

  /**
   * Formatea segundos a formato de tiempo legible (mm:ss o hh:mm:ss)
   *
   * Ejemplos:
   * - 30 segundos -> "0:30"
   * - 90 segundos -> "1:30"
   * - 3661 segundos -> "1:01:01"
   *
   * @param {number} seconds - Segundos a formatear
   * @returns {string} Tiempo formateado
   */
  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    
    // Si hay horas, mostrar formato hh:mm:ss
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    }
    // Si no hay horas, mostrar formato mm:ss
    return `${minutes}:${secs.toString().padStart(2, '0')}`
  }

  /**
   * Formatea segundos a formato legible de texto (1h 30min, 45min, etc.)
   *
   * Esta versión es más amigable para mostrar tiempo total de lectura.
   *
   * @param {number} seconds - Segundos a formatear
   * @returns {string} Tiempo formateado en texto
   */
  const formatTotalTime = (seconds) => {
    if (!seconds) return '0 min'
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    
    if (hours > 0) {
      return `${hours}h ${minutes}min`
    }
    return `${minutes}min`
  }

  /**
   * Obtiene el badge (etiqueta) visual según el estado de la sesión
   *
   * Estados posibles:
   * - 'not_started': No iniciado (gris)
   * - 'in_progress': En curso (amarillo/warning)
   * - 'completed': Terminado (verde/success)
   *
   * @param {string} status - Estado de la sesión
   * @returns {Object} Objeto con clase CSS y texto a mostrar
   */
  const getStatusBadge = (status) => {
    const badges = {
      not_started: { class: 'bg-secondary', text: 'No iniciado' },
      in_progress: { class: 'bg-secondary', text: 'En curso' },
      completed: { class: 'bg-success', text: 'Terminado' }
    }
    return badges[status] || badges.not_started
  }

  /**
   * Inicia la sesión de lectura y el cronómetro
   *
   * Esta es una función compleja que maneja varios casos:
   *
   * Flujo:
   * 1. Obtener la sesión existente de la API (si existe)
   * 2. Si el libro ya está completado, preguntar si quiere reiniciar
   * 3. Si no está completado, continuar desde la última página
   * 4. Iniciar/retornar la sesión desde la API
   * 5. Activar el modo "leyendo" (isReading = true)
   * 6. Iniciar el cronómetro que cuenta los segundos
   * 7. Actualizar la sesión en el componente padre
   *
   * Casos especiales:
   * - Si el libro está completado, ofrece reiniciar desde página 1
   * - Si hay errores de conexión, los muestra al usuario
   */
  const startReading = async () => {
    setIsLoading(true)
    setError('')

    try {
      // Paso 1: Intentar obtener la sesión existente para este libro
      const sessionResult = await booksService.getSessionByBookId(session.book.id)

      if (sessionResult.success) {
        const existingSession = sessionResult.data

        // Paso 2: Verificar si el libro ya está completado
        if (existingSession.status === 'completed') {
          // Preguntar al usuario si quiere reiniciar desde el principio
          const restart = window.confirm(
            '¡Has completado este libro! ¿Deseas reiniciar la lectura desde la página 1?'
          )

          if (!restart) {
            // Usuario decidió no reiniciar, cancelar la operación
            setIsLoading(false)
            return
          }

          // Usuario decidió reiniciar, establecer página 1
          setCurrentPage(1)
        } else {
          // Paso 3: El libro no está completado, continuar desde la última página leída
          setCurrentPage(existingSession.currentPage)
        }
      } else if (!sessionResult.notFound) {
        // Hubo un error que NO es "sesión no encontrada"
        setError(sessionResult.error)
        setIsLoading(false)
        return
      }

      // Paso 4: Iniciar o retornar sesión existente desde la API
      const result = await booksService.startReadingSession(session.book.id)

      if (result.success) {
        // Paso 5: Activar el modo de lectura
        setIsReading(true)
        setSessionTime(0) // Resetear el cronómetro de la sesión actual
        startTimeRef.current = Date.now() // Guardar el momento en que empezó a leer

        // Paso 6: Iniciar el cronómetro (se actualiza cada segundo)
        timerRef.current = setInterval(() => {
          // Calcular cuántos segundos han pasado desde que empezó
          const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000)
          setSessionTime(elapsed)
        }, 1000)

        // Paso 7: Notificar al componente padre que la sesión se actualizó
        onSessionUpdated(result.data)
      } else {
        // Mostrar error al usuario
        setError(result.error)
      }
    } catch (error) {
      console.error('Start reading error:', error)
      setError('Error al iniciar la sesión de lectura')
    } finally {
      // Desactivar el indicador de carga sin importar el resultado
      setIsLoading(false)
    }
  }

  /**
   * Detiene el cronómetro sin guardar el progreso
   *
   * Esta función se usa cuando el usuario hace clic en "Cancelar"
   * mientras está leyendo. El cronómetro se detiene pero no se
   * guarda nada en la base de datos.
   */
  const stopReading = () => {
    // Desactivar el modo de lectura
    setIsReading(false)

    // Limpiar el intervalo del cronómetro
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }

  /**
   * Finaliza la sesión de lectura guardando el progreso
   *
   * Esta función se ejecuta cuando el usuario hace clic en
   * "Registrar fin de sesión". Guarda:
   * - La página en la que se quedó
   * - El tiempo que dedicó a leer en esta sesión
   *
   * Flujo:
   * 1. Confirmar que el usuario quiere terminar
   * 2. Llamar a la API para guardar el progreso
   * 3. Detener el cronómetro
   * 4. Actualizar la sesión en el componente padre
   * 5. Si completó el libro, mostrar mensaje de felicitación
   */
  const handleEndSession = async () => {
    // Paso 1: Pedir confirmación al usuario
    if (!window.confirm('¿Quieres registrar el fin de esta sesión de lectura?')) {
      return
    }

    setIsLoading(true)
    setError('')

    try {
      // Paso 2: Llamar a la API para terminar la sesión
      // Enviamos: ID del libro, página final, tiempo de lectura en segundos
      const result = await booksService.endReadingSession(
        session.book.id,
        currentPage,
        sessionTime
      )
      
      if (result.success) {
        // Paso 3: Detener el cronómetro
        stopReading()

        // Paso 4: Notificar al componente padre con los datos actualizados
        onSessionUpdated(result.data)

        // Resetear el cronómetro de la sesión actual
        setSessionTime(0)

        // Paso 5: Si el usuario completó el libro, mostrar felicitación
        if (result.data.status === 'completed') {
          alert('¡Felicidades! Has completado la lectura de este libro.')
        }
      } else {
        // Mostrar error al usuario
        setError(result.error)
      }
    } catch (error) {
      console.error('End session error:', error)
      setError('Error al finalizar la sesión')
    } finally {
      setIsLoading(false)
    }
  }

  /**
   * Calcula el porcentaje de progreso de lectura
   *
   * Fórmula: (página actual / total de páginas) * 100
   *
   * Ejemplo: Si estoy en la página 50 de 200 -> 25%
   *
   * Nota: El resultado se limita a máximo 100% por si hay algún error
   * de datos donde la página actual es mayor que el total.
   *
   * @returns {number} Porcentaje de progreso (0-100)
   */
  const getProgressPercentage = () => {
    if (!session.book.totalPages || !currentPage) return 0
    return Math.min(Math.round((currentPage / session.book.totalPages) * 100), 100)
  }

  // ============================================================
  // RENDERIZADO DEL COMPONENTE
  // ============================================================

  return (
    <div 
      id={`session-${session.userBookId}`}
      className="card h-100 border-0 shadow-sm session-card"
    >
      <div className="card-body">
        {/* Información del libro - Título, autor, y estado de la sesión */}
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

        {/* Barra de progreso - Muestra visualmente cuánto has avanzado en el libro */}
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
