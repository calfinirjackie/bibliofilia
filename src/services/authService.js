const API_BASE_URL = import.meta.env.VITE_API_USERS_URL || 'http://localhost:8090'

class AuthService {
  async login(email, password) {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: email,
          password: password
        }),
      })

      const data = await response.json()

      if (response.ok) {
        // Transformar el response del backend al formato del frontend
        // Backend: { token, usuario: { idUsuario, nombre, correo, rol, contrasena } }
        // Frontend: { token, user: { id, name, email, role, password } }
        return {
          success: true,
          data: {
            token: data.token,
            user: {
              id: data.usuario.idUsuario,
              name: data.usuario.nombre,
              email: data.usuario.correo,
              role: data.usuario.rol,
              password: data.usuario.contrasena // Guardar para updates posteriores
            }
          }
        }
      } else {
        return {
          success: false,
          error: data.message || 'Credenciales inválidas'
        }
      }
    } catch (error) {
      console.error('Login service error:', error)
      return {
        success: false,
        error: 'Error de conexión. Verifica que el servidor esté disponible.'
      }
    }
  }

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
          nombre: userData.name,
          correo: userData.email,
          contrasena: userData.password,
          rol: 'LECTOR' // Siempre asignar rol LECTOR en signup
        }),
      })

      const data = await response.json()

      if (response.ok) {
        // Transformar response al formato frontend
        return {
          success: true,
          data: {
            id: data.idUsuario,
            name: data.nombre,
            email: data.correo,
            role: data.rol
          }
        }
      } else {
        return {
          success: false,
          error: data.message || 'Error al crear la cuenta'
        }
      }
    } catch (error) {
      console.error('Signup service error:', error)
      return {
        success: false,
        error: 'Error de conexión. Verifica que el servidor esté disponible.'
      }
    }
  }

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

      const user = JSON.parse(storedUser)
      if (!user.id) {
        return {
          success: false,
          error: 'ID de usuario no disponible'
        }
      }

      const response = await fetch(`${API_BASE_URL}/api/usuarios/${user.id}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })

      const data = await response.json()

      if (response.ok) {
        // Transformar response del backend al frontend
        return {
          success: true,
          data: {
            id: data.idUsuario,
            name: data.nombre,
            email: data.correo,
            role: data.rol,
            password: data.contrasena // Mantener para updates
          }
        }
      } else {
        return {
          success: false,
          error: data.message || 'Error al obtener usuario'
        }
      }
    } catch (error) {
      console.error('Get user service error:', error)
      return {
        success: false,
        error: 'Error de conexión'
      }
    }
  }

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
      // Nota: El correo NO es modificable según la API, pero lo enviamos igual
      const response = await fetch(`${API_BASE_URL}/api/usuarios/${user.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          nombre: userData.name || user.name,
          correo: user.email, // Mantener el correo original (no modificable)
          contrasena: user.password, // Enviar la contraseña actual guardada
          rol: user.role // Mantener el rol
        }),
      })

      const data = await response.json()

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
        return {
          success: false,
          error: data.message || 'Error al actualizar usuario'
        }
      }
    } catch (error) {
      console.error('Update user service error:', error)
      return {
        success: false,
        error: 'Error de conexión'
      }
    }
  }

  getCurrentUserId() {
    try {
      const storedUser = localStorage.getItem('bibliofilia_user')
      if (!storedUser) {
        return null
      }
      const user = JSON.parse(storedUser)
      return user.id || null
    } catch (error) {
      console.error('Get current user ID error:', error)
      return null
    }
  }
}

export const authService = new AuthService()
