import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { booksService } from '../../services/booksService'
import { authService } from '../../services/authService'

function BookCard({ book, onRemove, onUpdate, showInCollection = false, collectionId = null }) {
  const [isLoading, setIsLoading] = useState(false)
  const [showMenu, setShowMenu] = useState(false)
  const navigate = useNavigate()

  const getStatusBadge = (status) => {
    const badges = {
      not_started: { class: 'bg-secondary', text: 'No iniciado' },
      in_progress: { class: 'bg-warning', text: 'En curso' },
      completed: { class: 'bg-success', text: 'Terminado' }
    }
    return badges[status] || badges.not_started
  }

  const getFormatIcon = (format) => {
    return format === 'DIGITAL' ? 'bi-tablet' : 'bi-book'
  }

  const handleRemove = async () => {
    const confirmMessage = showInCollection
      ? '¿Quieres quitar este libro de la colección?'
      : '¿Estás seguro de que quieres eliminar este libro de tu biblioteca?'

    if (!window.confirm(confirmMessage)) {
      return
    }

    setIsLoading(true)
    try {
      let result

      if (showInCollection && collectionId) {
        // Quitar de la colección
        result = await booksService.removeBookFromCollection(collectionId, book.id)
      } else {
        // Eliminar de la biblioteca
        const userId = authService.getCurrentUserId()

        if (!userId) {
          alert('No se pudo obtener el ID del usuario')
          setIsLoading(false)
          return
        }

        result = await booksService.unlinkUserFromBook(book.id, userId)
      }

      if (result.success) {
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

  const handleStartReading = async (e) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      // Intentar iniciar la sesión
      const result = await booksService.startReadingSession(book.id)

      if (result.success) {
        // Navegar a sesiones con el libro enfocado
        navigate('/app/sessions', {
          state: {
            focusBook: book.id,
            autoStart: true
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

  const getProgressText = () => {
    if (book.currentPage && book.totalPages) {
      const percentage = Math.round((book.currentPage / book.totalPages) * 100)
      return `Página ${book.currentPage} de ${book.totalPages} (${percentage}%)`
    }
    return `${book.totalPages || 0} páginas`
  }

  return (
    <div className="card h-100 border-0 shadow-sm book-card">
      <div className="card-body">
        {/* Book cover placeholder */}
        <div className="text-center mb-3">
          <div className="book-cover-placeholder bg-light rounded d-flex align-items-center justify-content-center">
            <i className={`${getFormatIcon(book.format)} text-muted fs-1`}></i>
          </div>
        </div>

        {/* Book info */}
        <div className="mb-3">
          <h5 className="card-title mb-2 text-truncate" title={book.title}>
            {book.title}
          </h5>
          <p className="card-text text-muted mb-2 text-truncate" title={book.author}>
            por {book.author}
          </p>
          
          {/* Format */}
          <div className="mb-2">
            <small className="text-muted">
              <i className={`${getFormatIcon(book.format)} me-1`}></i>
              {book.format === 'DIGITAL' ? 'Digital' : 'Físico'}
            </small>
          </div>

          {/* Progress */}
          <small className="text-muted">
            {getProgressText()}
          </small>
        </div>

        {/* Actions */}
        <div className="d-flex gap-2">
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
