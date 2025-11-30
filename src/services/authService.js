// URL base de la API de usuarios
// Se obtiene de las variables de entorno o usa localhost como fallback
const API_BASE_URL = import.meta.env.VITE_API_USERS_URL || 'http://localhost:8090'

/**
 * AuthService - Servicio que maneja todas las peticiones relacionadas con autenticación
 *
 * Este servicio actúa como intermediario entre el frontend y el backend.
 * Se encarga de:
 * - Hacer las peticiones HTTP a la API
 * - Transformar los datos entre el formato del backend y el del frontend
 * - Manejar errores de red y respuestas del servidor
 *
 * IMPORTANTE: El backend y frontend usan nombres diferentes para los campos:
 * Backend: { idUsuario, nombre, correo, contrasena }
 * Frontend: { id, name, email, password }
 * Este servicio hace la conversión en ambas direcciones.
 */
class AuthService {
  /**
   * login - Inicia sesión con email y contraseña
   *
   * Parámetros:
   * - email: correo electrónico del usuario
   * - password: contraseña del usuario
   *
   * Retorna:
   * - Si es exitoso: { success: true, data: { token, user } }
   * - Si falla: { success: false, error: "mensaje de error" }
   *
   * Flujo:
   * 1. Hace una petición POST a /auth/login con las credenciales
   * 2. El backend valida las credenciales contra la base de datos
   * 3. Si son correctas, el backend devuelve un token JWT y los datos del usuario
   * 4. Transformamos los datos del formato backend al formato frontend
   * 5. Retornamos el resultado
   */
  async login(email, password) {
    try {
      // Hacer petición POST al endpoint de login
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: email, // El backend espera "username" pero le enviamos el email
          password: password
        }),
      })

      // Convertir la respuesta a JSON
      const data = await response.json()

      // Si la respuesta es exitosa (status 200-299)
      if (response.ok) {
        // Transformar el formato del backend al formato del frontend
        // Backend devuelve: { token, usuario: { idUsuario, nombre, correo, rol, contrasena } }
        // Frontend necesita: { token, user: { id, name, email, role, password } }
        return {
          success: true,
          data: {
            token: data.token, // El token se mantiene igual
            user: {
              id: data.usuario.idUsuario, // Convertir idUsuario → id
              name: data.usuario.nombre, // Convertir nombre → name
              email: data.usuario.correo, // Convertir correo → email
              role: data.usuario.rol, // Convertir rol → role
              password: data.usuario.contrasena // Guardamos la contraseña para updates posteriores
            }
          }
        }
      } else {
        // Si el backend respondió con un error (ej: 401 Unauthorized)
        return {
          success: false,
          error: data.message || 'Credenciales inválidas'
        }
      }
    } catch (error) {
      // Si hubo un error de red (servidor caído, sin internet, etc.)
      console.error('Login service error:', error)
      return {
        success: false,
        error: 'Error de conexión. Verifica que el servidor esté disponible.'
      }
    }
  }

  /**
   * signup - Registra un nuevo usuario en la aplicación
   *
   * Parámetros:
   * - userData: objeto con { name, email, password, acceptMarketing }
   *
   * Retorna:
   * - Si es exitoso: { success: true, data: { id, name, email, role } }
   * - Si falla: { success: false, error: "mensaje de error" }
   *
   * Flujo:
   * 1. Transforma los datos del formato frontend al formato backend
   * 2. Hace una petición POST a /api/usuarios para crear el usuario
   * 3. El backend guarda el usuario en la base de datos
   * 4. Transforma la respuesta del backend al formato frontend
   * 5. Retorna el resultado
   *
   * NOTA: Todos los usuarios nuevos se crean con rol "LECTOR" automáticamente
   */
  async signup(userData) {
    try {
      // Transformar del formato frontend al backend
      // Frontend: { name, email, password, acceptMarketing }
      // Backend: { nombre, correo, contrasena, rol }
      const response = await fetch(`${API_BASE_URL}/api/usuarios`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          nombre: userData.name, // Convertir name → nombre
          correo: userData.email, // Convertir email → correo
          contrasena: userData.password, // Convertir password → contrasena
          rol: 'LECTOR' // Siempre asignar rol LECTOR en signup
        }),
      })

      // Convertir la respuesta a JSON
      const data = await response.json()

      // Si la respuesta es exitosa
      if (response.ok) {
        // Transformar el formato del backend al formato del frontend
        return {
          success: true,
          data: {
            id: data.idUsuario, // Convertir idUsuario → id
            name: data.nombre, // Convertir nombre → name
            email: data.correo, // Convertir correo → email
            role: data.rol // Convertir rol → role
          }
        }
      } else {
        // Si el backend respondió con error (ej: email ya existe)
        return {
          success: false,
          error: data.message || 'Error al crear la cuenta'
        }
      }
    } catch (error) {
      // Error de red o servidor caído
      console.error('Signup service error:', error)
      return {
        success: false,
        error: 'Error de conexión. Verifica que el servidor esté disponible.'
      }
    }
  }

  /**
   * getUser - Obtiene los datos actualizados del usuario desde el servidor
   *
   * Parámetros:
   * - token: token JWT de autenticación (necesario para validar la identidad)
   *
   * Retorna:
   * - Si es exitoso: { success: true, data: { id, name, email, role, password } }
   * - Si falla: { success: false, error: "mensaje de error" }
   *
   * Flujo:
   * 1. Obtiene el ID del usuario desde localStorage (necesario para la petición)
   * 2. Hace una petición GET a /api/usuarios/{id} con el token en el header
   * 3. El backend valida el token y devuelve los datos del usuario
   * 4. Transforma los datos al formato frontend
   * 5. Retorna el resultado
   *
   * Uso típico: Refrescar los datos del usuario al cargar la aplicación o después de actualizar el perfil
   */
  async getUser(token) {
    try {
      // Obtener el usuario guardado en localStorage para extraer el ID
      const storedUser = localStorage.getItem('bibliofilia_user')
      if (!storedUser) {
        return {
          success: false,
          error: 'No hay sesión activa'
        }
      }

      // Parsear el JSON del usuario
      const user = JSON.parse(storedUser)
      if (!user.id) {
        return {
          success: false,
          error: 'ID de usuario no disponible'
        }
      }

      // Hacer petición GET al endpoint con el ID del usuario
      // El token va en el header Authorization para que el backend valide la identidad
      const response = await fetch(`${API_BASE_URL}/api/usuarios/${user.id}`, {
        headers: {
          'Authorization': `Bearer ${token}`, // Formato estándar: "Bearer {token}"
        },
      })

      // Convertir la respuesta a JSON
      const data = await response.json()

      // Si la respuesta es exitosa
      if (response.ok) {
        // Transformar response del backend al frontend
        return {
          success: true,
          data: {
            id: data.idUsuario,
            name: data.nombre,
            email: data.correo,
            role: data.rol,
            password: data.contrasena // Mantener para updates posteriores
          }
        }
      } else {
        // Si el backend respondió con error (ej: 401 token inválido, 404 usuario no encontrado)
        return {
          success: false,
          error: data.message || 'Error al obtener usuario'
        }
      }
    } catch (error) {
      // Error de red
      console.error('Get user service error:', error)
      return {
        success: false,
        error: 'Error de conexión'
      }
    }
  }

  /**
   * updateUser - Actualiza los datos del usuario en el servidor
   *
   * Parámetros:
   * - token: token JWT de autenticación
   * - userData: objeto con los campos a actualizar { name, email }
   *
   * Retorna:
   * - Si es exitoso: { success: true, data: { id, name, email, role, password } }
   * - Si falla: { success: false, error: "mensaje de error" }
   *
   * Flujo:
   * 1. Obtiene el usuario actual desde localStorage (para tener id, password y role)
   * 2. Combina los datos actuales con los nuevos datos
   * 3. Hace una petición PUT a /api/usuarios/{id} con todos los campos requeridos
   * 4. El backend actualiza el usuario en la base de datos
   * 5. Transforma la respuesta al formato frontend
   * 6. Retorna el resultado
   *
   * IMPORTANTE: La API requiere enviar TODOS los campos (nombre, correo, contrasena, rol)
   * aunque solo queramos actualizar uno. Por eso obtenemos los datos actuales primero.
   *
   * NOTA: El correo NO es modificable según la API, siempre enviamos el original
   */
  async updateUser(token, userData) {
    try {
      // Obtener el usuario guardado en localStorage para extraer el ID y contraseña
      const storedUser = localStorage.getItem('bibliofilia_user')
      if (!storedUser) {
        return {
          success: false,
          error: 'No hay sesión activa'
        }
      }

      // Parsear el JSON del usuario
      const user = JSON.parse(storedUser)
      if (!user.id) {
        return {
          success: false,
          error: 'ID de usuario no disponible'
        }
      }

      // Transformar del formato frontend al backend
      // Frontend: { name, email } (puede no incluir password)
      // Backend: { nombre, correo, contrasena, rol }
      // IMPORTANTE: Debemos enviar TODOS los campos aunque solo cambiemos uno
      const response = await fetch(`${API_BASE_URL}/api/usuarios/${user.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`, // Token para validar identidad
        },
        body: JSON.stringify({
          nombre: userData.name || user.name, // Usar nuevo nombre o mantener el actual
          correo: user.email, // Mantener el correo original (no modificable)
          contrasena: user.password, // Enviar la contraseña actual guardada
          rol: user.role // Mantener el rol actual
        }),
      })

      // Convertir la respuesta a JSON
      const data = await response.json()

      // Si la respuesta es exitosa
      if (response.ok) {
        // Transformar response al formato frontend
        return {
          success: true,
          data: {
            id: data.idUsuario,
            name: data.nombre,
            email: data.correo,
            role: data.rol,
            password: data.contrasena // Mantener para futuros updates
          }
        }
      } else {
        // Si el backend respondió con error (ej: validación fallida)
        return {
          success: false,
          error: data.message || 'Error al actualizar usuario'
        }
      }
    } catch (error) {
      // Error de red
      console.error('Update user service error:', error)
      return {
        success: false,
        error: 'Error de conexión'
      }
    }
  }

  /**
   * getCurrentUserId - Obtiene el ID del usuario actual desde localStorage
   *
   * Retorna:
   * - ID del usuario (número) si existe sesión
   * - null si no hay sesión o hubo un error
   *
   * Uso típico: Verificar rápidamente si hay un usuario logueado o
   * obtener su ID para hacer peticiones relacionadas (colecciones, sesiones, etc.)
   */
  getCurrentUserId() {
    try {
      // Obtener el usuario del localStorage
      const storedUser = localStorage.getItem('bibliofilia_user')
      if (!storedUser) {
        return null
      }

      // Parsear el JSON y extraer el ID
      const user = JSON.parse(storedUser)
      return user.id || null
    } catch (error) {
      // Si hubo error al parsear el JSON, retornar null
      console.error('Get current user ID error:', error)
      return null
    }
  }
}

// Exportar una instancia única del servicio (patrón Singleton)
// Esto asegura que siempre usemos la misma instancia en toda la app
export const authService = new AuthService()
