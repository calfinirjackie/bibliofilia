import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { booksService } from '../../services/booksService'
import CreateCollectionModal from '../../components/app/CreateCollectionModal'

function Collections() {
  const [collections, setCollections] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [showCreateModal, setShowCreateModal] = useState(false)

  useEffect(() => {
    loadCollections()
  }, [])

  const loadCollections = async () => {
    setIsLoading(true)
    setError('')

    try {
      const result = await booksService.getUserCollections()
      
      if (result.success) {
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
        setError(result.error)
      }
    } catch (error) {
      console.error('Load collections error:', error)
      setError('Error al cargar las colecciones')
    } finally {
      setIsLoading(false)
    }
  }

  const handleCollectionCreated = (newCollection) => {
    setCollections(prev => [newCollection, ...prev])
    setShowCreateModal(false)
  }

  const handleDeleteCollection = async (collectionId) => {
    if (!window.confirm('¿Estás seguro de que quieres eliminar esta colección? Los libros no se eliminarán de tu biblioteca.')) {
      return
    }

    try {
      const result = await booksService.deleteCollection(collectionId)
      
      if (result.success) {
        setCollections(prev => prev.filter(c => c.id !== collectionId))
      } else {
        alert('Error al eliminar la colección: ' + result.error)
      }
    } catch (error) {
      console.error('Delete collection error:', error)
      alert('Error al eliminar la colección')
    }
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
    <div className="collections py-4">
      <div className="container-fluid">
        {/* Header */}
        <div className="row mb-4">
          <div className="col-12">
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <h1 className="h2 mb-1">Tus colecciones</h1>
                <p className="text-muted mb-0">
                  Organiza tus libros por tema, reto o cualquier criterio
                </p>
              </div>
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

        {error && (
          <div className="alert alert-danger" role="alert">
            <i className="bi-exclamation-triangle me-2"></i>
            {error}
          </div>
        )}

        {/* Collections grid */}
        {collections.length > 0 ? (
          <div className="row">
            {collections.map((collection) => (
              <div key={collection.id} className="col-lg-4 col-md-6 mb-4">
                <div className="card h-100 border-0 shadow-sm collection-card">
                  <div className="card-body">
                    <div className="d-flex justify-content-between align-items-start mb-3">
                      <div className="flex-grow-1">
                        <h5 className="card-title mb-2">{collection.name}</h5>
                        {collection.description && (
                          <p className="card-text text-muted mb-2">
                            {collection.description}
                          </p>
                        )}

                      </div>
                      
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

                    {/* Collection preview */}
                    {collection.books && collection.books.length > 0 && (
                      <div className="mb-3">
                        <div className="d-flex flex-wrap gap-1">
                          {collection.books.slice(0, 3).map((book) => (
                            <span key={book.id} className="badge bg-light text-dark border">
                              {book.title}
                            </span>
                          ))}
                          {collection.books.length > 3 && (
                            <span className="badge bg-secondary">
                              +{collection.books.length - 3} más
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="d-flex gap-2">
                      <Link 
                        to={`/app/collections/${collection.id}`}
                        className="btn btn-primary btn-sm flex-grow-1"
                      >
                        <i className="bi-eye me-1"></i>
                        Ver colección
                      </Link>
                    </div>

                    {/* Creation date */}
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

        {/* Create Collection Modal */}
        <CreateCollectionModal
          show={showCreateModal}
          onHide={() => setShowCreateModal(false)}
          onCollectionCreated={handleCollectionCreated}
        />
      </div>
    </div>
  )
}

export default Collections
