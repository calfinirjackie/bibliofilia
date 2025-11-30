# FLUJO COMPLETO DEL PERFIL DE USUARIO

## TABLA DE CONTENIDOS
1. [Introducción](#introducción)
2. [Estructura General](#estructura-general)
3. [Flujo de Navegación al Perfil](#flujo-de-navegación-al-perfil)
4. [Flujo de Visualización de Datos](#flujo-de-visualización-de-datos)
5. [Flujo de Edición del Perfil](#flujo-de-edición-del-perfil)
6. [Flujo de Cerrar Sesión](#flujo-de-cerrar-sesión)
7. [Manejo de Errores y Validaciones](#manejo-de-errores-y-validaciones)
8. [Conexión entre Componentes](#conexión-entre-componentes)
9. [Casos Especiales y Limitaciones](#casos-especiales-y-limitaciones)
10. [Resumen para Estudiar](#resumen-para-estudiar)

---

## INTRODUCCIÓN

El **módulo de Perfil de Usuario** permite a los usuarios ver y editar su información personal dentro de la aplicación Bibliofilia. Este módulo es parte del área privada de la aplicación, lo que significa que solo los usuarios autenticados pueden acceder a él.

### ¿Qué puede hacer el usuario en esta sección?

- Ver su información completa (nombre, email, rol, fecha de registro)
- Editar su nombre completo
- Cerrar sesión en el dispositivo actual

### ¿Qué NO puede hacer?

- Modificar su email (restricción del backend)
- Cambiar su rol (solo administradores pueden hacerlo)
- Cambiar su contraseña (funcionalidad no implementada)

---

## ESTRUCTURA GENERAL

### Archivos involucrados

El flujo del perfil involucra varios archivos que trabajan juntos:

```
src/
├── App.jsx                          # Componente raíz - maneja autenticación global
├── pages/app/
│   └── Profile.jsx                  # Componente principal del perfil
├── services/
│   └── authService.js               # Servicio para peticiones de autenticación
├── utils/
│   ├── formValidation.js            # Funciones de validación de formularios
│   └── sessionStorage.js            # Gestión de localStorage
└── components/app/
    └── AppLayout.jsx                # Layout que envuelve todas las páginas privadas
```

### ¿Qué hace cada archivo?

**Profile.jsx**
- Muestra el formulario con los datos del usuario
- Maneja los estados del formulario (modo lectura/edición, loading, errores, etc.)
- Valida los datos antes de enviarlos
- Llama al servicio para guardar los cambios
- Gestiona el cierre de sesión

**authService.js**
- Contiene la lógica para hacer peticiones al backend
- Función `updateUser()`: actualiza los datos del usuario en el servidor
- Transforma los datos entre el formato del frontend y el backend
- Maneja errores de red y respuestas del servidor

**formValidation.js**
- Función `validateName()`: verifica que el nombre tenga al menos 2 palabras
- Se usa para validar antes de enviar el formulario

**sessionStorage.js**
- Función `saveSession()`: guarda token y usuario en localStorage
- Función `loadSession()`: recupera la sesión guardada
- Función `clearSession()`: elimina la sesión (al cerrar sesión)

**App.jsx**
- Mantiene el estado global de autenticación (user, token, isAuthenticated)
- Función `handleUpdateUser()`: actualiza el usuario en el estado global
- Función `handleLogout()`: cierra sesión y limpia todo

**AppLayout.jsx**
- Componente que envuelve todas las páginas privadas
- Muestra el header y la navegación
- Usa `<Outlet />` para renderizar las páginas hijas (incluido Profile)

---

## FLUJO DE NAVEGACIÓN AL PERFIL

### ¿Cómo llega el usuario a la página de perfil?

Hay varias formas de acceder a la página de perfil:

1. **Desde la URL directa**: El usuario escribe `/app/profile` en la barra de direcciones
2. **Desde el menú de navegación**: Hace clic en "Mi perfil" en el header/sidebar
3. **Redirección automática**: Desde otra parte de la aplicación

### Paso a paso técnico:

**1. Usuario intenta acceder a `/app/profile`**

El usuario hace clic en un enlace o escribe la URL directamente.

**2. React Router evalúa las rutas en App.jsx**

```javascript
// En App.jsx
<Route path="/app" element={
  <ProtectedRoute isAuthenticated={isAuthenticated} isLoading={isLoading}>
    <AppLayout user={user} token={token} onLogout={handleLogout} onUpdateUser={handleUpdateUser} />
  </ProtectedRoute>
}>
  <Route path="profile" element={
    <Profile user={user} token={token} onLogout={handleLogout} onUpdateUser={handleUpdateUser} />
  } />
</Route>
```

**3. ProtectedRoute verifica la autenticación**

Antes de mostrar la página, `ProtectedRoute` verifica:
- ¿Hay un usuario autenticado? (`isAuthenticated === true`)
- Si NO hay usuario autenticado → redirige a `/login`
- Si SÍ hay usuario autenticado → permite continuar

**4. Se renderiza AppLayout**

`AppLayout` es el "contenedor" de todas las páginas privadas. Renderiza:
- El header de la aplicación (con logo, menú, nombre de usuario)
- Un área de contenido donde se muestra la página hija
- La página hija se renderiza a través del componente `<Outlet />` de React Router

**5. Se renderiza Profile dentro del Outlet**

React Router renderiza el componente `Profile` dentro del área de contenido de `AppLayout`.

El componente `Profile` recibe estas props:
- `user`: objeto con los datos del usuario actual
- `token`: token JWT para autenticar peticiones
- `onLogout`: función para cerrar sesión
- `onUpdateUser`: función para actualizar el usuario en el estado global

**6. Profile muestra los datos del usuario**

El componente inicializa sus estados internos y muestra el formulario con los datos del usuario.

---

## FLUJO DE VISUALIZACIÓN DE DATOS

### ¿De dónde vienen los datos del usuario?

Los datos del usuario que se muestran en el perfil vienen del **estado global** de `App.jsx`.

### Paso a paso:

**1. Al cargar la aplicación (App.jsx)**

Cuando el usuario recarga la página o abre la aplicación por primera vez, `App.jsx` ejecuta este código:

```javascript
useEffect(() => {
  // Intentar cargar la sesión guardada en localStorage
  const { token: savedToken, user: savedUser } = loadSession()
  
  if (savedToken && savedUser) {
    setToken(savedToken)
    setUser(savedUser)
    setIsAuthenticated(true)
  }
  
  setIsLoading(false)
}, [])
```

Esto recupera:
- El **token JWT** guardado en localStorage (clave: `bibliofilia_token`)
- Los **datos del usuario** guardados en localStorage (clave: `bibliofilia_user`)

**2. App.jsx pasa el usuario a Profile**

```javascript
<Route path="profile" element={
  <Profile 
    user={user}  // <- Aquí pasa los datos del usuario
    token={token} 
    onLogout={handleLogout} 
    onUpdateUser={handleUpdateUser} 
  />
} />
```

**3. Profile inicializa su estado local con los datos del usuario**

```javascript
const [formData, setFormData] = useState({
  name: user?.name || '',
  email: user?.email || ''
})
```

El operador `?.` (optional chaining) previene errores si `user` es `null` o `undefined`.

**4. Profile renderiza el formulario con los datos**

El JSX muestra los datos en los campos del formulario:

```javascript
<input
  type="text"
  value={formData.name}  // <- Muestra el nombre del usuario
  disabled={!isEditing}  // <- Deshabilitado si no está en modo edición
/>
```

### ¿Qué datos se muestran?

El perfil muestra estos datos:

| Campo | Fuente | ¿Editable? |
|-------|--------|-----------|
| Nombre completo | `user.name` | ✅ Sí |
| Email | `user.email` | ❌ No |
| Rol | `user.role` | ❌ No |
| Fecha de registro | `user.createdAt` | ❌ No |

---

## FLUJO DE EDICIÓN DEL PERFIL

Este es el flujo más complejo e importante. Vamos a verlo paso a paso con todo detalle.

### FASE 1: Activar el modo edición

**1. Usuario hace clic en "Editar perfil"**

El botón ejecuta: `onClick={() => setIsEditing(true)}`

**2. El estado `isEditing` cambia a `true`**

Esto provoca que React re-renderice el componente con cambios visuales:
- Los campos editables se habilitan (`disabled={!isEditing}` → `disabled={false}`)
- Aparecen los botones "Cancelar" y "Guardar cambios"
- Desaparece el botón "Editar perfil"

### FASE 2: Usuario edita los campos

**1. Usuario escribe en el campo "Nombre completo"**

Cada vez que escribe una letra, se dispara el evento `onChange`:

```javascript
<input
  name="name"
  value={formData.name}
  onChange={handleChange}  // <- Se ejecuta en cada tecla
/>
```

**2. Se ejecuta `handleChange`**

Esta función hace varias cosas:

```javascript
const handleChange = (e) => {
  const { name, value } = e.target
  // name = "name"
  // value = "Juan Pérez" (lo que el usuario escribió)
  
  // Actualizar el valor en el estado
  setFormData(prev => ({
    ...prev,
    [name]: value  // Actualiza formData.name con el nuevo valor
  }))
  
  // Si había un error en este campo, limpiarlo
  if (errors[name]) {
    setErrors(prev => ({
      ...prev,
      [name]: ''
    }))
  }
  
  // Limpiar mensajes generales
  if (error) setError('')
  if (success) setSuccess('')
}
```

**3. React re-renderiza el componente**

Como `formData` cambió, React actualiza el input para mostrar el nuevo valor.

### FASE 3: Usuario hace clic en "Guardar cambios"

**1. Se dispara el evento `onSubmit` del formulario**

```javascript
<form onSubmit={handleSubmit}>
```

**2. Se ejecuta `handleSubmit`**

Vamos a ver esta función paso por paso:

**Paso 2.1: Prevenir recarga de página**

```javascript
e.preventDefault()
```

Por defecto, los formularios HTML recargan la página al enviarse. Esto lo previene.

**Paso 2.2: Validar el formulario**

```javascript
if (!validateForm()) return
```

La función `validateForm()` verifica que:
- El nombre tenga al menos 2 palabras (nombre y apellido)

Si la validación falla:
- Se actualiza el estado `errors` con los mensajes de error
- La función retorna `false`
- `handleSubmit` se detiene (por el `return`)

Si la validación es exitosa:
- Retorna `true` y continúa

**Paso 2.3: Preparar la interfaz para el guardado**

```javascript
setIsLoading(true)  // Mostrar spinner en el botón
setError('')        // Limpiar error anterior (si había)
setSuccess('')      // Limpiar mensaje de éxito anterior
```

**Paso 2.4: Preparar los datos para enviar**

```javascript
const userData = {
  name: formData.name.trim()  // Eliminar espacios al inicio y final
}
```

**Paso 2.5: Llamar al servicio para actualizar el usuario**

```javascript
const result = await authService.updateUser(token, userData)
```

Esto hace una petición al backend. Veamos qué pasa dentro de `authService.updateUser()`:

**Dentro de authService.updateUser()**

```javascript
async updateUser(token, userData) {
  // 1. Obtener el usuario guardado en localStorage
  const storedUser = localStorage.getItem('bibliofilia_user')
  const user = JSON.parse(storedUser)
  
  // 2. Hacer petición PUT al backend
  const response = await fetch(`${API_BASE_URL}/api/usuarios/${user.id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`  // Token para autenticar
    },
    body: JSON.stringify({
      nombre: userData.name || user.name,  // Nuevo nombre o mantener actual
      correo: user.email,                   // Email original (no modificable)
      contrasena: user.password,            // Contraseña actual
      rol: user.role                        // Rol actual
    })
  })
  
  // 3. Convertir respuesta a JSON
  const data = await response.json()
  
  // 4. Verificar si fue exitoso
  if (response.ok) {
    // Transformar del formato backend al frontend
    return {
      success: true,
      data: {
        id: data.idUsuario,
        name: data.nombre,
        email: data.correo,
        role: data.rol,
        password: data.contrasena
      }
    }
  } else {
    return {
      success: false,
      error: data.message || 'Error al actualizar usuario'
    }
  }
}
```

**¿Por qué enviamos todos los campos?**

El backend requiere que enviemos **todos los campos** del usuario (nombre, correo, contraseña, rol), aunque solo queramos actualizar uno. Por eso obtenemos los datos actuales desde localStorage y los combinamos con los nuevos.

**¿Qué hace el backend?**

1. Valida el token JWT (verifica que el usuario esté autenticado)
2. Busca el usuario en la base de datos por su ID
3. Actualiza los campos del usuario
4. Guarda los cambios en la base de datos
5. Devuelve el usuario actualizado

**Paso 2.6: Procesar la respuesta**

De vuelta en `handleSubmit` de Profile.jsx:

```javascript
if (result.success) {
  // Actualización exitosa
  
  // 1. Actualizar el usuario en el estado global de App.jsx
  onUpdateUser(result.data)
  
  // 2. Mostrar mensaje de éxito
  setSuccess('Perfil actualizado correctamente')
  
  // 3. Salir del modo edición
  setIsEditing(false)
  
} else {
  // Hubo un error
  setError(result.error || 'Error al actualizar el perfil')
}
```

**¿Qué hace `onUpdateUser(result.data)`?**

Esta función viene de `App.jsx` y hace esto:

```javascript
const handleUpdateUser = (updatedUser) => {
  setUser(updatedUser)                    // Actualizar estado global
  saveSession(token, updatedUser)         // Actualizar localStorage
}
```

Esto es importante porque:
- Actualiza el usuario en el estado global → todos los componentes ven el nuevo nombre
- Actualiza localStorage → si el usuario recarga la página, mantiene los datos nuevos

**Paso 2.7: Limpiar estado de carga**

```javascript
finally {
  setIsLoading(false)  // Ocultar spinner
}
```

El bloque `finally` se ejecuta siempre, haya éxito o error.

### FASE 4: Ver el resultado

**Si fue exitoso:**
- El formulario vuelve a modo lectura (campos deshabilitados)
- Aparece un mensaje verde: "Perfil actualizado correctamente"
- El nombre actualizado se muestra en el perfil
- El nombre también se actualiza en el header (porque `user` cambió en App.jsx)

**Si hubo error:**
- El formulario sigue en modo edición
- Aparece un mensaje rojo con el error
- El usuario puede corregir e intentar de nuevo

### FASE 5: Usuario hace clic en "Cancelar" (flujo alternativo)

Si el usuario hace clic en "Cancelar" en lugar de "Guardar":

**1. Se ejecuta `handleCancel`**

```javascript
const handleCancel = () => {
  // Restaurar valores originales del usuario
  setFormData({
    name: user?.name || '',
    email: user?.email || ''
  })
  
  // Limpiar errores y mensajes
  setErrors({})
  setError('')
  setSuccess('')
  
  // Salir del modo edición
  setIsEditing(false)
}
```

**2. El formulario vuelve a modo lectura**

Con los datos originales del usuario (descarta cualquier cambio).

---

## FLUJO DE CERRAR SESIÓN

Este flujo permite al usuario salir de su cuenta.

### Paso a paso:

**1. Usuario hace clic en "Cerrar sesión"**

El botón ejecuta: `onClick={handleLogout}`

**2. Se ejecuta `handleLogout` en Profile.jsx**

```javascript
const handleLogout = () => {
  // Pedir confirmación
  if (window.confirm('¿Estás seguro de que quieres cerrar sesión?')) {
    onLogout()
  }
}
```

**¿Por qué pedimos confirmación?**

Para evitar cierres de sesión accidentales. Es una buena práctica UX.

**3. Si el usuario confirma, se ejecuta `onLogout()`**

Esta función viene de `App.jsx`:

```javascript
const handleLogout = () => {
  // Limpiar estado de autenticación
  setUser(null)
  setToken(null)
  setIsAuthenticated(false)
  
  // Limpiar localStorage
  clearSession()
}
```

La función `clearSession()` (de `sessionStorage.js`) hace:

```javascript
export function clearSession() {
  localStorage.removeItem('bibliofilia_token')
  localStorage.removeItem('bibliofilia_user')
}
```

**4. React detecta que `isAuthenticated` es `false`**

`ProtectedRoute` está vigilando el valor de `isAuthenticated`:

```javascript
function ProtectedRoute({ isAuthenticated, children }) {
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />  // Redirigir al login
  }
  return children
}
```

**5. El usuario es redirigido automáticamente a `/login`**

Ya no puede acceder a ninguna página privada hasta que inicie sesión de nuevo.

---

## MANEJO DE ERRORES Y VALIDACIONES

### Validaciones del lado del cliente (frontend)

**Validación del nombre:**

Se ejecuta antes de enviar el formulario:

```javascript
const validateForm = () => {
  const newErrors = {}
  
  // Verificar que el nombre tenga al menos 2 palabras
  if (!validateName(formData.name)) {
    newErrors.name = 'Indica nombre y apellido'
  }
  
  setErrors(newErrors)
  return Object.keys(newErrors).length === 0
}
```

La función `validateName` (de `formValidation.js`) hace:

```javascript
export function validateName(name) {
  if (!name || !name.trim()) return false  // Verificar que no esté vacío
  const words = name.trim().split(/\s+/)   // Dividir en palabras
  return words.length >= 2 && words.every(word => word.length > 0)
}
```

**¿Qué pasa si la validación falla?**

- Se muestra un mensaje rojo debajo del campo: "Indica nombre y apellido"
- El borde del campo se pone rojo (clase `is-invalid`)
- El formulario no se envía

### Validaciones del lado del servidor (backend)

Aunque el frontend valide, el backend también tiene sus propias validaciones:

- **Token inválido o expirado** → Error 401 Unauthorized
- **Usuario no encontrado** → Error 404 Not Found
- **Datos inválidos** → Error 400 Bad Request

**¿Cómo se manejan estos errores?**

En `authService.updateUser()`:

```javascript
if (response.ok) {
  return { success: true, data: {...} }
} else {
  return { success: false, error: data.message || 'Error al actualizar usuario' }
}
```

Y en `handleSubmit` de Profile.jsx:

```javascript
if (result.success) {
  // Éxito
} else {
  setError(result.error)  // Mostrar el error del backend
}
```

### Errores de red

Si hay un error de red (servidor caído, sin internet, timeout):

```javascript
try {
  const result = await authService.updateUser(token, userData)
} catch (error) {
  console.error('Update profile error:', error)
  setError('Error al actualizar el perfil. Intenta nuevamente.')
}
```

El bloque `catch` captura estos errores y muestra un mensaje genérico al usuario.

---

## CONEXIÓN ENTRE COMPONENTES

### Diagrama de flujo de datos

```
App.jsx (Estado global)
  ├── user (estado)
  ├── token (estado)
  ├── handleUpdateUser (función)
  └── handleLogout (función)
        │
        │ (pasa como props)
        ↓
AppLayout.jsx
        │
        │ (pasa a través de <Outlet />)
        ↓
Profile.jsx (Componente de perfil)
  ├── Recibe: user, token, onUpdateUser, onLogout
  ├── Maneja: formData, isEditing, isLoading, errors
  └── Llama a: authService.updateUser()
        │
        ↓
authService.js (Servicio)
  └── updateUser()
        │
        │ (petición HTTP)
        ↓
Backend API
  └── PUT /api/usuarios/:id
        │
        │ (respuesta)
        ↓
authService.js
  └── Retorna: { success, data/error }
        │
        ↓
Profile.jsx
  └── Llama a: onUpdateUser(data)
        │
        ↓
App.jsx
  └── Actualiza: setUser(data) y saveSession()
        │
        ↓
localStorage
  └── Guarda: bibliofilia_user (actualizado)
```

### ¿Quién le pasa props a quién?

**App.jsx pasa a Profile.jsx (a través de Route):**
- `user`: datos del usuario actual
- `token`: token JWT
- `onUpdateUser`: función para actualizar el usuario
- `onLogout`: función para cerrar sesión

**Profile.jsx NO pasa props a otros componentes**
- Profile es un componente "hoja" (no tiene hijos)
- Solo recibe props y llama a servicios

### ¿Cómo se comparte la información?

**Estado global (App.jsx):**
- `user`, `token`, `isAuthenticated`
- Se comparte con todos los componentes hijos a través de props
- Cuando cambia, todos los componentes que lo usan se re-renderizan

**localStorage:**
- Persiste la sesión entre recargas de página
- Se actualiza cada vez que el usuario cambia
- Se lee al cargar la aplicación

**Peticiones HTTP:**
- El componente llama al servicio
- El servicio hace la petición al backend
- El backend consulta/actualiza la base de datos
- La respuesta regresa por el mismo camino

---

## CASOS ESPECIALES Y LIMITACIONES

### 1. Email no modificable

**Problema:**
En el código original, el campo email aparecía como editable, lo que confundía al usuario. Intentaba cambiarlo pero el backend lo ignoraba.

**Solución en el código refactorizado:**
```javascript
<input
  type="email"
  value={formData.email}
  disabled  // Siempre deshabilitado
  readOnly  // Atributo HTML que indica que es de solo lectura
/>
<div className="form-text">
  El email no se puede modificar
</div>
```

Ahora el campo está visualmente deshabilitado y tiene un mensaje explicativo.

### 2. Contraseña guardada en localStorage

**Limitación de seguridad:**

El código actual guarda la contraseña del usuario en localStorage:

```javascript
{
  id: 1,
  name: "Juan Pérez",
  email: "juan@example.com",
  password: "mi_contraseña_123"  // ⚠️ No es seguro
}
```

**¿Por qué se hace esto?**

Porque el backend requiere enviar la contraseña en cada actualización de usuario. Si no la guardamos, no podemos hacer updates.

**¿Es seguro?**

❌ No es ideal. localStorage puede ser accedido por scripts maliciosos (XSS attacks).

**Mejor práctica:**
- El backend debería permitir updates sin requerir la contraseña
- O implementar un endpoint separado para cambiar contraseña

### 3. Refresco de página durante edición

**¿Qué pasa si el usuario está editando y recarga la página?**

1. Al recargar, React re-monta todos los componentes
2. Profile.jsx reinicia su estado:
   ```javascript
   const [isEditing, setIsEditing] = useState(false)  // Vuelve a false
   const [formData, setFormData] = useState({
     name: user?.name || '',  // Vuelve a los datos originales
     email: user?.email || ''
   })
   ```
3. El usuario pierde cualquier cambio no guardado
4. El formulario vuelve a modo lectura

**Solución posible (no implementada):**
Guardar el estado de edición en localStorage o sessionStorage.

### 4. Token expirado

**¿Qué pasa si el token JWT expira?**

1. El usuario intenta guardar cambios
2. El backend responde con error 401 Unauthorized
3. authService retorna: `{ success: false, error: "Token expirado" }`
4. Profile muestra el error al usuario
5. El usuario debe cerrar sesión y volver a loguearse

**Mejora posible:**
Detectar el error 401 y redirigir automáticamente al login.

### 5. Múltiples pestañas abiertas

**Escenario:**
El usuario tiene la aplicación abierta en 2 pestañas del navegador.

**Problema:**
Si actualiza el perfil en la pestaña A, la pestaña B no se entera del cambio.

**¿Por qué?**
Porque cada pestaña tiene su propio estado de React independiente. Solo comparten localStorage.

**Solución posible:**
Usar `storage` event listener para sincronizar cambios entre pestañas:

```javascript
useEffect(() => {
  const handleStorageChange = (e) => {
    if (e.key === 'bibliofilia_user') {
      const newUser = JSON.parse(e.newValue)
      setUser(newUser)
    }
  }
  
  window.addEventListener('storage', handleStorageChange)
  return () => window.removeEventListener('storage', handleStorageChange)
}, [])
```

---

## RESUMEN PARA ESTUDIAR

### Puntos clave del flujo

#### 1. **Arquitectura de componentes**
- `App.jsx` es el componente raíz que maneja el estado global de autenticación
- `Profile.jsx` es un componente controlado que recibe todo por props
- La comunicación es unidireccional: padre → hijo

#### 2. **Estados importantes**
- **En App.jsx**: `user`, `token`, `isAuthenticated`
- **En Profile.jsx**: `formData`, `isEditing`, `isLoading`, `errors`, `error`, `success`

#### 3. **Flujo de edición completo**
```
Usuario hace clic en "Editar"
  → isEditing = true
  → Campos se habilitan
  → Usuario edita
  → Usuario hace clic en "Guardar"
  → Validación del frontend
  → Petición al backend (authService.updateUser)
  → Backend valida y actualiza en DB
  → Respuesta al frontend
  → onUpdateUser actualiza App.jsx
  → saveSession actualiza localStorage
  → isEditing = false
  → Mensaje de éxito
```

#### 4. **Validaciones en dos niveles**
- **Frontend**: Valida formato (nombre debe tener 2 palabras)
- **Backend**: Valida permisos, token, existencia del usuario

#### 5. **Persistencia de datos**
- **localStorage**: Guarda token y usuario para mantener sesión entre recargas
- **Estado de React**: Datos en memoria durante la sesión activa
- **Base de datos**: Almacenamiento permanente en el backend

#### 6. **Manejo de errores**
- Errores de validación: se muestran debajo de cada campo
- Errores del backend: se muestran en un alert rojo
- Errores de red: se capturan con try/catch

#### 7. **Transformación de datos**
El backend y frontend usan nombres diferentes para los campos:
```javascript
// Backend
{ idUsuario, nombre, correo, contrasena, rol }

// Frontend
{ id, name, email, password, role }
```

authService hace la conversión en ambas direcciones.

#### 8. **Ciclo de vida del componente**
```
1. Componente se monta
2. Inicializa estados con datos del usuario (props)
3. Renderiza formulario en modo lectura
4. Usuario interactúa (edita, guarda, cancela, cierra sesión)
5. Estados cambian → React re-renderiza
6. Componente se desmonta cuando el usuario navega a otra página
```

### Lo que DEBES entender para sentir que dominas este código

#### ✅ Conceptos básicos
- [ ] ¿Qué es un componente controlado en React?
- [ ] ¿Cómo funcionan los estados (`useState`)?
- [ ] ¿Qué hace `useEffect` y cuándo se ejecuta?
- [ ] ¿Qué es un prop y cómo se pasa de padre a hijo?

#### ✅ Flujo de datos
- [ ] ¿De dónde vienen los datos del usuario que se muestran en Profile?
- [ ] ¿Qué pasa cuando llamo a `onUpdateUser(data)`?
- [ ] ¿Por qué necesito guardar en localStorage y en el estado?
- [ ] ¿Cómo se comunica el frontend con el backend?

#### ✅ Autenticación
- [ ] ¿Qué es un token JWT y para qué sirve?
- [ ] ¿Dónde se guarda el token y por qué?
- [ ] ¿Cómo se envía el token en las peticiones HTTP?
- [ ] ¿Qué pasa cuando el token expira?

#### ✅ Formularios
- [ ] ¿Cómo funciona el evento `onChange` en los inputs?
- [ ] ¿Por qué necesito `e.preventDefault()` en el submit?
- [ ] ¿Cómo se valida un formulario antes de enviarlo?
- [ ] ¿Qué es un formulario controlado vs no controlado?

#### ✅ Peticiones HTTP
- [ ] ¿Qué hace `fetch()` y cómo se usa?
- [ ] ¿Qué es `async/await`?
- [ ] ¿Cómo se manejan errores en peticiones asíncronas?
- [ ] ¿Qué es un endpoint y qué método HTTP usa cada acción?

#### ✅ Manejo de errores
- [ ] ¿Qué diferencia hay entre try/catch y validación de formulario?
- [ ] ¿Cómo muestro mensajes de error al usuario?
- [ ] ¿Qué pasa si el servidor no responde?
- [ ] ¿Cómo sé si un error viene del frontend o del backend?

#### ✅ React Router
- [ ] ¿Cómo funcionan las rutas protegidas?
- [ ] ¿Qué es `<Outlet />` en AppLayout?
- [ ] ¿Cómo navega React Router sin recargar la página?
- [ ] ¿Qué pasa cuando cambio la URL manualmente?

### Ejercicios para practicar

1. **Agregar validación de email único**
   - Antes de guardar, verificar en el backend si el email ya existe
   - Mostrar error si está duplicado

2. **Implementar cambio de contraseña**
   - Agregar campos: contraseña actual, nueva contraseña, confirmar contraseña
   - Validar que coincidan
   - Crear endpoint en backend para cambiar contraseña

3. **Agregar foto de perfil**
   - Permitir subir una imagen
   - Guardar la URL en el usuario
   - Mostrar la imagen en lugar del ícono

4. **Implementar modo oscuro**
   - Agregar preferencia en el perfil de usuario
   - Guardar en localStorage
   - Aplicar tema en toda la aplicación

5. **Mejorar el feedback visual**
   - Agregar animaciones al guardar
   - Mostrar tooltip con información
   - Agregar confirmación antes de cambios importantes

### Recursos adicionales para estudiar

**Conceptos de React:**
- Estados y props
- Componentes controlados
- Hooks (useState, useEffect)
- Ciclo de vida de componentes

**Conceptos de JavaScript:**
- Funciones asíncronas (async/await)
- Promesas
- Desestructuración
- Optional chaining (?.)
- Spread operator (...)

**Conceptos de HTTP:**
- Métodos: GET, POST, PUT, DELETE
- Headers y body
- Códigos de estado (200, 401, 404, 500)
- JSON

**Conceptos de autenticación:**
- JWT (JSON Web Tokens)
- localStorage vs sessionStorage
- Tokens de autenticación
- Rutas protegidas

---

**Fin del documento técnico**

Este documento está diseñado para que lo leas de principio a fin y entiendas completamente cómo funciona el módulo de perfil de usuario. Si algo no queda claro, revisa el código refactorizado con los comentarios explicativos que agregué.

¡Buena suerte con tu estudio! 📚

