const API_BASE_URL = import.meta.env.VITE_API_BOOKS_URL || 'http://localhost:8070'

class BooksService {
  constructor() {
    this.getAuthHeaders = () => {
      const token = localStorage.getItem('bibliofilia_token')
      return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      }
    }
  }

  // Helper para mapear campos de API a frontend
  mapBookFromAPI(apiBook) {
    return {
      id: apiBook.id,
      title: apiBook.titulo,
      author: apiBook.autor,
      totalPages: apiBook.paginas,
      isbn: apiBook.isbn,
      format: apiBook.formato,
      // Campos que no vienen de la API, valores por defecto
      readingStatus: 'not_started',
      currentPage: 0,
      colecciones: apiBook.colecciones || []
    }
  }

  // Helper para mapear campos de frontend a API
  mapBookToAPI(frontendBook) {
    return {
      titulo: frontendBook.title,
      autor: frontendBook.author,
      paginas: frontendBook.totalPages,
      isbn: frontendBook.isbn || null,
      formato: frontendBook.format.toUpperCase()
    }
  }

  // Helper para obtener el usuario del localStorage
  getUserFromStorage() {
    try {
      const userJson = localStorage.getItem('bibliofilia_user')
      if (userJson) {
        return JSON.parse(userJson)
      }
      return null
    } catch (error) {
      console.error('Error al obtener usuario del localStorage:', error)
      return null
    }
  }

  // Helper para mapear sesión de lectura de API a frontend
  mapSessionFromAPI(apiSession) {
    const book = this.mapBookFromAPI(apiSession.libro)
    const status = apiSession.pagFin >= book.totalPages ? 'completed' :
                   apiSession.pagFin > 0 ? 'in_progress' : 'not_started'

    return {
      id: apiSession.idSesionLectura,
      book: book,
      userId: apiSession.usuario.idUsuario,
      startDate: apiSession.fechaHoraInicio,
      totalTime: apiSession.tiempoLecturaSeg || 0,
      startPage: apiSession.pagInicio || 1,
      currentPage: apiSession.pagFin || apiSession.pagInicio || 1,
      status: status,
      updatedAt: apiSession.fechaHoraInicio
    }
  }

  // Helper para mapear colección de API a frontend
  mapCollectionFromAPI(apiCollection) {
    return {
      id: apiCollection.idColeccion,
      name: apiCollection.nombre,
      userId: apiCollection.usuario?.idUsuario,
      books: apiCollection.libros ? apiCollection.libros.map(book => this.mapBookFromAPI(book)) : [],
      bookCount: apiCollection.libros ? apiCollection.libros.length : 0,
      createdAt: apiCollection.createdAt || new Date().toISOString()
    }
  }

  // Helper para mapear colección de frontend a API
  mapCollectionToAPI(frontendCollection) {
    const user = this.getUserFromStorage()
    if (!user) {
      throw new Error('Usuario no encontrado en localStorage')
    }

    return {
      nombre: frontendCollection.name,
      usuario: {
        idUsuario: user.id,
        nombre: user.name,
        correo: user.email,
        rol: user.role
      }
    }
  }

  // Books - Nuevos métodos según api-docs-libros.json
  async getAllBooks() {
    try {
      const response = await fetch(`${API_BASE_URL}/libro`, {
        headers: this.getAuthHeaders(),
      })

      const data = await response.json()
      if (response.ok) {
        // Mapear cada libro de la API al formato frontend
        const mappedBooks = data.map(book => this.mapBookFromAPI(book))
        return { success: true, data: mappedBooks }
      }
      return { success: false, error: data.message || 'Error al obtener libros' }
    } catch (error) {
      console.error('Get all books error:', error)
      return { success: false, error: 'Error de conexión' }
    }
  }

  async getUserBooksByUserId(userId) {
    try {
      const response = await fetch(`${API_BASE_URL}/libro/usuarios/${userId}`, {
        headers: this.getAuthHeaders(),
      })

      const data = await response.json()
      if (response.ok) {
        // Mapear cada libro de la API al formato frontend
        const mappedBooks = data.map(book => this.mapBookFromAPI(book))
        return { success: true, data: mappedBooks }
      }
      return { success: false, error: data.message || 'Error al obtener libros del usuario' }
    } catch (error) {
      console.error('Get user books error:', error)
      return { success: false, error: 'Error de conexión' }
    }
  }

  async linkUserToBook(bookId, userId) {
    try {
      const response = await fetch(`${API_BASE_URL}/libro/${bookId}/usuarios/${userId}`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
      })

      const data = await response.json()
      if (response.ok) {
        // La respuesta es LibroUsuario { id, libro, idUsuario }
        // Retornamos el libro mapeado
        const mappedBook = this.mapBookFromAPI(data.libro)
        return { success: true, data: mappedBook }
      }
      return { success: false, error: data.message || 'Error al vincular libro' }
    } catch (error) {
      console.error('Link user to book error:', error)
      return { success: false, error: 'Error de conexión' }
    }
  }

  async unlinkUserFromBook(bookId, userId) {
    try {
      const response = await fetch(`${API_BASE_URL}/libro/${bookId}/usuarios/${userId}`, {
        method: 'DELETE',
        headers: this.getAuthHeaders(),
      })

      return response.ok ? { success: true } : { success: false, error: 'Error al desvincular libro' }
    } catch (error) {
      console.error('Unlink user from book error:', error)
      return { success: false, error: 'Error de conexión' }
    }
  }

  async createBookInAPI(bookData) {
    try {
      const apiBookData = this.mapBookToAPI(bookData)
      const response = await fetch(`${API_BASE_URL}/libro`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(apiBookData),
      })

      const data = await response.json()
      if (response.ok) {
        const mappedBook = this.mapBookFromAPI(data)
        return { success: true, data: mappedBook }
      }
      return { success: false, error: data.message || 'Error al crear libro' }
    } catch (error) {
      console.error('Create book in API error:', error)
      return { success: false, error: 'Error de conexión' }
    }
  }

  // Books - Métodos antiguos (mantener por compatibilidad si se usan en otros lugares)
  async searchBooks(query) {
    try {
      const response = await fetch(`${API_BASE_URL}/books/search?q=${encodeURIComponent(query)}`, {
        headers: this.getAuthHeaders(),
      })

      const data = await response.json()
      return response.ok ? { success: true, data } : { success: false, error: data.message }
    } catch (error) {
      console.error('Search books error:', error)
      return { success: false, error: 'Error de conexión' }
    }
  }

  async createBook(bookData) {
    try {
      const response = await fetch(`${API_BASE_URL}/books`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(bookData),
      })

      const data = await response.json()
      return response.ok ? { success: true, data } : { success: false, error: data.message }
    } catch (error) {
      console.error('Create book error:', error)
      return { success: false, error: 'Error de conexión' }
    }
  }

  async getUserBooks() {
    try {
      const response = await fetch(`${API_BASE_URL}/user-books`, {
        headers: this.getAuthHeaders(),
      })

      const data = await response.json()
      return response.ok ? { success: true, data } : { success: false, error: data.message }
    } catch (error) {
      console.error('Get user books error:', error)
      return { success: false, error: 'Error de conexión' }
    }
  }

  async addBookToLibrary(bookId) {
    try {
      const response = await fetch(`${API_BASE_URL}/user-books`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ bookId }),
      })

      const data = await response.json()
      return response.ok ? { success: true, data } : { success: false, error: data.message }
    } catch (error) {
      console.error('Add book to library error:', error)
      return { success: false, error: 'Error de conexión' }
    }
  }

  async removeBookFromLibrary(userBookId) {
    try {
      const response = await fetch(`${API_BASE_URL}/user-books/${userBookId}`, {
        method: 'DELETE',
        headers: this.getAuthHeaders(),
      })

      return response.ok ? { success: true } : { success: false, error: 'Error al eliminar libro' }
    } catch (error) {
      console.error('Remove book from library error:', error)
      return { success: false, error: 'Error de conexión' }
    }
  }

  // Collections - Métodos según api-docs-libros.json
  async getUserCollections() {
    try {
      const user = this.getUserFromStorage()
      if (!user || !user.id) {
        return { success: false, error: 'Usuario no encontrado en sesión' }
      }

      const response = await fetch(`${API_BASE_URL}/coleccion/usuarios/${user.id}`, {
        headers: this.getAuthHeaders(),
      })

      if (response.ok) {
        const data = await response.json()
        console.log('Raw collections from API:', data)
        const mappedCollections = data.map(collection => {
          const mapped = this.mapCollectionFromAPI(collection)
          console.log('Mapped collection:', mapped)
          return mapped
        })
        return { success: true, data: mappedCollections }
      }

      // Si no hay colecciones, retornar array vacío
      if (response.status === 404) {
        return { success: true, data: [] }
      }

      const data = await response.json()
      return { success: false, error: data.message || 'Error al obtener colecciones' }
    } catch (error) {
      console.error('Get collections error:', error)
      return { success: false, error: 'Error de conexión' }
    }
  }

  async createCollection(collectionData) {
    try {
      const apiCollectionData = this.mapCollectionToAPI(collectionData)

      const response = await fetch(`${API_BASE_URL}/coleccion`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(apiCollectionData),
      })

      if (response.ok) {
        const data = await response.json()
        const mappedCollection = this.mapCollectionFromAPI(data)
        return { success: true, data: mappedCollection }
      }

      const data = await response.json()
      return { success: false, error: data.message || 'Error al crear colección' }
    } catch (error) {
      console.error('Create collection error:', error)
      return { success: false, error: 'Error de conexión' }
    }
  }

  async getCollection(collectionId) {
    try {
      // Obtener los libros de la colección
      const response = await fetch(`${API_BASE_URL}/coleccion/${collectionId}/libros`, {
        headers: this.getAuthHeaders(),
      })

      if (response.ok) {
        const books = await response.json()
        const mappedBooks = books.map(book => this.mapBookFromAPI(book))

        // Construir el objeto de colección con sus libros
        const user = this.getUserFromStorage()
        const collection = {
          id: parseInt(collectionId),
          name: 'Colección', // El nombre se obtendrá del listado general
          userId: user?.id,
          books: mappedBooks,
          bookCount: mappedBooks.length
        }

        return { success: true, data: collection }
      }

      if (response.status === 404) {
        return { success: false, error: 'Colección no encontrada' }
      }

      const data = await response.json()
      return { success: false, error: data.message || 'Error al obtener colección' }
    } catch (error) {
      console.error('Get collection error:', error)
      return { success: false, error: 'Error de conexión' }
    }
  }

  async getCollectionBooks(collectionId) {
    try {
      const response = await fetch(`${API_BASE_URL}/coleccion/${collectionId}/libros`, {
        headers: this.getAuthHeaders(),
      })

      if (response.ok) {
        const books = await response.json()
        const mappedBooks = books.map(book => this.mapBookFromAPI(book))
        return { success: true, data: mappedBooks }
      }

      const data = await response.json()
      return { success: false, error: data.message || 'Error al obtener libros de la colección' }
    } catch (error) {
      console.error('Get collection books error:', error)
      return { success: false, error: 'Error de conexión' }
    }
  }

  async updateCollection(collectionId, collectionData) {
    try {
      const apiCollectionData = this.mapCollectionToAPI(collectionData)

      const response = await fetch(`${API_BASE_URL}/coleccion/${collectionId}`, {
        method: 'PUT',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(apiCollectionData),
      })

      if (response.ok) {
        const data = await response.json()
        const mappedCollection = this.mapCollectionFromAPI(data)
        return { success: true, data: mappedCollection }
      }

      const data = await response.json()
      return { success: false, error: data.message || 'Error al actualizar colección' }
    } catch (error) {
      console.error('Update collection error:', error)
      return { success: false, error: 'Error de conexión' }
    }
  }

  async deleteCollection(collectionId) {
    try {
      const response = await fetch(`${API_BASE_URL}/coleccion/${collectionId}`, {
        method: 'DELETE',
        headers: this.getAuthHeaders(),
      })

      return response.ok ? { success: true } : { success: false, error: 'Error al eliminar colección' }
    } catch (error) {
      console.error('Delete collection error:', error)
      return { success: false, error: 'Error de conexión' }
    }
  }

  async addBookToCollection(collectionId, bookId) {
    try {
      const response = await fetch(`${API_BASE_URL}/coleccion/${collectionId}/libros/${bookId}`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
      })

      if (response.ok) {
        const data = await response.json()
        // LibroColeccion { id, libro, coleccion }
        const mappedBook = this.mapBookFromAPI(data.libro)
        return { success: true, data: mappedBook }
      }

      const data = await response.json()
      return { success: false, error: data.message || 'Error al agregar libro a la colección' }
    } catch (error) {
      console.error('Add book to collection error:', error)
      return { success: false, error: 'Error de conexión' }
    }
  }

  async removeBookFromCollection(collectionId, bookId) {
    try {
      const response = await fetch(`${API_BASE_URL}/coleccion/${collectionId}/libros/${bookId}`, {
        method: 'DELETE',
        headers: this.getAuthHeaders(),
      })

      return response.ok ? { success: true } : { success: false, error: 'Error al quitar libro de la colección' }
    } catch (error) {
      console.error('Remove book from collection error:', error)
      return { success: false, error: 'Error de conexión' }
    }
  }

  // Reading Sessions - Según api-docs-libros.json
  async getUserSessions() {
    try {
      const user = this.getUserFromStorage()
      if (!user || !user.id) {
        return { success: false, error: 'Usuario no encontrado en sesión' }
      }

      const response = await fetch(`${API_BASE_URL}/sesion-lectura/usuario/${user.id}`, {
        headers: this.getAuthHeaders(),
      })

      if (response.ok) {
        const data = await response.json()
        const mappedSessions = data.map(session => this.mapSessionFromAPI(session))
        return { success: true, data: mappedSessions }
      }

      if (response.status === 404) {
        return { success: true, data: [] } // No hay sesiones aún
      }

      const data = await response.json()
      return { success: false, error: data.message || 'Error al obtener sesiones' }
    } catch (error) {
      console.error('Get sessions error:', error)
      return { success: false, error: 'Error de conexión' }
    }
  }

  async getSessionByBookId(bookId) {
    try {
      const user = this.getUserFromStorage()
      if (!user || !user.id) {
        return { success: false, error: 'Usuario no encontrado en sesión' }
      }

      const response = await fetch(`${API_BASE_URL}/sesion-lectura/usuario/${user.id}/libro/${bookId}`, {
        headers: this.getAuthHeaders(),
      })

      if (response.ok) {
        const data = await response.json()
        const mappedSession = this.mapSessionFromAPI(data)
        return { success: true, data: mappedSession }
      }

      if (response.status === 404) {
        return { success: false, error: 'Sesión no encontrada', notFound: true }
      }

      const data = await response.json()
      return { success: false, error: data.message || 'Error al obtener sesión' }
    } catch (error) {
      console.error('Get session by book error:', error)
      return { success: false, error: 'Error de conexión' }
    }
  }

  async startReadingSession(bookId) {
    try {
      const user = this.getUserFromStorage()
      if (!user || !user.id) {
        return { success: false, error: 'Usuario no encontrado en sesión' }
      }

      const response = await fetch(`${API_BASE_URL}/sesion-lectura/iniciar`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          idLibro: bookId,
          idUsuario: user.id
        }),
      })

      if (response.ok || response.status === 201) {
        const data = await response.json()
        const mappedSession = this.mapSessionFromAPI(data)
        return { success: true, data: mappedSession }
      }

      const data = await response.json()
      return { success: false, error: data.message || 'Error al iniciar sesión' }
    } catch (error) {
      console.error('Start session error:', error)
      return { success: false, error: 'Error de conexión' }
    }
  }

  async endReadingSession(bookId, endPage, timeSpentSeconds) {
    try {
      const user = this.getUserFromStorage()
      if (!user || !user.id) {
        return { success: false, error: 'Usuario no encontrado en sesión' }
      }

      const response = await fetch(`${API_BASE_URL}/sesion-lectura/terminar`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          idLibro: bookId,
          idUsuario: user.id,
          paginaFin: endPage,
          tiempoLecturaSeg: timeSpentSeconds
        }),
      })

      if (response.ok) {
        const data = await response.json()
        const mappedSession = this.mapSessionFromAPI(data)
        return { success: true, data: mappedSession }
      }

      const data = await response.json()
      return { success: false, error: data.message || 'Error al terminar sesión' }
    } catch (error) {
      console.error('End session error:', error)
      return { success: false, error: 'Error de conexión' }
    }
  }

  async getTotalReadingTime() {
    try {
      const user = this.getUserFromStorage()
      if (!user || !user.id) {
        return { success: false, error: 'Usuario no encontrado en sesión' }
      }

      const response = await fetch(`${API_BASE_URL}/sesion-lectura/usuario/${user.id}/tiempo-total`, {
        headers: this.getAuthHeaders(),
      })

      if (response.ok) {
        const totalSeconds = await response.json()
        return { success: true, data: totalSeconds }
      }

      const data = await response.json()
      return { success: false, error: data.message || 'Error al obtener tiempo total' }
    } catch (error) {
      console.error('Get total reading time error:', error)
      return { success: false, error: 'Error de conexión' }
    }
  }

  // Métodos antiguos de sesión (mantener por compatibilidad, marcar como deprecated)
  async startSession(userBookId, startPage = 1) {
    console.warn('startSession is deprecated, use startReadingSession instead')
    try {
      const response = await fetch(`${API_BASE_URL}/reading-sessions`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ userBookId, startPage }),
      })

      const data = await response.json()
      return response.ok ? { success: true, data } : { success: false, error: data.message }
    } catch (error) {
      console.error('Start session error:', error)
      return { success: false, error: 'Error de conexión' }
    }
  }

  async endSession(sessionId, endPage, timeSpent) {
    console.warn('endSession is deprecated, use endReadingSession instead')
    try {
      const response = await fetch(`${API_BASE_URL}/reading-sessions/${sessionId}/end`, {
        method: 'PUT',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ endPage, timeSpent }),
      })

      const data = await response.json()
      return response.ok ? { success: true, data } : { success: false, error: data.message }
    } catch (error) {
      console.error('End session error:', error)
      return { success: false, error: 'Error de conexión' }
    }
  }

  // Statistics
  async getUserStatistics() {
    try {
      const response = await fetch(`${API_BASE_URL}/statistics`, {
        headers: this.getAuthHeaders(),
      })

      const data = await response.json()
      return response.ok ? { success: true, data } : { success: false, error: data.message }
    } catch (error) {
      console.error('Get statistics error:', error)
      return { success: false, error: 'Error de conexión' }
    }
  }
}

export const booksService = new BooksService()
