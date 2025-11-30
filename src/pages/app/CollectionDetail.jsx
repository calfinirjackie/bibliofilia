import React, { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { booksService } from '../../services/booksService'
import AddBooksToCollectionModal from '../../components/app/AddBooksToCollectionModal'
import BookCard from '../../components/app/BookCard'

function CollectionDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [collection, setCollection] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [showAddBooksModal, setShowAddBooksModal] = useState(false)

  useEffect(() => {
    loadCollection()
  }, [id])

  const loadCollection = async () => {
    setIsLoading(true)
    setError('')

    try {
      // Obtener todas las colecciones del usuario para obtener los metadatos
      const collectionsResult = await booksService.getUserCollections()

      if (!collectionsResult.success) {
        setError(collectionsResult.error)
        setIsLoading(false)
        return
      }

      // Buscar la colección específica
      const collectionMetadata = collectionsResult.data.find(c => c.id === parseInt(id))

      if (!collectionMetadata) {
        setError('Colección no encontrada')
        setIsLoading(false)
        return
      }

      // Obtener los libros de la colección
      const booksResult = await booksService.getCollectionBooks(id)

      if (booksResult.success) {
        setCollection({
          ...collectionMetadata,
          books: booksResult.data
        })
      } else {
        // Si no hay libros, aún mostrar la colección
        setCollection({
          ...collectionMetadata,
          books: []
        })
      }
    } catch (error) {
      console.error('Load collection error:', error)
      setError('Error al cargar la colección')
    } finally {
      setIsLoading(false)
    }
  }

  const handleRemoveBook = (userBookId) => {
    setCollection(prev => ({
      ...prev,
      books: prev.books.filter(book => book.id !== userBookId)
    }))
  }

  const handleBooksAdded = (addedBooks) => {
    setCollection(prev => ({
      ...prev,
      books: [...prev.books, ...addedBooks]
    }))
    setShowAddBooksModal(false)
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

  return (
    <div className="collection-detail py-4">
      <div className="container-fluid">
        {/* Header */}
        <div className="row mb-4">
          <div className="col-12">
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
            
            <div className="d-flex justify-content-between align-items-start">
              <div>
                <h1 className="h2 mb-2">{collection.name}</h1>
                {collection.description && (
                  <p className="text-muted mb-2">{collection.description}</p>
                )}
                <p className="text-muted mb-0">
                  {(collection.books?.length || 0)} {(collection.books?.length || 0) === 1 ? 'libro' : 'libros'}
                </p>
              </div>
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

        {/* Books in collection */}
        {collection.books && collection.books.length > 0 ? (
          <div className="row">
            {collection.books.map((book) => (
              <div key={book.id} className="col-lg-4 col-md-6 mb-4">
                <BookCard
                  book={book}
                  onRemove={handleRemoveBook}
                  showInCollection={true}
                  collectionId={id}
                />
              </div>
            ))}
          </div>
        ) : (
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

        {/* Add Books Modal */}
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
