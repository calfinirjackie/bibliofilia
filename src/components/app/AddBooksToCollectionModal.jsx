import React, { useState, useEffect } from 'react'
import { booksService } from '../../services/booksService'

function AddBooksToCollectionModal({ show, onHide, collection, onBooksAdded }) {
  const [availableBooks, setAvailableBooks] = useState([])
  const [selectedBooks, setSelectedBooks] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [isAdding, setIsAdding] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (show) {
      loadAvailableBooks()
    }
  }, [show, collection])

  const loadAvailableBooks = async () => {
    setIsLoading(true)
    setError('')

    try {
      // Obtener el usuario del localStorage
      const userJson = localStorage.getItem('bibliofilia_user')
      if (!userJson) {
        setError('Usuario no encontrado')
        setIsLoading(false)
        return
      }

      const user = JSON.parse(userJson)
      const result = await booksService.getUserBooksByUserId(user.id)

      if (result.success) {
        // Filter out books already in the collection
        const collectionBookIds = collection.books.map(book => book.id) || []
        const available = result.data.filter(book => !collectionBookIds.includes(book.id))
        setAvailableBooks(available)
      } else {
        setError(result.error)
      }
    } catch (error) {
      console.error('Load available books error:', error)
      setError('Error al cargar los libros')
    } finally {
      setIsLoading(false)
    }
  }

  const handleBookToggle = (bookId) => {
    setSelectedBooks(prev => 
      prev.includes(bookId)
        ? prev.filter(id => id !== bookId)
        : [...prev, bookId]
    )
  }

  const handleAddBooks = async () => {
    if (selectedBooks.length === 0) return

    setIsAdding(true)
    try {
      const addPromises = selectedBooks.map(bookId => 
        booksService.addBookToCollection(collection.id, bookId)
      )

      const results = await Promise.all(addPromises)
      const successful = results.filter(result => result.success)
      
      if (successful.length > 0) {
        const addedBooks = availableBooks.filter(book => selectedBooks.includes(book.id))
        onBooksAdded(addedBooks)
        setSelectedBooks([])
      }

      const failed = results.filter(result => !result.success)
      if (failed.length > 0) {
        setError(`Error al agregar ${failed.length} libro(s)`)
      }
    } catch (error) {
      console.error('Add books to collection error:', error)
      setError('Error al agregar los libros')
    } finally {
      setIsAdding(false)
    }
  }

  const getStatusBadge = (status) => {
    const badges = {
      not_started: { class: 'bg-secondary', text: 'No iniciado' },
      in_progress: { class: 'bg-warning', text: 'En curso' },
      completed: { class: 'bg-success', text: 'Terminado' }
    }
    return badges[status] || badges.not_started
  }

  const getFormatIcon = (format) => {
    return format === 'digital' ? 'bi-tablet' : 'bi-book'
  }

  if (!show) return null

  return (
    <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div className="modal-dialog modal-lg">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">
              Agregar libros a "{collection.name}"
            </h5>
            <button 
              type="button" 
              className="btn-close" 
              onClick={onHide}
              aria-label="Cerrar"
            ></button>
          </div>
          
          <div className="modal-body">
            {error && (
              <div className="alert alert-danger" role="alert">
                {error}
              </div>
            )}

            {isLoading ? (
              <div className="text-center py-4">
                <div className="spinner-border text-primary" role="status">
                  <span className="visually-hidden">Cargando libros...</span>
                </div>
              </div>
            ) : availableBooks.length > 0 ? (
              <div>
                <p className="text-muted mb-3">
                  Selecciona los libros que quieres agregar a esta colección:
                </p>
                
                <div className="row">
                  {availableBooks.map((book) => (
                    <div key={book.id} className="col-md-6 mb-3">
                      <div className={`card h-100 ${selectedBooks.includes(book.id) ? 'border-primary' : ''}`}>
                        <div className="card-body">
                          <div className="form-check mb-2">
                            <input
                              className="form-check-input"
                              type="checkbox"
                              id={`book-${book.id}`}
                              checked={selectedBooks.includes(book.id)}
                              onChange={() => handleBookToggle(book.id)}
                            />
                            <label className="form-check-label" htmlFor={`book-${book.id}`}>
                              <strong>{book.title}</strong>
                            </label>
                          </div>
                          
                          <p className="text-muted mb-2">por {book.author}</p>
                          
                          <div className="d-flex justify-content-between align-items-center">
                            <span className={`badge ${getStatusBadge(book.readingStatus).class}`}>
                              {getStatusBadge(book.readingStatus).text}
                            </span>
                            <small className="text-muted">
                              <i className={`${getFormatIcon(book.format)} me-1`}></i>
                              {book.format === 'digital' ? 'Digital' : 'Físico'}
                            </small>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center py-4">
                <div className="text-muted mb-3">
                  <i className="bi-book display-4 opacity-25"></i>
                </div>
                <p className="text-muted">
                  No tienes libros disponibles para agregar a esta colección.
                  Todos tus libros ya están incluidos.
                </p>
              </div>
            )}
          </div>

          {availableBooks.length > 0 && (
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={onHide}
                disabled={isAdding}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleAddBooks}
                disabled={selectedBooks.length === 0 || isAdding}
              >
                {isAdding ? (
                  <div>
                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                    Agregando...
                  </div>
                ) : (
                  <div>
                    <i className="bi-plus-circle me-2"></i>
                    Agregar {selectedBooks.length} libro{selectedBooks.length !== 1 ? 's' : ''}
                  </div>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default AddBooksToCollectionModal
