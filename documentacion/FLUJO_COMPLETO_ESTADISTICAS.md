# Flujo Completo de Estadísticas - Documentación Técnica

## Tabla de Contenidos
1. [Introducción](#introducción)
2. [Estructura General](#estructura-general)
3. [Flujo de Carga de Datos](#flujo-de-carga-de-datos)
4. [Procesamiento y Cálculo de Estadísticas](#procesamiento-y-cálculo-de-estadísticas)
5. [Funciones Auxiliares](#funciones-auxiliares)
6. [Renderizado de la Interfaz](#renderizado-de-la-interfaz)
7. [Conexión con la API](#conexión-con-la-api)
8. [Manejo de Estados y Casos Borde](#manejo-de-estados-y-casos-borde)
9. [Resumen para Estudiar](#resumen-para-estudiar)

---

## Introducción

La página de **Estadísticas** (`Statistics.jsx`) es una de las páginas más complejas de la aplicación Bibliofilia porque debe:

- Obtener datos de múltiples fuentes (libros y sesiones)
- Combinar y procesar esos datos para calcular estadísticas
- Mostrar información en diferentes formatos (tarjetas, gráficos, listas)
- Manejar múltiples estados vacíos y de carga

Esta página **NO guarda datos**, solo los lee y los presenta de forma visual. Es una página de "solo lectura" o "dashboard".

---

## Estructura General

### Archivos Involucrados

```
src/
├── pages/app/
│   └── Statistics.jsx          ← El componente principal (este archivo)
└── services/
    └── booksService.js         ← Servicio que se conecta con la API
```

### Bibliotecas Externas Usadas

1. **React**: Para crear el componente y manejar estados
2. **recharts**: Para los gráficos de barras
   - `BarChart`: Componente principal del gráfico
   - `Bar`: Las barras del gráfico
   - `XAxis`, `YAxis`: Los ejes del gráfico
   - `CartesianGrid`: La cuadrícula de fondo
   - `Tooltip`: El cuadro que aparece al hacer hover
   - `ResponsiveContainer`: Hace que el gráfico sea responsive
   - `Cell`: Para darle un color diferente a cada barra

### Estados del Componente

El componente maneja 4 estados principales:

```javascript
const [stats, setStats] = useState(null)
```
- **Tipo**: `Object` o `null`
- **Propósito**: Guarda todas las estadísticas calculadas
- **Estructura cuando tiene datos**:
  ```javascript
  {
    totalReadingTime: 3600,          // segundos
    booksNotStarted: 3,
    booksInProgress: 2,
    booksCompleted: 5,
    formatDistribution: {
      physical: 7,
      digital: 3
    },
    mostReadBooks: [                 // Array con los top 5
      {
        id: 1,
        title: "1984",
        author: "George Orwell",
        totalReadingTime: 7200
      },
      // ...
    ],
    recentActivity: [                // Array con últimas 10 sesiones
      {
        bookTitle: "1984",
        sessionTime: 1800,
        date: "2025-11-30T10:30:00"
      },
      // ...
    ]
  }
  ```

```javascript
const [sessions, setSessions] = useState([])
```
- **Tipo**: `Array`
- **Propósito**: Guarda todas las sesiones de lectura del usuario
- **Se usa para**: Los gráficos de tiempo por libro

```javascript
const [isLoading, setIsLoading] = useState(true)
```
- **Tipo**: `Boolean`
- **Propósito**: Indica si estamos cargando datos
- **Valores**: `true` = cargando, `false` = terminó de cargar

```javascript
const [error, setError] = useState('')
```
- **Tipo**: `String`
- **Propósito**: Mensaje de error para mostrar al usuario
- **Valores**: `''` = sin error, `'mensaje'` = hay error

---

## Flujo de Carga de Datos

### 1. Montaje del Componente

Cuando el componente se monta (carga por primera vez en la pantalla):

```javascript
useEffect(() => {
  loadData()
}, [])
```

Este `useEffect` con array de dependencias vacío `[]` significa:
- Se ejecuta **una sola vez** cuando el componente aparece
- Llama a la función `loadData()` automáticamente

### 2. Función loadData() - Paso a Paso

Esta es la función más importante del componente. Veamos el flujo completo:

#### Paso 1: Preparación inicial

```javascript
setIsLoading(true)   // Activar indicador de carga
setError('')         // Limpiar errores anteriores
```

#### Paso 2: Validar autenticación

```javascript
const user = JSON.parse(localStorage.getItem('bibliofilia_user'))

if (!user || !user.id) {
  setError('Usuario no encontrado en sesión')
  setIsLoading(false)
  return  // Salir de la función
}
```

**¿Qué hace?**
- Busca en el `localStorage` del navegador los datos del usuario
- El `localStorage` es como una "caja" donde guardamos datos que persisten entre sesiones
- Si no hay usuario o no tiene ID, muestra error y sale

**Formato del usuario en localStorage:**
```javascript
{
  id: 1,
  name: "Juan Pérez",
  email: "juan@example.com",
  role: "USER"
}
```

#### Paso 3: Llamar a la API para obtener libros

```javascript
const booksResult = await booksService.getUserBooksByUserId(user.id)
```

**¿Qué hace esta línea?**
- Llama al método `getUserBooksByUserId()` del servicio
- Este método hace una petición HTTP GET a: `http://localhost:8070/libro/usuarios/{userId}`
- La palabra `await` significa "espera a que termine antes de continuar"
- El resultado es un objeto con esta estructura:
  ```javascript
  {
    success: true,
    data: [
      {
        id: 1,
        title: "1984",
        author: "George Orwell",
        totalPages: 328,
        isbn: "978-0451524935",
        format: "fisico",
        readingStatus: "not_started",  // Por defecto
        currentPage: 0
      },
      // ... más libros
    ]
  }
  ```

#### Paso 4: Llamar a la API para obtener sesiones

```javascript
const sessionsResult = await booksService.getUserSessions()
```

**¿Qué hace esta línea?**
- Llama al método `getUserSessions()` del servicio
- Internamente obtiene el ID del usuario del localStorage
- Hace una petición HTTP GET a: `http://localhost:8070/sesion-lectura/usuario/{userId}`
- El resultado es:
  ```javascript
  {
    success: true,
    data: [
      {
        id: 1,
        book: {
          id: 1,
          title: "1984",
          author: "George Orwell",
          totalPages: 328
        },
        userId: 1,
        startDate: "2025-11-30T09:00:00",
        totalTime: 1800,        // segundos (30 minutos)
        startPage: 1,
        currentPage: 50,
        status: "in_progress",
        updatedAt: "2025-11-30T09:30:00"
      },
      // ... más sesiones
    ]
  }
  ```

#### Paso 5: Guardar sesiones en el estado

```javascript
if (sessionsResult.success) {
  setSessions(sessionsResult.data)
}
```

Las guardamos porque las necesitamos para los gráficos.

#### Paso 6: Calcular estadísticas

Esta es la parte más compleja. Solo se ejecuta si **ambas** peticiones fueron exitosas:

```javascript
if (booksResult.success && sessionsResult.success) {
  // ... todo el procesamiento
}
```

---

## Procesamiento y Cálculo de Estadísticas

### 1. Enriquecer Libros con Información de Sesiones

**Problema a resolver:**
- Los libros vienen de una API
- Las sesiones vienen de otra API
- Necesitamos combinar ambos datos para saber el estado real de cada libro

**Solución:**

**Paso 1:** Crear un mapa (diccionario) de sesiones por libro

```javascript
const bookSessionMap = {}

sessionsList.forEach(session => {
  bookSessionMap[session.book.id] = session
})
```

**Resultado:**
```javascript
{
  1: { id: 1, status: "in_progress", currentPage: 50, ... },
  2: { id: 2, status: "completed", currentPage: 328, ... },
  // El libro 3 no tiene sesión (no lo han leído)
}
```

**Paso 2:** Enriquecer cada libro con su sesión

```javascript
const enrichedBooks = books.map(book => {
  const session = bookSessionMap[book.id]
  
  if (session) {
    // Si hay sesión, usamos su información
    return {
      ...book,
      readingStatus: session.status,
      currentPage: session.currentPage
    }
  }
  
  // Si no hay sesión, el libro no se ha iniciado
  return {
    ...book,
    readingStatus: 'not_started',
    currentPage: 0
  }
})
```

**Resultado:**
Ahora cada libro tiene el estado correcto basado en sus sesiones reales.

### 2. Contar Libros por Estado

```javascript
const booksNotStarted = enrichedBooks.filter(b => b.readingStatus === 'not_started').length
const booksInProgress = enrichedBooks.filter(b => b.readingStatus === 'in_progress').length
const booksCompleted = enrichedBooks.filter(b => b.readingStatus === 'completed').length
```

**¿Qué hace `filter()`?**
- Recorre todos los libros
- Solo deja pasar los que cumplen la condición
- `.length` cuenta cuántos libros quedaron

**Ejemplo:**
```javascript
// Si tengo estos libros:
[
  { title: "1984", readingStatus: "in_progress" },
  { title: "Fahrenheit 451", readingStatus: "not_started" },
  { title: "Brave New World", readingStatus: "completed" },
  { title: "The Giver", readingStatus: "not_started" }
]

// Resultado:
booksNotStarted = 2
booksInProgress = 1
booksCompleted = 1
```

### 3. Contar Libros por Formato

```javascript
const physicalBooks = enrichedBooks.filter(b => 
  b.format && b.format.toLowerCase() === 'fisico'
).length

const digitalBooks = enrichedBooks.filter(b => 
  b.format && b.format.toLowerCase() === 'digital'
).length
```

**¿Por qué `toLowerCase()`?**
- La API podría enviar "FISICO", "Fisico", "fisico"
- `toLowerCase()` convierte todo a minúsculas para comparar de forma segura

### 4. Calcular Tiempo Total de Lectura

```javascript
const totalReadingTime = sessionsList.reduce((total, session) => {
  return total + (session.totalTime || 0)
}, 0)
```

**¿Qué hace `reduce()`?**
- Es como un "acumulador"
- Empieza con `total = 0`
- Para cada sesión, suma su tiempo al total
- Al final retorna la suma de todos

**Ejemplo visual:**
```javascript
// Sesiones:
[
  { totalTime: 1800 },  // 30 min
  { totalTime: 3600 },  // 60 min
  { totalTime: 900 }    // 15 min
]

// Ejecución paso a paso:
total = 0 + 1800 = 1800
total = 1800 + 3600 = 5400
total = 5400 + 900 = 6300

// Resultado final: 6300 segundos (105 minutos)
```

### 5. Calcular Libros Más Leídos

**Problema:**
- Un libro puede tener múltiples sesiones (leerlo en varios días)
- Necesitamos agrupar sesiones por libro y sumar sus tiempos

**Solución:**

```javascript
const bookReadingTimes = {}

sessionsList.forEach(session => {
  const bookId = session.book.id
  
  // Si es la primera vez que vemos este libro, crear entrada
  if (!bookReadingTimes[bookId]) {
    bookReadingTimes[bookId] = {
      id: bookId,
      title: session.book.title,
      author: session.book.author,
      totalReadingTime: 0
    }
  }
  
  // Sumar el tiempo de esta sesión
  bookReadingTimes[bookId].totalReadingTime += (session.totalTime || 0)
})
```

**Ejemplo:**
```javascript
// Sesiones:
[
  { book: { id: 1, title: "1984" }, totalTime: 1800 },
  { book: { id: 2, title: "Fahrenheit" }, totalTime: 900 },
  { book: { id: 1, title: "1984" }, totalTime: 2400 }  // Otra sesión del mismo libro
]

// Resultado en bookReadingTimes:
{
  1: { id: 1, title: "1984", author: "Orwell", totalReadingTime: 4200 },
  2: { id: 2, title: "Fahrenheit", author: "Bradbury", totalReadingTime: 900 }
}
```

Luego ordenamos y tomamos los top 5:

```javascript
const mostReadBooks = Object.values(bookReadingTimes)
  .sort((a, b) => b.totalReadingTime - a.totalReadingTime)
  .slice(0, 5)
```

- `Object.values()`: Convierte el objeto en array
- `.sort()`: Ordena de mayor a menor tiempo
- `.slice(0, 5)`: Toma solo los primeros 5

### 6. Calcular Actividad Reciente

```javascript
const recentActivity = sessionsList
  .map(session => ({
    bookTitle: session.book.title,
    sessionTime: session.totalTime || 0,
    date: session.updatedAt || session.startDate
  }))
  .sort((a, b) => new Date(b.date) - new Date(a.date))
  .slice(0, 10)
```

**Pasos:**
1. `.map()`: Transformar cada sesión a un formato más simple
2. `.sort()`: Ordenar por fecha (más reciente primero)
3. `.slice(0, 10)`: Tomar solo las últimas 10

### 7. Guardar Estadísticas en el Estado

```javascript
const calculatedStats = {
  totalReadingTime,
  booksNotStarted,
  booksInProgress,
  booksCompleted,
  formatDistribution: {
    physical: physicalBooks,
    digital: digitalBooks
  },
  mostReadBooks,
  recentActivity
}

setStats(calculatedStats)
```

Una vez que `setStats()` se ejecuta:
- El estado `stats` se actualiza
- React re-renderiza el componente
- La interfaz muestra las estadísticas

---

## Funciones Auxiliares

### 1. formatTimeForDisplay()

**Propósito:** Convertir segundos a un formato legible para humanos

**Lógica:**

```javascript
const formatTimeForDisplay = (seconds) => {
  // Caso 1: Sin tiempo
  if (!seconds || seconds === 0) return '0 min'

  // Caso 2: Menos de 1 minuto (redondeamos a 1)
  if (seconds < 60) return '1 min'

  // Caso 3: Calcular horas y minutos
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  
  // Si hay horas, mostrarlas
  if (hours > 0) {
    return `${hours}h ${minutes}min`
  }
  
  // Si no hay horas, solo minutos
  return `${minutes}min`
}
```

**Ejemplos:**
```javascript
formatTimeForDisplay(0)     → "0 min"
formatTimeForDisplay(45)    → "1 min"
formatTimeForDisplay(90)    → "1 min"
formatTimeForDisplay(150)   → "2 min"
formatTimeForDisplay(3600)  → "1h 0min"
formatTimeForDisplay(3720)  → "1h 2min"
formatTimeForDisplay(7380)  → "2h 3min"
```

**¿Cómo funciona el cálculo?**

```javascript
// Ejemplo: 7380 segundos
const hours = Math.floor(7380 / 3600)
// 7380 / 3600 = 2.05
// Math.floor(2.05) = 2 horas

const minutes = Math.floor((7380 % 3600) / 60)
// 7380 % 3600 = 180 (el resto de la división)
// 180 / 60 = 3
// Math.floor(3) = 3 minutos

// Resultado: "2h 3min"
```

### 2. calculateTotalReadingTime()

**Propósito:** Sumar el tiempo de todas las sesiones

```javascript
const calculateTotalReadingTime = () => {
  if (!sessions || sessions.length === 0) return 0

  return sessions.reduce((total, session) => {
    return total + (session.totalTime || 0)
  }, 0)
}
```

**¿Por qué una función separada?**
- Se usa en múltiples lugares del renderizado
- Es más claro tener una función con nombre descriptivo

### 3. processTimeByBook()

**Propósito:** Preparar datos para el gráfico de barras

```javascript
const processTimeByBook = () => {
  if (!sessions || sessions.length === 0) return []

  // Paso 1: Agrupar sesiones por libro
  const bookTimes = {}
  
  sessions.forEach(session => {
    const bookId = session.book.id
    const bookTitle = session.book.title
    const time = session.totalTime || 0

    if (!bookTimes[bookId]) {
      bookTimes[bookId] = {
        title: bookTitle,
        tiempo: 0
      }
    }

    bookTimes[bookId].tiempo += time
  })

  // Paso 2: Convertir a array y procesar
  const data = Object.values(bookTimes)
    .map(book => ({
      ...book,
      // Convertir segundos a minutos para el gráfico
      tiempoMinutos: book.tiempo < 60 ? 1 : Math.floor(book.tiempo / 60),
      // Guardar formato legible para el tooltip
      tiempoDisplay: formatTimeForDisplay(book.tiempo)
    }))
    .sort((a, b) => b.tiempo - a.tiempo)
    .slice(0, 10)

  return data
}
```

**¿Por qué convertir a minutos?**
- El gráfico muestra mejor con números más pequeños
- Es más fácil de entender "120 minutos" que "7200 segundos"

**Formato del array retornado:**
```javascript
[
  {
    title: "1984",
    tiempo: 7200,              // segundos (original)
    tiempoMinutos: 120,        // para el eje Y del gráfico
    tiempoDisplay: "2h 0min"   // para el tooltip
  },
  // ... más libros
]
```

### 4. getFormatPercentage()

**Propósito:** Calcular el porcentaje de libros por formato

```javascript
const getFormatPercentage = (format) => {
  if (!stats || !stats.formatDistribution) return 0
  
  const total = stats.formatDistribution.physical + stats.formatDistribution.digital
  
  if (total === 0) return 0
  
  return Math.round((stats.formatDistribution[format] / total) * 100)
}
```

**Ejemplo:**
```javascript
// Si tengo:
stats.formatDistribution = {
  physical: 7,
  digital: 3
}

// Calcular porcentaje de físicos:
total = 7 + 3 = 10
percentage = (7 / 10) * 100 = 70
Math.round(70) = 70

// Resultado: 70%
```

---

## Renderizado de la Interfaz

### Estados de Renderizado

El componente puede estar en 3 estados:

#### 1. Estado de Carga

```javascript
if (isLoading) {
  return <div>Spinner de carga...</div>
}
```

Se muestra mientras `loadData()` está ejecutándose.

#### 2. Estado con Datos

```javascript
{stats ? (
  <React.Fragment>
    {/* Todas las estadísticas */}
  </React.Fragment>
) : (
  {/* Estado vacío */}
)}
```

Se muestra cuando `stats` tiene datos.

#### 3. Estado Vacío

Se muestra cuando `stats` es `null` (no hay datos).

### Estructura Visual de la Página

Cuando hay datos, la página se divide en estas secciones:

```
┌─────────────────────────────────────────┐
│ HEADER                                  │
│ - Título: "Estadísticas de lectura"    │
│ - Subtítulo                             │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│ ALERTA DE ERROR (si hay)                │
└─────────────────────────────────────────┘

┌───────┬───────┬───────┬───────┐
│ Tiempo│ No    │ En    │ Ter-  │
│ Total │Inic.  │Curso  │minados│
└───────┴───────┴───────┴───────┘

┌─────────────────────────────────────────┐
│ GRÁFICO: Tiempo Total                   │
│                                         │
│         [Número Grande]                 │
│                                         │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│ GRÁFICO: Tiempo por Libro               │
│                                         │
│    ┃     ┃  ┃        ┃                  │
│    ┃  ┃  ┃  ┃  ┃  ┃  ┃                  │
│  ──┴──┴──┴──┴──┴──┴──┴──               │
│                                         │
└─────────────────────────────────────────┘

┌──────────────────────┬──────────────────┐
│ Distribución Formato │ Libros Más Leídos│
│                      │                  │
│ Físicos: ███████ 70% │ 1. 1984    2h 5m │
│ Digital: ███ 30%     │ 2. Fahr... 1h 2m │
└──────────────────────┴──────────────────┘

┌─────────────────────────────────────────┐
│ ACTIVIDAD RECIENTE                      │
│                                         │
│ ○ 1984 - 30 min - 30 nov, 10:30       │
│ ○ Fahrenheit - 45 min - 29 nov, 15:20 │
│ ...                                     │
└─────────────────────────────────────────┘
```

### Componentes del Gráfico de Barras

```javascript
<ResponsiveContainer width="100%" height={400}>
  <BarChart data={timeByBookData}>
    <CartesianGrid />
    <XAxis dataKey="title" />
    <YAxis />
    <Tooltip />
    <Legend />
    <Bar dataKey="tiempoMinutos">
      {timeByBookData.map((entry, index) => (
        <Cell fill={COLORS[index % COLORS.length]} />
      ))}
    </Bar>
  </BarChart>
</ResponsiveContainer>
```

**Explicación de cada componente:**

- **ResponsiveContainer**: Hace que el gráfico ocupe el 100% del ancho y 400px de alto
- **BarChart**: El contenedor principal del gráfico
  - `data={timeByBookData}`: Los datos a graficar
- **CartesianGrid**: La cuadrícula de fondo
- **XAxis**: Eje horizontal
  - `dataKey="title"`: Usa el campo `title` de cada dato
  - `angle={-45}`: Rota las etiquetas 45 grados
- **YAxis**: Eje vertical (automático basado en los valores)
- **Tooltip**: Cuadro que aparece al hacer hover
  - `formatter`: Función personalizada para formatear el contenido
- **Legend**: Leyenda del gráfico
- **Bar**: Las barras del gráfico
  - `dataKey="tiempoMinutos"`: Usa el campo `tiempoMinutos` para la altura
  - **Cell**: Cada barra individual con su color del array COLORS

---

## Conexión con la API

### Endpoints Usados

#### 1. GET /libro/usuarios/{userId}

**Propósito:** Obtener todos los libros del usuario

**Request:**
```
GET http://localhost:8070/libro/usuarios/1
Headers:
  Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
  Content-Type: application/json
```

**Response exitosa (200):**
```json
[
  {
    "id": 1,
    "titulo": "1984",
    "autor": "George Orwell",
    "paginas": 328,
    "isbn": "978-0451524935",
    "formato": "FISICO",
    "colecciones": []
  },
  {
    "id": 2,
    "titulo": "Fahrenheit 451",
    "autor": "Ray Bradbury",
    "paginas": 158,
    "isbn": "978-1451673319",
    "formato": "DIGITAL",
    "colecciones": []
  }
]
```

**Response con error (401):**
```json
{
  "message": "Token inválido o expirado"
}
```

#### 2. GET /sesion-lectura/usuario/{userId}

**Propósito:** Obtener todas las sesiones de lectura del usuario

**Request:**
```
GET http://localhost:8070/sesion-lectura/usuario/1
Headers:
  Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
  Content-Type: application/json
```

**Response exitosa (200):**
```json
[
  {
    "idSesionLectura": 1,
    "libro": {
      "id": 1,
      "titulo": "1984",
      "autor": "George Orwell",
      "paginas": 328,
      "isbn": "978-0451524935",
      "formato": "FISICO"
    },
    "usuario": {
      "idUsuario": 1,
      "nombre": "Juan Pérez",
      "correo": "juan@example.com",
      "rol": "USER"
    },
    "fechaHoraInicio": "2025-11-30T09:00:00",
    "tiempoLecturaSeg": 1800,
    "pagInicio": 1,
    "pagFin": 50,
    "observaciones": null
  },
  {
    "idSesionLectura": 2,
    "libro": {
      "id": 2,
      "titulo": "Fahrenheit 451",
      "autor": "Ray Bradbury",
      "paginas": 158,
      "isbn": "978-1451673319",
      "formato": "DIGITAL"
    },
    "usuario": {
      "idUsuario": 1,
      "nombre": "Juan Pérez",
      "correo": "juan@example.com",
      "rol": "USER"
    },
    "fechaHoraInicio": "2025-11-29T15:00:00",
    "tiempoLecturaSeg": 2700,
    "pagInicio": 1,
    "pagFin": 158,
    "observaciones": "Terminado"
  }
]
```

**Response sin sesiones (404):**
```json
{
  "message": "No se encontraron sesiones para este usuario"
}
```

### Transformación de Datos (Mapeo)

El servicio `booksService` transforma los datos de la API al formato del frontend:

#### Libro: API → Frontend

```javascript
// De la API (español):
{
  "id": 1,
  "titulo": "1984",
  "autor": "George Orwell",
  "paginas": 328,
  "formato": "FISICO"
}

// Al Frontend (inglés):
{
  id: 1,
  title: "1984",
  author: "George Orwell",
  totalPages: 328,
  format: "fisico",
  readingStatus: "not_started",
  currentPage: 0
}
```

#### Sesión: API → Frontend

```javascript
// De la API (español):
{
  "idSesionLectura": 1,
  "libro": { ... },
  "usuario": { "idUsuario": 1 },
  "fechaHoraInicio": "2025-11-30T09:00:00",
  "tiempoLecturaSeg": 1800,
  "pagInicio": 1,
  "pagFin": 50
}

// Al Frontend (inglés):
{
  id: 1,
  book: { ... },
  userId: 1,
  startDate: "2025-11-30T09:00:00",
  totalTime: 1800,
  startPage: 1,
  currentPage: 50,
  status: "in_progress",
  updatedAt: "2025-11-30T09:00:00"
}
```

---

## Manejo de Estados y Casos Borde

### Casos de Error

#### 1. Usuario no autenticado

```javascript
if (!user || !user.id) {
  setError('Usuario no encontrado en sesión')
  setIsLoading(false)
  return
}
```

**Resultado visible:** Alerta roja con mensaje de error.

#### 2. Error en la petición a la API

```javascript
catch (error) {
  console.error('Load statistics error:', error)
  setError('Error al cargar las estadísticas')
}
```

**Posibles causas:**
- Servidor caído
- Sin conexión a internet
- Token expirado
- CORS bloqueado

#### 3. Ambas peticiones fallan

```javascript
if (booksResult.success && sessionsResult.success) {
  // Calcular estadísticas
} else {
  setError('Error al cargar los datos')
}
```

### Casos Vacíos

#### 1. Sin sesiones

```javascript
{sessions.length > 0 ? (
  // Mostrar gráfico
) : (
  // Mostrar mensaje: "No hay sesiones registradas"
)}
```

#### 2. Sin libros más leídos

```javascript
{stats.mostReadBooks && stats.mostReadBooks.length > 0 ? (
  // Mostrar lista
) : (
  // Mostrar mensaje: "No hay datos suficientes"
)}
```

#### 3. Sin estadísticas en absoluto

```javascript
{stats ? (
  // Mostrar todas las secciones
) : (
  // Mostrar página vacía con botón para ir a biblioteca
)}
```

### Validaciones de Datos

#### 1. Verificar que existen datos antes de usarlos

```javascript
const totalReadingTime = sessionsList.reduce((total, session) => {
  return total + (session.totalTime || 0)  // Si totalTime es undefined, usar 0
}, 0)
```

#### 2. Protección contra división por cero

```javascript
const getFormatPercentage = (format) => {
  if (!stats || !stats.formatDistribution) return 0
  
  const total = stats.formatDistribution.physical + stats.formatDistribution.digital
  
  if (total === 0) return 0  // Evitar dividir por cero
  
  return Math.round((stats.formatDistribution[format] / total) * 100)
}
```

#### 3. Verificar arrays antes de mapearlos

```javascript
const processTimeByBook = () => {
  if (!sessions || sessions.length === 0) return []
  // ... resto del código
}
```

---

## Resumen para Estudiar

### Conceptos Clave que Debes Entender

#### 1. Flujo de Datos
```
Usuario carga página
      ↓
useEffect ejecuta loadData()
      ↓
Obtener usuario del localStorage
      ↓
Llamar API: libros + sesiones (paralelo)
      ↓
Combinar datos (enriquecer libros con sesiones)
      ↓
Calcular estadísticas
      ↓
Actualizar estado (setStats)
      ↓
React re-renderiza con nuevos datos
```

#### 2. Combinación de Datos

**Desafío:** Tengo dos fuentes de datos separadas que necesito combinar.

**Solución:**
1. Crear un "mapa" (diccionario) con una de las fuentes
2. Recorrer la otra fuente y buscar en el mapa
3. Combinar los datos encontrados

```javascript
// Crear mapa
const map = {}
sessionsList.forEach(s => map[s.book.id] = s)

// Usar mapa para enriquecer
books.map(book => {
  const session = map[book.id]  // Búsqueda O(1)
  return { ...book, ...session }
})
```

#### 3. Agregación de Datos

**Desafío:** Tengo múltiples registros de una misma entidad que necesito agrupar y sumar.

**Patrón común:**
```javascript
const grupos = {}

datos.forEach(dato => {
  if (!grupos[dato.id]) {
    grupos[dato.id] = { ...datosBase, total: 0 }
  }
  grupos[dato.id].total += dato.valor
})

const resultado = Object.values(grupos)
  .sort((a, b) => b.total - a.total)
  .slice(0, 10)
```

#### 4. Renderizado Condicional

**Patrón:**
```javascript
{isLoading ? (
  <Spinner />
) : error ? (
  <Error message={error} />
) : data ? (
  <Content data={data} />
) : (
  <EmptyState />
)}
```

#### 5. Transformación de Datos para Visualización

**Siempre que uses una biblioteca de gráficos:**
1. Verifica qué formato necesita (leer documentación)
2. Transforma tus datos a ese formato
3. Añade campos extra para tooltips o personalización

```javascript
// Datos originales
{ book: "1984", time: 7200 }

// Datos para el gráfico
{
  title: "1984",
  timeMinutes: 120,        // Para el eje Y
  timeDisplay: "2h 0min"   // Para el tooltip
}
```

### Funciones Importantes de JavaScript Usadas

#### 1. Array.map()
- **Propósito:** Transformar cada elemento de un array
- **Retorna:** Nuevo array con los elementos transformados

```javascript
[1, 2, 3].map(x => x * 2)  // [2, 4, 6]
```

#### 2. Array.filter()
- **Propósito:** Seleccionar solo elementos que cumplen una condición
- **Retorna:** Nuevo array con los elementos filtrados

```javascript
[1, 2, 3, 4].filter(x => x > 2)  // [3, 4]
```

#### 3. Array.reduce()
- **Propósito:** Reducir un array a un solo valor (suma, producto, etc.)
- **Retorna:** Un valor único

```javascript
[1, 2, 3].reduce((sum, x) => sum + x, 0)  // 6
```

#### 4. Array.sort()
- **Propósito:** Ordenar un array
- **Modifica:** El array original (¡cuidado!)

```javascript
[3, 1, 2].sort((a, b) => a - b)  // [1, 2, 3]
[3, 1, 2].sort((a, b) => b - a)  // [3, 2, 1]
```

#### 5. Array.slice()
- **Propósito:** Extraer una porción de un array
- **No modifica:** El array original

```javascript
[1, 2, 3, 4, 5].slice(0, 3)  // [1, 2, 3]
```

#### 6. Object.values()
- **Propósito:** Convertir un objeto en array de sus valores

```javascript
Object.values({ a: 1, b: 2 })  // [1, 2]
```

#### 7. Math.floor()
- **Propósito:** Redondear hacia abajo

```javascript
Math.floor(3.7)  // 3
Math.floor(3.1)  // 3
```

#### 8. Math.round()
- **Propósito:** Redondear al entero más cercano

```javascript
Math.round(3.7)  // 4
Math.round(3.4)  // 3
Math.round(3.5)  // 4
```

### Puntos Críticos para Recordar

1. **Siempre validar datos antes de usarlos**
   - Verificar que no sean `null`, `undefined` o arrays vacíos
   - Usar valores por defecto con `||`

2. **Combinar datos de múltiples fuentes es común**
   - Usar objetos como "mapas" para búsquedas rápidas
   - El patrón `forEach` para crear mapa + `map` para combinar es muy útil

3. **Los gráficos necesitan datos en formato específico**
   - Siempre transforma tus datos al formato que espera la biblioteca
   - Añade campos extra para mejorar la visualización

4. **Manejar estados de carga, error y vacío**
   - `isLoading`: mientras se cargan datos
   - `error`: si algo falla
   - `data === null`: sin datos
   - `data.length === 0`: datos vacíos

5. **localStorage es sincrónico**
   - No necesita `await`
   - Guarda solo strings (usa `JSON.stringify` y `JSON.parse`)

6. **await solo funciona con Promises**
   - Las llamadas a la API retornan Promises
   - localStorage NO es una Promise

### Ejercicios de Práctica Sugeridos

Para dominar este flujo, intenta:

1. **Modificar el gráfico:**
   - Cambiar colores de las barras
   - Agregar más libros al gráfico (top 15 en vez de 10)
   - Cambiar el orden (alfabético en vez de por tiempo)

2. **Agregar nueva estadística:**
   - "Promedio de páginas por sesión"
   - "Libro favorito del mes"
   - "Días consecutivos de lectura"

3. **Mejorar el manejo de errores:**
   - Agregar un botón de "Reintentar" cuando hay error
   - Mostrar diferentes mensajes según el tipo de error

4. **Optimización:**
   - Memorizar cálculos costosos con `useMemo`
   - Evitar re-cálculos innecesarios

---

## Diagrama de Flujo Visual

```
┌─────────────────────────────────────────────────────────────┐
│                    COMPONENTE STATISTICS                     │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
                  ┌─────────────────┐
                  │  useEffect()    │
                  │  (mount)        │
                  └────────┬────────┘
                           │
                           ▼
                  ┌─────────────────┐
                  │   loadData()    │
                  └────────┬────────┘
                           │
         ┌─────────────────┼─────────────────┐
         ▼                 ▼                 ▼
┌────────────────┐ ┌──────────────┐ ┌─────────────────┐
│ Validar User   │ │ GET Libros   │ │ GET Sesiones    │
│ (localStorage) │ │ (API)        │ │ (API)           │
└────────┬───────┘ └──────┬───────┘ └────────┬────────┘
         │                │                   │
         └────────────────┼───────────────────┘
                          ▼
                 ┌────────────────┐
                 │ Combinar Datos │
                 └────────┬───────┘
                          │
         ┌────────────────┼────────────────┐
         ▼                ▼                ▼
┌────────────┐  ┌──────────────┐  ┌────────────────┐
│ Enriquecer │  │ Calcular     │  │ Agrupar        │
│ Libros     │  │ Totales      │  │ Sesiones       │
└─────┬──────┘  └──────┬───────┘  └────────┬───────┘
      │                │                    │
      └────────────────┼────────────────────┘
                       ▼
              ┌────────────────┐
              │  setStats()    │
              └────────┬───────┘
                       │
                       ▼
              ┌────────────────┐
              │  Re-render     │
              │  (React)       │
              └────────┬───────┘
                       │
         ┌─────────────┼─────────────┐
         ▼             ▼             ▼
┌────────────┐ ┌──────────┐ ┌────────────┐
│ Tarjetas   │ │ Gráficos │ │ Listas     │
│ Stats      │ │          │ │            │
└────────────┘ └──────────┘ └────────────┘
```

---

## Conclusión

El componente Statistics es un ejemplo perfecto de cómo:

1. **Obtener datos de múltiples fuentes** (libros y sesiones)
2. **Combinarlos de manera eficiente** (usando objetos como mapas)
3. **Calcular estadísticas complejas** (agregaciones, ordenamientos)
4. **Presentar datos visualmente** (gráficos, tarjetas, listas)
5. **Manejar todos los casos posibles** (carga, error, vacío, éxito)

Estos patrones son fundamentales y se repiten en muchas aplicaciones. Si entiendes este flujo, podrás crear dashboards y páginas de estadísticas en cualquier proyecto.

### Para Seguir Aprendiendo

- **recharts**: Explora su documentación para ver más tipos de gráficos
- **Patrones de agregación**: Practica agrupar y sumar datos
- **Optimización**: Aprende sobre `useMemo` y `useCallback`
- **Testing**: Escribe tests para las funciones de cálculo

¡Éxito en tus estudios! 🚀📚

