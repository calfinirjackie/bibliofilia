import React, { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { booksService } from '../../services/booksService'
import AddBooksToCollectionModal from '../../components/app/AddBooksToCollectionModal'
import BookCard from '../../components/app/BookCard'

/**
 * CollectionDetail - Página de detalle de una colección específica
 *
 * Esta página muestra todos los libros dentro de una colección.
 * El usuario puede:
 * - Ver todos los libros de la colección
 * - Agregar más libros desde su biblioteca
 * - Quitar libros de la colección
 * - Ver información de la colección (nombre, descripción)
 *
 * Recibe el ID de la colección desde la URL (/app/collections/:id)
 */
function CollectionDetail() {
  // ============================================================
  // HOOKS DE REACT ROUTER
  // ============================================================

  // useParams: Extrae el ID de la colección desde la URL
  // Ejemplo: si la URL es /app/collections/5, id será "5"
  const { id } = useParams()

  // useNavigate: Permite navegar programáticamente a otras rutas
  const navigate = useNavigate()

  // ============================================================
  // ESTADO DEL COMPONENTE
  // ============================================================

  // collection: Objeto con la información completa de la colección
  // Incluye: id, name, description, books (array de libros)
  const [collection, setCollection] = useState(null)

  // isLoading: Indica si estamos cargando los datos desde el backend
  const [isLoading, setIsLoading] = useState(true)

  // error: Mensaje de error si algo falla al cargar
  const [error, setError] = useState('')

  // showAddBooksModal: Controla si se muestra el modal para agregar libros
  const [showAddBooksModal, setShowAddBooksModal] = useState(false)

  // ============================================================
  // EFECTOS (useEffect)
  // ============================================================

  /**
   * Efecto que se ejecuta cuando cambia el ID en la URL
   * Carga la colección y sus libros desde el backend
   */
  useEffect(() => {
    loadCollection()
  }, [id]) // Se vuelve a ejecutar si cambia el ID

  // ============================================================
  // FUNCIONES PARA CARGAR DATOS
  // ============================================================

  /**
   * Carga la colección y sus libros desde el backend
   *
   * IMPORTANTE: Este método hace DOS llamadas a la API:
   * 1. getUserCollections() - Para obtener metadata de la colección (nombre, descripción)
   * 2. getCollectionBooks() - Para obtener los libros dentro de la colección
   *
   * Esto es necesario porque el backend no tiene un endpoint único que devuelva
   * toda la información de una colección con sus libros.
   *
   * Flujo:
   * 1. Activar estado de carga
   * 2. Obtener todas las colecciones del usuario
   * 3. Buscar la colección específica por ID
   * 4. Si no se encuentra, mostrar error
   * 5. Obtener los libros de esa colección
   * 6. Combinar metadata + libros en un solo objeto
   * 7. Guardar en el estado y desactivar loading
   */
  const loadCollection = async () => {
    setIsLoading(true)
    setError('')

    try {
      // PASO 1: Obtener todas las colecciones para buscar los metadatos
      // (nombre, descripción, fecha de creación)
      const collectionsResult = await booksService.getUserCollections()

      if (!collectionsResult.success) {
        setError(collectionsResult.error)
        setIsLoading(false)
        return
      }

      // PASO 2: Buscar la colección específica en el array de colecciones
      // parseInt() convierte el id de la URL (string) a número
      const collectionMetadata = collectionsResult.data.find(c => c.id === parseInt(id))

      if (!collectionMetadata) {
        setError('Colección no encontrada')
        setIsLoading(false)
        return
      }

      // PASO 3: Obtener los libros de la colección
      const booksResult = await booksService.getCollectionBooks(id)

      if (booksResult.success) {
        // Combinar la metadata con los libros
        setCollection({
          ...collectionMetadata,  // Nombre, descripción, etc.
          books: booksResult.data  // Array de libros
        })
      } else {
        // Si no hay libros (error 404), aún mostramos la colección vacía
        setCollection({
          ...collectionMetadata,
          books: []
        })
      }
    } catch (error) {
      // Si hay un error de conexión o código, lo capturamos aquí
      console.error('Load collection error:', error)
      setError('Error al cargar la colección')
    } finally {
      // Siempre desactivamos el loading al terminar
      setIsLoading(false)
    }
  }

  // ============================================================
  // MANEJADORES DE EVENTOS (HANDLERS)
  // ============================================================

  /**
   * Se ejecuta cuando se quita un libro de la colección
   *
   * Este método NO elimina el libro de la biblioteca del usuario,
   * solo lo quita de esta colección específica.
   *
   * @param {number} userBookId - ID del libro a quitar
   *
   * Flujo:
   * 1. Recibir el ID del libro que se quitó (desde BookCard)
   * 2. Actualizar el estado local para quitar ese libro del array
   * 3. La UI se actualiza automáticamente (React)
   */
  const handleRemoveBook = (userBookId) => {
    // Actualizamos el estado quitando el libro del array
    // filter() crea un nuevo array sin el libro eliminado
    setCollection(prev => ({
      ...prev,  // Mantenemos el resto de propiedades (nombre, descripción, etc.)
      books: prev.books.filter(book => book.id !== userBookId)
    }))
  }

  /**
   * Se ejecuta cuando se agregan libros a la colección exitosamente
   *
   * @param {Array} addedBooks - Array de libros que se agregaron
   *
   * Flujo:
   * 1. Recibir los libros que se agregaron (desde el modal)
   * 2. Actualizar el estado local agregando esos libros al array
   * 3. Cerrar el modal
   * 4. La UI se actualiza automáticamente mostrando los nuevos libros
   */
  const handleBooksAdded = (addedBooks) => {
    // Agregamos los nuevos libros al final del array actual
    setCollection(prev => ({
      ...prev,  // Mantenemos el resto de propiedades
      books: [...prev.books, ...addedBooks]  // Concatenamos los libros nuevos
    }))

    // Cerramos el modal
    setShowAddBooksModal(false)
  }

  // ============================================================
  // RENDERIZADO CONDICIONAL - ESTADO DE CARGA
  // ============================================================

  /**
   * Mientras cargamos la colección, mostramos un spinner
   */
  if (isLoading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Cargando...</span>
        </div>
      </div>
    )
  }

  // ============================================================
  // RENDERIZADO CONDICIONAL - ERROR
  // ============================================================

  /**
   * Si hubo un error al cargar, mostramos el mensaje y un botón para volver
   */
  if (error) {
    return (
      <div className="container-fluid py-4">
        <div className="alert alert-danger" role="alert">
          <i className="bi-exclamation-triangle me-2"></i>
          {error}
        </div>
        <Link to="/app/collections" className="btn btn-outline-primary">
          <i className="bi-arrow-left me-2"></i>
          Volver a colecciones
        </Link>
      </div>
    )
  }

  // ============================================================
  // RENDERIZADO CONDICIONAL - COLECCIÓN NO ENCONTRADA
  // ============================================================

  /**
   * Si la colección es null (no existe), mostramos un mensaje
   */
  if (!collection) {
    return (
      <div className="container-fluid py-4">
        <div className="alert alert-warning" role="alert">
          Colección no encontrada
        </div>
        <Link to="/app/collections" className="btn btn-outline-primary">
          <i className="bi-arrow-left me-2"></i>
          Volver a colecciones
        </Link>
      </div>
    )
  }

  // ============================================================
  // RENDERIZADO PRINCIPAL
  // ============================================================

  return (
    <div className="collection-detail py-4">
      <div className="container-fluid">

        {/* ========== ENCABEZADO DE LA PÁGINA ========== */}
        <div className="row mb-4">
          <div className="col-12">

            {/* Breadcrumb: Navegación de migas de pan */}
            {/* Permite al usuario saber dónde está y volver atrás fácilmente */}
            <nav aria-label="breadcrumb">
              <ol className="breadcrumb">
                <li className="breadcrumb-item">
                  <Link to="/app/collections">Colecciones</Link>
                </li>
                <li className="breadcrumb-item active" aria-current="page">
                  {collection.name}
                </li>
              </ol>
            </nav>
            
            {/* Información de la colección y botón para agregar libros */}
            <div className="d-flex justify-content-between align-items-start">
              <div>
                {/* Nombre de la colección */}
                <h1 className="h2 mb-2">{collection.name}</h1>

                {/* Descripción (si existe) */}
                {collection.description && (
                  <p className="text-muted mb-2">{collection.description}</p>
                )}

                {/* Contador de libros */}
                {/* Usamos operador || para manejar null/undefined */}
                <p className="text-muted mb-0">
                  {(collection.books?.length || 0)} {(collection.books?.length || 0) === 1 ? 'libro' : 'libros'}
                </p>
              </div>

              {/* Botón para agregar libros a la colección */}
              {/* Al hacer clic, abre el modal AddBooksToCollectionModal */}
              <button
                className="btn btn-primary"
                onClick={() => setShowAddBooksModal(true)}
              >
                <i className="bi-plus-lg me-2"></i>
                Agregar libros
              </button>
            </div>
          </div>
        </div>

        {/* ========== GRID DE LIBROS EN LA COLECCIÓN ========== */}
        {/* Mostramos los libros si hay al menos uno */}
        {collection.books && collection.books.length > 0 ? (
          <div className="row">
            {/* Iteramos sobre cada libro y creamos una tarjeta BookCard */}
            {collection.books.map((book) => (
              <div key={book.id} className="col-lg-4 col-md-6 mb-4">
                {/* BookCard con propiedades especiales para colecciones */}
                <BookCard
                  book={book}
                  onRemove={handleRemoveBook}
                  showInCollection={true}  // Activa el modo "colección"
                  collectionId={id}        // Pasa el ID de la colección
                />
              </div>
            ))}
          </div>
        ) : (
          /* ========== ESTADO VACÍO ========== */
          /* Si la colección no tiene libros, mostramos un mensaje motivacional */
          <div className="text-center py-5">
            <div className="text-muted mb-4">
              <i className="bi-collection display-1 opacity-25"></i>
            </div>
            <h3 className="h4 mb-3">Esta colección está vacía</h3>
            <p className="text-muted mb-4">
              Agrega libros de tu biblioteca para organizar esta colección
            </p>
            <button 
              className="btn btn-primary"
              onClick={() => setShowAddBooksModal(true)}
            >
              <i className="bi-plus-lg me-2"></i>
              Agregar primeros libros
            </button>
          </div>
        )}

        {/* ========== MODAL PARA AGREGAR LIBROS ========== */}
        {/* Este modal muestra los libros disponibles de la biblioteca del usuario */}
        {/* Permite seleccionar múltiples libros y agregarlos a la colección */}
        <AddBooksToCollectionModal
          show={showAddBooksModal}
          onHide={() => setShowAddBooksModal(false)}
          collection={collection}
          onBooksAdded={handleBooksAdded}
        />
      </div>
    </div>
  )
}

export default CollectionDetail
