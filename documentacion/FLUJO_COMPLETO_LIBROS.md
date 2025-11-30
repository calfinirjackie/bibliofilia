# FLUJO COMPLETO DE GESTIÓN DE LIBROS EN BIBLIOFILIA

## 📚 Índice
1. [Introducción](#introducción)
2. [Estructura General](#estructura-general)
3. [El Servicio de Libros (booksService.js)](#el-servicio-de-libros)
4. [Flujo 1: Ver la Biblioteca](#flujo-1-ver-la-biblioteca)
5. [Flujo 2: Agregar un Libro Existente](#flujo-2-agregar-un-libro-existente)
6. [Flujo 3: Crear un Libro Nuevo](#flujo-3-crear-un-libro-nuevo)
7. [Flujo 4: Eliminar un Libro](#flujo-4-eliminar-un-libro)
8. [Flujo 5: Iniciar Sesión de Lectura](#flujo-5-iniciar-sesión-de-lectura)
9. [Conexión con Colecciones](#conexión-con-colecciones)
10. [Manejo de Errores](#manejo-de-errores)
11. [Resumen para Estudiar](#resumen-para-estudiar)

---

## Introducción

Este documento explica **paso a paso** cómo funciona todo el sistema de gestión de libros en la aplicación Bibliofilia. El flujo de libros es el núcleo de la aplicación, ya que permite a los usuarios:

- Ver su biblioteca personal de libros
- Buscar y agregar libros existentes
- Crear nuevos libros manualmente
- Eliminar libros de su biblioteca
- Iniciar sesiones de lectura
- Organizar libros en colecciones

### ¿Qué archivos están involucrados?

| Archivo | Responsabilidad |
|---------|----------------|
| `booksService.js` | Comunicación con la API del backend |
| `Library.jsx` | Página principal de la biblioteca |
| `BookCard.jsx` | Tarjeta visual de cada libro |
| `AddBookModal.jsx` | Modal para buscar/crear libros |
| `authService.js` | Obtener información del usuario actual |

---

## Estructura General

### Arquitectura del Sistema

```
┌─────────────────┐
│   USUARIO       │
│   (Navegador)   │
└────────┬────────┘
         │
         ↓
┌─────────────────┐
│  COMPONENTES    │
│  React          │
│  - Library      │
│  - BookCard     │
│  - AddBookModal │
└────────┬────────┘
         │
         ↓
┌─────────────────┐
│  SERVICIOS      │
│  - booksService │
│  - authService  │
└────────┬────────┘
         │
         ↓
┌─────────────────┐
│  API BACKEND    │
│  (Spring Boot)  │
│  Puerto 8070    │
└─────────────────┘
```

### Flujo de Datos

1. **Usuario interactúa** con un componente React (hace clic en un botón)
2. **Componente llama** a una función del servicio (booksService)
3. **Servicio hace petición HTTP** al backend
4. **Backend responde** con datos en formato JSON
5. **Servicio transforma** los datos al formato del frontend
6. **Componente actualiza** su estado con los datos recibidos
7. **React re-renderiza** la interfaz con los datos actualizados

---

## El Servicio de Libros

### ¿Qué es booksService.js?

Es una **clase JavaScript** que actúa como intermediario entre el frontend y el backend. Su trabajo principal es:

1. **Hacer peticiones HTTP** a la API
2. **Transformar datos** entre formatos (API ↔ Frontend)
3. **Manejar errores** de comunicación
4. **Enviar tokens** de autenticación en cada petición

### Conceptos Clave

#### 1. Formato de Datos

La API del backend usa nombres en **español**:
```javascript
{
  titulo: "Cien años de soledad",
  autor: "Gabriel García Márquez",
  paginas: 471,
  formato: "FISICO"
}
```

El frontend usa nombres en **inglés**:
```javascript
{
  title: "Cien años de soledad",
  author: "Gabriel García Márquez",
  totalPages: 471,
  format: "FISICO"
}
```

Por eso necesitamos funciones de **mapeo** (transformación):
- `mapBookFromAPI()`: API → Frontend
- `mapBookToAPI()`: Frontend → API

#### 2. Headers de Autenticación

Cada petición debe incluir el **token JWT** del usuario:

```javascript
headers: {
  'Content-Type': 'application/json',
  'Authorization': 'Bearer eyJhbGciOiJIUzI1...' // Token JWT
}
```

Si no enviamos el token, el backend rechaza la petición con error 401 (No autorizado).

#### 3. Patrón de Respuesta

Todos los métodos del servicio retornan un objeto con esta estructura:

```javascript
// Si todo sale bien:
{
  success: true,
  data: [...datos...]
}

// Si hay un error:
{
  success: false,
  error: "Mensaje de error"
}
```

Esto facilita el manejo de errores en los componentes.

---

## Flujo 1: Ver la Biblioteca

### Escenario
El usuario navega a la página "Mi Biblioteca" (`/app/library`) y quiere ver todos sus libros.

### Paso a Paso Técnico

#### 1. Carga del Componente Library

**Archivo: `Library.jsx`**

Cuando el componente se monta (aparece en pantalla), React ejecuta el hook `useEffect`:

```javascript
useEffect(() => {
  loadBooks()  // ← Se ejecuta automáticamente
}, [])
```

#### 2. Función loadBooks()

Esta función coordina todo el proceso de carga:

```javascript
const loadBooks = async () => {
  // PASO 1: Activar indicador de carga
  setIsLoading(true)
  setError('')

  try {
    // PASO 2: Obtener ID del usuario desde localStorage
    const userId = authService.getCurrentUserId()
    
    // Validar que exista el usuario
    if (!userId) {
      setError('No se pudo obtener el ID del usuario')
      setIsLoading(false)
      return
    }

    // PASO 3: Llamar al servicio para obtener los libros
    const result = await booksService.getUserBooksByUserId(userId)

    // PASO 4: Verificar el resultado
    if (result.success) {
      // Éxito: actualizar el estado con los libros
      setBooks(result.data)
    } else {
      // Error: mostrar mensaje
      setError(result.error)
    }
  } catch (error) {
    // Error inesperado: mostrar mensaje genérico
    console.error('Load books error:', error)
    setError('Error al cargar la biblioteca')
  } finally {
    // PASO 5: Siempre desactivar el indicador de carga
    setIsLoading(false)
  }
}
```

#### 3. Servicio: getUserBooksByUserId()

**Archivo: `booksService.js`**

```javascript
async getUserBooksByUserId(userId) {
  try {
    // PASO 1: Hacer petición GET a la API
    const response = await fetch(
      `http://localhost:8070/libro/usuarios/${userId}`,
      {
        headers: this.getAuthHeaders() // Incluir token
      }
    )

    // PASO 2: Convertir la respuesta a JSON
    const data = await response.json()

    // PASO 3: Verificar si la petición fue exitosa
    if (response.ok) {
      // PASO 4: Transformar cada libro al formato frontend
      const mappedBooks = data.map(book => this.mapBookFromAPI(book))
      
      // PASO 5: Retornar resultado exitoso
      return { success: true, data: mappedBooks }
    }

    // Si no fue exitosa, retornar error
    return { success: false, error: data.message || 'Error al obtener libros del usuario' }
  } catch (error) {
    // Error de red o conexión
    console.error('Get user books error:', error)
    return { success: false, error: 'Error de conexión' }
  }
}
```

#### 4. Transformación de Datos

La función `mapBookFromAPI()` convierte cada libro:

```javascript
mapBookFromAPI(apiBook) {
  return {
    id: apiBook.id,                    // Sin cambios
    title: apiBook.titulo,             // titulo → title
    author: apiBook.autor,             // autor → author
    totalPages: apiBook.paginas,       // paginas → totalPages
    isbn: apiBook.isbn,                // Sin cambios
    format: apiBook.formato,           // formato → format
    readingStatus: 'not_started',      // Valor por defecto
    currentPage: 0,                    // Valor por defecto
    colecciones: apiBook.colecciones || []
  }
}
```

#### 5. Actualización de la UI

Cuando `setBooks(result.data)` se ejecuta:

1. React detecta el cambio de estado
2. El componente se re-renderiza
3. Se ejecuta el segundo `useEffect` que aplica filtros
4. Los libros aparecen en pantalla como tarjetas (BookCard)

### Diagrama de Secuencia

```
Usuario → Library.jsx → booksService → API Backend
   |          |              |              |
   |      [mount]            |              |
   |          |--loadBooks()->|              |
   |          |              |--GET /libro/usuarios/1
   |          |              |              |
   |          |              |<--JSON libros
   |          |<--books[]    |              |
   |<--render |              |              |
   |   cards  |              |              |
```

### ¿Qué pasa si hay un error?

**Escenario 1: Sin conexión a internet**
- `fetch()` lanza excepción
- Se captura en el `catch`
- Se muestra: "Error de conexión"

**Escenario 2: Token expirado (401)**
- `response.ok` es false
- Se muestra el mensaje de error del backend
- Usuario debe volver a iniciar sesión

**Escenario 3: Usuario sin libros**
- La API retorna array vacío `[]`
- `books.length === 0` es true
- Se muestra mensaje: "Tu biblioteca está vacía"

---

## Flujo 2: Agregar un Libro Existente

### Escenario
El usuario busca un libro que ya existe en el sistema y lo agrega a su biblioteca.

### Paso a Paso Técnico

#### 1. Abrir el Modal

**Usuario hace clic en:** "Agregar libro" en Library.jsx

```javascript
<button onClick={() => setShowAddModal(true)}>
  Agregar libro
</button>
```

#### 2. Buscar el Libro

**En AddBookModal.jsx:**

El usuario escribe "Cien años" y presiona buscar:

```javascript
const handleSearch = async () => {
  setIsSearching(true)
  
  try {
    // PASO 1: Obtener TODOS los libros del sistema
    const result = await booksService.getAllBooks()

    if (result.success) {
      // PASO 2: Filtrar localmente
      const query = "cien años".toLowerCase()
      const filtered = result.data.filter(book =>
        book.title.toLowerCase().includes(query) ||
        book.author.toLowerCase().includes(query)
      )
      
      // PASO 3: Mostrar resultados
      setSearchResults(filtered)
    }
  } finally {
    setIsSearching(false)
  }
}
```

**¿Por qué filtrado local?**
Porque la API no tiene endpoint de búsqueda específico. Entonces:
1. Traemos todos los libros una vez
2. Filtramos en el navegador (es rápido)
3. Evitamos múltiples peticiones al servidor

#### 3. Agregar el Libro

Usuario hace clic en "Agregar" junto al libro encontrado:

```javascript
const handleAddExistingBook = async (book) => {
  setIsCreating(true)
  
  try {
    // PASO 1: Obtener ID del usuario actual
    const userId = authService.getCurrentUserId()

    // PASO 2: Vincular libro con usuario
    const result = await booksService.linkUserToBook(book.id, userId)

    if (result.success) {
      // PASO 3: Notificar al padre (Library)
      onBookAdded(result.data)
      
      // PASO 4: Cerrar modal
      onHide()
      resetModal()
    }
  } finally {
    setIsCreating(false)
  }
}
```

#### 4. Servicio: linkUserToBook()

**Archivo: `booksService.js`**

```javascript
async linkUserToBook(bookId, userId) {
  try {
    // PASO 1: Hacer petición POST
    const response = await fetch(
      `http://localhost:8070/libro/${bookId}/usuarios/${userId}`,
      {
        method: 'POST',
        headers: this.getAuthHeaders()
      }
    )

    const data = await response.json()

    if (response.ok) {
      // PASO 2: El backend retorna: { id, libro, idUsuario }
      // Solo necesitamos el libro transformado
      const mappedBook = this.mapBookFromAPI(data.libro)
      return { success: true, data: mappedBook }
    }

    return { success: false, error: data.message }
  } catch (error) {
    return { success: false, error: 'Error de conexión' }
  }
}
```

#### 5. Actualización en Library

Cuando `onBookAdded(result.data)` se ejecuta:

```javascript
const handleBookAdded = (newBook) => {
  // Agregar el libro al INICIO del array
  setBooks(prev => [newBook, ...prev])
  
  // Cerrar el modal
  setShowAddModal(false)
}
```

React re-renderiza automáticamente y el nuevo libro aparece primero en la lista.

### Diagrama de Flujo

```
1. Usuario → Clic "Agregar libro"
2. AddBookModal se abre
3. Usuario escribe "Cien años"
4. Usuario → Clic "Buscar"
5. Modal → booksService.getAllBooks()
6. API → Retorna todos los libros
7. Modal → Filtra localmente
8. Modal → Muestra resultados
9. Usuario → Clic "Agregar" en un resultado
10. Modal → booksService.linkUserToBook(bookId, userId)
11. API → Crea relación LibroUsuario
12. API → Retorna libro vinculado
13. Modal → Llama onBookAdded(libro)
14. Library → Agrega libro al estado
15. React → Re-renderiza la UI
16. Usuario → Ve el libro en su biblioteca
```

---

## Flujo 3: Crear un Libro Nuevo

### Escenario
El usuario no encuentra el libro que busca y decide crearlo manualmente.

### Paso a Paso Técnico

#### 1. Cambiar al Formulario Manual

Usuario hace clic en: "Crear libro manualmente"

```javascript
<button onClick={() => setStep('manual')}>
  Crear libro manualmente
</button>
```

El estado `step` cambia de `'search'` a `'manual'`, y React muestra el formulario.

#### 2. Llenar el Formulario

Usuario ingresa:
- Título: "El Señor de los Anillos"
- Autor: "J.R.R. Tolkien"
- Páginas: 1178
- Formato: Físico
- ISBN: "978-0-618-64015-7"

Cada campo tiene un evento `onChange`:

```javascript
<input
  name="title"
  value={bookForm.title}
  onChange={handleFormChange}
/>
```

```javascript
const handleFormChange = (e) => {
  const { name, value } = e.target
  
  // Actualizar el campo específico
  setBookForm(prev => ({
    ...prev,
    [name]: value
  }))

  // Limpiar error de validación si existía
  if (formErrors[name]) {
    setFormErrors(prev => ({
      ...prev,
      [name]: ''
    }))
  }
}
```

#### 3. Validación del Formulario

Usuario hace clic en: "Crear y agregar libro"

Se ejecuta `handleCreateBook()`:

```javascript
const handleCreateBook = async (e) => {
  e.preventDefault() // Evitar recarga de página
  
  // PASO 1: Validar formulario
  if (!validateBookForm()) {
    // Si hay errores, no continuar
    // Los errores ya se muestran en la UI
    return
  }

  // ... continúa con la creación
}
```

La validación verifica:

```javascript
const validateBookForm = () => {
  const errors = {}

  // Validar título (requerido)
  if (!validateRequired(bookForm.title)) {
    errors.title = 'El título es requerido'
  }

  // Validar autor (requerido)
  if (!validateRequired(bookForm.author)) {
    errors.author = 'El autor es requerido'
  }

  // Validar páginas (requerido y número > 0)
  if (!validateRequired(bookForm.totalPages)) {
    errors.totalPages = 'El número de páginas es requerido'
  } else if (isNaN(bookForm.totalPages) || parseInt(bookForm.totalPages) <= 0) {
    errors.totalPages = 'Debe ser un número mayor a 0'
  }

  // Validar ISBN (requerido)
  if (!validateRequired(bookForm.isbn)) {
    errors.isbn = 'El ISBN es requerido'
  }

  setFormErrors(errors)
  
  // Retornar true solo si NO hay errores
  return Object.keys(errors).length === 0
}
```

Si hay errores, estos se muestran bajo cada campo con la clase `is-invalid`.

#### 4. Creación del Libro (Paso 1 de 2)

```javascript
// Preparar datos para la API
const bookData = {
  title: bookForm.title.trim(),
  author: bookForm.author.trim(),
  totalPages: parseInt(bookForm.totalPages),
  format: bookForm.format,
  isbn: bookForm.isbn.trim()
}

// PASO 1: Crear el libro en el sistema
const createResult = await booksService.createBookInAPI(bookData)
```

**En booksService:**

```javascript
async createBookInAPI(bookData) {
  try {
    // PASO 1: Transformar al formato de la API
    const apiBookData = this.mapBookToAPI(bookData)
    // Resultado: { titulo, autor, paginas, isbn, formato }

    // PASO 2: Hacer petición POST
    const response = await fetch(
      'http://localhost:8070/libro',
      {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(apiBookData)
      }
    )

    const data = await response.json()

    if (response.ok) {
      // PASO 3: Transformar respuesta a formato frontend
      const mappedBook = this.mapBookFromAPI(data)
      return { success: true, data: mappedBook }
    }

    return { success: false, error: data.message }
  } catch (error) {
    return { success: false, error: 'Error de conexión' }
  }
}
```

**IMPORTANTE:** En este punto, el libro YA EXISTE en la base de datos, pero **NO está vinculado al usuario**.

#### 5. Vinculación con el Usuario (Paso 2 de 2)

```javascript
if (createResult.success) {
  // PASO 2: Vincular el libro recién creado al usuario
  const linkResult = await booksService.linkUserToBook(
    createResult.data.id,  // ID del libro que acabamos de crear
    userId
  )

  if (linkResult.success) {
    // TODO SALIÓ BIEN
    onBookAdded(linkResult.data)
    onHide()
    resetModal()
  } else {
    // Libro creado pero no vinculado
    alert('Libro creado pero error al agregarlo a tu biblioteca')
  }
}
```

### ¿Por qué dos pasos?

La arquitectura del backend separa:

1. **Tabla `Libro`**: Todos los libros del sistema (compartidos)
2. **Tabla `LibroUsuario`**: Relaciones entre libros y usuarios

Esto permite que:
- Un libro exista una sola vez en el sistema
- Múltiples usuarios puedan tener el mismo libro
- No se dupliquen datos innecesariamente

### Diagrama del Flujo Completo

```
Usuario
  ↓
Llena formulario
  ↓
Hace clic en "Crear"
  ↓
validateBookForm()
  ↓ (si es válido)
createBookInAPI()
  ↓
POST /libro (crea libro en BD)
  ↓
Backend retorna: { id: 123, titulo: "...", ... }
  ↓
linkUserToBook(123, userId)
  ↓
POST /libro/123/usuarios/1 (crea relación)
  ↓
Backend retorna: { id, libro, idUsuario }
  ↓
onBookAdded(libro)
  ↓
Library actualiza estado
  ↓
React re-renderiza
  ↓
Usuario ve el nuevo libro
```

---

## Flujo 4: Eliminar un Libro

### Escenario
El usuario quiere quitar un libro de su biblioteca.

### Paso a Paso Técnico

#### 1. Abrir Menú de Opciones

En el BookCard, el usuario hace clic en el botón de tres puntos:

```javascript
<button 
  type="button"
  data-bs-toggle="dropdown"
>
  <i className="bi-three-dots-vertical"></i>
</button>
```

Aparece un dropdown con la opción: "Eliminar de biblioteca"

#### 2. Confirmación

Usuario hace clic en "Eliminar de biblioteca":

```javascript
<button 
  className="dropdown-item text-danger"
  onClick={handleRemove}
>
  <i className="bi-trash me-2"></i>
  Eliminar de biblioteca
</button>
```

Se ejecuta `handleRemove()`:

```javascript
const handleRemove = async () => {
  // PASO 1: Pedir confirmación
  const confirmMessage = '¿Estás seguro de que quieres eliminar este libro de tu biblioteca?'
  
  if (!window.confirm(confirmMessage)) {
    return // Usuario canceló
  }

  setIsLoading(true)
  
  try {
    // PASO 2: Obtener ID del usuario
    const userId = authService.getCurrentUserId()

    if (!userId) {
      alert('No se pudo obtener el ID del usuario')
      setIsLoading(false)
      return
    }

    // PASO 3: Desvincular libro
    const result = await booksService.unlinkUserFromBook(book.id, userId)

    if (result.success) {
      // PASO 4: Notificar al padre para actualizar la lista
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
```

#### 3. Servicio: unlinkUserFromBook()

```javascript
async unlinkUserFromBook(bookId, userId) {
  try {
    // Hacer petición DELETE
    const response = await fetch(
      `http://localhost:8070/libro/${bookId}/usuarios/${userId}`,
      {
        method: 'DELETE',
        headers: this.getAuthHeaders()
      }
    )

    // Si la respuesta es OK (200-299), retornar éxito
    return response.ok 
      ? { success: true } 
      : { success: false, error: 'Error al desvincular libro' }
  } catch (error) {
    return { success: false, error: 'Error de conexión' }
  }
}
```

#### 4. Actualización en Library

Cuando `onRemove(book.id)` se ejecuta:

```javascript
const handleBookRemoved = (bookId) => {
  // Filtrar el libro eliminado del array
  setBooks(prev => prev.filter(book => book.id !== bookId))
}
```

React re-renderiza y el libro desaparece de la pantalla.

### IMPORTANTE: ¿Se elimina el libro del sistema?

**NO**. Solo se elimina la **relación** entre el libro y el usuario.

- El libro sigue existiendo en la tabla `Libro`
- Otros usuarios pueden seguir teniéndolo
- Si el usuario lo busca de nuevo, puede volver a agregarlo

Para eliminar completamente un libro del sistema, necesitarías un endpoint diferente y permisos de administrador.

---

## Flujo 5: Iniciar Sesión de Lectura

### Escenario
El usuario hace clic en "Leer" en un BookCard para comenzar una sesión de lectura.

### Paso a Paso Técnico

#### 1. Click en "Leer"

```javascript
<button onClick={handleStartReading}>
  <i className="bi-book-open me-1"></i>
  Leer
</button>
```

#### 2. Iniciar Sesión en el Backend

```javascript
const handleStartReading = async (e) => {
  e.preventDefault()
  setIsLoading(true)

  try {
    // PASO 1: Llamar al servicio
    const result = await booksService.startReadingSession(book.id)

    if (result.success) {
      // PASO 2: Navegar a la página de sesiones
      navigate('/app/sessions', {
        state: {
          focusBook: book.id,  // Para enfocar este libro
          autoStart: true       // Para iniciar automáticamente
        }
      })
    } else {
      alert('Error al iniciar sesión: ' + result.error)
      setIsLoading(false)
    }
  } catch (error) {
    alert('Error al iniciar la sesión de lectura')
    setIsLoading(false)
  }
}
```

#### 3. Servicio: startReadingSession()

```javascript
async startReadingSession(bookId) {
  try {
    // PASO 1: Obtener usuario actual
    const user = this.getUserFromStorage()
    if (!user || !user.id) {
      return { success: false, error: 'Usuario no encontrado en sesión' }
    }

    // PASO 2: Hacer petición POST
    const response = await fetch(
      'http://localhost:8070/sesion-lectura/iniciar',
      {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          idLibro: bookId,
          idUsuario: user.id
        })
      }
    )

    if (response.ok || response.status === 201) {
      const data = await response.json()
      
      // PASO 3: Transformar sesión a formato frontend
      const mappedSession = this.mapSessionFromAPI(data)
      return { success: true, data: mappedSession }
    }

    const data = await response.json()
    return { success: false, error: data.message }
  } catch (error) {
    return { success: false, error: 'Error de conexión' }
  }
}
```

#### 4. Navegación a Sessions

`navigate()` es un hook de React Router que redirige al usuario:

```javascript
navigate('/app/sessions', {
  state: {
    focusBook: book.id,
    autoStart: true
  }
})
```

El componente `Sessions.jsx` recibe estos datos y:
1. Busca la sesión activa para este libro
2. Muestra el cronómetro de lectura
3. Permite al usuario registrar su progreso

### ¿Qué pasa en el backend?

Cuando se llama a `/sesion-lectura/iniciar`, el backend:

1. Verifica que el libro y el usuario existan
2. Crea un registro en la tabla `SesionLectura`:
   ```sql
   INSERT INTO sesion_lectura (
     id_libro,
     id_usuario,
     fecha_hora_inicio,
     pag_inicio,
     pag_fin,
     tiempo_lectura_seg
   ) VALUES (
     123,           -- ID del libro
     1,             -- ID del usuario
     NOW(),         -- Fecha y hora actual
     1,             -- Página inicial (por defecto 1)
     0,             -- Página final (aún no termina)
     0              -- Tiempo aún no registrado
   )
   ```
3. Retorna la sesión creada con su ID

Más tarde, cuando el usuario termina de leer y hace clic en "Guardar", se llama a `endReadingSession()` que actualiza este registro con:
- Página final donde terminó
- Tiempo total de lectura en segundos

---

## Conexión con Colecciones

### ¿Qué son las colecciones?

Las colecciones son como **carpetas** donde agrupas libros por categoría. Por ejemplo:
- "Ciencia Ficción"
- "Pendientes por leer"
- "Favoritos de 2024"

### Relación entre Libros y Colecciones

```
┌─────────┐         ┌──────────────┐         ┌────────────┐
│  Libro  │◄───────►│ LibroColeccion│◄───────►│ Colección  │
└─────────┘  N : M  └──────────────┘  N : 1  └────────────┘
```

Un libro puede estar en múltiples colecciones, y una colección puede tener múltiples libros.

### Flujo: Agregar Libro a Colección

1. Usuario abre una colección (CollectionDetail.jsx)
2. Hace clic en "Agregar libros"
3. Se abre AddBooksToCollectionModal
4. Selecciona libros de su biblioteca
5. Hace clic en "Agregar seleccionados"
6. Por cada libro seleccionado:
   ```javascript
   await booksService.addBookToCollection(collectionId, book.id)
   ```
7. El backend crea registros en `LibroColeccion`
8. La UI se actualiza mostrando los libros en la colección

### Flujo: Quitar Libro de Colección

1. Usuario está viendo una colección
2. En un BookCard, hace clic en menú → "Quitar de colección"
3. Se ejecuta:
   ```javascript
   await booksService.removeBookFromCollection(collectionId, book.id)
   ```
4. El backend elimina el registro de `LibroColeccion`
5. El libro desaparece de la colección
6. **IMPORTANTE:** El libro sigue en la biblioteca del usuario

---

## Manejo de Errores

### Tipos de Errores y Cómo se Manejan

#### 1. Error de Red (Sin Internet)

**Qué pasa:**
```javascript
try {
  const response = await fetch(...)
} catch (error) {
  // Error capturado aquí
  return { success: false, error: 'Error de conexión' }
}
```

**Resultado:** Usuario ve mensaje "Error de conexión"

#### 2. Error de Autenticación (401)

**Qué pasa:**
- Token expiró o es inválido
- Backend responde con código 401
- `response.ok` es `false`

**Resultado:** Usuario debe volver a iniciar sesión

#### 3. Error de Validación (400)

**Qué pasa:**
- Datos inválidos enviados al backend
- Ej: ISBN ya existe, campos requeridos faltantes

**Resultado:** Backend retorna mensaje específico que se muestra al usuario

#### 4. Error del Servidor (500)

**Qué pasa:**
- Error interno del backend
- Base de datos caída
- Bug en el código del servidor

**Resultado:** Usuario ve mensaje genérico de error

### Estrategia de Manejo

```javascript
// 1. Try-Catch general
try {
  // Código que puede fallar
} catch (error) {
  // Capturar errores inesperados
  console.error('Error:', error)
  return { success: false, error: 'Error inesperado' }
} finally {
  // Siempre ejecutar (ej: desactivar spinner)
  setIsLoading(false)
}

// 2. Validación de respuesta
if (response.ok) {
  // Proceso exitoso
} else {
  // Proceso fallido pero controlado
  return { success: false, error: data.message }
}

// 3. Estados de carga
setIsLoading(true)  // Antes de la operación
// ... operación ...
setIsLoading(false) // Después (en finally)
```

---

## Resumen para Estudiar

### Conceptos Clave que Debes Entender

#### 1. **Separación de Responsabilidades**

- **Componentes (React):** Solo manejan UI y eventos del usuario
- **Servicios:** Manejan comunicación con API y transformación de datos
- **Backend (API):** Maneja lógica de negocio y base de datos

#### 2. **Flujo de Datos Unidireccional**

```
Usuario → Evento → Handler → Servicio → API
                                ↓
UI ← Re-render ← Estado ← Respuesta ← API
```

#### 3. **Estado en React**

```javascript
const [books, setBooks] = useState([])
//     valor   función      valor inicial
```

- `books`: Variable de solo lectura
- `setBooks(nuevoValor)`: Función para actualizar
- Cuando cambias el estado, React re-renderiza automáticamente

#### 4. **Async/Await para Peticiones**

```javascript
async function getData() {
  const result = await apiCall()  // Espera la respuesta
  console.log(result)              // Se ejecuta después
}
```

Sin `await`, el código continuaría antes de recibir la respuesta.

#### 5. **Transformación de Datos (Mapeo)**

Es necesario porque:
- Backend usa estructura diferente que frontend
- Diferentes lenguajes (Java vs JavaScript)
- Optimización: Solo enviar/recibir datos necesarios

### Puntos Críticos a Recordar

✅ **Autenticación**
- Cada petición necesita el token JWT
- Se obtiene de `localStorage` cuando el usuario inicia sesión
- Se incluye en header `Authorization: Bearer ${token}`

✅ **Dos Pasos para Crear Libro**
1. `createBookInAPI()` - Crea el libro en el sistema
2. `linkUserToBook()` - Lo vincula al usuario

✅ **Diferencia entre Eliminar y Desvincular**
- **Desvincular:** Quita la relación usuario-libro (libro sigue existiendo)
- **Eliminar:** Borraría el libro del sistema (no implementado)

✅ **Filtrado Local vs Remoto**
- **Local:** Traer todos los datos una vez y filtrar en el navegador
- **Remoto:** Cada búsqueda hace una petición al servidor
- Usamos filtrado local en búsqueda de libros por simplicidad

✅ **Callbacks (onBookAdded, onRemove)**
Son funciones que el componente hijo llama para notificar al padre:
```javascript
// En Library (padre):
<AddBookModal onBookAdded={handleBookAdded} />

// En AddBookModal (hijo):
onBookAdded(newBook) // Llama la función del padre
```

### Flujos que Debes Poder Explicar

1. **¿Qué pasa cuando cargas la página Library?**
   - useEffect se ejecuta
   - Llama loadBooks()
   - Obtiene userId
   - Llama getUserBooksByUserId()
   - API retorna libros
   - Se transforman con mapBookFromAPI()
   - Se actualizan en el estado
   - React renderiza BookCards

2. **¿Cómo se agrega un libro existente?**
   - Usuario busca libro
   - Encuentra resultado
   - Hace clic en "Agregar"
   - Llama linkUserToBook()
   - API crea relación LibroUsuario
   - Retorna libro vinculado
   - Se agrega al estado de Library
   - Aparece en la UI

3. **¿Cómo funciona la creación manual?**
   - Usuario llena formulario
   - Se valida con validateBookForm()
   - Si es válido, llama createBookInAPI()
   - API crea libro con nuevo ID
   - Luego llama linkUserToBook() con ese ID
   - API vincula libro al usuario
   - Se agrega al estado de Library
   - Aparece en la UI

### Estructura de Archivos a Memorizar

```
src/
├── services/
│   └── booksService.js     ← Comunicación con API
├── pages/app/
│   └── Library.jsx         ← Página principal de biblioteca
└── components/app/
    ├── BookCard.jsx        ← Tarjeta de libro individual
    └── AddBookModal.jsx    ← Modal para agregar/crear libros
```

### Preguntas de Autoevaluación

1. ¿Por qué necesitamos funciones de mapeo?
2. ¿Qué hace exactamente `useState`?
3. ¿Para qué sirve el patrón `{ success, data, error }`?
4. ¿Por qué `linkUserToBook` y `unlinkUserFromBook` necesitan dos IDs?
5. ¿Cuál es la diferencia entre eliminar un libro de la biblioteca y eliminarlo del sistema?
6. ¿Por qué usamos `try-catch` en las peticiones?
7. ¿Qué información lleva el token JWT?
8. ¿Qué pasa si el token expira durante una operación?

---

## Conclusión

El flujo de gestión de libros en Bibliofilia sigue un patrón consistente:

1. **Usuario interactúa** con la UI
2. **Componente maneja** el evento
3. **Servicio procesa** la petición
4. **API responde** con datos
5. **Servicio transforma** los datos
6. **Componente actualiza** el estado
7. **React renderiza** los cambios

Este patrón se repite en todos los flujos: agregar, eliminar, crear, buscar, etc.

Lo más importante es entender:
- **Dónde** ocurre cada operación (componente, servicio, API)
- **Por qué** se hace de esa manera
- **Cómo** fluyen los datos de un lugar a otro

¡Con este documento deberías poder explicar cualquier flujo de libros en la aplicación! 🎉📚

