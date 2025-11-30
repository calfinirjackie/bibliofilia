# FLUJO COMPLETO DE COLECCIONES - Bibliofilia

## Índice
1. [Introducción](#introducción)
2. [Estructura general de archivos](#estructura-general-de-archivos)
3. [Flujo completo: Ver todas las colecciones](#flujo-completo-ver-todas-las-colecciones)
4. [Flujo completo: Crear una colección](#flujo-completo-crear-una-colección)
5. [Flujo completo: Ver detalle de una colección](#flujo-completo-ver-detalle-de-una-colección)
6. [Flujo completo: Agregar libros a una colección](#flujo-completo-agregar-libros-a-una-colección)
7. [Flujo completo: Quitar un libro de una colección](#flujo-completo-quitar-un-libro-de-una-colección)
8. [Flujo completo: Eliminar una colección](#flujo-completo-eliminar-una-colección)
9. [Cómo se conectan los componentes](#cómo-se-conectan-los-componentes)
10. [Manejo de errores y casos borde](#manejo-de-errores-y-casos-borde)
11. [Resumen para estudiar](#resumen-para-estudiar)

---

## Introducción

El **sistema de colecciones** de Bibliofilia permite a los usuarios organizar sus libros en grupos temáticos. Por ejemplo, un usuario puede crear colecciones como "Ciencia Ficción", "Reto 2024", "Favoritos", etc.

**Conceptos clave:**
- Una **colección** es simplemente un grupo de libros con un nombre y una descripción opcional
- Los libros NO se duplican: siguen existiendo en la biblioteca del usuario
- Una colección solo crea una "relación" entre el usuario, la colección y los libros
- Un mismo libro puede estar en múltiples colecciones
- Eliminar una colección NO elimina los libros de la biblioteca

---

## Estructura general de archivos

El módulo de colecciones está compuesto por los siguientes archivos:

### Páginas principales (src/pages/app/)
```
Collections.jsx         → Página que lista todas las colecciones del usuario
CollectionDetail.jsx    → Página que muestra el detalle de una colección específica
```

### Componentes auxiliares (src/components/app/)
```
CreateCollectionModal.jsx          → Modal para crear una nueva colección
AddBooksToCollectionModal.jsx      → Modal para agregar libros a una colección
BookCard.jsx                        → Tarjeta que muestra un libro (usado en varias partes)
```

### Servicio (src/services/)
```
booksService.js         → Contiene todas las funciones para comunicarse con el backend
                          relacionadas con colecciones y libros
```

### Funciones del servicio relacionadas con colecciones:
- `getUserCollections()` - Obtiene todas las colecciones del usuario
- `createCollection(data)` - Crea una nueva colección
- `getCollectionBooks(collectionId)` - Obtiene los libros de una colección
- `deleteCollection(collectionId)` - Elimina una colección
- `addBookToCollection(collectionId, bookId)` - Agrega un libro a una colección
- `removeBookFromCollection(collectionId, bookId)` - Quita un libro de una colección

---

## Flujo completo: Ver todas las colecciones

### Descripción general
Cuando el usuario entra a la página `/app/collections`, se muestran todas sus colecciones en formato de tarjetas.

### Flujo paso a paso

#### 1. Usuario navega a la página
- El usuario hace clic en "Colecciones" en el menú lateral
- React Router carga el componente `Collections.jsx`
- URL: `/app/collections`

#### 2. El componente se monta (useEffect)
```javascript
useEffect(() => {
  loadCollections()
}, [])
```
- Se ejecuta `loadCollections()` automáticamente al cargar la página
- Esto solo ocurre UNA vez cuando el componente se monta

#### 3. Se activa el estado de carga
```javascript
setIsLoading(true)
setError('')
```
- `isLoading` cambia a `true`, lo que hace que se muestre un spinner en la UI
- Se limpia cualquier error anterior

#### 4. Se llama al servicio
```javascript
const result = await booksService.getUserCollections()
```

**¿Qué pasa dentro del servicio?**

a) **Se obtiene el usuario actual:**
```javascript
const user = this.getUserFromStorage()  // Lee de localStorage
```

b) **Se hace la petición al backend:**
```javascript
const response = await fetch(`${API_BASE_URL}/coleccion/usuarios/${user.id}`, {
  headers: this.getAuthHeaders(),  // Incluye el token de autenticación
})
```

c) **El backend responde:**
- Si hay colecciones: devuelve un array con todas las colecciones del usuario
- Si no hay colecciones: devuelve un array vacío
- Si hay error: devuelve un mensaje de error

d) **Se transforman los datos:**
```javascript
const mappedCollections = data.map(collection => {
  return this.mapCollectionFromAPI(collection)
})
```
Esto convierte el formato de la API (con nombres como `idColeccion`, `nombre`) al formato del frontend (con nombres como `id`, `name`).

**Mapeo de datos:**
```
API → Frontend
idColeccion → id
nombre → name
libros → books (array)
usuario.idUsuario → userId
```

#### 5. Se actualiza el estado con las colecciones
```javascript
if (result.success) {
  setCollections(result.data)  // Guardamos las colecciones en el estado
}
```

#### 6. Se desactiva el estado de carga
```javascript
setIsLoading(false)
```
- El spinner desaparece
- Se muestran las colecciones

#### 7. React renderiza la UI

**Si hay colecciones:**
```jsx
<div className="row">
  {collections.map((collection) => (
    <div key={collection.id}>
      {/* Tarjeta de la colección */}
    </div>
  ))}
</div>
```
- Se crea una tarjeta por cada colección
- Cada tarjeta muestra: nombre, descripción, vista previa de libros, fecha de creación
- Incluye un botón "Ver colección" que lleva a la página de detalle

**Si NO hay colecciones:**
```jsx
<div className="text-center">
  <h3>Aún no tienes colecciones</h3>
  <button onClick={() => setShowCreateModal(true)}>
    Crear primera colección
  </button>
</div>
```

### Datos que se muestran en cada tarjeta
- **Nombre de la colección** (ej: "Ciencia Ficción")
- **Descripción** (si existe)
- **Vista previa de libros** (primeros 3 libros)
- **Contador** (si hay más de 3: "+2 más")
- **Fecha de creación**
- **Menú de opciones** (botón de tres puntos) con opción para eliminar

### Diagramas de flujo

```
USUARIO → Collections.jsx → loadCollections() → booksService.getUserCollections()
                                                         ↓
                                                  Fetch al backend
                                                         ↓
                                                  GET /coleccion/usuarios/{userId}
                                                         ↓
                                                  Backend responde con array
                                                         ↓
                                                  Mapeo de datos (API → Frontend)
                                                         ↓
                                                  { success: true, data: [...] }
                                                         ↓
Collections.jsx ← setCollections(data) ←────────────────┘
       ↓
React renderiza tarjetas
```

---

## Flujo completo: Crear una colección

### Descripción general
El usuario puede crear una nueva colección haciendo clic en el botón "Crear colección", lo que abre un modal donde ingresa el nombre y la descripción.

### Flujo paso a paso

#### 1. Usuario hace clic en "Crear colección"
```javascript
onClick={() => setShowCreateModal(true)}
```
- Esto cambia el estado `showCreateModal` a `true`
- El modal `CreateCollectionModal` se hace visible

#### 2. Se renderiza el modal
```jsx
<CreateCollectionModal
  show={showCreateModal}
  onHide={() => setShowCreateModal(false)}
  onCollectionCreated={handleCollectionCreated}
/>
```

**Props que recibe el modal:**
- `show`: booleano que indica si debe mostrarse
- `onHide`: función para cerrar el modal
- `onCollectionCreated`: función que se ejecuta cuando se crea la colección

#### 3. Usuario completa el formulario

**Campo: Nombre (obligatorio)**
```jsx
<input
  type="text"
  name="name"
  value={formData.name}
  onChange={handleChange}
  required
  maxLength={100}
/>
```

**Campo: Descripción (opcional)**
```jsx
<textarea
  name="description"
  value={formData.description}
  onChange={handleChange}
  maxLength={500}
/>
```

**¿Qué pasa cuando el usuario escribe?**
```javascript
const handleChange = (e) => {
  const { name, value } = e.target
  
  // Actualizamos el campo que cambió
  setFormData(prev => ({
    ...prev,
    [name]: value
  }))

  // Si ese campo tenía un error, lo limpiamos
  if (errors[name]) {
    setErrors(prev => ({
      ...prev,
      [name]: ''
    }))
  }
}
```

#### 4. Usuario hace clic en "Crear colección"
```javascript
<form onSubmit={handleSubmit}>
```
- Se ejecuta la función `handleSubmit`

#### 5. Se valida el formulario
```javascript
const validateForm = () => {
  const newErrors = {}

  if (!validateRequired(formData.name)) {
    newErrors.name = 'El nombre de la colección es requerido'
  }

  setErrors(newErrors)
  return Object.keys(newErrors).length === 0
}
```
- Si el nombre está vacío, se muestra un error y NO se envía
- Si todo está bien, continúa el proceso

#### 6. Se preparan los datos
```javascript
const collectionData = {
  name: formData.name.trim(),  // Elimina espacios en blanco
  description: formData.description.trim() || null
}
```

#### 7. Se llama al servicio
```javascript
const result = await booksService.createCollection(collectionData)
```

**¿Qué pasa dentro del servicio?**

a) **Se transforman los datos al formato de la API:**
```javascript
const apiCollectionData = this.mapCollectionToAPI(collectionData)
```

**Mapeo de datos:**
```
Frontend → API
name → nombre
description → descripcion (opcional)
```

b) **Se obtiene el usuario actual y se agrega a los datos:**
```javascript
const user = this.getUserFromStorage()
// Se agrega al objeto: usuario: { idUsuario: user.id }
```

c) **Se hace la petición al backend:**
```javascript
const response = await fetch(`${API_BASE_URL}/coleccion`, {
  method: 'POST',
  headers: this.getAuthHeaders(),
  body: JSON.stringify(apiCollectionData),
})
```

d) **El backend responde:**
- Si tiene éxito: devuelve la colección creada con su nuevo ID
- Si falla: devuelve un mensaje de error

e) **Se transforma la respuesta:**
```javascript
const mappedCollection = this.mapCollectionFromAPI(data)
return { success: true, data: mappedCollection }
```

#### 8. Se actualiza el estado en Collections.jsx
```javascript
const handleCollectionCreated = (newCollection) => {
  // Agregamos la nueva colección al inicio del array
  setCollections(prev => [newCollection, ...prev])
  
  // Cerramos el modal
  setShowCreateModal(false)
}
```

#### 9. React actualiza la UI
- El modal se cierra
- La nueva colección aparece en la lista (al principio)
- Todo sin recargar la página

### Ejemplo de datos

**Datos que ingresa el usuario:**
```javascript
{
  name: "Ciencia Ficción",
  description: "Libros de ciencia ficción y fantasía"
}
```

**Datos enviados al backend:**
```javascript
{
  nombre: "Ciencia Ficción",
  descripcion: "Libros de ciencia ficción y fantasía",
  usuario: {
    idUsuario: 5
  }
}
```

**Respuesta del backend:**
```javascript
{
  idColeccion: 42,
  nombre: "Ciencia Ficción",
  descripcion: "Libros de ciencia ficción y fantasía",
  usuario: {
    idUsuario: 5
  },
  libros: [],
  createdAt: "2024-03-15T10:30:00Z"
}
```

**Datos transformados para el frontend:**
```javascript
{
  id: 42,
  name: "Ciencia Ficción",
  description: "Libros de ciencia ficción y fantasía",
  userId: 5,
  books: [],
  bookCount: 0,
  createdAt: "2024-03-15T10:30:00Z"
}
```

### Diagrama de flujo

```
USUARIO hace clic en "Crear colección"
       ↓
setShowCreateModal(true)
       ↓
Modal CreateCollectionModal se muestra
       ↓
Usuario completa formulario
       ↓
Usuario hace clic en "Crear"
       ↓
handleSubmit() → validateForm()
       ↓
¿Es válido? → NO → Mostrar errores, NO enviar
       ↓ SÍ
booksService.createCollection(data)
       ↓
Mapear datos: Frontend → API
       ↓
POST /coleccion
       ↓
Backend crea la colección
       ↓
Backend responde con colección + ID
       ↓
Mapear datos: API → Frontend
       ↓
{ success: true, data: collection }
       ↓
handleCollectionCreated(collection)
       ↓
setCollections([nueva, ...anteriores])
       ↓
setShowCreateModal(false)
       ↓
React actualiza UI
```

---

## Flujo completo: Ver detalle de una colección

### Descripción general
Cuando el usuario hace clic en "Ver colección" desde la lista, se navega a una página que muestra todos los libros dentro de esa colección específica.

### Flujo paso a paso

#### 1. Usuario hace clic en "Ver colección"
```jsx
<Link to={`/app/collections/${collection.id}`}>
  Ver colección
</Link>
```
- React Router navega a `/app/collections/42` (ejemplo con ID 42)
- Se carga el componente `CollectionDetail.jsx`

#### 2. El componente extrae el ID de la URL
```javascript
const { id } = useParams()  // id = "42"
```
- `useParams()` es un hook de React Router
- Extrae el parámetro `:id` de la URL

#### 3. El componente se monta (useEffect)
```javascript
useEffect(() => {
  loadCollection()
}, [id])
```
- Se ejecuta `loadCollection()` automáticamente
- Si el ID cambia (usuario navega a otra colección), se vuelve a ejecutar

#### 4. Se activa el estado de carga
```javascript
setIsLoading(true)
setError('')
```

#### 5. Primera llamada: Obtener metadata de la colección
```javascript
const collectionsResult = await booksService.getUserCollections()
```

**¿Por qué esta llamada?**
- Necesitamos el nombre y la descripción de la colección
- El endpoint de libros solo devuelve los libros, no los metadatos
- Por eso primero obtenemos TODAS las colecciones

#### 6. Se busca la colección específica
```javascript
const collectionMetadata = collectionsResult.data.find(
  c => c.id === parseInt(id)  // Convertimos el ID de string a número
)
```

**¿Qué devuelve?**
```javascript
{
  id: 42,
  name: "Ciencia Ficción",
  description: "Libros de ciencia ficción y fantasía",
  userId: 5,
  books: [...],  // Puede tener libros o estar vacío
  bookCount: 5,
  createdAt: "2024-03-15T10:30:00Z"
}
```

#### 7. Validación: ¿Se encontró la colección?
```javascript
if (!collectionMetadata) {
  setError('Colección no encontrada')
  setIsLoading(false)
  return
}
```
- Si el ID no corresponde a ninguna colección del usuario, se muestra un error

#### 8. Segunda llamada: Obtener los libros de la colección
```javascript
const booksResult = await booksService.getCollectionBooks(id)
```

**¿Qué pasa dentro del servicio?**

a) **Se hace la petición al backend:**
```javascript
const response = await fetch(`${API_BASE_URL}/coleccion/${collectionId}/libros`, {
  headers: this.getAuthHeaders(),
})
```

b) **El backend responde:**
```javascript
[
  {
    idLibroUsuario: 10,
    libro: {
      idLibro: 3,
      titulo: "Fundación",
      autor: "Isaac Asimov",
      ...
    },
    estadoLectura: "IN_PROGRESS",
    formato: "DIGITAL",
    ...
  },
  // ... más libros
]
```

c) **Se transforman los libros:**
```javascript
const mappedBooks = books.map(book => this.mapBookFromAPI(book))
```

**Mapeo de datos de cada libro:**
```
API → Frontend
idLibroUsuario → id
libro.titulo → title
libro.autor → author
estadoLectura → readingStatus
formato → format
paginaActual → currentPage
libro.numeroPaginas → totalPages
```

#### 9. Se combinan los metadatos con los libros
```javascript
if (booksResult.success) {
  setCollection({
    ...collectionMetadata,  // nombre, descripción, etc.
    books: booksResult.data  // array de libros
  })
} else {
  // Si no hay libros (o dio error), mostrar colección vacía
  setCollection({
    ...collectionMetadata,
    books: []
  })
}
```

#### 10. Se desactiva el estado de carga
```javascript
setIsLoading(false)
```

#### 11. React renderiza la UI

**Breadcrumb de navegación:**
```jsx
<ol className="breadcrumb">
  <li><Link to="/app/collections">Colecciones</Link></li>
  <li className="active">{collection.name}</li>
</ol>
```

**Encabezado:**
```jsx
<h1>{collection.name}</h1>
<p>{collection.description}</p>
<p>{collection.books.length} libros</p>
<button onClick={() => setShowAddBooksModal(true)}>
  Agregar libros
</button>
```

**Grid de libros:**
```jsx
{collection.books.map((book) => (
  <BookCard
    book={book}
    onRemove={handleRemoveBook}
    showInCollection={true}
    collectionId={id}
  />
))}
```

### ¿Por qué dos llamadas a la API?

El backend de Bibliofilia no tiene un endpoint único que devuelva:
```
GET /coleccion/42  →  { id, nombre, descripcion, libros: [...] }
```

En su lugar, tenemos dos endpoints separados:
```
GET /coleccion/usuarios/{userId}  →  [todas las colecciones con metadata]
GET /coleccion/{collectionId}/libros  →  [solo los libros de una colección]
```

Por eso el frontend hace dos llamadas y las combina.

### Diagrama de flujo

```
USUARIO hace clic en "Ver colección"
       ↓
React Router navega a /app/collections/42
       ↓
CollectionDetail.jsx se monta
       ↓
useParams() extrae id = "42"
       ↓
loadCollection()
       ↓
LLAMADA 1: booksService.getUserCollections()
       ↓
GET /coleccion/usuarios/5
       ↓
Backend devuelve TODAS las colecciones del usuario
       ↓
find() busca la colección con id = 42
       ↓
¿Se encontró? → NO → Mostrar error "No encontrada"
       ↓ SÍ
Guardar metadata (nombre, descripción)
       ↓
LLAMADA 2: booksService.getCollectionBooks(42)
       ↓
GET /coleccion/42/libros
       ↓
Backend devuelve array de libros
       ↓
Mapear cada libro: API → Frontend
       ↓
Combinar: { ...metadata, books: [...] }
       ↓
setCollection(combinedData)
       ↓
React renderiza:
- Breadcrumb
- Nombre y descripción
- Contador de libros
- Grid de libros con BookCard
```

---

## Flujo completo: Agregar libros a una colección

### Descripción general
Desde la página de detalle de una colección, el usuario puede hacer clic en "Agregar libros" para abrir un modal que muestra todos sus libros disponibles (los que NO están en la colección) y seleccionar cuáles agregar.

### Flujo paso a paso

#### 1. Usuario hace clic en "Agregar libros"
```javascript
onClick={() => setShowAddBooksModal(true)}
```
- Esto cambia el estado `showAddBooksModal` a `true`
- El modal `AddBooksToCollectionModal` se hace visible

#### 2. Se renderiza el modal
```jsx
<AddBooksToCollectionModal
  show={showAddBooksModal}
  onHide={() => setShowAddBooksModal(false)}
  collection={collection}
  onBooksAdded={handleBooksAdded}
/>
```

**Props que recibe:**
- `show`: booleano que indica si debe mostrarse
- `onHide`: función para cerrar el modal
- `collection`: objeto completo de la colección (incluye nombre y libros actuales)
- `onBooksAdded`: función que se ejecuta cuando se agregan libros exitosamente

#### 3. El modal se monta (useEffect)
```javascript
useEffect(() => {
  if (show) {
    loadAvailableBooks()
  }
}, [show, collection])
```
- Se ejecuta `loadAvailableBooks()` cuando el modal se abre
- Se vuelve a ejecutar si cambia la colección

#### 4. Se cargan los libros disponibles

**Paso 4.1: Obtener el usuario actual**
```javascript
const userJson = localStorage.getItem('bibliofilia_user')
const user = JSON.parse(userJson)
```

**Paso 4.2: Obtener TODOS los libros del usuario**
```javascript
const result = await booksService.getUserBooksByUserId(user.id)
```

**¿Qué pasa dentro del servicio?**
```javascript
const response = await fetch(`${API_BASE_URL}/librousuario/usuario/${userId}`, {
  headers: this.getAuthHeaders(),
})
```
- Obtiene TODOS los libros de la biblioteca del usuario
- NO solo los de la colección

**Paso 4.3: Filtrar los libros que YA están en la colección**
```javascript
const collectionBookIds = collection.books.map(book => book.id) || []
const available = result.data.filter(book => !collectionBookIds.includes(book.id))
```

**Ejemplo:**
```javascript
// Libros del usuario: [1, 2, 3, 4, 5]
// Libros en la colección: [2, 4]
// Libros disponibles: [1, 3, 5]
```

**Paso 4.4: Guardar los libros disponibles**
```javascript
setAvailableBooks(available)
```

#### 5. React renderiza los libros disponibles

**Si HAY libros disponibles:**
```jsx
{availableBooks.map((book) => (
  <div className="card">
    <input
      type="checkbox"
      checked={selectedBooks.includes(book.id)}
      onChange={() => handleBookToggle(book.id)}
    />
    <strong>{book.title}</strong>
    <p>por {book.author}</p>
  </div>
))}
```

**Si NO hay libros disponibles:**
```jsx
<p>No tienes libros disponibles para agregar.
   Todos tus libros ya están incluidos.</p>
```

#### 6. Usuario selecciona libros

**Cuando marca un checkbox:**
```javascript
const handleBookToggle = (bookId) => {
  setSelectedBooks(prev => 
    prev.includes(bookId)
      ? prev.filter(id => id !== bookId)  // Si ya está, lo quitamos
      : [...prev, bookId]                 // Si no está, lo agregamos
  )
}
```

**Ejemplo de estado:**
```javascript
// Usuario marca libro 1: selectedBooks = [1]
// Usuario marca libro 3: selectedBooks = [1, 3]
// Usuario desmarca libro 1: selectedBooks = [3]
```

#### 7. Usuario hace clic en "Agregar X libros"
```javascript
onClick={handleAddBooks}
```

#### 8. Validación
```javascript
if (selectedBooks.length === 0) return
```
- Si no hay libros seleccionados, no hacer nada

#### 9. Se agregan los libros en paralelo

**Crear un array de promesas:**
```javascript
const addPromises = selectedBooks.map(bookId => 
  booksService.addBookToCollection(collection.id, bookId)
)
```

**Si el usuario seleccionó 3 libros, se crean 3 promesas:**
```javascript
[
  addBookToCollection(42, 1),
  addBookToCollection(42, 3),
  addBookToCollection(42, 5)
]
```

**Ejecutar todas en paralelo:**
```javascript
const results = await Promise.all(addPromises)
```

**¿Qué pasa dentro de cada llamada al servicio?**

a) **Se hace la petición al backend:**
```javascript
const response = await fetch(`${API_BASE_URL}/coleccion/${collectionId}/libros/${bookId}`, {
  method: 'POST',
  headers: this.getAuthHeaders(),
})
```

b) **El backend responde:**
```javascript
{
  id: 123,
  libro: { /* datos del libro */ },
  coleccion: { /* datos de la colección */ }
}
```

c) **Se transforma el libro:**
```javascript
const mappedBook = this.mapBookFromAPI(data.libro)
return { success: true, data: mappedBook }
```

#### 10. Se procesan los resultados

**Filtrar las operaciones exitosas:**
```javascript
const successful = results.filter(result => result.success)
```

**Filtrar las operaciones fallidas:**
```javascript
const failed = results.filter(result => !result.success)
```

**Si hubo éxitos:**
```javascript
if (successful.length > 0) {
  // Obtener los objetos completos de los libros agregados
  const addedBooks = availableBooks.filter(book => 
    selectedBooks.includes(book.id)
  )
  
  // Llamar al callback con los libros agregados
  onBooksAdded(addedBooks)
  
  // Limpiar la selección
  setSelectedBooks([])
}
```

**Si hubo fallos:**
```javascript
if (failed.length > 0) {
  setError(`Error al agregar ${failed.length} libro(s)`)
}
```

#### 11. Se actualiza el estado en CollectionDetail
```javascript
const handleBooksAdded = (addedBooks) => {
  // Agregamos los nuevos libros al array actual
  setCollection(prev => ({
    ...prev,
    books: [...prev.books, ...addedBooks]
  }))
  
  // Cerramos el modal
  setShowAddBooksModal(false)
}
```

#### 12. React actualiza la UI
- El modal se cierra
- Los nuevos libros aparecen en el grid
- El contador se actualiza automáticamente
- Todo sin recargar la página

### Ventaja de Promise.all()

En lugar de hacer esto (secuencial):
```javascript
await addBook(1)  // Espera 1 segundo
await addBook(3)  // Espera 1 segundo
await addBook(5)  // Espera 1 segundo
// Total: 3 segundos
```

Hacemos esto (paralelo):
```javascript
await Promise.all([
  addBook(1),  // Los 3 al mismo tiempo
  addBook(3),
  addBook(5)
])
// Total: 1 segundo
```

### Diagrama de flujo

```
USUARIO hace clic en "Agregar libros"
       ↓
setShowAddBooksModal(true)
       ↓
Modal AddBooksToCollectionModal se muestra
       ↓
useEffect detecta show = true
       ↓
loadAvailableBooks()
       ↓
Obtener usuario de localStorage
       ↓
booksService.getUserBooksByUserId(userId)
       ↓
GET /librousuario/usuario/5
       ↓
Backend devuelve TODOS los libros del usuario
       ↓
Filtrar: libros NO en la colección
       ↓
setAvailableBooks(filtered)
       ↓
React renderiza checkboxes
       ↓
USUARIO marca varios libros
       ↓
handleBookToggle() actualiza selectedBooks
       ↓
USUARIO hace clic en "Agregar X libros"
       ↓
handleAddBooks()
       ↓
Crear array de promesas (una por libro)
       ↓
Promise.all([...promesas...])
       ↓
POST /coleccion/42/libros/1 ─┐
POST /coleccion/42/libros/3  ├─→ En paralelo
POST /coleccion/42/libros/5 ─┘
       ↓
Backend crea las relaciones
       ↓
results = [success, success, success]
       ↓
Filtrar exitosas vs. fallidas
       ↓
¿Alguna exitosa? → SÍ → onBooksAdded(addedBooks)
       ↓
handleBooksAdded() en CollectionDetail
       ↓
setCollection({ ...prev, books: [...prev.books, ...added] })
       ↓
setShowAddBooksModal(false)
       ↓
React actualiza UI: nuevos libros en el grid
```

---

## Flujo completo: Quitar un libro de una colección

### Descripción general
Desde la página de detalle de una colección, cada libro tiene un botón "Quitar de colección" en su tarjeta BookCard. Al hacer clic, se quita el libro de la colección (pero sigue existiendo en la biblioteca del usuario).

### Flujo paso a paso

#### 1. Usuario hace clic en el botón de eliminar
- En el componente `BookCard`, hay un botón con un ícono de basura
- Este botón está dentro de un menú desplegable (dropdown)

```jsx
<button onClick={handleRemove}>
  <i className="bi-trash"></i>
  Quitar de colección
</button>
```

#### 2. Se ejecuta handleRemove en BookCard
```javascript
const handleRemove = async () => {
  // Mostrar confirmación
  const confirmMessage = showInCollection
    ? '¿Quieres quitar este libro de la colección?'
    : '¿Estás seguro de que quieres eliminar este libro de tu biblioteca?'

  if (!window.confirm(confirmMessage)) {
    return  // Usuario canceló
  }

  setIsLoading(true)
  
  // Como showInCollection = true, entra aquí:
  const result = await booksService.removeBookFromCollection(collectionId, book.id)
  
  if (result.success) {
    onRemove(book.id)  // Callback al componente padre
  } else {
    alert('Error: ' + result.error)
  }
  
  setIsLoading(false)
}
```

**Diferencia importante:**
- `showInCollection = true`: Quita de la colección (NO elimina de biblioteca)
- `showInCollection = false`: Elimina completamente de la biblioteca

#### 3. Se llama al servicio
```javascript
await booksService.removeBookFromCollection(collectionId, book.id)
```

**Parámetros:**
- `collectionId`: ID de la colección (ej: 42)
- `book.id`: ID del libro en la biblioteca del usuario (ej: 10)

**¿Qué pasa dentro del servicio?**

a) **Se hace la petición al backend:**
```javascript
const response = await fetch(`${API_BASE_URL}/coleccion/${collectionId}/libros/${bookId}`, {
  method: 'DELETE',
  headers: this.getAuthHeaders(),
})
```

b) **El backend procesa:**
- Busca la relación en la tabla `LibroColeccion` donde:
  - `coleccion_id = 42`
  - `libro_usuario_id = 10`
- Elimina esa fila de la tabla
- El libro sigue existiendo en la biblioteca del usuario
- La colección sigue existiendo

c) **El backend responde:**
- `200 OK` si se eliminó correctamente
- `404 Not Found` si no existe la relación
- `500 Error` si algo falló

d) **El servicio retorna:**
```javascript
return response.ok
  ? { success: true }
  : { success: false, error: 'Error al quitar libro' }
```

#### 4. Se ejecuta el callback onRemove

**En CollectionDetail.jsx:**
```javascript
const handleRemoveBook = (userBookId) => {
  // Actualizamos el estado quitando el libro del array
  setCollection(prev => ({
    ...prev,  // Mantenemos nombre, descripción, etc.
    books: prev.books.filter(book => book.id !== userBookId)
  }))
}
```

**¿Qué hace filter()?**
```javascript
// Antes:
books: [
  { id: 8, title: "Dune" },
  { id: 10, title: "Fundación" },
  { id: 15, title: "1984" }
]

// Después de quitar el libro con id = 10:
books: [
  { id: 8, title: "Dune" },
  { id: 15, title: "1984" }
]
```

#### 5. React actualiza la UI
- La tarjeta del libro desaparece del grid
- El contador de libros se actualiza automáticamente
- Todo sin recargar la página

### ¿Qué pasa con el libro eliminado?

**LO QUE SÍ pasa:**
- Se elimina la relación en la tabla `LibroColeccion`
- El libro desaparece de esta colección específica

**LO QUE NO pasa:**
- El libro NO se elimina de la tabla `LibroUsuario`
- El libro sigue en la biblioteca del usuario
- El libro puede estar en otras colecciones
- El usuario puede volver a agregarlo a esta colección

### Ejemplo visual

```
ANTES:
Colección "Ciencia Ficción" → [Dune, Fundación, 1984]
Biblioteca del usuario      → [Dune, Fundación, 1984, El Quijote, ...]

Usuario quita "Fundación" de la colección

DESPUÉS:
Colección "Ciencia Ficción" → [Dune, 1984]
Biblioteca del usuario      → [Dune, Fundación, 1984, El Quijote, ...]
                                     ↑
                                Sigue existiendo
```

### Diagrama de flujo

```
USUARIO hace clic en "Quitar de colección"
       ↓
window.confirm() muestra mensaje
       ↓
¿Confirma? → NO → No hacer nada
       ↓ SÍ
handleRemove() en BookCard
       ↓
booksService.removeBookFromCollection(42, 10)
       ↓
DELETE /coleccion/42/libros/10
       ↓
Backend elimina fila de LibroColeccion
       ↓
Backend responde 200 OK
       ↓
{ success: true }
       ↓
onRemove(10) → callback a CollectionDetail
       ↓
handleRemoveBook(10)
       ↓
setCollection({
  ...prev,
  books: prev.books.filter(b => b.id !== 10)
})
       ↓
React actualiza UI: libro desaparece del grid
```

---

## Flujo completo: Eliminar una colección

### Descripción general
Desde la página de colecciones, cada tarjeta tiene un menú de tres puntos con la opción "Eliminar". Al hacer clic, se elimina la colección completa (pero NO los libros que contenía).

### Flujo paso a paso

#### 1. Usuario hace clic en el menú de opciones
```jsx
<button data-bs-toggle="dropdown">
  <i className="bi-three-dots-vertical"></i>
</button>
<ul className="dropdown-menu">
  <li>
    <button onClick={() => handleDeleteCollection(collection.id)}>
      Eliminar
    </button>
  </li>
</ul>
```

#### 2. Se ejecuta handleDeleteCollection
```javascript
const handleDeleteCollection = async (collectionId) => {
  // Mostrar confirmación
  if (!window.confirm('¿Estás seguro de que quieres eliminar esta colección? Los libros no se eliminarán de tu biblioteca.')) {
    return  // Usuario canceló
  }

  try {
    const result = await booksService.deleteCollection(collectionId)
    
    if (result.success) {
      // Quitar la colección del estado local
      setCollections(prev => prev.filter(c => c.id !== collectionId))
    } else {
      alert('Error: ' + result.error)
    }
  } catch (error) {
    console.error(error)
    alert('Error al eliminar la colección')
  }
}
```

**Nota importante:** El mensaje de confirmación dice explícitamente que los libros NO se eliminarán.

#### 3. Se llama al servicio
```javascript
await booksService.deleteCollection(collectionId)
```

**¿Qué pasa dentro del servicio?**

a) **Se hace la petición al backend:**
```javascript
const response = await fetch(`${API_BASE_URL}/coleccion/${collectionId}`, {
  method: 'DELETE',
  headers: this.getAuthHeaders(),
})
```

b) **El backend procesa:**
- Busca la colección con el ID especificado
- Verifica que pertenezca al usuario actual (seguridad)
- Elimina todas las relaciones en `LibroColeccion` asociadas a esta colección
- Elimina la fila de la tabla `Coleccion`
- Los libros en `LibroUsuario` NO se tocan

c) **El backend responde:**
- `200 OK` si se eliminó correctamente
- `404 Not Found` si la colección no existe
- `403 Forbidden` si la colección no pertenece al usuario
- `500 Error` si algo falló

d) **El servicio retorna:**
```javascript
return response.ok
  ? { success: true }
  : { success: false, error: 'Error al eliminar colección' }
```

#### 4. Se actualiza el estado
```javascript
setCollections(prev => prev.filter(c => c.id !== collectionId))
```

**¿Qué hace filter()?**
```javascript
// Antes:
[
  { id: 10, name: "Favoritos" },
  { id: 42, name: "Ciencia Ficción" },
  { id: 58, name: "Reto 2024" }
]

// Después de eliminar la colección con id = 42:
[
  { id: 10, name: "Favoritos" },
  { id: 58, name: "Reto 2024" }
]
```

#### 5. React actualiza la UI
- La tarjeta de la colección desaparece
- Si era la última colección, se muestra el mensaje "Aún no tienes colecciones"
- Todo sin recargar la página

### ¿Qué pasa con los libros de la colección?

**LO QUE SÍ pasa:**
- Se elimina la fila de la tabla `Coleccion`
- Se eliminan todas las filas de `LibroColeccion` asociadas

**LO QUE NO pasa:**
- Los libros NO se eliminan de `LibroUsuario`
- Los libros siguen en la biblioteca del usuario
- Los libros pueden estar en otras colecciones (esas relaciones se mantienen)

### Ejemplo visual

```
ANTES:
Colecciones del usuario:
- Favoritos [Libro A, Libro B]
- Ciencia Ficción [Libro C, Libro D, Libro E]
- Reto 2024 [Libro D, Libro F]

Biblioteca del usuario:
[Libro A, Libro B, Libro C, Libro D, Libro E, Libro F]

Usuario elimina "Ciencia Ficción"

DESPUÉS:
Colecciones del usuario:
- Favoritos [Libro A, Libro B]
- Reto 2024 [Libro D, Libro F]

Biblioteca del usuario:
[Libro A, Libro B, Libro C, Libro D, Libro E, Libro F]
                    ↑              ↑              ↑
                    Siguen existiendo
                    
Nota: Libro D sigue en "Reto 2024"
```

### Diagrama de flujo

```
USUARIO hace clic en menú de 3 puntos
       ↓
USUARIO hace clic en "Eliminar"
       ↓
handleDeleteCollection(42)
       ↓
window.confirm() muestra advertencia
       ↓
¿Confirma? → NO → No hacer nada
       ↓ SÍ
booksService.deleteCollection(42)
       ↓
DELETE /coleccion/42
       ↓
Backend verifica permisos
       ↓
Backend elimina filas de LibroColeccion
       ↓
Backend elimina fila de Coleccion
       ↓
Backend responde 200 OK
       ↓
{ success: true }
       ↓
setCollections(prev.filter(c => c.id !== 42))
       ↓
React actualiza UI: tarjeta desaparece
```

---

## Cómo se conectan los componentes

### Jerarquía de componentes

```
App.jsx
  └─ AppLayout.jsx (layout con menú lateral)
       └─ React Router
            ├─ Collections.jsx (Ruta: /app/collections)
            │    ├─ CreateCollectionModal.jsx (Modal)
            │    └─ [Tarjetas de colecciones]
            │
            └─ CollectionDetail.jsx (Ruta: /app/collections/:id)
                 ├─ AddBooksToCollectionModal.jsx (Modal)
                 └─ BookCard.jsx (Múltiples instancias)
```

### Flujo de datos entre componentes

#### Collections.jsx → CreateCollectionModal.jsx

**Props hacia abajo:**
```javascript
<CreateCollectionModal
  show={showCreateModal}           // Collections controla si se muestra
  onHide={() => setShowCreateModal(false)}  // Collections controla el cierre
  onCollectionCreated={handleCollectionCreated}  // Collections recibe los datos
/>
```

**Datos hacia arriba (callback):**
```javascript
// En CreateCollectionModal:
onCollectionCreated(result.data)  // Envía la colección creada

// En Collections:
const handleCollectionCreated = (newCollection) => {
  setCollections(prev => [newCollection, ...prev])  // Agrega al estado
}
```

#### CollectionDetail.jsx → AddBooksToCollectionModal.jsx

**Props hacia abajo:**
```javascript
<AddBooksToCollectionModal
  show={showAddBooksModal}
  onHide={() => setShowAddBooksModal(false)}
  collection={collection}          // Pasa toda la colección
  onBooksAdded={handleBooksAdded}  // Callback para recibir libros
/>
```

**Datos hacia arriba (callback):**
```javascript
// En AddBooksToCollectionModal:
onBooksAdded(addedBooks)  // Envía array de libros agregados

// En CollectionDetail:
const handleBooksAdded = (addedBooks) => {
  setCollection(prev => ({
    ...prev,
    books: [...prev.books, ...addedBooks]  // Agrega al estado
  }))
}
```

#### CollectionDetail.jsx → BookCard.jsx

**Props hacia abajo:**
```javascript
<BookCard
  book={book}                  // Datos del libro
  onRemove={handleRemoveBook}  // Callback para quitar libro
  showInCollection={true}      // Activa modo "colección"
  collectionId={id}            // ID de la colección
/>
```

**Datos hacia arriba (callback):**
```javascript
// En BookCard:
onRemove(book.id)  // Envía el ID del libro quitado

// En CollectionDetail:
const handleRemoveBook = (userBookId) => {
  setCollection(prev => ({
    ...prev,
    books: prev.books.filter(book => book.id !== userBookId)
  }))
}
```

### Patrón de comunicación: Props y Callbacks

Este es el patrón estándar de React para comunicación entre componentes:

1. **Props hacia abajo (datos):**
   - El componente padre pasa datos al hijo
   - El hijo renderiza basándose en esos datos

2. **Callbacks hacia arriba (eventos):**
   - El componente padre pasa una función al hijo
   - El hijo ejecuta esa función cuando algo sucede
   - El padre actualiza su estado

### Ejemplo completo de flujo de datos

```
Collections.jsx (estado: collections)
       ↓ (prop: show)
CreateCollectionModal (formulario)
       ↓ (callback: onCollectionCreated)
Collections.jsx (actualiza: setCollections)
       ↓ (React re-renderiza)
Nueva tarjeta aparece en la UI
```

---

## Manejo de errores y casos borde

### Errores de red

#### Escenario: El backend no responde
```javascript
try {
  const result = await booksService.getUserCollections()
  // ...
} catch (error) {
  console.error('Load collections error:', error)
  setError('Error al cargar las colecciones')
}
```

**Resultado:**
- Se muestra un mensaje de error en pantalla
- El usuario ve qué salió mal
- No se rompe la aplicación

#### Escenario: Token expirado (401)
- El servicio detecta el código 401
- Redirige al usuario al login
- Se limpia el localStorage

### Validaciones de formulario

#### CreateCollectionModal

**Campo nombre vacío:**
```javascript
const validateForm = () => {
  const newErrors = {}

  if (!validateRequired(formData.name)) {
    newErrors.name = 'El nombre de la colección es requerido'
  }

  setErrors(newErrors)
  return Object.keys(newErrors).length === 0
}
```

**Resultado:**
- El formulario NO se envía
- Se muestra el error debajo del campo
- El borde del input se pone rojo

### Estados vacíos

#### No hay colecciones
```jsx
{collections.length > 0 ? (
  // Mostrar grid de colecciones
) : (
  <div>
    <h3>Aún no tienes colecciones</h3>
    <button>Crear primera colección</button>
  </div>
)}
```

#### Colección sin libros
```jsx
{collection.books.length > 0 ? (
  // Mostrar grid de libros
) : (
  <div>
    <h3>Esta colección está vacía</h3>
    <button>Agregar primeros libros</button>
  </div>
)}
```

#### No hay libros disponibles para agregar
```jsx
{availableBooks.length > 0 ? (
  // Mostrar checkboxes
) : (
  <p>Todos tus libros ya están incluidos.</p>
)}
```

### Confirmaciones de usuario

#### Eliminar colección
```javascript
if (!window.confirm('¿Estás seguro de que quieres eliminar esta colección? Los libros no se eliminarán de tu biblioteca.')) {
  return  // Usuario canceló
}
```

**Características:**
- Mensaje claro sobre qué pasará
- Mención explícita de que los libros NO se eliminarán
- El usuario puede cancelar

#### Quitar libro de colección
```javascript
if (!window.confirm('¿Quieres quitar este libro de la colección?')) {
  return
}
```

### Estados de carga

#### Mientras carga colecciones
```jsx
if (isLoading) {
  return (
    <div className="spinner-border">
      <span>Cargando...</span>
    </div>
  )
}
```

#### Mientras crea colección
```jsx
<button disabled={isLoading}>
  {isLoading ? (
    <span className="spinner-border">Creando...</span>
  ) : (
    'Crear colección'
  )}
</button>
```

#### Mientras agrega libros
```jsx
<button disabled={isAdding}>
  {isAdding ? 'Agregando...' : `Agregar ${selectedBooks.length} libros`}
</button>
```

### Casos borde específicos

#### Colección no encontrada
```javascript
if (!collectionMetadata) {
  setError('Colección no encontrada')
  setIsLoading(false)
  return
}
```

**Cuándo puede pasar:**
- Usuario modifica la URL manualmente
- La colección fue eliminada por otro usuario/sesión
- Problemas de sincronización

#### Agregar libros: algunas peticiones fallan
```javascript
const results = await Promise.all(addPromises)
const successful = results.filter(r => r.success)
const failed = results.filter(r => !r.success)

if (successful.length > 0) {
  // Actualizar UI con los exitosos
}

if (failed.length > 0) {
  setError(`Error al agregar ${failed.length} libro(s)`)
}
```

**Comportamiento:**
- Los libros que se agregaron correctamente aparecen en la UI
- Se muestra un error para los que fallaron
- El usuario puede reintentar con los que fallaron

---

## Resumen para estudiar

### Puntos clave del flujo de colecciones

#### 1. Conceptos fundamentales
- Una colección es un grupo de libros con nombre y descripción
- Las colecciones NO duplican libros, solo crean relaciones
- Eliminar una colección NO elimina los libros
- Un libro puede estar en múltiples colecciones

#### 2. Estructura de archivos
- **Collections.jsx**: Lista todas las colecciones
- **CollectionDetail.jsx**: Muestra los libros de una colección
- **CreateCollectionModal.jsx**: Formulario para crear colecciones
- **AddBooksToCollectionModal.jsx**: Selector de libros para agregar
- **booksService.js**: Funciones para comunicarse con el backend

#### 3. Flujos principales

**Ver colecciones:**
```
Cargar página → getUserCollections() → Renderizar tarjetas
```

**Crear colección:**
```
Abrir modal → Completar formulario → createCollection() → Actualizar estado
```

**Ver detalle:**
```
Navegar a /collections/:id → getUserCollections() + getCollectionBooks() → Combinar datos
```

**Agregar libros:**
```
Abrir modal → Cargar libros disponibles → Seleccionar → Promise.all() → Actualizar estado
```

**Quitar libro:**
```
Confirmar → removeBookFromCollection() → filter() → Actualizar UI
```

**Eliminar colección:**
```
Confirmar → deleteCollection() → filter() → Actualizar UI
```

#### 4. Patrones de React utilizados

**useState:**
```javascript
const [collections, setCollections] = useState([])
```
- Maneja el estado local del componente
- Cuando cambia, React re-renderiza

**useEffect:**
```javascript
useEffect(() => {
  loadCollections()
}, [])
```
- Se ejecuta después del primer renderizado
- El array vacío `[]` significa "solo una vez"

**useParams:**
```javascript
const { id } = useParams()
```
- Extrae parámetros de la URL
- Ejemplo: `/collections/42` → `id = "42"`

**Props y callbacks:**
```javascript
<Modal onSave={handleSave} />
```
- Props hacia abajo: datos
- Callbacks hacia arriba: eventos

#### 5. Comunicación con el backend

**Estructura de una petición:**
```javascript
const response = await fetch(url, {
  method: 'POST',  // GET, POST, PUT, DELETE
  headers: this.getAuthHeaders(),  // Incluye token
  body: JSON.stringify(data)  // Datos a enviar
})
```

**Manejo de respuestas:**
```javascript
if (response.ok) {
  const data = await response.json()
  return { success: true, data }
} else {
  return { success: false, error: 'Mensaje de error' }
}
```

#### 6. Transformación de datos

**API → Frontend:**
```javascript
idColeccion → id
nombre → name
libros → books
```

**Frontend → API:**
```javascript
id → idColeccion
name → nombre
books → libros
```

#### 7. Operaciones con arrays

**Agregar elemento:**
```javascript
setCollections(prev => [newCollection, ...prev])
```

**Quitar elemento:**
```javascript
setCollections(prev => prev.filter(c => c.id !== collectionId))
```

**Actualizar elemento:**
```javascript
setCollection(prev => ({
  ...prev,
  books: [...prev.books, ...newBooks]
}))
```

#### 8. Manejo de errores

**Try-catch:**
```javascript
try {
  const result = await service.method()
} catch (error) {
  console.error(error)
  setError('Mensaje de error')
}
```

**Validaciones:**
```javascript
if (!formData.name) {
  setErrors({ name: 'Campo requerido' })
  return
}
```

**Confirmaciones:**
```javascript
if (!window.confirm('¿Estás seguro?')) {
  return
}
```

#### 9. Estados de carga

**Activar:**
```javascript
setIsLoading(true)
```

**Desactivar:**
```javascript
setIsLoading(false)
```

**Renderizar condicionalmente:**
```javascript
if (isLoading) return <Spinner />
```

#### 10. Promise.all para operaciones en paralelo

**En lugar de secuencial:**
```javascript
await addBook(1)
await addBook(2)
await addBook(3)
```

**Usar paralelo:**
```javascript
const promises = [addBook(1), addBook(2), addBook(3)]
const results = await Promise.all(promises)
```

### Qué debes entender para sentir que dominas este código

#### Nivel básico (debes entender esto sí o sí):
1. ✅ Qué es una colección y para qué sirve
2. ✅ Qué hace cada archivo (Collections, CollectionDetail, modales)
3. ✅ Cómo se carga la lista de colecciones
4. ✅ Cómo se crea una colección nueva
5. ✅ La diferencia entre eliminar una colección y quitar un libro

#### Nivel intermedio (importante para programar):
6. ✅ Cómo funciona el flujo de datos con props y callbacks
7. ✅ Por qué se usan dos llamadas al backend en CollectionDetail
8. ✅ Cómo se filtran los libros disponibles en AddBooksToCollectionModal
9. ✅ Cómo se actualiza el estado sin recargar la página
10. ✅ Por qué se usa Promise.all para agregar múltiples libros

#### Nivel avanzado (para mejorar y optimizar):
11. ✅ Cómo se transforman los datos entre API y frontend
12. ✅ Por qué el mapeo de datos es importante
13. ✅ Cómo se manejan los errores en cada nivel
14. ✅ Estrategias de validación en los formularios
15. ✅ Optimizaciones con operaciones en paralelo

### Preguntas de autoevaluación

1. ¿Qué pasa con los libros cuando elimino una colección?
   - **Respuesta:** Nada, siguen en la biblioteca del usuario

2. ¿Cuántas peticiones al backend se hacen al abrir una colección?
   - **Respuesta:** Dos (una para metadata, otra para libros)

3. ¿Cómo sabe AddBooksToCollectionModal qué libros mostrar?
   - **Respuesta:** Filtra los libros del usuario que NO están en la colección

4. ¿Por qué se usa Promise.all al agregar múltiples libros?
   - **Respuesta:** Para hacer las peticiones en paralelo y ahorrar tiempo

5. ¿Qué significa `showInCollection` en BookCard?
   - **Respuesta:** Cambia el comportamiento del botón eliminar (quita de colección vs. elimina de biblioteca)

### Próximos pasos para aprender más

1. **Experimenta modificando el código:**
   - Agrega un campo "color" a las colecciones
   - Permite editar el nombre de una colección
   - Muestra un contador de colecciones en el encabezado

2. **Optimiza el código:**
   - Cachea las colecciones en localStorage
   - Implementa paginación si hay muchas colecciones
   - Agrega un buscador de colecciones

3. **Mejora la UX:**
   - Agrega animaciones al agregar/quitar libros
   - Implementa drag & drop para agregar libros
   - Muestra portadas de libros en lugar de iconos

4. **Estudia los otros flujos:**
   - Flujo de login
   - Flujo de libros
   - Flujo de sesiones de lectura

---

## Fin del documento

Este documento explica TODO el flujo de colecciones en Bibliofilia. Ahora deberías entender:
- Cómo se estructuran los archivos
- Cómo fluyen los datos entre componentes
- Cómo se comunica el frontend con el backend
- Cómo se manejan los errores
- Qué hace cada función y por qué

¡Éxito en tus estudios! 🚀📚

