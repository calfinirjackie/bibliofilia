/**
 * Utilidades para manejar la persistencia de sesión en localStorage
 */

const STORAGE_KEYS = {
  TOKEN: 'bibliofilia_token',
  USER: 'bibliofilia_user'
}

/**
 * Guarda los datos de sesión en localStorage
 * @param {string} token - Token JWT de autenticación
 * @param {object} user - Datos del usuario
 */
export function saveSession(token, user) {
  try {
    localStorage.setItem(STORAGE_KEYS.TOKEN, token)
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user))
  } catch (error) {
    console.error('Error guardando sesión en localStorage:', error)
  }
}

/**
 * Recupera los datos de sesión desde localStorage
 * @returns {{ token: string | null, user: object | null }} Datos de sesión o null
 */
export function loadSession() {
  try {
    const token = localStorage.getItem(STORAGE_KEYS.TOKEN)
    const userJson = localStorage.getItem(STORAGE_KEYS.USER)

    if (!token || !userJson) {
      return { token: null, user: null }
    }

    const user = JSON.parse(userJson)

    // Validación básica de que los datos son válidos
    if (typeof token !== 'string' || !user || typeof user !== 'object') {
      clearSession()
      return { token: null, user: null }
    }

    return { token, user }
  } catch (error) {
    console.error('Error cargando sesión desde localStorage:', error)
    clearSession()
    return { token: null, user: null }
  }
}

/**
 * Elimina todos los datos de sesión de localStorage
 */
export function clearSession() {
  try {
    localStorage.removeItem(STORAGE_KEYS.TOKEN)
    localStorage.removeItem(STORAGE_KEYS.USER)
  } catch (error) {
    console.error('Error limpiando sesión de localStorage:', error)
  }
}

/**
 * Actualiza los datos del usuario en localStorage
 * @param {object} user - Datos actualizados del usuario
 */
export function updateStoredUser(user) {
  try {
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user))
  } catch (error) {
    console.error('Error actualizando usuario en localStorage:', error)
  }
}

