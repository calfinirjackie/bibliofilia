# Flujo Completo de Sesiones de Lectura

## 📋 Índice
1. [Estructura General](#estructura-general)
2. [Flujo Principal de Ejecución](#flujo-principal-de-ejecución)
3. [Flujos Detallados por Funcionalidad](#flujos-detallados-por-funcionalidad)
4. [Conexión entre Componentes](#conexión-entre-componentes)
5. [Manejo de Errores y Casos Borde](#manejo-de-errores-y-casos-borde)
6. [Resumen para Estudiar](#resumen-para-estudiar)

---

## Estructura General

### Archivos Involucrados

El flujo de sesiones de lectura está compuesto por los siguientes archivos:

#### 1. **Sessions.jsx** (`/src/pages/app/Sessions.jsx`)
**Responsabilidad:** Página principal que muestra todas las sesiones de lectura del usuario.

**Funcionalidades:**
- Cargar y mostrar todas las sesiones de lectura
- Buscador para iniciar sesiones con libros existentes
- Filtros por estado (todas, en curso, terminadas)
- Exportar estadísticas a Excel
- Gestionar la navegación (scroll automático a libros específicos)

**Estados principales:**
- `sessions`: Array con todas las sesiones del usuario
- `allBooks`: Array con todos los libros del usuario (para el buscador)
- `filter`: Filtro actual seleccionado
- `searchQuery`: Texto de búsqueda del usuario
- `isLoading`, `isLoadingBooks`, `isExporting`: Indicadores de carga

---

#### 2. **SessionCard.jsx** (`/src/components/app/SessionCard.jsx`)
**Responsabilidad:** Componente que muestra una tarjeta individual de sesión de lectura con cronómetro.

**Funcionalidades:**
- Mostrar información del libro (título, autor, estado)
- Barra de progreso visual
- Cronómetro en tiempo real para medir el tiempo de lectura
- Input para actualizar la página actual
- Botones para iniciar, cancelar y terminar sesión
- Cálculo automático de porcentaje de progreso

**Estados principales:**
- `isReading`: Indica si el cronómetro está activo
- `currentPage`: Página actual en la que está el usuario
- `sessionTime`: Segundos transcurridos en la sesión actual
- `isLoading`: Indica si hay una operación en curso
- `error`: Mensaje de error para mostrar

**Referencias (useRef):**
- `timerRef`: Referencia al intervalo del cronómetro
- `startTimeRef`: Timestamp de cuando empezó a leer

---

#### 3. **booksService.js** (`/src/services/booksService.js`)
**Responsabilidad:** Servicio que maneja todas las peticiones HTTP relacionadas con libros y sesiones.

**Métodos relacionados con sesiones:**
- `getUserSessions()`: Obtiene todas las sesiones del usuario
- `getSessionByBookId(bookId)`: Obtiene la sesión de un libro específico
- `startReadingSession(bookId)`: Inicia o retorna una sesión de lectura
- `endReadingSession(bookId, endPage, timeSpent)`: Termina una sesión guardando el progreso
- `getTotalReadingTime()`: Obtiene el tiempo total de lectura del usuario
- `mapSessionFromAPI(apiSession)`: Transforma sesiones de formato API a formato frontend

---

#### 4. **excelExport.js** (`/src/utils/excelExport.js`)
**Responsabilidad:** Utilidades para exportar datos a archivos Excel.

**Funciones relacionadas:**
- `exportSessionsToExcel(sessions)`: Genera un archivo Excel con estadísticas de sesiones
- Funciones auxiliares para formatear fechas, tiempos y estados

---

#### 5. **sessionStorage.js** (`/src/utils/sessionStorage.js`)
**Responsabilidad:** Utilidades para manejar localStorage (autenticación).

**Nota:** Aunque el nombre es confuso, este archivo NO maneja sesiones de lectura, sino la sesión de autenticación del usuario (token y datos de usuario en localStorage).

---

## Flujo Principal de Ejecución

### 🎬 Escenario: Usuario entra a la página de Sesiones

Vamos a seguir paso a paso qué sucede cuando un usuario navega a `/app/sessions`.

#### **Paso 1: Montaje del Componente Sessions**

```
Usuario navega a /app/sessions
    ↓
React monta el componente <Sessions />
    ↓
Se ejecuta useEffect(() => { loadSessions(); loadUserBooks(); }, [])
```

**¿Qué significa esto?**
- El `useEffect` con array de dependencias vacío `[]` se ejecuta UNA SOLA VEZ cuando el componente se monta (aparece en pantalla).
- Se llaman dos funciones en paralelo: `loadSessions()` y `loadUserBooks()`.

---

#### **Paso 2: Carga de Sesiones (`loadSessions`)**

```javascript
const loadSessions = async () => {
  setIsLoading(true)  // Mostrar spinner de carga
  setError('')        // Limpiar errores previos

  try {
    // Llamar al servicio para obtener las sesiones
    const result = await booksService.getUserSessions()
    
    if (result.success) {
      setSessions(result.data)  // Guardar sesiones en el estado
      
      // Si venimos desde otra página con un libro específico, hacer scroll
      if (location.state?.focusBook) {
        setTimeout(() => {
          document.getElementById(`session-${location.state.focusBook}`)
            ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }, 100)
      }
    } else {
      setError(result.error)
    }
  } catch (error) {
    setError('Error al cargar las sesiones')
  } finally {
    setIsLoading(false)  // Ocultar spinner
  }
}
```

**Flujo interno de `booksService.getUserSessions()`:**

1. Obtiene el usuario desde localStorage
2. Hace petición GET a `/sesion-lectura/usuario/{userId}`
3. La API retorna un array de sesiones
4. Cada sesión se transforma con `mapSessionFromAPI()` para ajustar los nombres de campos
5. Retorna `{ success: true, data: [...sesiones] }`

**Transformación de datos (mapSessionFromAPI):**

La API devuelve algo así:
```json
{
  "idSesionLectura": 1,
  "libro": { "idLibro": 5, "titulo": "El Quijote", ... },
  "usuario": { "idUsuario": 10, ... },
  "pagInicio": 1,
  "pagFin": 50,
  "tiempoLecturaSeg": 1800,
  "fechaHoraInicio": "2025-11-30T10:00:00"
}
```

Y se transforma a:
```javascript
{
  id: 1,
  book: { id: 5, title: "El Quijote", ... },
  userId: 10,
  startPage: 1,
  currentPage: 50,
  totalTime: 1800,  // segundos
  status: "in_progress",  // calculado automáticamente
  startDate: "2025-11-30T10:00:00",
  updatedAt: "2025-11-30T10:00:00"
}
```

**Cálculo del estado (`status`):**
- Si `pagFin >= totalPages` → `status = "completed"` (libro terminado)
- Si `pagFin > 0` → `status = "in_progress"` (leyendo)
- Si `pagFin = 0` → `status = "not_started"` (no ha empezado)

---

#### **Paso 3: Carga de Libros del Usuario (`loadUserBooks`)**

```javascript
const loadUserBooks = async () => {
  setIsLoadingBooks(true)
  
  const user = JSON.parse(localStorage.getItem('bibliofilia_user'))
  const result = await booksService.getUserBooksByUserId(user.id)
  
  if (result.success) {
    setAllBooks(result.data)
  }
  
  setIsLoadingBooks(false)
}
```

**¿Para qué se cargan los libros?**
- Para popular el **buscador** en la parte superior de la página.
- El usuario puede buscar un libro por título o autor y empezar una sesión directamente.

---

#### **Paso 4: Renderizado de la Lista de Sesiones**

Una vez que tenemos las sesiones en el estado, React las renderiza:

```jsx
{filteredSessions.map((session) => (
  <div key={session.id} className="col-lg-6 mb-4">
    <SessionCard 
      session={session}
      onSessionUpdated={handleSessionUpdated}
    />
  </div>
))}
```

**Filtrado de sesiones:**
```javascript
const filteredSessions = sessions.filter(session => {
  if (filter === 'all') return true
  if (filter === 'in_progress') return session.status === 'in_progress'
  if (filter === 'completed') return session.status === 'completed'
  return true
})
```

---

## Flujos Detallados por Funcionalidad

### 🔍 Flujo 1: Buscar un Libro e Iniciar Sesión

**Escenario:** Usuario quiere empezar a leer un libro desde el buscador.

#### **Paso 1: Usuario escribe en el buscador**

```jsx
<input
  type="text"
  value={searchQuery}
  onChange={(e) => {
    setSearchQuery(e.target.value)
    setShowSearchResults(e.target.value.trim().length > 0)
  }}
/>
```

**¿Qué pasa aquí?**
- Cada vez que el usuario escribe, se actualiza `searchQuery`.
- Si hay texto, se activa `showSearchResults` para mostrar el dropdown.

#### **Paso 2: Filtrado en tiempo real**

```javascript
const searchResults = allBooks.filter(book => {
  if (!searchQuery.trim()) return false
  
  const query = searchQuery.toLowerCase()
  return book.title.toLowerCase().includes(query) ||
         book.author.toLowerCase().includes(query)
}).slice(0, 5)  // Máximo 5 resultados
```

**Ejemplo:**
- Usuario escribe "quij"
- Se busca en `allBooks` libros cuyo título o autor contenga "quij"
- Se encuentra "El Quijote de la Mancha"
- Se muestra en el dropdown

#### **Paso 3: Usuario selecciona un libro**

```javascript
const handleStartReadingFromSearch = async (book) => {
  setIsLoadingBooks(true)
  
  // Iniciar sesión en la API
  const result = await booksService.startReadingSession(book.id)
  
  if (result.success) {
    // Actualizar la lista de sesiones
    setSessions(prev => {
      const existingIndex = prev.findIndex(s => s.book.id === book.id)
      if (existingIndex >= 0) {
        // Ya existe, actualizar
        const updated = [...prev]
        updated[existingIndex] = result.data
        return updated
      } else {
        // No existe, agregar
        return [...prev, result.data]
      }
    })
    
    // Cerrar el buscador
    setSearchQuery('')
    setShowSearchResults(false)
    
    // Hacer scroll a la sesión
    setTimeout(() => {
      document.getElementById(`session-${book.id}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 100)
  }
  
  setIsLoadingBooks(false)
}
```

**Flujo interno de `startReadingSession(bookId)`:**

1. Obtiene el usuario desde localStorage
2. Hace POST a `/sesion-lectura/iniciar` con:
   ```json
   {
     "idLibro": 5,
     "idUsuario": 10
   }
   ```
3. El backend:
   - Verifica si ya existe una sesión para ese usuario y libro
   - Si existe, la retorna
   - Si no existe, crea una nueva con:
     - `pagInicio = 1`
     - `pagFin = 0`
     - `fechaHoraInicio = ahora`
     - `tiempoLecturaSeg = 0`
4. Retorna la sesión creada/encontrada
5. Se transforma con `mapSessionFromAPI()` y se devuelve al componente

---

### ⏱️ Flujo 2: Iniciar el Cronómetro y Leer

**Escenario:** Usuario hace clic en el botón "Iniciar lectura" o "Continuar lectura" en un SessionCard.

#### **Paso 1: Click en el botón**

```jsx
<button onClick={startReading}>
  {session.status === 'not_started' ? 'Iniciar lectura' : 'Continuar lectura'}
</button>
```

#### **Paso 2: Función `startReading()` en SessionCard**

```javascript
const startReading = async () => {
  setIsLoading(true)
  
  // Paso 2.1: Obtener sesión existente
  const sessionResult = await booksService.getSessionByBookId(session.book.id)
  
  if (sessionResult.success) {
    const existingSession = sessionResult.data
    
    // Paso 2.2: ¿El libro está completado?
    if (existingSession.status === 'completed') {
      const restart = window.confirm('¡Has completado este libro! ¿Reiniciar?')
      
      if (!restart) {
        setIsLoading(false)
        return
      }
      
      setCurrentPage(1)  // Reiniciar desde página 1
    } else {
      setCurrentPage(existingSession.currentPage)  // Continuar donde quedó
    }
  }
  
  // Paso 2.3: Iniciar/retornar sesión desde la API
  const result = await booksService.startReadingSession(session.book.id)
  
  if (result.success) {
    // Paso 2.4: Activar modo lectura
    setIsReading(true)
    setSessionTime(0)
    startTimeRef.current = Date.now()
    
    // Paso 2.5: Iniciar cronómetro
    timerRef.current = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000)
      setSessionTime(elapsed)
    }, 1000)
    
    // Paso 2.6: Notificar al padre
    onSessionUpdated(result.data)
  }
  
  setIsLoading(false)
}
```

**¿Cómo funciona el cronómetro?**

1. **Guardamos el timestamp de inicio:**
   ```javascript
   startTimeRef.current = Date.now()  // Ejemplo: 1701345600000
   ```

2. **Creamos un intervalo que se ejecuta cada segundo:**
   ```javascript
   timerRef.current = setInterval(() => {
     const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000)
     setSessionTime(elapsed)
   }, 1000)
   ```

3. **Cada segundo, calculamos cuánto tiempo ha pasado:**
   - Si empezó en 1701345600000
   - Y ahora son 1701345603000
   - Diferencia: 3000 milisegundos = 3 segundos
   - `setSessionTime(3)`

4. **El componente se re-renderiza y muestra "0:03"**

**Limpieza del intervalo:**
```javascript
useEffect(() => {
  return () => {
    if (timerRef.current) {
      clearInterval(timerRef.current)  // Importante para evitar memory leaks
    }
  }
}, [])
```

---

#### **Paso 3: Usuario está leyendo**

Mientras el cronómetro está activo, el usuario ve:

```jsx
<div className="reading-mode">
  <h6>Leyendo ahora</h6>
  <div>{formatTime(sessionTime)}</div>  {/* Ej: "5:30" */}
  
  <input
    type="number"
    value={currentPage}
    onChange={(e) => setCurrentPage(parseInt(e.target.value) || 1)}
  />
  
  <button onClick={handleEndSession}>Registrar fin de sesión</button>
  <button onClick={stopReading}>Cancelar</button>
</div>
```

**Usuario puede:**
1. Ver el tiempo transcurriendo en tiempo real
2. Actualizar la página actual mientras lee
3. Terminar la sesión (guardar progreso)
4. Cancelar (no guardar nada)

---

### 💾 Flujo 3: Terminar Sesión y Guardar Progreso

**Escenario:** Usuario termina de leer y quiere guardar su progreso.

#### **Paso 1: Click en "Registrar fin de sesión"**

```javascript
const handleEndSession = async () => {
  // Confirmación
  if (!window.confirm('¿Registrar fin de sesión?')) return
  
  setIsLoading(true)
  
  // Llamar a la API
  const result = await booksService.endReadingSession(
    session.book.id,    // Ej: 5
    currentPage,        // Ej: 75
    sessionTime         // Ej: 1800 (30 minutos)
  )
  
  if (result.success) {
    // Detener cronómetro
    stopReading()
    
    // Notificar al padre con datos actualizados
    onSessionUpdated(result.data)
    
    // Resetear
    setSessionTime(0)
    
    // ¿Completó el libro?
    if (result.data.status === 'completed') {
      alert('¡Felicidades! Has completado la lectura.')
    }
  }
  
  setIsLoading(false)
}
```

#### **Paso 2: Flujo en `endReadingSession()`**

```javascript
async endReadingSession(bookId, endPage, timeSpentSeconds) {
  const user = this.getUserFromStorage()
  
  const response = await fetch(`${API_BASE_URL}/sesion-lectura/terminar`, {
    method: 'POST',
    headers: this.getAuthHeaders(),
    body: JSON.stringify({
      idLibro: bookId,
      idUsuario: user.id,
      paginaFin: endPage,
      tiempoLecturaSeg: timeSpentSeconds
    })
  })
  
  const data = await response.json()
  const mappedSession = this.mapSessionFromAPI(data)
  return { success: true, data: mappedSession }
}
```

**¿Qué hace el backend?**

1. Busca la sesión activa del usuario para ese libro
2. Actualiza:
   - `pagFin = endPage` (Ej: 75)
   - `tiempoLecturaSeg += timeSpentSeconds` (acumula el tiempo)
   - `fechaHoraInicio` se mantiene (no cambia)
3. Recalcula el estado:
   - Si `pagFin >= totalPages` → `completed`
   - Si no → `in_progress`
4. Retorna la sesión actualizada

#### **Paso 3: Actualización en el componente padre (Sessions)**

```javascript
const handleSessionUpdated = (updatedSession) => {
  setSessions(prev => prev.map(session => 
    session.id === updatedSession.id ? updatedSession : session
  ))
}
```

**¿Qué hace esto?**
- Recorre el array de sesiones
- Encuentra la sesión con el mismo ID
- La reemplaza con la versión actualizada
- React detecta el cambio y re-renderiza el SessionCard con los nuevos datos

---

### 📊 Flujo 4: Exportar a Excel

**Escenario:** Usuario quiere descargar sus estadísticas de lectura.

#### **Paso 1: Click en "Exportar estadísticas"**

```javascript
const handleExportSessions = () => {
  setIsExporting(true)
  
  try {
    exportSessionsToExcel(sessions)  // Se pasan TODAS las sesiones
  } catch (error) {
    alert('Error al exportar')
  } finally {
    setIsExporting(false)
  }
}
```

#### **Paso 2: Función `exportSessionsToExcel()`**

```javascript
export const exportSessionsToExcel = (sessions) => {
  // Preparar datos
  const excelData = sessions.map(session => {
    const progress = Math.round((session.currentPage / session.book.totalPages) * 100)
    
    return {
      'Libro': session.book.title,
      'Autor': session.book.author,
      'Estado': translateStatus(session.status),
      'Páginas Totales': session.book.totalPages,
      'Página Actual': session.currentPage,
      'Progreso (%)': progress,
      'Tiempo Total': formatTime(session.totalTime),
      'Última Actividad': formatDate(session.updatedAt),
      'Formato': translateFormat(session.book.format)
    }
  })
  
  // Crear hoja de cálculo
  const worksheet = XLSX.utils.json_to_sheet(excelData)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Sesiones de Lectura')
  
  // Descargar archivo
  const filename = `bibliofilia_sesiones_${new Date().toISOString().split('T')[0]}.xlsx`
  XLSX.writeFile(workbook, filename)
}
```

**Resultado:**
- Se descarga un archivo Excel con nombre `bibliofilia_sesiones_2025-11-30.xlsx`
- Contiene todas las sesiones con sus estadísticas formateadas

---

## Conexión entre Componentes

### Flujo de Props y Callbacks

```
App.jsx
  └─> Sessions.jsx (página principal)
        │
        │ Props que recibe: { user, token }
        │
        ├─> Estado interno:
        │   - sessions: Array<Session>
        │   - allBooks: Array<Book>
        │   - filter, searchQuery, etc.
        │
        └─> Renderiza múltiples SessionCard
              │
              │ Props que recibe cada SessionCard:
              │ - session: Object (datos de la sesión)
              │ - onSessionUpdated: Function (callback)
              │
              └─> Cuando termina una sesión:
                    SessionCard llama a onSessionUpdated(updatedSession)
                    │
                    │ Este callback ejecuta en Sessions:
                    └─> setSessions(prev => prev.map(...))
                          │
                          └─> React detecta cambio y re-renderiza
```

### Flujo de Datos entre Frontend y Backend

```
SessionCard.jsx
    │
    │ startReading()
    └─> booksService.startReadingSession(bookId)
          │
          │ POST /sesion-lectura/iniciar
          └─> Backend (API REST)
                │
                │ 1. Busca/crea sesión en DB
                │ 2. Retorna JSON
                └─> { idSesionLectura, libro, usuario, pagInicio, ... }
                      │
                      │ mapSessionFromAPI()
                      └─> { id, book, userId, currentPage, status, ... }
                            │
                            │ return { success: true, data }
                            └─> SessionCard recibe resultado
                                  │
                                  │ Actualiza estados locales
                                  └─> onSessionUpdated(data)
                                        │
                                        └─> Sessions actualiza su lista
```

### Compartir Información entre Componentes

#### **1. De padre a hijo (Props):**

```jsx
// Sessions.jsx (padre)
<SessionCard 
  session={session}           // Datos de la sesión
  onSessionUpdated={handleSessionUpdated}  // Función callback
/>

// SessionCard.jsx (hijo)
function SessionCard({ session, onSessionUpdated }) {
  // Usa session para mostrar datos
  // Usa onSessionUpdated para notificar cambios
}
```

#### **2. De hijo a padre (Callback):**

```javascript
// SessionCard.jsx (hijo)
const handleEndSession = async () => {
  const result = await booksService.endReadingSession(...)
  
  if (result.success) {
    onSessionUpdated(result.data)  // ← Notifica al padre
  }
}

// Sessions.jsx (padre)
const handleSessionUpdated = (updatedSession) => {
  setSessions(prev => prev.map(session => 
    session.id === updatedSession.id ? updatedSession : session
  ))
}
```

#### **3. A través de servicios compartidos:**

```javascript
// Todos los componentes usan la misma instancia
import { booksService } from '../../services/booksService'

// El servicio mantiene:
// - Token de autenticación (en headers)
// - Usuario actual (desde localStorage)
// - Métodos para llamar a la API
```

---

## Manejo de Errores y Casos Borde

### 1. Error de Conexión a la API

**¿Qué pasa si falla la petición?**

```javascript
try {
  const result = await booksService.getUserSessions()
  
  if (result.success) {
    setSessions(result.data)
  } else {
    setError(result.error)  // ← Mostrar mensaje de error
  }
} catch (error) {
  console.error('Load sessions error:', error)
  setError('Error al cargar las sesiones')  // ← Error genérico
}
```

**En la UI:**
```jsx
{error && (
  <div className="alert alert-danger">
    <i className="bi-exclamation-triangle me-2"></i>
    {error}
  </div>
)}
```

### 2. Usuario No Autenticado

**¿Qué pasa si no hay token?**

```javascript
// booksService.js
getUserFromStorage() {
  try {
    const userJson = localStorage.getItem('bibliofilia_user')
    return userJson ? JSON.parse(userJson) : null
  } catch {
    return null
  }
}

async getUserSessions() {
  const user = this.getUserFromStorage()
  
  if (!user || !user.id) {
    return { success: false, error: 'Usuario no encontrado en sesión' }
  }
  
  // Continuar con la petición...
}
```

**Protección adicional en rutas:**
```jsx
// App.jsx
<Route 
  path="/app/sessions" 
  element={
    <ProtectedRoute>
      <Sessions />
    </ProtectedRoute>
  }
/>
```

### 3. Token Expirado (401 Unauthorized)

**¿Qué pasa si el token expira mientras el usuario usa la app?**

```javascript
// booksService.js (manejo genérico en todos los métodos)
const response = await fetch(`${API_BASE_URL}/sesion-lectura/usuario/${user.id}`, {
  headers: this.getAuthHeaders(),
})

if (response.status === 401) {
  // Token expirado
  localStorage.removeItem('bibliofilia_token')
  localStorage.removeItem('bibliofilia_user')
  window.location.href = '/login'  // Redirigir al login
  return
}
```

### 4. Libro Ya Completado

**¿Qué pasa si el usuario quiere leer un libro que ya terminó?**

```javascript
const startReading = async () => {
  const sessionResult = await booksService.getSessionByBookId(session.book.id)
  
  if (sessionResult.success) {
    const existingSession = sessionResult.data
    
    if (existingSession.status === 'completed') {
      // ← Caso borde: libro terminado
      const restart = window.confirm(
        '¡Has completado este libro! ¿Deseas reiniciar la lectura desde la página 1?'
      )
      
      if (!restart) {
        return  // Usuario cancela
      }
      
      setCurrentPage(1)  // Reiniciar desde el principio
    }
  }
}
```

### 5. Página Actual Mayor que Total de Páginas

**¿Qué pasa si el usuario ingresa página 500 en un libro de 300 páginas?**

```jsx
<input
  type="number"
  value={currentPage}
  onChange={(e) => setCurrentPage(parseInt(e.target.value) || 1)}
  min="1"
  max={session.book.totalPages || 9999}  // ← Límite en el HTML
/>
```

**Validación adicional en el cálculo de progreso:**
```javascript
const getProgressPercentage = () => {
  if (!session.book.totalPages || !currentPage) return 0
  return Math.min(Math.round((currentPage / session.book.totalPages) * 100), 100)
  //     ^^^^^^^^ Limita al 100% máximo
}
```

### 6. No Hay Sesiones para Mostrar

**¿Qué pasa si el usuario aún no tiene sesiones?**

```jsx
{filteredSessions.length > 0 ? (
  // Mostrar lista de sesiones
) : (
  <div className="text-center py-5">
    {sessions.length === 0 ? (
      // No hay sesiones en absoluto
      <div>
        <h3>Aún no tienes sesiones de lectura</h3>
        <a href="/app/library" className="btn btn-primary">
          Ir a mi biblioteca
        </a>
      </div>
    ) : (
      // Hay sesiones pero no coinciden con el filtro
      <div>
        <h3>No hay sesiones con este filtro</h3>
        <button onClick={() => setFilter('all')}>
          Ver todas las sesiones
        </button>
      </div>
    )}
  </div>
)}
```

### 7. Búsqueda Sin Resultados

**¿Qué pasa si el usuario busca un libro que no existe?**

```jsx
{showSearchResults && searchQuery.trim() && searchResults.length === 0 && (
  <div className="card">
    <div className="card-body text-center">
      <i className="bi-search me-2"></i>
      No se encontraron libros
    </div>
  </div>
)}
```

### 8. Memory Leaks del Cronómetro

**¿Qué pasa si el componente se desmonta mientras el cronómetro está activo?**

```javascript
useEffect(() => {
  return () => {
    // Cleanup function - se ejecuta al desmontar
    if (timerRef.current) {
      clearInterval(timerRef.current)  // ← Limpia el intervalo
    }
  }
}, [])
```

**Sin esto:**
- El intervalo seguiría ejecutándose aunque el componente ya no exista
- Causaría errores al intentar actualizar estados de componentes desmontados
- Perdería memoria (memory leak)

### 9. Exportación Vacía

**¿Qué pasa si no hay sesiones para exportar?**

```jsx
<button
  onClick={handleExportSessions}
  disabled={sessions.length === 0 || isExporting}
  title={sessions.length === 0 ? 'No hay sesiones para exportar' : '...'}
>
  Exportar estadísticas
</button>
```

### 10. Datos Inválidos desde la API

**¿Qué pasa si la API retorna datos mal formateados?**

```javascript
mapSessionFromAPI(apiSession) {
  const book = this.mapBookFromAPI(apiSession.libro)
  
  // Valores con fallbacks (valores por defecto)
  return {
    id: apiSession.idSesionLectura,
    book: book,
    userId: apiSession.usuario.idUsuario,
    startPage: apiSession.pagInicio || 1,  // ← Si no existe, usar 1
    currentPage: apiSession.pagFin || apiSession.pagInicio || 1,
    totalTime: apiSession.tiempoLecturaSeg || 0,  // ← Si no existe, usar 0
    status: this.calculateStatus(apiSession, book),
    // ...
  }
}
```

---

## Resumen para Estudiar

### 🎯 Puntos Clave del Flujo

#### **Arquitectura General:**
1. **Sessions.jsx** es el componente padre que carga y gestiona todas las sesiones
2. **SessionCard.jsx** es el componente hijo que maneja el cronómetro y la interacción individual
3. **booksService.js** centraliza todas las llamadas a la API
4. La comunicación padre-hijo se hace con **props** y **callbacks**

#### **Ciclo de Vida de una Sesión:**
1. **Crear/Iniciar:** Usuario busca libro → `startReadingSession()` → Backend crea/retorna sesión
2. **Leer:** Usuario hace clic en "Leer" → Cronómetro empieza → `setInterval` cuenta segundos
3. **Terminar:** Usuario hace clic en "Registrar" → `endReadingSession()` → Backend guarda progreso
4. **Actualizar:** Backend retorna sesión actualizada → `onSessionUpdated()` → Sessions actualiza lista

#### **Flujo de Datos:**
```
localStorage → Usuario
     ↓
booksService → API Backend
     ↓
Sessions (estado: sessions)
     ↓
SessionCard (props: session)
     ↓
Usuario interactúa
     ↓
SessionCard (callback: onSessionUpdated)
     ↓
Sessions actualiza estado
     ↓
React re-renderiza
```

#### **Cronómetro en Tiempo Real:**
1. `startTimeRef.current = Date.now()` guarda cuando empezó
2. `setInterval(() => { ... }, 1000)` se ejecuta cada segundo
3. Calcula diferencia: `Date.now() - startTimeRef.current`
4. Actualiza estado: `setSessionTime(segundos)`
5. React re-renderiza y muestra tiempo actualizado

#### **Transformación de Datos:**
- API usa `snake_case` y nombres en español: `idSesionLectura`, `pagFin`, `tiempoLecturaSeg`
- Frontend usa `camelCase` y nombres en inglés: `id`, `currentPage`, `totalTime`
- `mapSessionFromAPI()` hace la transformación automáticamente

---

### 📚 Qué Debes Entender Sí o Sí

#### **1. Estados en React:**
```javascript
const [sessions, setSessions] = useState([])
```
- `sessions` es el valor actual
- `setSessions` es la función para cambiarlo
- Cuando cambias el estado, React re-renderiza el componente

#### **2. useEffect para Cargar Datos:**
```javascript
useEffect(() => {
  loadSessions()
}, [])  // ← Array vacío = solo se ejecuta al montar
```

#### **3. Async/Await para APIs:**
```javascript
const result = await booksService.getUserSessions()
if (result.success) {
  // Hacer algo con result.data
}
```

#### **4. Props y Callbacks:**
```jsx
// Padre pasa datos y función al hijo
<SessionCard session={session} onSessionUpdated={handleSessionUpdated} />

// Hijo usa los datos y llama a la función cuando necesita notificar
function SessionCard({ session, onSessionUpdated }) {
  onSessionUpdated(updatedData)  // ← Notifica al padre
}
```

#### **5. useRef para Valores No Reactivos:**
```javascript
const timerRef = useRef(null)
timerRef.current = setInterval(...)  // ← No causa re-render
```
- No usar `useState` para el intervalo porque causaría re-renders innecesarios

#### **6. Cleanup en useEffect:**
```javascript
useEffect(() => {
  return () => {
    clearInterval(timerRef.current)  // ← Se ejecuta al desmontar
  }
}, [])
```

#### **7. Patrón de Actualización de Arrays:**
```javascript
setSessions(prev => prev.map(session => 
  session.id === updatedSession.id ? updatedSession : session
))
```
- `prev` es el valor actual del array
- `map` recorre cada elemento
- Si el ID coincide, lo reemplaza; si no, lo deja igual

#### **8. Try-Catch para Manejo de Errores:**
```javascript
try {
  const result = await api.call()
  // código que puede fallar
} catch (error) {
  console.error(error)
  setError('Mensaje para el usuario')
} finally {
  setIsLoading(false)  // ← Siempre se ejecuta
}
```

#### **9. Cálculo de Tiempo Transcurrido:**
```javascript
const start = Date.now()  // 1701345600000

setTimeout(() => {
  const now = Date.now()  // 1701345603000
  const elapsed = (now - start) / 1000  // 3 segundos
}, 3000)
```

#### **10. Renderizado Condicional:**
```jsx
{isReading ? (
  <div>Modo lectura activo</div>
) : (
  <button>Iniciar lectura</button>
)}
```

---

### 🔑 Conceptos Clave

| Concepto | Qué Es | Para Qué Sirve |
|----------|--------|----------------|
| **Estado (useState)** | Variable que causa re-render al cambiar | Guardar datos que cambian en la UI |
| **Efecto (useEffect)** | Código que se ejecuta en momentos específicos | Cargar datos al montar, limpiar recursos |
| **Referencia (useRef)** | Variable que NO causa re-render | Guardar intervalos, referencias a DOM |
| **Props** | Datos que el padre pasa al hijo | Compartir información hacia abajo |
| **Callback** | Función que el hijo llama para notificar | Comunicar eventos hacia arriba |
| **Async/Await** | Esperar promesas de forma legible | Llamar APIs sin `.then()` anidados |
| **Try-Catch** | Capturar errores | Evitar que la app se rompa |
| **setInterval** | Ejecutar código cada X milisegundos | Cronómetros, actualizaciones periódicas |
| **clearInterval** | Detener un intervalo | Evitar memory leaks |
| **map() en arrays** | Transformar cada elemento del array | Actualizar un elemento específico |

---

### ✅ Checklist de Comprensión

Deberías poder responder estas preguntas:

- [ ] ¿Qué sucede cuando el usuario entra a `/app/sessions`?
- [ ] ¿Cómo se cargan las sesiones desde la API?
- [ ] ¿Qué hace `mapSessionFromAPI()` y por qué es necesario?
- [ ] ¿Cómo funciona el buscador de libros?
- [ ] ¿Qué pasa cuando hago clic en "Iniciar lectura"?
- [ ] ¿Cómo funciona el cronómetro internamente?
- [ ] ¿Por qué usamos `useRef` para el cronómetro y no `useState`?
- [ ] ¿Qué hace `onSessionUpdated` y cómo fluye la información?
- [ ] ¿Cómo se actualiza la lista de sesiones cuando termino una?
- [ ] ¿Qué pasa si el libro ya está completado?
- [ ] ¿Cómo se maneja el caso de que no haya sesiones?
- [ ] ¿Por qué es importante el cleanup en `useEffect`?
- [ ] ¿Cómo funciona la exportación a Excel?
- [ ] ¿Qué pasa si el token expira mientras uso la app?

---

### 🚀 Próximos Pasos para Profundizar

1. **Experimenta modificando el código:**
   - Cambia el intervalo del cronómetro de 1000ms a 2000ms
   - Agrega un nuevo filtro (por ejemplo, "Pausados")
   - Modifica el formato de tiempo (mostrar solo minutos)

2. **Dibuja el flujo en papel:**
   - Dibuja cuadros para cada componente
   - Traza flechas mostrando cómo fluyen los datos
   - Marca dónde están los `useState`, `useEffect`, `useRef`

3. **Sigue el flujo en el navegador:**
   - Abre las DevTools de React
   - Ve qué estados cambian al hacer cada acción
   - Pon `console.log()` en puntos clave para ver el flujo

4. **Lee el código línea por línea:**
   - Empieza desde `Sessions.jsx`
   - Sigue cada función que se llama
   - Entiende qué hace cada línea antes de continuar

---

## 📌 Diagrama Visual del Flujo Completo

```
┌─────────────────────────────────────────────────────────────────┐
│                        USUARIO ENTRA A /APP/SESSIONS             │
└─────────────────────────────────────────────────────────────────┘
                               ↓
┌─────────────────────────────────────────────────────────────────┐
│                   SESSIONS.JSX SE MONTA                          │
│  useEffect(() => { loadSessions(); loadUserBooks(); }, [])      │
└─────────────────────────────────────────────────────────────────┘
                               ↓
        ┌──────────────────────┴──────────────────────┐
        ↓                                              ↓
┌──────────────────────┐                  ┌──────────────────────┐
│  loadSessions()      │                  │  loadUserBooks()     │
│  GET /sesion-lectura │                  │  GET /usuario-libro  │
└──────────────────────┘                  └──────────────────────┘
        ↓                                              ↓
┌──────────────────────┐                  ┌──────────────────────┐
│ setSessions([...])   │                  │ setAllBooks([...])   │
└──────────────────────┘                  └──────────────────────┘
        ↓                                              ↓
┌─────────────────────────────────────────────────────────────────┐
│              RENDERIZA LISTA DE SESSIONCARDS                     │
│  {sessions.map(s => <SessionCard session={s} />)}               │
└─────────────────────────────────────────────────────────────────┘
                               ↓
        ┌──────────────────────┴──────────────────────┐
        ↓                                              ↓
┌──────────────────────┐                  ┌──────────────────────┐
│ USUARIO BUSCA LIBRO  │                  │ USUARIO HACE CLIC    │
│ EN EL BUSCADOR       │                  │ EN "INICIAR LECTURA" │
└──────────────────────┘                  └──────────────────────┘
        ↓                                              ↓
┌──────────────────────┐                  ┌──────────────────────┐
│ handleStartReading   │                  │ startReading()       │
│ FromSearch()         │                  │ en SessionCard       │
└──────────────────────┘                  └──────────────────────┘
        ↓                                              ↓
┌──────────────────────┐                  ┌──────────────────────┐
│ POST /sesion-lectura │                  │ POST /sesion-lectura │
│ /iniciar             │                  │ /iniciar             │
└──────────────────────┘                  └──────────────────────┘
        ↓                                              ↓
┌──────────────────────┐                  ┌──────────────────────┐
│ Actualiza sessions   │                  │ setIsReading(true)   │
│ Hace scroll          │                  │ Inicia cronómetro    │
└──────────────────────┘                  └──────────────────────┘
                                                      ↓
                                          ┌──────────────────────┐
                                          │ USUARIO LEE...       │
                                          │ Cronómetro activo    │
                                          └──────────────────────┘
                                                      ↓
                                          ┌──────────────────────┐
                                          │ USUARIO HACE CLIC EN │
                                          │ "REGISTRAR FIN"      │
                                          └──────────────────────┘
                                                      ↓
                                          ┌──────────────────────┐
                                          │ handleEndSession()   │
                                          │ POST /sesion-lectura │
                                          │ /terminar            │
                                          └──────────────────────┘
                                                      ↓
                                          ┌──────────────────────┐
                                          │ stopReading()        │
                                          │ onSessionUpdated()   │
                                          └──────────────────────┘
                                                      ↓
                                          ┌──────────────────────┐
                                          │ Sessions actualiza   │
                                          │ la lista de sesiones │
                                          └──────────────────────┘
```

---

## 🎓 Conclusión

El flujo de sesiones de lectura es un sistema completo que demuestra varios conceptos importantes de React:

1. **Gestión de estado** con `useState`
2. **Efectos secundarios** con `useEffect`
3. **Referencias** con `useRef`
4. **Comunicación padre-hijo** con props y callbacks
5. **Llamadas asíncronas** a APIs
6. **Cronómetros** con `setInterval`
7. **Manejo de errores** con try-catch
8. **Renderizado condicional**
9. **Transformación de datos**
10. **Cleanup** para evitar memory leaks

Estudia este documento junto con el código refactorizado y podrás entender no solo cómo funciona, sino **por qué** funciona así. ¡Éxito en tus estudios! 🚀

