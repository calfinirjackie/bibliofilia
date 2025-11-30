import React, { useState, useEffect } from 'react'
import { booksService } from '../../services/booksService'

/**
 * AddBooksToCollectionModal - Modal para agregar libros a una colección
 *
 * Este componente permite al usuario seleccionar libros de su biblioteca
 * y agregarlos a una colección específica.
 *
 * Características:
 * - Muestra solo los libros que NO están en la colección
 * - Permite seleccionar múltiples libros con checkboxes
 * - Agrega todos los libros seleccionados de una vez
 *
 * Props:
 * @param {boolean} show - Si el modal debe mostrarse o no
 * @param {Function} onHide - Callback para cerrar el modal
 * @param {Object} collection - La colección a la que se agregarán libros
 * @param {Function} onBooksAdded - Callback que se ejecuta cuando se agregan libros exitosamente
 */
function AddBooksToCollectionModal({ show, onHide, collection, onBooksAdded }) {
  // ============================================================
  // ESTADO DEL COMPONENTE
  // ============================================================

  // availableBooks: Array de libros que el usuario puede agregar a la colección
  // (libros de su biblioteca que NO están en la colección)
  const [availableBooks, setAvailableBooks] = useState([])

  // selectedBooks: Array con los IDs de los libros seleccionados
  const [selectedBooks, setSelectedBooks] = useState([])

  // isLoading: Indica si estamos cargando los libros disponibles
  const [isLoading, setIsLoading] = useState(false)

  // isAdding: Indica si estamos agregando los libros seleccionados
  const [isAdding, setIsAdding] = useState(false)

  // error: Mensaje de error si algo falla
  const [error, setError] = useState('')

  // ============================================================
  // EFECTOS (useEffect)
  // ============================================================

  /**
   * Efecto que carga los libros disponibles cuando se abre el modal
   * Se ejecuta cada vez que cambia show o collection
   */
  useEffect(() => {
    if (show) {
      loadAvailableBooks()
    }
  }, [show, collection])

  // ============================================================
  // FUNCIONES PARA CARGAR DATOS
  // ============================================================

  /**
   * Carga los libros disponibles para agregar a la colección
   *
   * Flujo:
   * 1. Obtener el ID del usuario desde localStorage
   * 2. Cargar TODOS los libros del usuario
   * 3. Filtrar los libros que YA están en la colección
   * 4. Mostrar solo los libros que NO están en la colección
   */
  const loadAvailableBooks = async () => {
    setIsLoading(true)
    setError('')

    try {
      // PASO 1: Obtener el usuario actual desde localStorage
      const userJson = localStorage.getItem('bibliofilia_user')
      if (!userJson) {
        setError('Usuario no encontrado')
        setIsLoading(false)
        return
      }

      const user = JSON.parse(userJson)

      // PASO 2: Obtener TODOS los libros de la biblioteca del usuario
      const result = await booksService.getUserBooksByUserId(user.id)

      if (result.success) {
        // PASO 3: Filtrar los libros que ya están en la colección
        // Creamos un array con los IDs de los libros que ya están en la colección
        const collectionBookIds = collection.books.map(book => book.id) || []

        // Filtramos para quedarnos solo con los libros que NO están en la colección
        const available = result.data.filter(book => !collectionBookIds.includes(book.id))

        setAvailableBooks(available)
      } else {
        setError(result.error)
      }
    } catch (error) {
      // Si hay un error de conexión o código, lo capturamos aquí
      console.error('Load available books error:', error)
      setError('Error al cargar los libros')
    } finally {
      // Siempre desactivamos el loading al terminar
      setIsLoading(false)
    }
  }

  // ============================================================
  // MANEJADORES DE EVENTOS (HANDLERS)
  // ============================================================

  /**
   * Maneja la selección/deselección de un libro
   *
   * @param {number} bookId - ID del libro a marcar/desmarcar
   *
   * Flujo:
   * 1. Si el libro ya está seleccionado, lo quitamos del array
   * 2. Si no está seleccionado, lo agregamos al array
   */
  const handleBookToggle = (bookId) => {
    setSelectedBooks(prev => 
      // Si el libro ya está en el array, lo quitamos
      prev.includes(bookId)
        ? prev.filter(id => id !== bookId)
        // Si no está, lo agregamos
        : [...prev, bookId]
    )
  }

  /**
   * Agrega los libros seleccionados a la colección
   *
   * Flujo:
   * 1. Validar que haya al menos un libro seleccionado
   * 2. Crear una petición por cada libro seleccionado
   * 3. Ejecutar todas las peticiones en paralelo con Promise.all()
   * 4. Contar cuántas tuvieron éxito y cuántas fallaron
   * 5. Si alguna tuvo éxito, actualizar la UI
   * 6. Si alguna falló, mostrar un mensaje de error
   */
  const handleAddBooks = async () => {
    // Validación: debe haber al menos un libro seleccionado
    if (selectedBooks.length === 0) return

    setIsAdding(true)
    try {
      // Creamos un array de promesas (una por cada libro a agregar)
      const addPromises = selectedBooks.map(bookId =>
        booksService.addBookToCollection(collection.id, bookId)
      )

      // Ejecutamos todas las promesas en paralelo y esperamos a que terminen
      const results = await Promise.all(addPromises)

      // Filtramos las operaciones exitosas
      const successful = results.filter(result => result.success)
      
      if (successful.length > 0) {
        // Obtenemos los objetos completos de los libros agregados
        const addedBooks = availableBooks.filter(book => selectedBooks.includes(book.id))

        // Llamamos al callback con los libros agregados
        onBooksAdded(addedBooks)

        // Limpiamos la selección
        setSelectedBooks([])
      }

      // Verificamos si hubo errores
      const failed = results.filter(result => !result.success)
      if (failed.length > 0) {
        setError(`Error al agregar ${failed.length} libro(s)`)
      }
    } catch (error) {
      // Si hay un error de conexión o código, lo capturamos aquí
      console.error('Add books to collection error:', error)
      setError('Error al agregar los libros')
    } finally {
      // Siempre desactivamos el loading al terminar
      setIsAdding(false)
    }
  }

  // ============================================================
  // FUNCIONES AUXILIARES (HELPERS)
  // ============================================================

  /**
   * Obtiene el estilo y texto del badge según el estado de lectura
   *
   * @param {string} status - Estado del libro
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
   * @param {string} format - Formato del libro ('digital' o 'physical')
   * @returns {string} Clase CSS del icono
   */
  const getFormatIcon = (format) => {
    return format === 'digital' ? 'bi-tablet' : 'bi-book'
  }

  // ============================================================
  // RENDERIZADO CONDICIONAL
  // ============================================================

  // Si show es false, no renderizamos nada
  // Si show es false, no renderizamos nada
  if (!show) return null

  // ============================================================
  // RENDERIZADO DEL MODAL
  // ============================================================

  return (
    // Modal con fondo oscuro semitransparente
    <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div className="modal-dialog modal-lg">
        <div className="modal-content">

          {/* ========== ENCABEZADO DEL MODAL ========== */}
          <div className="modal-header">
            <h5 className="modal-title">
              Agregar libros a "{collection.name}"
            </h5>
            {/* Botón X para cerrar el modal */}
            <button
              type="button" 
              className="btn-close" 
              onClick={onHide}
              aria-label="Cerrar"
            ></button>
          </div>
          
          {/* ========== CUERPO DEL MODAL ========== */}
          <div className="modal-body">

            {/* Mensaje de error (si existe) */}
            {error && (
              <div className="alert alert-danger" role="alert">
                {error}
              </div>
            )}

            {/* ========== ESTADO: CARGANDO ========== */}
            {isLoading ? (
              <div className="text-center py-4">
                <div className="spinner-border text-primary" role="status">
                  <span className="visually-hidden">Cargando libros...</span>
                </div>
              </div>
            ) : availableBooks.length > 0 ? (
              /* ========== HAY LIBROS DISPONIBLES ========== */
              <div>
                <p className="text-muted mb-3">
                  Selecciona los libros que quieres agregar a esta colección:
                </p>
                
                {/* Grid de libros disponibles */}
                <div className="row">
                  {/* Iteramos sobre cada libro disponible */}
                  {availableBooks.map((book) => (
                    <div key={book.id} className="col-md-6 mb-3">
                      {/* Tarjeta que cambia de estilo si está seleccionada */}
                      <div className={`card h-100 ${selectedBooks.includes(book.id) ? 'border-primary' : ''}`}>
                        <div className="card-body">

                          {/* Checkbox para seleccionar el libro */}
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
                          
                          {/* Autor del libro */}
                          <p className="text-muted mb-2">por {book.author}</p>
                          
                          {/* Información adicional: estado y formato */}
                          <div className="d-flex justify-content-between align-items-center">
                            {/* Badge con el estado de lectura */}
                            <span className={`badge ${getStatusBadge(book.readingStatus).class}`}>
                              {getStatusBadge(book.readingStatus).text}
                            </span>
                            {/* Icono y texto del formato */}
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
              /* ========== NO HAY LIBROS DISPONIBLES ========== */
              /* Todos los libros del usuario ya están en la colección */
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

          {/* ========== FOOTER CON BOTONES ========== */}
          {/* Solo mostramos el footer si hay libros disponibles */}
          {availableBooks.length > 0 && (
            <div className="modal-footer">
              {/* Botón Cancelar */}
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={onHide}
                disabled={isAdding}  // Se deshabilita mientras se agregan libros
              >
                Cancelar
              </button>

              {/* Botón Agregar libros */}
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleAddBooks}
                disabled={selectedBooks.length === 0 || isAdding}  // Se deshabilita si no hay selección o si está procesando
              >
                {/* Mostramos diferente contenido según el estado */}
                {isAdding ? (
                  <div>
                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                    Agregando...
                  </div>
                ) : (
                  <div>
                    <i className="bi-plus-circle me-2"></i>
                    {/* El texto cambia según cuántos libros se seleccionaron */}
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
