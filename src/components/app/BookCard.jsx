import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { booksService } from '../../services/booksService'
import { authService } from '../../services/authService'

/**
 * BookCard - Componente que muestra la información de un libro en formato de tarjeta
 *
 * Este componente se usa en dos lugares:
 * 1. En la página Library (biblioteca del usuario)
 * 2. En la página CollectionDetail (libros dentro de una colección)
 *
 * Props:
 * @param {Object} book - Objeto con la información del libro
 * @param {Function} onRemove - Callback que se ejecuta cuando se elimina el libro
 * @param {Function} onUpdate - Callback que se ejecuta cuando se actualiza el libro
 * @param {boolean} showInCollection - Si true, muestra opciones de colección
 * @param {number} collectionId - ID de la colección (si showInCollection es true)
 */
function BookCard({ book, onRemove, onUpdate, showInCollection = false, collectionId = null }) {
  // ============================================================
  // ESTADO DEL COMPONENTE
  // ============================================================

  // isLoading: Indica si hay una operación en curso (eliminar, iniciar sesión)
  const [isLoading, setIsLoading] = useState(false)

  // showMenu: Controla si el menú desplegable está visible (no usado actualmente)
  const [showMenu, setShowMenu] = useState(false)

  // Hook de react-router para navegar entre páginas
  const navigate = useNavigate()

  // ============================================================
  // FUNCIONES AUXILIARES (HELPERS)
  // ============================================================

  /**
   * Obtiene el estilo y texto del badge según el estado de lectura
   *
   * @param {string} status - Estado del libro ('not_started', 'in_progress', 'completed')
   * @returns {Object} Objeto con class (clase CSS) y text (texto a mostrar)
   */
  const getStatusBadge = (status) => {
    const badges = {
      not_started: { class: 'bg-secondary', text: 'No iniciado' },
      in_progress: { class: 'bg-warning', text: 'En curso' },
      completed: { class: 'bg-success', text: 'Terminado' }
    }
    return badges[status] || badges.not_started
  }

  /**
   * Obtiene el icono apropiado según el formato del libro
   *
   * @param {string} format - Formato del libro ('DIGITAL' o 'FISICO')
   * @returns {string} Clase CSS del icono de Bootstrap Icons
   */
  const getFormatIcon = (format) => {
    return format === 'DIGITAL' ? 'bi-tablet' : 'bi-book'
  }

  /**
   * Calcula y formatea el texto de progreso de lectura
   *
   * Si el libro tiene página actual, muestra el porcentaje de avance
   * Si no, solo muestra el total de páginas
   *
   * @returns {string} Texto formateado del progreso
   */
  const getProgressText = () => {
    if (book.currentPage && book.totalPages) {
      const percentage = Math.round((book.currentPage / book.totalPages) * 100)
      return `Página ${book.currentPage} de ${book.totalPages} (${percentage}%)`
    }
    return `${book.totalPages || 0} páginas`
  }

  // ============================================================
  // MANEJADORES DE EVENTOS (HANDLERS)
  // ============================================================

  /**
   * Maneja la eliminación del libro
   *
   * Hay dos flujos posibles:
   *
   * FLUJO 1: Eliminar de biblioteca (showInCollection = false)
   * 1. Mostrar confirmación al usuario
   * 2. Obtener el ID del usuario actual
   * 3. Llamar a unlinkUserFromBook() para desvincular
   * 4. Si tiene éxito, llamar a onRemove() para actualizar la UI
   *
   * FLUJO 2: Quitar de colección (showInCollection = true)
   * 1. Mostrar confirmación al usuario
   * 2. Llamar a removeBookFromCollection() con el ID de la colección
   * 3. Si tiene éxito, llamar a onRemove() para actualizar la UI
   */
  const handleRemove = async () => {
    // Mostrar mensaje de confirmación diferente según el contexto
    const confirmMessage = showInCollection
      ? '¿Quieres quitar este libro de la colección?'
      : '¿Estás seguro de que quieres eliminar este libro de tu biblioteca?'

    if (!window.confirm(confirmMessage)) {
      return // Usuario canceló la operación
    }

    setIsLoading(true)
    try {
      let result

      if (showInCollection && collectionId) {
        // CASO 1: Quitar de la colección
        result = await booksService.removeBookFromCollection(collectionId, book.id)
      } else {
        // CASO 2: Eliminar de la biblioteca del usuario
        const userId = authService.getCurrentUserId()

        if (!userId) {
          alert('No se pudo obtener el ID del usuario')
          setIsLoading(false)
          return
        }

        result = await booksService.unlinkUserFromBook(book.id, userId)
      }

      if (result.success) {
        // Llamar al callback para que el componente padre actualice su lista
        onRemove(book.id)
      } else {
        alert('Error al eliminar el libro: ' + result.error)
      }
    } catch (error) {
      console.error('Remove book error:', error)
      alert('Error al eliminar el libro')
    } finally {
      setIsLoading(false)
    }
  }

  /**
   * Inicia una sesión de lectura para este libro
   *
   * Flujo:
   * 1. Prevenir comportamiento por defecto del evento
   * 2. Llamar a startReadingSession() en el servicio
   * 3. Si tiene éxito, navegar a la página de sesiones
   * 4. Pasar el ID del libro como estado para que se enfoque automáticamente
   *
   * @param {Event} e - Evento del clic en el botón
   */
  const handleStartReading = async (e) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      // Intentar iniciar la sesión en el backend
      const result = await booksService.startReadingSession(book.id)

      if (result.success) {
        // Navegar a la página de sesiones con el libro enfocado
        navigate('/app/sessions', {
          state: {
            focusBook: book.id,  // ID del libro a enfocar
            autoStart: true       // Indicar que se debe iniciar automáticamente
          }
        })
      } else {
        alert('Error al iniciar sesión: ' + result.error)
        setIsLoading(false)
      }
    } catch (error) {
      console.error('Start reading error:', error)
      alert('Error al iniciar la sesión de lectura')
      setIsLoading(false)
    }
  }


  // ============================================================
  // RENDERIZADO DEL COMPONENTE
  // ============================================================

  return (
    <div className="card h-100 border-0 shadow-sm book-card">
      <div className="card-body">
        {/* Portada del libro (placeholder con icono) */}
        <div className="text-center mb-3">
          <div className="book-cover-placeholder bg-light rounded d-flex align-items-center justify-content-center">
            <i className={`${getFormatIcon(book.format)} text-secondary fs-1`}></i>
          </div>
        </div>

        {/* Información del libro */}
        <div className="mb-3">
          {/* Título del libro */}
          <h5 className="card-title mb-2 text-truncate" title={book.title}>
            {book.title}
          </h5>

          {/* Autor del libro */}
          <p className="card-text text-muted mb-2 text-truncate" title={book.author}>
            por {book.author}
          </p>
          
          {/* Formato (físico o digital) */}
          <div className="mb-2">
            <small className="text-muted">
              <i className={`${getFormatIcon(book.format)} text-secondary me-1`}></i>
              {book.format === 'DIGITAL' ? 'Digital' : 'Físico'}
            </small>
          </div>

          {/* Progreso de lectura */}
          <small className="text-muted">
            {getProgressText()}
          </small>
        </div>

        {/* Botones de acción */}
        <div className="d-flex gap-2">
          {/*
            Botón "Leer" - Solo se muestra cuando NO está en una colección
            Al hacer clic, inicia una sesión de lectura
          */}
          {!showInCollection && (
            <button
              onClick={handleStartReading}
              className="btn btn-primary btn-sm flex-grow-1"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                  Iniciando...
                </>
              ) : (
                <>
                  <i className="bi-book-open me-1"></i>
                  Leer
                </>
              )}
            </button>
          )}

          {/*
            Link "Iniciar lectura" - Solo se muestra cuando SÍ está en una colección
            Redirige a la página de sesiones con el libro seleccionado
          */}
          {showInCollection && (
            <Link
              to="/app/sessions"
              className="btn btn-primary btn-sm flex-grow-1"
              state={{ focusBook: book.id }}
            >
              <i className="bi-play-circle me-1"></i>
              Iniciar lectura
            </Link>
          )}

          {/* Menú desplegable con opciones adicionales */}
          <div className="dropdown">
            <button 
              className="btn btn-outline-secondary btn-sm"
              type="button"
              data-bs-toggle="dropdown"
              aria-expanded="false"
              disabled={isLoading}
            >
              <i className="bi-three-dots-vertical"></i>
            </button>
            <ul className="dropdown-menu dropdown-menu-end">
              <li>
                <button 
                  className="dropdown-item text-danger"
                  onClick={handleRemove}
                  disabled={isLoading}
                >
                  <i className="bi-trash me-2"></i>
                  {showInCollection ? 'Quitar de colección' : 'Eliminar de biblioteca'}
                </button>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

export default BookCard
