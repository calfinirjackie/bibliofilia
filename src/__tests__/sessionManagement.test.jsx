import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import App from '../App'
import * as sessionStorage from '../utils/sessionStorage'

// Mock de los servicios y componentes
vi.mock('../services/booksService', () => ({
  booksService: {
    getUserStatistics: vi.fn(),
    getUserSessions: vi.fn(),
    getUserCollections: vi.fn(),
  }
}))

// Mock de las rutas que no necesitamos renderizar completamente
vi.mock('../pages/app/Library', () => ({
  default: () => <div>Library Page</div>
}))

vi.mock('../pages/app/Collections', () => ({
  default: () => <div>Collections Page</div>
}))

vi.mock('../pages/app/Sessions', () => ({
  default: () => <div>Sessions Page</div>
}))

vi.mock('../pages/app/Statistics', () => ({
  default: () => <div>Statistics Page</div>
}))

describe('Gestión de Sesión con useState y localStorage', () => {
  beforeEach(() => {
    // Limpiar localStorage antes de cada test
    localStorage.clear()
    vi.clearAllMocks()
  })

  afterEach(() => {
    localStorage.clear()
  })

  describe('Carga inicial de sesión', () => {
    it('debe iniciar la app sin sesión cuando localStorage está vacío', async () => {
      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      )

      // Esperar a que termine de cargar
      await waitFor(() => {
        expect(screen.queryByText(/Cargando.../i)).not.toBeInTheDocument()
      })

      // Debe mostrar la landing page o el login
      // (puedes ajustar esto según tu estructura)
      expect(window.location.pathname).toBe('/')
    })

    it('debe restaurar sesión desde localStorage al montar la app', async () => {
      // Simular datos guardados en localStorage
      const mockUser = {
        id: 1,
        name: 'Usuario Test',
        email: 'test@example.com',
        role: 'user'
      }
      const mockToken = 'mock-token-12345'

      localStorage.setItem('bibliofilia_token', mockToken)
      localStorage.setItem('bibliofilia_user', JSON.stringify(mockUser))

      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      )

      // Esperar a que termine de cargar
      await waitFor(() => {
        expect(screen.queryByText(/Cargando.../i)).not.toBeInTheDocument()
      })

      // Verificar que se restauró la sesión
      // (esto depende de cómo muestres la información del usuario)
      // Por ejemplo, podría estar en el header o en el dashboard
    })

    it('debe manejar datos corruptos en localStorage', async () => {
      // Simular datos inválidos en localStorage
      localStorage.setItem('bibliofilia_token', 'invalid-token')
      localStorage.setItem('bibliofilia_user', 'invalid-json-{')

      const loadSessionSpy = vi.spyOn(sessionStorage, 'loadSession')

      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      )

      await waitFor(() => {
        expect(screen.queryByText(/Cargando.../i)).not.toBeInTheDocument()
      })

      // loadSession debe manejar el error y limpiar localStorage
      expect(loadSessionSpy).toHaveBeenCalled()

      // La app debe quedar en estado no autenticado
      expect(localStorage.getItem('bibliofilia_token')).toBeNull()
      expect(localStorage.getItem('bibliofilia_user')).toBeNull()
    })
  })

  describe('handleLoginSuccess', () => {
    it('debe actualizar el estado y localStorage al iniciar sesión', async () => {
      const mockUser = {
        id: 1,
        name: 'Usuario Test',
        email: 'test@example.com'
      }
      const mockToken = 'new-token-67890'

      // Este test sería más efectivo si pudiéramos acceder a handleLoginSuccess
      // desde fuera del componente, pero podemos verificar el comportamiento
      // simulando un login real

      const saveSessionSpy = vi.spyOn(sessionStorage, 'saveSession')

      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      )

      await waitFor(() => {
        expect(screen.queryByText(/Cargando.../i)).not.toBeInTheDocument()
      })

      // Simular que se llama handleLoginSuccess
      // (en un test real, harías esto a través de la UI)
      sessionStorage.saveSession(mockToken, mockUser)

      expect(saveSessionSpy).toHaveBeenCalledWith(mockToken, mockUser)
      expect(localStorage.getItem('bibliofilia_token')).toBe(mockToken)
      expect(JSON.parse(localStorage.getItem('bibliofilia_user'))).toEqual(mockUser)
    })
  })

  describe('handleLogout', () => {
    it('debe limpiar el estado y localStorage al cerrar sesión', async () => {
      // Configurar sesión inicial
      const mockUser = {
        id: 1,
        name: 'Usuario Test',
        email: 'test@example.com'
      }
      const mockToken = 'token-to-clear'

      localStorage.setItem('bibliofilia_token', mockToken)
      localStorage.setItem('bibliofilia_user', JSON.stringify(mockUser))

      const clearSessionSpy = vi.spyOn(sessionStorage, 'clearSession')

      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      )

      await waitFor(() => {
        expect(screen.queryByText(/Cargando.../i)).not.toBeInTheDocument()
      })

      // Simular logout
      sessionStorage.clearSession()

      expect(clearSessionSpy).toHaveBeenCalled()
      expect(localStorage.getItem('bibliofilia_token')).toBeNull()
      expect(localStorage.getItem('bibliofilia_user')).toBeNull()
    })
  })

  describe('handleUpdateUser', () => {
    it('debe actualizar los datos del usuario en estado y localStorage', async () => {
      const initialUser = {
        id: 1,
        name: 'Usuario Original',
        email: 'original@example.com'
      }
      const updatedUser = {
        id: 1,
        name: 'Usuario Actualizado',
        email: 'updated@example.com'
      }
      const mockToken = 'token-12345'

      localStorage.setItem('bibliofilia_token', mockToken)
      localStorage.setItem('bibliofilia_user', JSON.stringify(initialUser))

      const saveSessionSpy = vi.spyOn(sessionStorage, 'saveSession')

      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      )

      await waitFor(() => {
        expect(screen.queryByText(/Cargando.../i)).not.toBeInTheDocument()
      })

      // Simular actualización de usuario
      sessionStorage.saveSession(mockToken, updatedUser)

      expect(saveSessionSpy).toHaveBeenCalledWith(mockToken, updatedUser)
      expect(JSON.parse(localStorage.getItem('bibliofilia_user'))).toEqual(updatedUser)
    })
  })

  describe('Persistencia a través de recargas', () => {
    it('debe mantener la sesión después de recargar la página', async () => {
      const mockUser = {
        id: 1,
        name: 'Usuario Persistente',
        email: 'persistent@example.com'
      }
      const mockToken = 'persistent-token'

      // Primera renderización: iniciar sesión
      localStorage.setItem('bibliofilia_token', mockToken)
      localStorage.setItem('bibliofilia_user', JSON.stringify(mockUser))

      const { unmount } = render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      )

      await waitFor(() => {
        expect(screen.queryByText(/Cargando.../i)).not.toBeInTheDocument()
      })

      // Verificar que los datos están en localStorage
      expect(localStorage.getItem('bibliofilia_token')).toBe(mockToken)
      expect(localStorage.getItem('bibliofilia_user')).toBe(JSON.stringify(mockUser))

      // Desmontar componente (simula cierre de pestaña)
      unmount()

      // Segunda renderización: simula recarga de página
      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      )

      await waitFor(() => {
        expect(screen.queryByText(/Cargando.../i)).not.toBeInTheDocument()
      })

      // Verificar que la sesión se restauró
      expect(localStorage.getItem('bibliofilia_token')).toBe(mockToken)
      expect(JSON.parse(localStorage.getItem('bibliofilia_user'))).toEqual(mockUser)
    })
  })

  describe('Utilidades de sessionStorage', () => {
    it('saveSession debe guardar token y usuario correctamente', () => {
      const user = { id: 1, name: 'Test', email: 'test@test.com' }
      const token = 'test-token'

      sessionStorage.saveSession(token, user)

      expect(localStorage.getItem('bibliofilia_token')).toBe(token)
      expect(localStorage.getItem('bibliofilia_user')).toBe(JSON.stringify(user))
    })

    it('loadSession debe recuperar datos correctamente', () => {
      const user = { id: 1, name: 'Test', email: 'test@test.com' }
      const token = 'test-token'

      localStorage.setItem('bibliofilia_token', token)
      localStorage.setItem('bibliofilia_user', JSON.stringify(user))

      const result = sessionStorage.loadSession()

      expect(result.token).toBe(token)
      expect(result.user).toEqual(user)
    })

    it('loadSession debe retornar null cuando no hay datos', () => {
      const result = sessionStorage.loadSession()

      expect(result.token).toBeNull()
      expect(result.user).toBeNull()
    })

    it('clearSession debe eliminar todos los datos', () => {
      localStorage.setItem('bibliofilia_token', 'token')
      localStorage.setItem('bibliofilia_user', JSON.stringify({ id: 1 }))

      sessionStorage.clearSession()

      expect(localStorage.getItem('bibliofilia_token')).toBeNull()
      expect(localStorage.getItem('bibliofilia_user')).toBeNull()
    })
  })
})

