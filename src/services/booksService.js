// URL base de la API de libros, se obtiene de las variables de entorno
const API_BASE_URL = import.meta.env.VITE_API_BOOKS_URL || 'http://localhost:8070'

/**
 * BooksService
 *
 * Servicio principal para gestionar todas las operaciones relacionadas con libros,
 * colecciones y sesiones de lectura.
 *
 * Este servicio actúa como puente entre el frontend y el backend,
 * traduciendo los datos entre los formatos que usa cada uno.
 */
class BooksService {
  constructor() {
    /**
     * Genera los headers de autenticación necesarios para las peticiones a la API
     *
     * @returns {Object} Headers con el token de autenticación
     */
    this.getAuthHeaders = () => {
      // Obtener el token JWT guardado cuando el usuario inició sesión
      const token = localStorage.getItem('bibliofilia_token')

      return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`, // El token se envía en el header Authorization
      }
    }
  }

  // ============================================================
  // FUNCIONES DE MAPEO (TRANSFORMACIÓN DE DATOS)
  // ============================================================
  // Estas funciones traducen los datos entre el formato de la API
  // y el formato que usamos en el frontend

  /**
   * Transforma un libro del formato de la API al formato del frontend
   *
   * La API usa nombres en español (titulo, autor, paginas)
   * El frontend usa nombres en inglés (title, author, totalPages)
   *
   * @param {Object} apiBook - Libro en formato de la API
   * @returns {Object} Libro en formato del frontend
   */
  mapBookFromAPI(apiBook) {
    return {
      id: apiBook.id,
      title: apiBook.titulo,                    // titulo -> title
      author: apiBook.autor,                    // autor -> author
      totalPages: apiBook.paginas,              // paginas -> totalPages
      isbn: apiBook.isbn,
      format: apiBook.formato,                  // formato -> format
      // Valores por defecto para campos que no vienen de la API
      readingStatus: 'not_started',
      currentPage: 0,
      colecciones: apiBook.colecciones || []
    }
  }

  /**
   * Transforma un libro del formato del frontend al formato de la API
   *
   * @param {Object} frontendBook - Libro en formato del frontend
   * @returns {Object} Libro en formato de la API
   */
  mapBookToAPI(frontendBook) {
    return {
      titulo: frontendBook.title,               // title -> titulo
      autor: frontendBook.author,               // author -> autor
      paginas: frontendBook.totalPages,         // totalPages -> paginas
      isbn: frontendBook.isbn || null,
      formato: frontendBook.format.toUpperCase() // Asegurar que el formato esté en mayúsculas
    }
  }

  /**
   * Obtiene la información del usuario desde el localStorage
   *
   * Esta función se usa cuando necesitamos el ID del usuario
   * para hacer peticiones a la API
   *
   * @returns {Object|null} Objeto con los datos del usuario o null si no existe
   */
  getUserFromStorage() {
    try {
      const userJson = localStorage.getItem('bibliofilia_user')
      if (userJson) {
        return JSON.parse(userJson) // Convertir el JSON string a objeto
      }
      return null
    } catch (error) {
      console.error('Error al obtener usuario del localStorage:', error)
      return null
    }
  }

  /**
   * Transforma una sesión de lectura del formato de la API al formato del frontend
   *
   * Una sesión de lectura registra cuándo un usuario lee un libro,
   * en qué página inicia, dónde termina y cuánto tiempo le toma
   *
   * @param {Object} apiSession - Sesión en formato de la API
   * @returns {Object} Sesión en formato del frontend
   */
  mapSessionFromAPI(apiSession) {
    // Primero mapeamos el libro dentro de la sesión
    const book = this.mapBookFromAPI(apiSession.libro)

    // Determinar el estado de lectura basado en las páginas leídas
    // Si ya terminó todas las páginas -> completado
    // Si avanzó alguna página -> en progreso
    // Si no ha avanzado -> no iniciado
    const status = apiSession.pagFin >= book.totalPages ? 'completed' :
                   apiSession.pagFin > 0 ? 'in_progress' : 'not_started'

    return {
      id: apiSession.idSesionLectura,
      book: book,
      userId: apiSession.usuario.idUsuario,
      startDate: apiSession.fechaHoraInicio,
      totalTime: apiSession.tiempoLecturaSeg || 0,  // Tiempo en segundos
      startPage: apiSession.pagInicio || 1,
      currentPage: apiSession.pagFin || apiSession.pagInicio || 1,
      status: status,
      updatedAt: apiSession.fechaHoraInicio
    }
  }

  /**
   * Transforma una colección del formato de la API al formato del frontend
   *
   * Una colección es como una carpeta donde agrupas varios libros
   * (por ejemplo: "Libros de ciencia ficción", "Pendientes por leer")
   *
   * @param {Object} apiCollection - Colección en formato de la API
   * @returns {Object} Colección en formato del frontend
   */
  mapCollectionFromAPI(apiCollection) {
    return {
      id: apiCollection.idColeccion,
      name: apiCollection.nombre,
      userId: apiCollection.usuario?.idUsuario,
      // Mapear todos los libros dentro de la colección
      books: apiCollection.libros ? apiCollection.libros.map(book => this.mapBookFromAPI(book)) : [],
      bookCount: apiCollection.libros ? apiCollection.libros.length : 0,
      createdAt: apiCollection.createdAt || new Date().toISOString()
    }
  }

  /**
   * Transforma una colección del formato del frontend al formato de la API
   *
   * @param {Object} frontendCollection - Colección en formato del frontend
   * @returns {Object} Colección en formato de la API
   */
  mapCollectionToAPI(frontendCollection) {
    // Necesitamos el usuario actual para crear la colección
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

  // ============================================================
  // GESTIÓN DE LIBROS
  // ============================================================

  /**
   * Obtiene todos los libros disponibles en el sistema
   *
   * Este método trae TODOS los libros que existen en la base de datos,
   * no solo los del usuario actual. Se usa por ejemplo en el buscador
   * cuando queremos agregar un libro que ya existe.
   *
   * Flujo:
   * 1. Hacer petición GET a /libro
   * 2. Recibir array de libros de la API
   * 3. Transformar cada libro al formato del frontend
   * 4. Retornar el resultado
   *
   * @returns {Promise<Object>} { success: boolean, data?: Array, error?: string }
   */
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

  /**
   * Obtiene solo los libros que pertenecen a un usuario específico
   *
   * Este es el método principal que usa la página de Biblioteca (Library)
   * para mostrar los libros del usuario que inició sesión.
   *
   * Flujo:
   * 1. Hacer petición GET a /libro/usuarios/{userId}
   * 2. Recibir array de libros del usuario
   * 3. Transformar cada libro al formato del frontend
   * 4. Retornar el resultado
   *
   * @param {number} userId - ID del usuario
   * @returns {Promise<Object>} { success: boolean, data?: Array, error?: string }
   */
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

  /**
   * Vincula un libro existente a un usuario
   *
   * Cuando un libro ya existe en la base de datos y un usuario
   * quiere agregarlo a su biblioteca, usamos este método.
   * No crea un nuevo libro, solo crea la relación entre el libro y el usuario.
   *
   * Flujo:
   * 1. Hacer petición POST a /libro/{bookId}/usuarios/{userId}
   * 2. El backend crea la relación en la tabla LibroUsuario
   * 3. Recibir el libro vinculado
   * 4. Transformar al formato frontend y retornar
   *
   * Caso de uso: Usuario busca un libro en el modal, lo encuentra
   * en la lista de resultados y hace clic en "Agregar"
   *
   * @param {number} bookId - ID del libro a vincular
   * @param {number} userId - ID del usuario
   * @returns {Promise<Object>} { success: boolean, data?: Object, error?: string }
   */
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

  /**
   * Desvincula un libro de un usuario
   *
   * Elimina la relación entre el libro y el usuario.
   * El libro sigue existiendo en la base de datos, pero ya no
   * aparecerá en la biblioteca de este usuario.
   *
   * Flujo:
   * 1. Hacer petición DELETE a /libro/{bookId}/usuarios/{userId}
   * 2. El backend elimina la relación en la tabla LibroUsuario
   * 3. Retornar éxito o error
   *
   * Caso de uso: Usuario hace clic en "Eliminar de biblioteca"
   * en el menú de opciones de un BookCard
   *
   * @param {number} bookId - ID del libro a desvincular
   * @param {number} userId - ID del usuario
   * @returns {Promise<Object>} { success: boolean, error?: string }
   */
  async unlinkUserFromBook(bookId, userId) {
    try {
      const response = await fetch(`${API_BASE_URL}/libro/${bookId}/usuarios/${userId}`, {
        method: 'DELETE',
        headers: this.getAuthHeaders(),
      })

      return response.ok
        ? { success: true }
        : { success: false, error: 'Error al desvincular libro' }
    } catch (error) {
      console.error('Unlink user from book error:', error)
      return { success: false, error: 'Error de conexión' }
    }
  }

  /**
   * Crea un nuevo libro en la base de datos
   *
   * Este método se usa cuando un usuario no encuentra el libro que busca
   * y decide crearlo manualmente desde el formulario.
   *
   * IMPORTANTE: Este método solo crea el libro en la base de datos,
   * NO lo vincula automáticamente al usuario. Después de llamar este método,
   * debes llamar a linkUserToBook() para agregarlo a la biblioteca del usuario.
   *
   * Flujo:
   * 1. Transformar los datos del libro al formato de la API
   * 2. Hacer petición POST a /libro con los datos
   * 3. El backend crea el libro en la tabla Libro
   * 4. Recibir el libro creado con su nuevo ID
   * 5. Transformar al formato frontend y retornar
   *
   * Caso de uso: Usuario llena el formulario de "Crear libro manualmente"
   * en el modal AddBookModal
   *
   * @param {Object} bookData - Datos del libro a crear (formato frontend)
   * @returns {Promise<Object>} { success: boolean, data?: Object, error?: string }
   */
  async createBookInAPI(bookData) {
    try {
      // Transformar al formato que espera la API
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

  // ============================================================
  // GESTIÓN DE COLECCIONES
  // ============================================================
  // Las colecciones son carpetas donde agrupas libros por categoría,
  // como "Favoritos", "Ciencia ficción", "Pendientes", etc.

  /**
   * Obtiene todas las colecciones del usuario actual
   *
   * Flujo:
   * 1. Obtener el ID del usuario desde localStorage
   * 2. Hacer petición GET a /coleccion/usuarios/{userId}
   * 3. Recibir array de colecciones con sus libros
   * 4. Transformar cada colección al formato frontend
   * 5. Retornar el resultado
   *
   * @returns {Promise<Object>} { success: boolean, data?: Array, error?: string }
   */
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

        // Transformar cada colección al formato del frontend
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

  /**
   * Crea una nueva colección para el usuario actual
   *
   * Flujo:
   * 1. Obtener datos del usuario desde localStorage
   * 2. Transformar la colección al formato de la API
   * 3. Hacer petición POST a /coleccion con los datos
   * 4. Recibir la colección creada con su nuevo ID
   * 5. Transformar al formato frontend y retornar
   *
   * Caso de uso: Usuario hace clic en "Nueva colección" e ingresa un nombre
   *
   * @param {Object} collectionData - Datos de la colección (formato frontend)
   * @returns {Promise<Object>} { success: boolean, data?: Object, error?: string }
   */
  async createCollection(collectionData) {
    try {
      // Transformar al formato que espera la API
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

  /**
   * Obtiene los detalles de una colección específica
   *
   * Este método obtiene los libros que están dentro de una colección.
   * Se usa en la página CollectionDetail para mostrar el contenido.
   *
   * Flujo:
   * 1. Hacer petición GET a /coleccion/{collectionId}/libros
   * 2. Recibir array de libros de la colección
   * 3. Transformar cada libro al formato frontend
   * 4. Construir el objeto de colección con sus libros
   * 5. Retornar el resultado
   *
   * @param {number} collectionId - ID de la colección
   * @returns {Promise<Object>} { success: boolean, data?: Object, error?: string }
   */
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

  /**
   * Obtiene solo los libros de una colección (sin metadata de la colección)
   *
   * Similar a getCollection pero solo retorna el array de libros
   *
   * @param {number} collectionId - ID de la colección
   * @returns {Promise<Object>} { success: boolean, data?: Array, error?: string }
   */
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

  /**
   * Actualiza los datos de una colección (por ejemplo, cambiar el nombre)
   *
   * Flujo:
   * 1. Transformar la colección al formato de la API
   * 2. Hacer petición PUT a /coleccion/{collectionId}
   * 3. Recibir la colección actualizada
   * 4. Transformar al formato frontend y retornar
   *
   * @param {number} collectionId - ID de la colección a actualizar
   * @param {Object} collectionData - Nuevos datos de la colección
   * @returns {Promise<Object>} { success: boolean, data?: Object, error?: string }
   */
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

  /**
   * Elimina una colección
   *
   * IMPORTANTE: Solo elimina la colección, NO elimina los libros que estaban dentro.
   * Los libros siguen existiendo en la biblioteca del usuario.
   *
   * Flujo:
   * 1. Mostrar confirmación al usuario
   * 2. Hacer petición DELETE a /coleccion/{collectionId}
   * 3. El backend elimina la colección y sus relaciones
   * 4. Retornar éxito o error
   *
   * @param {number} collectionId - ID de la colección a eliminar
   * @returns {Promise<Object>} { success: boolean, error?: string }
   */
  async deleteCollection(collectionId) {
    try {
      const response = await fetch(`${API_BASE_URL}/coleccion/${collectionId}`, {
        method: 'DELETE',
        headers: this.getAuthHeaders(),
      })

      return response.ok
        ? { success: true }
        : { success: false, error: 'Error al eliminar colección' }
    } catch (error) {
      console.error('Delete collection error:', error)
      return { success: false, error: 'Error de conexión' }
    }
  }

  /**
   * Agrega un libro a una colección
   *
   * El libro debe existir previamente en la biblioteca del usuario.
   * Este método solo crea la relación entre el libro y la colección.
   *
   * Flujo:
   * 1. Hacer petición POST a /coleccion/{collectionId}/libros/{bookId}
   * 2. El backend crea la relación en la tabla LibroColeccion
   * 3. Recibir el libro agregado
   * 4. Transformar al formato frontend y retornar
   *
   * Caso de uso: Usuario selecciona libros para agregar a una colección
   * desde el modal AddBooksToCollectionModal
   *
   * @param {number} collectionId - ID de la colección
   * @param {number} bookId - ID del libro a agregar
   * @returns {Promise<Object>} { success: boolean, data?: Object, error?: string }
   */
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

  /**
   * Quita un libro de una colección
   *
   * IMPORTANTE: Solo elimina la relación entre el libro y la colección.
   * El libro sigue existiendo en la biblioteca del usuario.
   *
   * Flujo:
   * 1. Hacer petición DELETE a /coleccion/{collectionId}/libros/{bookId}
   * 2. El backend elimina la relación en la tabla LibroColeccion
   * 3. Retornar éxito o error
   *
   * Caso de uso: Usuario hace clic en "Quitar de colección" en un BookCard
   * dentro de la vista de CollectionDetail
   *
   * @param {number} collectionId - ID de la colección
   * @param {number} bookId - ID del libro a quitar
   * @returns {Promise<Object>} { success: boolean, error?: string }
   */
  async removeBookFromCollection(collectionId, bookId) {
    try {
      const response = await fetch(`${API_BASE_URL}/coleccion/${collectionId}/libros/${bookId}`, {
        method: 'DELETE',
        headers: this.getAuthHeaders(),
      })

      return response.ok
        ? { success: true }
        : { success: false, error: 'Error al quitar libro de la colección' }
    } catch (error) {
      console.error('Remove book from collection error:', error)
      return { success: false, error: 'Error de conexión' }
    }
  }

  // ============================================================
  // SESIONES DE LECTURA
  // ============================================================
  // Las sesiones de lectura registran cuándo lees un libro,
  // cuánto tiempo le dedicas, en qué página empiezas y dónde terminas.

  /**
   * Obtiene todas las sesiones de lectura del usuario actual
   *
   * Una sesión de lectura es como un registro que dice:
   * "El usuario X leyó el libro Y desde la página A hasta la página B
   * durante Z minutos en esta fecha"
   *
   * Flujo:
   * 1. Obtener el ID del usuario desde localStorage
   * 2. Hacer petición GET a /sesion-lectura/usuario/{userId}
   * 3. Recibir array de sesiones
   * 4. Transformar cada sesión al formato frontend
   * 5. Retornar el resultado
   *
   * Caso de uso: Página Sessions.jsx para mostrar el historial de lecturas
   *
   * @returns {Promise<Object>} { success: boolean, data?: Array, error?: string }
   */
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
        // Transformar cada sesión al formato del frontend
        const mappedSessions = data.map(session => this.mapSessionFromAPI(session))
        return { success: true, data: mappedSessions }
      }

      // Si no hay sesiones, retornar array vacío
      if (response.status === 404) {
        return { success: true, data: [] }
      }

      const data = await response.json()
      return { success: false, error: data.message || 'Error al obtener sesiones' }
    } catch (error) {
      console.error('Get sessions error:', error)
      return { success: false, error: 'Error de conexión' }
    }
  }

  /**
   * Obtiene la sesión de lectura activa para un libro específico
   *
   * Antes de iniciar una nueva sesión, comprobamos si ya existe una sesión
   * activa para ese libro. Si existe, podemos continuarla en lugar de crear una nueva.
   *
   * Flujo:
   * 1. Obtener el ID del usuario desde localStorage
   * 2. Hacer petición GET a /sesion-lectura/usuario/{userId}/libro/{bookId}
   * 3. Si existe sesión activa, transformarla y retornarla
   * 4. Si no existe (404), retornar error con flag notFound
   *
   * @param {number} bookId - ID del libro
   * @returns {Promise<Object>} { success: boolean, data?: Object, error?: string, notFound?: boolean }
   */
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
        // No existe sesión activa para este libro
        return { success: false, error: 'Sesión no encontrada', notFound: true }
      }

      const data = await response.json()
      return { success: false, error: data.message || 'Error al obtener sesión' }
    } catch (error) {
      console.error('Get session by book error:', error)
      return { success: false, error: 'Error de conexión' }
    }
  }

  /**
   * Inicia una nueva sesión de lectura para un libro
   *
   * Este método se llama cuando el usuario hace clic en el botón "Leer"
   * en un BookCard. Crea un registro en el backend con la fecha/hora
   * de inicio y el libro que se va a leer.
   *
   * Flujo:
   * 1. Obtener el ID del usuario desde localStorage
   * 2. Hacer petición POST a /sesion-lectura/iniciar
   * 3. Enviar { idLibro, idUsuario }
   * 4. El backend crea la sesión con la fecha/hora actual
   * 5. Recibir la sesión creada
   * 6. Transformar al formato frontend y retornar
   *
   * Caso de uso: Usuario hace clic en "Leer" en el BookCard
   * y es redirigido a la página Sessions con el cronómetro activo
   *
   * @param {number} bookId - ID del libro a leer
   * @returns {Promise<Object>} { success: boolean, data?: Object, error?: string }
   */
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

  /**
   * Finaliza una sesión de lectura guardando el progreso
   *
   * Este método se llama cuando el usuario termina de leer
   * y quiere guardar su progreso. Registra en qué página terminó
   * y cuánto tiempo total le dedicó a esa sesión.
   *
   * Flujo:
   * 1. Obtener el ID del usuario desde localStorage
   * 2. Hacer petición POST a /sesion-lectura/terminar
   * 3. Enviar { idLibro, idUsuario, paginaFin, tiempoLecturaSeg }
   * 4. El backend actualiza la sesión con estos datos
   * 5. Recibir la sesión actualizada
   * 6. Transformar al formato frontend y retornar
   *
   * Caso de uso: Usuario hace clic en "Guardar y terminar" en la página Sessions
   * después de leer durante un tiempo determinado
   *
   * @param {number} bookId - ID del libro
   * @param {number} endPage - Página donde terminó de leer
   * @param {number} timeSpentSeconds - Tiempo total de lectura en segundos
   * @returns {Promise<Object>} { success: boolean, data?: Object, error?: string }
   */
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

  /**
   * Obtiene el tiempo total de lectura del usuario (en segundos)
   *
   * Suma todas las sesiones de lectura del usuario para calcular
   * cuántos segundos (o minutos, horas) ha dedicado a leer en total.
   *
   * Flujo:
   * 1. Obtener el ID del usuario desde localStorage
   * 2. Hacer petición GET a /sesion-lectura/usuario/{userId}/tiempo-total
   * 3. El backend suma el tiempoLecturaSeg de todas las sesiones
   * 4. Retornar el total en segundos
   *
   * Caso de uso: Página Statistics para mostrar estadísticas de lectura
   *
   * @returns {Promise<Object>} { success: boolean, data?: number, error?: string }
   */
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

  // ============================================================
  // MÉTODOS ANTIGUOS/DEPRECADOS (No usar en código nuevo)
  // ============================================================

  /**
   * @deprecated Usar startReadingSession() en su lugar
   */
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

  /**
   * @deprecated Usar endReadingSession() en su lugar
   */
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

  // ============================================================
  // ESTADÍSTICAS
  // ============================================================

  /**
   * Obtiene estadísticas generales del usuario
   *
   * Este método puede retornar información como:
   * - Total de libros leídos
   * - Total de páginas leídas
   * - Tiempo promedio de lectura
   * - Libros por estado (no iniciado, en progreso, completado)
   *
   * @returns {Promise<Object>} { success: boolean, data?: Object, error?: string }
   */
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

// ============================================================
// EXPORTACIÓN DEL SERVICIO
// ============================================================

/**
 * Exportar una instancia única del servicio (patrón Singleton)
 *
 * Esto asegura que todos los componentes de la aplicación
 * usen la misma instancia del servicio, lo que permite:
 * - Compartir el mismo estado de autenticación
 * - Evitar múltiples instancias innecesarias
 * - Tener un único punto de acceso a la API
 *
 * Uso en componentes:
 * import { booksService } from '../../services/booksService'
 * const result = await booksService.getUserBooksByUserId(userId)
 */
export const booksService = new BooksService()
