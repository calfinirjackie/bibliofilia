# Flujo de Login - Documentación Técnica Completa

## Índice

1. [Introducción](#introducción)
2. [Arquitectura General](#arquitectura-general)
3. [Archivos Involucrados](#archivos-involucrados)
4. [Flujo Completo de Login](#flujo-completo-de-login)
5. [Flujo de Persistencia de Sesión](#flujo-de-persistencia-de-sesión)
6. [Flujo de Protección de Rutas](#flujo-de-protección-de-rutas)
7. [Flujo de Logout](#flujo-de-logout)
8. [Transformación de Datos (Backend ↔ Frontend)](#transformación-de-datos-backend--frontend)
9. [Manejo de Errores](#manejo-de-errores)
10. [Diagramas de Flujo](#diagramas-de-flujo)
11. [Resumen para Estudiar](#resumen-para-estudiar)

---

## Introducción

Este documento explica el **flujo completo de autenticación** en la aplicación Bibliofilia. El sistema de login permite que los usuarios inicien sesión, mantengan su sesión entre recargas de página, y accedan a áreas protegidas de la aplicación.

**Tecnologías utilizadas:**
- **React** (frontend)
- **React Router** (navegación y protección de rutas)
- **localStorage** (persistencia de sesión)
- **Fetch API** (peticiones HTTP al backend)
- **JWT** (tokens de autenticación)

---

## Arquitectura General

La aplicación sigue una arquitectura de **Single Page Application (SPA)** con estas capas:

```
┌─────────────────────────────────────────┐
│         INTERFAZ DE USUARIO             │
│    (LoginPage, ProtectedRoute, etc.)    │
└──────────────┬──────────────────────────┘
               │ Llama funciones
               ↓
┌─────────────────────────────────────────┐
│       ESTADO GLOBAL (App.jsx)           │
│  - isAuthenticated                      │
│  - user                                 │
│  - token                                │
└──────────────┬──────────────────────────┘
               │ Usa servicios y utils
         ┌─────┴──────┐
         ↓            ↓
┌─────────────┐  ┌──────────────┐
│  authService│  │sessionStorage│
│             │  │   (utils)    │
└──────┬──────┘  └──────────────┘
       │
       │ HTTP Requests
       ↓
┌─────────────────────────────────────────┐
│           BACKEND API                   │
│      (Spring Boot + PostgreSQL)         │
└─────────────────────────────────────────┘
```

**Flujo de comunicación:**
1. El usuario interactúa con la **interfaz** (LoginPage)
2. La interfaz llama a funciones del **estado global** (App.jsx)
3. El estado global usa **servicios** (authService) para comunicarse con el backend
4. Los **utils** (sessionStorage) manejan la persistencia local
5. El **backend** valida y responde con los datos

---

## Archivos Involucrados

### 1. **src/pages/auth/LoginPage.jsx**
- **Propósito:** Muestra el formulario de login y maneja la entrada del usuario
- **Responsabilidades:**
  - Capturar email y password
  - Validar el formulario
  - Llamar al servicio de autenticación
  - Manejar estados de carga y errores
  - Redirigir después del login exitoso

### 2. **src/services/authService.js**
- **Propósito:** Servicio que se comunica con la API del backend
- **Responsabilidades:**
  - Hacer peticiones HTTP (login, signup, getUser, updateUser)
  - Transformar datos entre formato backend y frontend
  - Manejar errores de red y respuestas del servidor
  - Retornar respuestas consistentes ({ success, data/error })

### 3. **src/App.jsx**
- **Propósito:** Componente raíz que maneja el estado global de autenticación
- **Responsabilidades:**
  - Mantener el estado de autenticación (user, token, isAuthenticated)
  - Cargar la sesión al iniciar la app
  - Definir las rutas públicas y privadas
  - Proveer funciones para login, logout y actualización de usuario

### 4. **src/components/auth/ProtectedRoute.jsx**
- **Propósito:** Componente que protege rutas privadas
- **Responsabilidades:**
  - Verificar si el usuario está autenticado
  - Redirigir al login si no lo está
  - Mostrar spinner mientras se verifica la sesión

### 5. **src/utils/sessionStorage.js**
- **Propósito:** Utilidades para manejar localStorage
- **Responsabilidades:**
  - Guardar sesión (token + user)
  - Cargar sesión al iniciar
  - Limpiar sesión al cerrar
  - Validar integridad de los datos guardados

### 6. **src/utils/formValidation.js**
- **Propósito:** Utilidades de validación de formularios
- **Responsabilidades:**
  - Validar formato de email
  - Validar campos requeridos
  - Retornar mensajes de error descriptivos

---

## Flujo Completo de Login

### Paso a Paso: ¿Qué pasa cuando un usuario inicia sesión?

#### **PASO 1: Usuario abre la página de login**

**Archivo:** `LoginPage.jsx`

```
Usuario navega a /login
     ↓
Se renderiza LoginPage
     ↓
Se inicializan los estados:
- formData: { email: '', password: '' }
- errors: {}
- isLoading: false
- generalError: ''
```

**Estado inicial:**
- El formulario está vacío
- No hay errores
- El botón de "Iniciar sesión" está habilitado

---

#### **PASO 2: Usuario escribe email y password**

**Archivo:** `LoginPage.jsx` → función `handleChange()`

```
Usuario escribe en el input de email
     ↓
Se dispara el evento onChange
     ↓
Se ejecuta handleChange(e)
     ↓
Se actualiza formData con el nuevo valor
     ↓
Si había errores, se limpian
```

**Código relevante:**
```javascript
const handleChange = (e) => {
  const { name, value } = e.target
  setFormData(prev => ({
    ...prev,
    [name]: value  // Actualiza email o password
  }))
  
  // Limpiar errores mientras el usuario escribe
  if (errors[name]) {
    setErrors(prev => ({ ...prev, [name]: '' }))
  }
}
```

**Por qué es importante:**
- Mejora la experiencia: los errores desaparecen al empezar a corregir
- Mantiene el estado sincronizado con lo que el usuario ve

---

#### **PASO 3: Usuario hace clic en "Iniciar sesión"**

**Archivo:** `LoginPage.jsx` → función `handleSubmit()`

```
Usuario hace clic en el botón
     ↓
Se dispara el evento onSubmit del form
     ↓
Se ejecuta handleSubmit(e)
     ↓
Se previene el comportamiento por defecto (no recarga la página)
     ↓
Se valida el formulario
```

**Código relevante:**
```javascript
const handleSubmit = async (e) => {
  e.preventDefault()  // Evita que el navegador recargue la página
  
  if (!validateForm()) {
    return  // Si hay errores, no continúa
  }
  
  // Continúa con el login...
}
```

---

#### **PASO 4: Validación del formulario**

**Archivo:** `LoginPage.jsx` → función `validateForm()`

```
validateForm() se ejecuta
     ↓
Verifica que email no esté vacío
     ↓
Verifica formato del email (algo@algo.com)
     ↓
Verifica que password no esté vacío
     ↓
Si hay errores, los guarda en el estado
     ↓
Retorna true/false
```

**Código relevante:**
```javascript
const validateForm = () => {
  const newErrors = {}
  
  if (!formData.email.trim()) {
    newErrors.email = 'El email es requerido'
  } else if (!validateEmail(formData.email)) {
    newErrors.email = 'Ingresa un email válido'
  }
  
  if (!formData.password.trim()) {
    newErrors.password = 'La contraseña es requerida'
  }
  
  setErrors(newErrors)
  return Object.keys(newErrors).length === 0
}
```

**Posibles resultados:**
- ✅ **Validación exitosa:** No hay errores, continúa con el login
- ❌ **Validación fallida:** Muestra errores debajo de los campos, no hace la petición

---

#### **PASO 5: Activar estado de carga**

**Archivo:** `LoginPage.jsx`

```
setIsLoading(true)
     ↓
El botón se deshabilita
     ↓
Aparece un spinner en el botón
     ↓
El texto cambia a "Iniciando sesión..."
```

**Por qué es importante:**
- Evita que el usuario haga clic múltiples veces
- Indica visualmente que algo está pasando
- Mejora la experiencia de usuario (UX)

---

#### **PASO 6: Llamar al servicio de autenticación**

**Archivo:** `LoginPage.jsx` → `authService.login()`

```
handleSubmit llama:
await authService.login(email, password)
     ↓
El control pasa a authService.js
```

---

#### **PASO 7: Petición HTTP al backend**

**Archivo:** `authService.js` → función `login()`

```
authService.login() se ejecuta
     ↓
Hace una petición POST a /auth/login
     ↓
Envía: { username: email, password: password }
     ↓
Espera la respuesta del backend
```

**Código relevante:**
```javascript
async login(email, password) {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: email,
      password: password
    })
  })
  
  const data = await response.json()
  
  // Procesar respuesta...
}
```

**Datos que se envían:**
```json
{
  "username": "usuario@ejemplo.com",
  "password": "miPassword123"
}
```

---

#### **PASO 8: Backend procesa la petición**

**Backend (Spring Boot):**

```
Backend recibe la petición
     ↓
Busca el usuario en la base de datos por email
     ↓
Compara la contraseña (usando bcrypt)
     ↓
Si es correcta:
  - Genera un token JWT
  - Retorna 200 OK con token y datos del usuario
     ↓
Si es incorrecta:
  - Retorna 401 Unauthorized con mensaje de error
```

**Respuesta exitosa del backend:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "usuario": {
    "idUsuario": 1,
    "nombre": "Juan Pérez",
    "correo": "juan@ejemplo.com",
    "rol": "LECTOR",
    "contrasena": "hashedPassword..."
  }
}
```

**Respuesta de error del backend:**
```json
{
  "message": "Credenciales inválidas"
}
```

---

#### **PASO 9: Transformación de datos (Backend → Frontend)**

**Archivo:** `authService.js`

```
authService recibe la respuesta del backend
     ↓
Verifica si response.ok (status 200-299)
     ↓
Transforma los datos del formato backend al frontend
     ↓
Retorna un objeto consistente
```

**Código relevante:**
```javascript
if (response.ok) {
  return {
    success: true,
    data: {
      token: data.token,
      user: {
        id: data.usuario.idUsuario,      // idUsuario → id
        name: data.usuario.nombre,        // nombre → name
        email: data.usuario.correo,       // correo → email
        role: data.usuario.rol,           // rol → role
        password: data.usuario.contrasena // contrasena → password
      }
    }
  }
}
```

**¿Por qué transformar?**
- El backend usa nombres en español (idUsuario, nombre, correo, contrasena)
- El frontend usa nombres en inglés (id, name, email, password)
- Esta capa de transformación mantiene la consistencia en cada lado

---

#### **PASO 10: LoginPage recibe el resultado**

**Archivo:** `LoginPage.jsx`

```
const result = await authService.login(...)
     ↓
result contiene { success, data } o { success, error }
     ↓
Se evalúa si fue exitoso
```

**Código relevante:**
```javascript
if (result.success) {
  // Login exitoso
  onLoginSuccess(result.data.user, result.data.token)
  navigate(from, { replace: true })
} else {
  // Login fallido
  setGeneralError(result.error || 'Email o contraseña incorrectos')
}
```

---

#### **PASO 11: Actualizar estado global (si login exitoso)**

**Archivo:** `LoginPage.jsx` → `App.jsx`

```
LoginPage llama:
onLoginSuccess(userData, token)
     ↓
Esta función viene de App.jsx (pasada por props)
     ↓
App.jsx actualiza su estado global
```

**Archivo:** `App.jsx` → función `handleLoginSuccess()`

```
handleLoginSuccess se ejecuta
     ↓
setUser(userData)
     ↓
setToken(authToken)
     ↓
setIsAuthenticated(true)
     ↓
saveSession(authToken, userData)
```

**Código relevante:**
```javascript
const handleLoginSuccess = (userData, authToken) => {
  // Actualizar estado de React
  setUser(userData)
  setToken(authToken)
  setIsAuthenticated(true)
  
  // Persistir en localStorage
  saveSession(authToken, userData)
}
```

**Estado de la aplicación después del login:**
```javascript
{
  isAuthenticated: true,
  user: {
    id: 1,
    name: "Juan Pérez",
    email: "juan@ejemplo.com",
    role: "LECTOR",
    password: "hashedPassword..."
  },
  token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  isLoading: false
}
```

---

#### **PASO 12: Persistir sesión en localStorage**

**Archivo:** `App.jsx` → `sessionStorage.js`

```
handleLoginSuccess llama:
saveSession(authToken, userData)
     ↓
sessionStorage.saveSession() se ejecuta
     ↓
Guarda en localStorage:
  - bibliofilia_token: "eyJ..."
  - bibliofilia_user: "{id:1,name:...}"
```

**Código relevante:**
```javascript
export function saveSession(token, user) {
  localStorage.setItem('bibliofilia_token', token)
  localStorage.setItem('bibliofilia_user', JSON.stringify(user))
}
```

**localStorage después del login:**
```
bibliofilia_token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
bibliofilia_user: '{"id":1,"name":"Juan Pérez","email":"juan@ejemplo.com",...}'
```

**Por qué es importante:**
- Permite que la sesión persista entre recargas
- El usuario no tiene que volver a iniciar sesión cada vez

---

#### **PASO 13: Redirección a la aplicación**

**Archivo:** `LoginPage.jsx`

```
navigate(from, { replace: true })
     ↓
React Router redirige al usuario
     ↓
Si intentó acceder a /app/collections → va a /app/collections
     ↓
Si vino directo de /login → va a /app (que redirige a /app/library)
```

**Código relevante:**
```javascript
// En LoginPage se guarda la URL de origen
const from = location.state?.from?.pathname || '/app'

// Después del login exitoso
navigate(from, { replace: true })
```

**¿Qué significa `replace: true`?**
- Reemplaza la entrada en el historial del navegador
- El botón "atrás" NO vuelve a la página de login
- Esto evita que el usuario se quede atrapado en un loop

---

#### **PASO 14: ProtectedRoute verifica la autenticación**

**Archivo:** `ProtectedRoute.jsx`

```
Usuario intenta acceder a /app/library
     ↓
ProtectedRoute envuelve la ruta
     ↓
Verifica isAuthenticated
     ↓
isAuthenticated === true → ✅ Muestra el contenido
```

**Código relevante:**
```javascript
function ProtectedRoute({ children, isAuthenticated, isLoading }) {
  if (isLoading) {
    return <Spinner />  // Aún cargando
  }
  
  if (!isAuthenticated) {
    return <Navigate to="/login" />  // No autenticado, redirigir
  }
  
  return children  // Autenticado, mostrar contenido
}
```

---

#### **PASO 15: Usuario ve la aplicación**

```
ProtectedRoute permite el acceso
     ↓
Se renderiza AppLayout con todas las páginas internas
     ↓
El usuario ve su biblioteca, colecciones, etc.
     ↓
Todas las peticiones al backend usan el token guardado
```

**Flujo completo terminado ✅**

---

## Flujo de Persistencia de Sesión

### ¿Qué pasa cuando el usuario recarga la página?

#### **Escenario:** Usuario ya inició sesión, cierra la pestaña, y vuelve a abrir la aplicación

```
Usuario abre la aplicación (App.jsx se monta)
     ↓
useEffect en App.jsx se ejecuta
     ↓
Llama a loadSession() desde sessionStorage.js
     ↓
loadSession() lee localStorage
     ↓
Encuentra token y user guardados
     ↓
Valida que los datos sean correctos
     ↓
Retorna { token, user }
     ↓
App.jsx actualiza su estado:
  - setToken(savedToken)
  - setUser(savedUser)
  - setIsAuthenticated(true)
     ↓
setIsLoading(false)
     ↓
La aplicación se renderiza con el usuario autenticado
     ↓
Usuario ve su biblioteca sin tener que iniciar sesión de nuevo ✅
```

**Código relevante en App.jsx:**
```javascript
useEffect(() => {
  // Solo se ejecuta una vez al montar el componente
  const { token: savedToken, user: savedUser } = loadSession()
  
  if (savedToken && savedUser) {
    setToken(savedToken)
    setUser(savedUser)
    setIsAuthenticated(true)
  }
  
  setIsLoading(false)
}, [])
```

**Validaciones que hace loadSession():**
```javascript
export function loadSession() {
  const token = localStorage.getItem('bibliofilia_token')
  const userJson = localStorage.getItem('bibliofilia_user')
  
  // Verificar que existan
  if (!token || !userJson) {
    return { token: null, user: null }
  }
  
  // Parsear el usuario
  const user = JSON.parse(userJson)
  
  // Validar tipos
  if (typeof token !== 'string' || typeof user !== 'object') {
    clearSession()  // Datos corruptos, limpiar
    return { token: null, user: null }
  }
  
  return { token, user }
}
```

---

## Flujo de Protección de Rutas

### ¿Cómo funciona ProtectedRoute?

#### **Escenario 1: Usuario NO autenticado intenta acceder a /app/collections**

```
Usuario navega a /app/collections
     ↓
React Router evalúa la ruta
     ↓
Encuentra que /app está envuelto en ProtectedRoute
     ↓
ProtectedRoute verifica isAuthenticated
     ↓
isAuthenticated === false
     ↓
ProtectedRoute renderiza:
<Navigate to="/login" state={{ from: location }} />
     ↓
Usuario es redirigido a /login
     ↓
Se guarda en state.from la URL que intentó acceder
     ↓
LoginPage puede usar esto para redirigir después del login
```

**Código relevante:**
```javascript
function ProtectedRoute({ children, isAuthenticated, isLoading }) {
  const location = useLocation()
  
  if (!isAuthenticated) {
    // Redirigir al login guardando la ubicación original
    return <Navigate to="/login" state={{ from: location }} replace />
  }
  
  return children
}
```

---

#### **Escenario 2: Usuario autenticado accede a /app/collections**

```
Usuario navega a /app/collections
     ↓
ProtectedRoute verifica isAuthenticated
     ↓
isAuthenticated === true
     ↓
ProtectedRoute renderiza children (el contenido protegido)
     ↓
Usuario ve la página de colecciones ✅
```

---

#### **Escenario 3: Aplicación aún cargando la sesión**

```
Usuario abre la aplicación
     ↓
App.jsx está verificando localStorage (isLoading === true)
     ↓
ProtectedRoute verifica isLoading
     ↓
isLoading === true
     ↓
ProtectedRoute renderiza un spinner
     ↓
Después de verificar la sesión, isLoading cambia a false
     ↓
ProtectedRoute vuelve a evaluar y muestra el contenido correcto
```

**Código relevante:**
```javascript
if (isLoading) {
  return (
    <div className="spinner-border">
      <span>Cargando...</span>
    </div>
  )
}
```

---

## Flujo de Logout

### ¿Qué pasa cuando el usuario cierra sesión?

```
Usuario hace clic en "Cerrar sesión" (en Profile o AppLayout)
     ↓
Se ejecuta onLogout() (viene de App.jsx)
     ↓
handleLogout() se ejecuta en App.jsx
     ↓
Limpia el estado:
  - setUser(null)
  - setToken(null)
  - setIsAuthenticated(false)
     ↓
Llama a clearSession() de sessionStorage.js
     ↓
clearSession() elimina de localStorage:
  - bibliofilia_token
  - bibliofilia_user
     ↓
React re-renderiza porque el estado cambió
     ↓
ProtectedRoute detecta isAuthenticated === false
     ↓
Redirige automáticamente a /login
     ↓
Usuario ve la página de login ✅
```

**Código relevante en App.jsx:**
```javascript
const handleLogout = () => {
  // Limpiar estado de React
  setUser(null)
  setToken(null)
  setIsAuthenticated(false)
  
  // Limpiar localStorage
  clearSession()
}
```

**Código relevante en sessionStorage.js:**
```javascript
export function clearSession() {
  localStorage.removeItem('bibliofilia_token')
  localStorage.removeItem('bibliofilia_user')
}
```

---

## Transformación de Datos (Backend ↔ Frontend)

### ¿Por qué transformamos los datos?

El backend (Spring Boot) y el frontend (React) usan convenciones de nombres diferentes:

| **Backend (español)** | **Frontend (inglés)** |
|-----------------------|-----------------------|
| `idUsuario`           | `id`                  |
| `nombre`              | `name`                |
| `correo`              | `email`               |
| `contrasena`          | `password`            |
| `rol`                 | `role`                |

### Flujo de transformación en login

#### **1. Frontend → Backend (Petición)**

```javascript
// Frontend envía:
authService.login('juan@ejemplo.com', 'miPassword')

// Se transforma a:
{
  "username": "juan@ejemplo.com",
  "password": "miPassword"
}
```

#### **2. Backend → Frontend (Respuesta)**

```javascript
// Backend responde:
{
  "token": "eyJ...",
  "usuario": {
    "idUsuario": 1,
    "nombre": "Juan Pérez",
    "correo": "juan@ejemplo.com",
    "rol": "LECTOR",
    "contrasena": "hashed..."
  }
}

// authService transforma a:
{
  success: true,
  data: {
    token: "eyJ...",
    user: {
      id: 1,
      name: "Juan Pérez",
      email: "juan@ejemplo.com",
      role: "LECTOR",
      password: "hashed..."
    }
  }
}
```

### ¿Dónde ocurre la transformación?

**Archivo:** `authService.js`

```javascript
if (response.ok) {
  return {
    success: true,
    data: {
      token: data.token,
      user: {
        id: data.usuario.idUsuario,      // ← Transformación
        name: data.usuario.nombre,        // ← Transformación
        email: data.usuario.correo,       // ← Transformación
        role: data.usuario.rol,           // ← Transformación
        password: data.usuario.contrasena // ← Transformación
      }
    }
  }
}
```

**Ventajas de este enfoque:**
- ✅ Cada lado del stack usa sus propias convenciones
- ✅ El resto de la aplicación frontend solo ve nombres en inglés
- ✅ Si el backend cambia, solo modificamos authService.js
- ✅ Más fácil de mantener y entender

---

## Manejo de Errores

### Tipos de errores y cómo se manejan

#### **1. Errores de validación del formulario**

**Archivo:** `LoginPage.jsx`

```
Usuario deja el email vacío y hace clic en "Iniciar sesión"
     ↓
validateForm() detecta el error
     ↓
Se guarda en el estado: errors.email = "El email es requerido"
     ↓
El input se marca con la clase "is-invalid"
     ↓
Aparece mensaje de error debajo del campo
     ↓
No se hace la petición al backend
```

**Código:**
```javascript
if (!formData.email.trim()) {
  newErrors.email = 'El email es requerido'
}
```

---

#### **2. Errores de credenciales incorrectas**

**Archivo:** `authService.js` → `LoginPage.jsx`

```
Usuario ingresa email/password incorrectos
     ↓
Backend responde 401 Unauthorized
     ↓
authService detecta !response.ok
     ↓
Retorna { success: false, error: "Credenciales inválidas" }
     ↓
LoginPage recibe el resultado
     ↓
setGeneralError("Credenciales inválidas")
     ↓
Aparece alerta roja arriba del formulario
```

**Código en authService:**
```javascript
if (response.ok) {
  // Login exitoso
} else {
  return {
    success: false,
    error: data.message || 'Credenciales inválidas'
  }
}
```

**Código en LoginPage:**
```javascript
if (result.success) {
  // Login exitoso
} else {
  setGeneralError(result.error || 'Email o contraseña incorrectos')
}
```

---

#### **3. Errores de conexión (servidor caído, sin internet)**

**Archivo:** `authService.js` → `LoginPage.jsx`

```
Usuario hace login pero el backend está caído
     ↓
fetch() lanza una excepción
     ↓
El catch del authService atrapa el error
     ↓
Retorna { success: false, error: "Error de conexión..." }
     ↓
LoginPage muestra el mensaje de error
```

**Código en authService:**
```javascript
try {
  const response = await fetch(...)
  // ...
} catch (error) {
  console.error('Login service error:', error)
  return {
    success: false,
    error: 'Error de conexión. Verifica que el servidor esté disponible.'
  }
}
```

---

#### **4. Errores de datos corruptos en localStorage**

**Archivo:** `sessionStorage.js`

```
localStorage tiene datos corruptos (JSON mal formado)
     ↓
loadSession() intenta parsear el JSON
     ↓
JSON.parse() lanza excepción
     ↓
El catch atrapa el error
     ↓
Llama a clearSession() para limpiar datos corruptos
     ↓
Retorna { token: null, user: null }
     ↓
Usuario tiene que iniciar sesión de nuevo
```

**Código:**
```javascript
try {
  const user = JSON.parse(userJson)
  // Validar datos...
  return { token, user }
} catch (error) {
  console.error('Error cargando sesión:', error)
  clearSession()  // Limpiar datos corruptos
  return { token: null, user: null }
}
```

---

## Diagramas de Flujo

### Flujo de Login Simplificado

```
┌──────────────────────────────────────────────────────────────┐
│                    INICIO: Usuario en /login                 │
└────────────────────────┬─────────────────────────────────────┘
                         ↓
                ┌────────────────┐
                │  LoginPage     │
                │  renderiza     │
                │  formulario    │
                └────────┬───────┘
                         ↓
                ┌────────────────┐
                │ Usuario escribe│
                │ email/password │
                └────────┬───────┘
                         ↓
                ┌────────────────┐
                │ Usuario hace   │
                │ clic en botón  │
                └────────┬───────┘
                         ↓
                ┌────────────────┐
                │ validateForm() │
                └────────┬───────┘
                         ↓
                  ┌──────┴──────┐
                  │ ¿Válido?    │
                  └──────┬──────┘
                   No ←──┘    └──→ Sí
                   ↓               ↓
         ┌─────────────────┐  ┌──────────────────┐
         │ Mostrar errores │  │ authService.login│
         │ en formulario   │  │ (petición HTTP)  │
         └─────────────────┘  └────────┬─────────┘
                                       ↓
                              ┌────────────────────┐
                              │ Backend valida     │
                              │ credenciales       │
                              └────────┬───────────┘
                                       ↓
                          ┌────────────┴────────────┐
                          │ ¿Credenciales correctas?│
                          └────────────┬────────────┘
                            No ←───────┘    └───→ Sí
                            ↓                    ↓
                  ┌───────────────────┐  ┌────────────────────┐
                  │ Mostrar error     │  │ Actualizar estado  │
                  │ "credenciales     │  │ global (App.jsx)   │
                  │  incorrectas"     │  └────────┬───────────┘
                  └───────────────────┘           ↓
                                         ┌────────────────────┐
                                         │ Guardar en         │
                                         │ localStorage       │
                                         └────────┬───────────┘
                                                  ↓
                                         ┌────────────────────┐
                                         │ Redirigir a /app   │
                                         └────────┬───────────┘
                                                  ↓
                                         ┌────────────────────┐
                                         │ ProtectedRoute     │
                                         │ verifica auth      │
                                         └────────┬───────────┘
                                                  ↓
                                         ┌────────────────────┐
                                         │ Usuario ve la      │
                                         │ aplicación ✅       │
                                         └────────────────────┘
```

---

### Flujo de Persistencia (Recarga de página)

```
┌────────────────────────────────────────────────────┐
│   Usuario recarga la página / Abre la aplicación  │
└────────────────────┬───────────────────────────────┘
                     ↓
            ┌────────────────┐
            │ App.jsx se     │
            │ monta (useEf.) │
            └────────┬───────┘
                     ↓
            ┌────────────────┐
            │ loadSession()  │
            │ lee localStorage
            └────────┬───────┘
                     ↓
        ┌────────────┴────────────┐
        │ ¿Hay token y user?      │
        └────────────┬────────────┘
          No ←───────┘    └───→ Sí
          ↓                    ↓
┌─────────────────┐  ┌─────────────────────┐
│ Usuario no      │  │ Actualizar estado:  │
│ autenticado     │  │ - setUser(savedUser)│
│                 │  │ - setToken(token)   │
│ Debe hacer      │  │ - setAuth(true)     │
│ login           │  └─────────┬───────────┘
└─────────────────┘            ↓
                      ┌─────────────────────┐
                      │ setIsLoading(false) │
                      └─────────┬───────────┘
                                ↓
                      ┌─────────────────────┐
                      │ Usuario ve la app   │
                      │ SIN hacer login ✅   │
                      └─────────────────────┘
```

---

### Flujo de Protección de Rutas

```
┌────────────────────────────────────────────────────┐
│     Usuario intenta acceder a /app/collections    │
└────────────────────┬───────────────────────────────┘
                     ↓
            ┌────────────────┐
            │ ProtectedRoute │
            │ evalúa         │
            └────────┬───────┘
                     ↓
        ┌────────────┴────────────┐
        │ ¿isLoading?             │
        └────────────┬────────────┘
          Sí ←───────┘    └───→ No
          ↓                    ↓
┌─────────────────┐  ┌─────────────────────┐
│ Mostrar spinner │  │ ¿isAuthenticated?   │
│ de carga        │  └─────────┬───────────┘
└─────────────────┘      No ←──┘    └──→ Sí
                         ↓               ↓
              ┌──────────────────┐  ┌──────────────────┐
              │ Redirigir a      │  │ Renderizar       │
              │ /login guardando │  │ children         │
              │ la URL en state  │  │ (contenido       │
              └────────┬─────────┘  │  protegido)      │
                       ↓            └────────┬─────────┘
              ┌──────────────────┐           ↓
              │ Usuario ve login │  ┌────────────────────┐
              └──────────────────┘  │ Usuario ve la      │
                                    │ página solicitada  │
                                    └────────────────────┘
```

---

## Resumen para Estudiar

### 🎯 Puntos Clave del Flujo de Login

#### **1. Componentes principales y sus roles**

| Componente | Rol |
|------------|-----|
| **LoginPage** | Interfaz de usuario, captura email/password, valida, muestra errores |
| **authService** | Intermediario con el backend, hace peticiones HTTP, transforma datos |
| **App.jsx** | Mantiene el estado global de autenticación, controla quién está logueado |
| **ProtectedRoute** | Guardia de rutas privadas, redirige a login si no hay autenticación |
| **sessionStorage** | Maneja localStorage, persiste la sesión entre recargas |

#### **2. Flujo de datos en login**

```
LoginPage → authService → Backend → authService → LoginPage → App.jsx → sessionStorage
```

1. **LoginPage** captura credenciales
2. **authService** las envía al backend
3. **Backend** valida y retorna token + usuario
4. **authService** transforma los datos
5. **LoginPage** recibe el resultado
6. **App.jsx** actualiza el estado global
7. **sessionStorage** guarda en localStorage

#### **3. Estado global de autenticación**

```javascript
{
  isAuthenticated: boolean,  // ¿Usuario logueado?
  user: object | null,       // Datos del usuario
  token: string | null,      // Token JWT
  isLoading: boolean         // ¿Cargando sesión inicial?
}
```

#### **4. Persistencia en localStorage**

```javascript
// Claves usadas:
'bibliofilia_token'  // Token JWT
'bibliofilia_user'   // Objeto usuario en JSON
```

- **Se guarda:** Después del login, después de actualizar perfil
- **Se lee:** Al cargar la aplicación (App.jsx useEffect)
- **Se limpia:** Al cerrar sesión, al detectar datos corruptos

#### **5. Transformación de datos**

| Backend (español) | Frontend (inglés) |
|-------------------|-------------------|
| `idUsuario` | `id` |
| `nombre` | `name` |
| `correo` | `email` |
| `contrasena` | `password` |
| `rol` | `role` |

**Dónde ocurre:** En `authService.js` al recibir respuestas del backend

#### **6. Protección de rutas**

- Todas las rutas bajo `/app/*` están protegidas
- `ProtectedRoute` verifica `isAuthenticated`
- Si no está autenticado → redirige a `/login`
- Guarda la URL intentada para redirigir después del login

#### **7. Tipos de errores**

| Error | Dónde se detecta | Cómo se muestra |
|-------|------------------|-----------------|
| Campo vacío | `validateForm()` | Mensaje bajo el campo |
| Email inválido | `validateForm()` | Mensaje bajo el campo |
| Credenciales incorrectas | Backend | Alerta roja arriba del form |
| Error de conexión | `fetch()` catch | Alerta roja arriba del form |
| Datos corruptos localStorage | `loadSession()` | Pide login de nuevo |

#### **8. Manejo de estado de carga**

```javascript
isLoading: true  → Muestra spinner
isLoading: false → Muestra contenido
```

- **Inicio:** `true` mientras verifica localStorage
- **Durante login:** `true` mientras espera respuesta del backend
- **Después:** `false` para mostrar interfaz

---

### 📚 Conceptos que debes entender para dominar este código

#### **1. React Hooks**
- `useState`: Para manejar estado local (email, password, errores, etc.)
- `useEffect`: Para ejecutar código al montar componentes (cargar sesión)
- `useNavigate`: Para redirigir programáticamente
- `useLocation`: Para saber desde dónde viene el usuario

#### **2. Async/Await**
```javascript
const result = await authService.login(email, password)
```
- Permite esperar respuestas de peticiones HTTP
- Hace el código más legible que con `.then()`
- Siempre envuelto en `try/catch` para manejar errores

#### **3. localStorage**
```javascript
localStorage.setItem('key', 'value')
localStorage.getItem('key')
localStorage.removeItem('key')
```
- Almacenamiento persistente en el navegador
- Solo acepta strings (por eso usamos `JSON.stringify` y `JSON.parse`)
- Persiste entre recargas y cierres del navegador

#### **4. Fetch API**
```javascript
const response = await fetch(url, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(data)
})
```
- API nativa para hacer peticiones HTTP
- Retorna una Promise
- Necesita convertir respuestas a JSON con `response.json()`

#### **5. React Router**
```javascript
<Route path="/login" element={<LoginPage />} />
<Route path="/app" element={<ProtectedRoute>...</ProtectedRoute>} />
```
- Maneja la navegación sin recargar la página (SPA)
- `<Navigate>` redirige programáticamente
- `replace: true` reemplaza entrada del historial

#### **6. Props y flujo de datos**
```javascript
<LoginPage onLoginSuccess={handleLoginSuccess} />
```
- Los datos fluyen de padres a hijos mediante props
- Las funciones también se pasan por props
- El hijo (LoginPage) llama a la función del padre (App.jsx)

#### **7. Controlled Components**
```javascript
<input value={formData.email} onChange={handleChange} />
```
- React controla el valor del input
- Cada cambio actualiza el estado
- El estado es la "fuente de verdad"

---

### ✅ Checklist: ¿Entiendes el flujo de login?

Marca cada punto cuando puedas explicarlo con tus propias palabras:

- [ ] ¿Qué hace `LoginPage` y cuáles son sus responsabilidades?
- [ ] ¿Cómo fluyen los datos desde el formulario hasta el backend?
- [ ] ¿Por qué transformamos los datos entre backend y frontend?
- [ ] ¿Qué es `authService` y por qué existe?
- [ ] ¿Cómo se guarda la sesión en localStorage?
- [ ] ¿Cómo se carga la sesión al recargar la página?
- [ ] ¿Qué hace `ProtectedRoute` y por qué es importante?
- [ ] ¿Cómo maneja App.jsx el estado global de autenticación?
- [ ] ¿Qué pasa cuando el usuario cierra sesión?
- [ ] ¿Cómo se manejan los diferentes tipos de errores?
- [ ] ¿Por qué usamos `isLoading` y cuándo es `true` o `false`?
- [ ] ¿Qué significa `replace: true` en navigate()?

---

### 🚀 Ejercicios para practicar

#### **Ejercicio 1: Seguir el flujo**
Abre las DevTools del navegador y sigue el flujo completo de login:
1. Pon `console.log()` en cada función importante
2. Observa en qué orden se ejecutan
3. Revisa el estado de React con React DevTools
4. Inspecciona localStorage en Application tab

#### **Ejercicio 2: Probar casos de error**
1. Intenta iniciar sesión con credenciales incorrectas
2. Apaga el backend y prueba iniciar sesión
3. Corrompe manualmente los datos de localStorage
4. Observa cómo se manejan los errores en cada caso

#### **Ejercicio 3: Modificar el flujo**
1. Agrega un campo "Recordarme" en el login
2. Si está marcado, guarda la sesión en localStorage
3. Si no está marcado, solo guarda en memoria (no persiste)

#### **Ejercicio 4: Debugging**
1. Pon un breakpoint en `handleSubmit` de LoginPage
2. Ejecuta el login paso a paso con el debugger
3. Observa cómo cambian las variables en cada paso

---

### 📖 Recursos adicionales para estudiar

- **React Router:** https://reactrouter.com/
- **localStorage:** https://developer.mozilla.org/es/docs/Web/API/Window/localStorage
- **Fetch API:** https://developer.mozilla.org/es/docs/Web/API/Fetch_API
- **JWT:** https://jwt.io/introduction
- **React Hooks:** https://es.react.dev/reference/react

---

## Conclusión

El flujo de login de Bibliofilia es un ejemplo completo de autenticación en una SPA moderna. Los conceptos clave son:

1. **Separación de responsabilidades:** Cada archivo tiene un propósito claro
2. **Estado global centralizado:** App.jsx es la fuente de verdad
3. **Persistencia:** localStorage mantiene la sesión viva
4. **Protección de rutas:** ProtectedRoute impide accesos no autorizados
5. **Manejo robusto de errores:** Cada tipo de error se captura y muestra apropiadamente
6. **Transformación de datos:** authService actúa como capa de adaptación

Dominar este flujo te da las bases para entender cualquier sistema de autenticación en React. ¡Sigue practicando y experimentando! 🚀

