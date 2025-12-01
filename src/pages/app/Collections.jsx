import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { booksService } from '../../services/booksService'
import CreateCollectionModal from '../../components/app/CreateCollectionModal'
import EditCollectionModal from '../../components/app/EditCollectionModal'

/**
 * Collections - Página principal de colecciones del usuario
 *
 * Esta página muestra todas las colecciones que ha creado el usuario.
 * Una colección es un grupo de libros organizados por algún criterio
 * (género, reto de lectura, favoritos, etc.)
 *
 * Funciones principales:
 * - Mostrar todas las colecciones del usuario en formato de tarjetas
 * - Permitir crear nuevas colecciones mediante un modal
 * - Permitir eliminar colecciones existentes
 * - Navegar a los detalles de cada colección
 */
function Collections() {
  // ============================================================
  // ESTADO DEL COMPONENTE
  // ============================================================

  // collections: Array con todas las colecciones del usuario
  const [collections, setCollections] = useState([])

  // isLoading: Indica si estamos cargando las colecciones desde el backend
  const [isLoading, setIsLoading] = useState(true)

  // error: Mensaje de error si algo falla al cargar las colecciones
  const [error, setError] = useState('')

  // showCreateModal: Controla si se muestra el modal para crear una colección nueva
  const [showCreateModal, setShowCreateModal] = useState(false)

  // showEditModal: Controla si se muestra el modal para editar una colección
  const [showEditModal, setShowEditModal] = useState(false)

  // collectionToEdit: Almacena la colección que se está editando
  const [collectionToEdit, setCollectionToEdit] = useState(null)

  // ============================================================
  // EFECTOS (useEffect)
  // ============================================================

  /**
   * Efecto que se ejecuta al montar el componente
   * Carga todas las colecciones del usuario desde el backend
   */
  useEffect(() => {
    loadCollections()
  }, [])

  // ============================================================
  // FUNCIONES PARA CARGAR Y GESTIONAR DATOS
  // ============================================================

  /**
   * Carga las colecciones del usuario desde el backend
   *
   * Flujo:
   * 1. Activar el estado de carga (mostrar spinner)
   * 2. Limpiar errores anteriores
   * 3. Llamar al servicio getUserCollections()
   * 4. Si tiene éxito, guardar las colecciones en el estado
   * 5. Si falla, guardar el mensaje de error
   * 6. Desactivar el estado de carga
   */
  const loadCollections = async () => {
    setIsLoading(true)
    setError('')

    try {
      // Llamamos al servicio para obtener las colecciones del usuario actual
      const result = await booksService.getUserCollections()
      
      if (result.success) {
        // Si la petición fue exitosa, guardamos las colecciones en el estado
        console.log('Collections loaded:', result.data)
        result.data.forEach(col => {
          console.log(`Collection ${col.name}:`, {
            booksArray: col.books,
            booksLength: col.books?.length,
            bookCount: col.bookCount
          })
        })
        setCollections(result.data)
      } else {
        // Si hubo un error, mostramos el mensaje
        setError(result.error)
      }
    } catch (error) {
      // Si hay un error de conexión o código, lo capturamos aquí
      console.error('Load collections error:', error)
      setError('Error al cargar las colecciones')
    } finally {
      // Siempre desactivamos el loading al terminar
      setIsLoading(false)
    }
  }

  // ============================================================
  // MANEJADORES DE EVENTOS (HANDLERS)
  // ============================================================

  /**
   * Se ejecuta cuando se crea exitosamente una nueva colección
   *
   * @param {Object} newCollection - La colección recién creada (con su ID asignado)
   *
   * Flujo:
   * 1. Recibir la colección creada desde el modal
   * 2. Agregar la nueva colección al principio del array (usando spread operator)
   * 3. Cerrar el modal de creación
   */
  const handleCollectionCreated = (newCollection) => {
    // Agregamos la nueva colección al principio de la lista
    // prev es el array actual, [...prev] lo copia y agregamos newCollection al inicio
    setCollections(prev => [newCollection, ...prev])

    // Cerramos el modal
    setShowCreateModal(false)
  }

  /**
   * Elimina una colección del usuario
   *
   * IMPORTANTE: Solo elimina la colección, NO los libros que contenía.
   * Los libros siguen existiendo en la biblioteca del usuario.
   *
   * @param {number} collectionId - ID de la colección a eliminar
   *
   * Flujo:
   * 1. Mostrar un mensaje de confirmación al usuario
   * 2. Si el usuario cancela, no hacer nada
   * 3. Llamar al servicio deleteCollection()
   * 4. Si tiene éxito, quitar la colección del estado local
   * 5. Si falla, mostrar un mensaje de error
   */
  const handleDeleteCollection = async (collectionId) => {
    // Pedimos confirmación al usuario antes de eliminar
    if (!window.confirm('¿Estás seguro de que quieres eliminar esta colección? Los libros no se eliminarán de tu biblioteca.')) {
      return // Si cancela, salimos de la función
    }

    try {
      // Llamamos al servicio para eliminar la colección en el backend
      const result = await booksService.deleteCollection(collectionId)
      
      if (result.success) {
        // Si se eliminó correctamente, quitamos la colección del estado
        // filter() crea un nuevo array sin la colección eliminada
        setCollections(prev => prev.filter(c => c.id !== collectionId))
      } else {
        // Si hubo un error, mostramos un mensaje al usuario
        alert('Error al eliminar la colección: ' + result.error)
      }
    } catch (error) {
      // Si hay un error de conexión o código, lo capturamos aquí
      console.error('Delete collection error:', error)
      alert('Error al eliminar la colección')
    }
  }

  /**
   * Abre el modal de edición para una colección específica
   *
   * @param {Object} collection - La colección a editar
   */
  const handleOpenEditModal = (collection) => {
    setCollectionToEdit(collection)
    setShowEditModal(true)
  }

  /**
   * Se ejecuta cuando se actualiza exitosamente una colección
   *
   * @param {Object} updatedCollection - La colección actualizada
   */
  const handleCollectionUpdated = (updatedCollection) => {
    // Actualizamos la colección en el estado local
    setCollections(prev =>
      prev.map(c => c.id === updatedCollection.id ? updatedCollection : c)
    )
    setShowEditModal(false)
    setCollectionToEdit(null)
  }

  // ============================================================
  // RENDERIZADO CONDICIONAL - ESTADO DE CARGA
  // ============================================================

  /**
   * Mientras cargamos las colecciones, mostramos un spinner
   * Esto le da feedback visual al usuario de que algo está pasando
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
  // RENDERIZADO PRINCIPAL
  // ============================================================

  return (
    <div className="collections py-4">
      <div className="container-fluid">

        {/* ========== ENCABEZADO DE LA PÁGINA ========== */}
        <div className="row mb-4">
          <div className="col-12">
            <div className="d-flex justify-content-between align-items-center">
              {/* Título y descripción */}
              <div>
                <h1 className="h2 mb-1">Tus colecciones</h1>
                <p className="text-muted mb-0">
                  Organiza tus libros por tema, reto o cualquier criterio
                </p>
              </div>

              {/* Botón para crear una nueva colección */}
              {/* Al hacer clic, abre el modal CreateCollectionModal */}
              <button
                className="btn btn-primary"
                onClick={() => setShowCreateModal(true)}
              >
                <i className="bi-plus-lg me-2"></i>
                Crear colección
              </button>
            </div>
          </div>
        </div>

        {/* ========== MENSAJE DE ERROR (si existe) ========== */}
        {error && (
          <div className="alert alert-danger" role="alert">
            <i className="bi-exclamation-triangle me-2"></i>
            {error}
          </div>
        )}

        {/* ========== GRID DE COLECCIONES ========== */}
        {/* Mostramos las colecciones si hay al menos una */}
        {collections.length > 0 ? (
          <div className="row">
            {/* Iteramos sobre cada colección y creamos una tarjeta */}
            {collections.map((collection) => (
              <div key={collection.id} className="col-lg-4 col-md-6 mb-4">
                <div className="card h-100 border-0 shadow-sm collection-card">
                  <div className="card-body">

                    {/* Header de la tarjeta: nombre, descripción y menú de opciones */}
                    <div className="d-flex justify-content-between align-items-start mb-3">
                      <div className="flex-grow-1">
                        {/* Nombre de la colección */}
                        <h5 className="card-title mb-2">{collection.name}</h5>

                        {/* Descripción (si existe) */}
                        {collection.description && (
                          <p className="card-text text-muted mb-2">
                            {collection.description}
                          </p>
                        )}
                      </div>
                      
                      {/* Menú desplegable con opciones */}
                      <div className="dropdown">
                        <button 
                          className="btn btn-sm btn-outline-secondary"
                          type="button"
                          data-bs-toggle="dropdown"
                          aria-expanded="false"
                        >
                          <i className="bi-three-dots-vertical"></i>
                        </button>
                        <ul className="dropdown-menu dropdown-menu-end">
                          <li>
                            <button
                              className="dropdown-item"
                              onClick={() => handleOpenEditModal(collection)}
                            >
                              <i className="bi-pencil me-2"></i>
                              Editar nombre
                            </button>
                          </li>
                          <li><hr className="dropdown-divider" /></li>
                          <li>
                            <button 
                              className="dropdown-item text-danger"
                              onClick={() => handleDeleteCollection(collection.id)}
                            >
                              <i className="bi-trash me-2"></i>
                              Eliminar
                            </button>
                          </li>
                        </ul>
                      </div>
                    </div>

                    {/* Vista previa de libros en la colección */}
                    {/* Mostramos los primeros 3 libros como badges */}
                    {collection.books && collection.books.length > 0 && (
                      <div className="mb-3">
                        <div className="d-flex flex-wrap gap-1">
                          {/* Mostramos hasta 3 libros */}
                          {collection.books.slice(0, 3).map((book) => (
                            <span key={book.id} className="badge bg-light text-dark border">
                              {book.title}
                            </span>
                          ))}
                          {/* Si hay más de 3, mostramos un contador */}
                          {collection.books.length > 3 && (
                            <span className="badge bg-secondary">
                              +{collection.books.length - 3} más
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Botón para ver los detalles de la colección */}
                    <div className="d-flex gap-2">
                      <Link 
                        to={`/app/collections/${collection.id}`}
                        className="btn btn-primary btn-sm flex-grow-1"
                      >
                        <i className="bi-eye me-1"></i>
                        Ver colección
                      </Link>
                    </div>

                    {/* Fecha de creación de la colección */}
                    {collection.createdAt && (
                      <div className="text-center mt-3">
                        <small className="text-muted">
                          Creada el {new Date(collection.createdAt).toLocaleDateString('es-ES')}
                        </small>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* ========== ESTADO VACÍO ========== */
          /* Si no hay colecciones, mostramos un mensaje motivacional */
          <div className="text-center py-5">
            <div className="text-muted mb-4">
              <i className="bi-collection display-1 opacity-25"></i>
            </div>
            <h3 className="h4 mb-3">Aún no tienes colecciones</h3>
            <p className="text-muted mb-4">
              Las colecciones te ayudan a organizar tus libros por tema, género, reto de lectura o cualquier criterio que prefieras.
            </p>
            <button 
              className="btn btn-primary"
              onClick={() => setShowCreateModal(true)}
            >
              <i className="bi-plus-lg me-2"></i>
              Crear primera colección
            </button>
          </div>
        )}

        {/* ========== MODAL PARA CREAR COLECCIÓN ========== */}
        {/* Este modal se muestra cuando showCreateModal es true */}
        {/* Cuando se crea una colección, se ejecuta handleCollectionCreated */}
        <CreateCollectionModal
          show={showCreateModal}
          onHide={() => setShowCreateModal(false)}
          onCollectionCreated={handleCollectionCreated}
        />

        {/* ========== MODAL PARA EDITAR COLECCIÓN ========== */}
        {/* Este modal se muestra cuando showEditModal es true */}
        {/* Permite modificar el nombre de la colección */}
        <EditCollectionModal
          show={showEditModal}
          onHide={() => {
            setShowEditModal(false)
            setCollectionToEdit(null)
          }}
          collection={collectionToEdit}
          onCollectionUpdated={handleCollectionUpdated}
        />
      </div>
    </div>
  )
}

export default Collections
