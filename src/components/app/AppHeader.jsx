import React from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import logo from '../../assets/img/bibliofilia_logo.png'

function AppHeader({ sidebarOpen, setSidebarOpen, user, onLogout }) {
  const location = useLocation()
  const navigate = useNavigate()

  const handleLogout = () => {
    onLogout()
    navigate('/login')
  }

  const navItems = [
    { path: '/app/library', label: 'Biblioteca', icon: 'bi-book' },
    { path: '/app/collections', label: 'Colecciones', icon: 'bi-collection' },
    { path: '/app/sessions', label: 'Sesiones', icon: 'bi-clock-history' },
    { path: '/app/statistics', label: 'Estadísticas', icon: 'bi-graph-up' },
    { path: '/app/profile', label: 'Perfil', icon: 'bi-person' },
  ]

  return (
    <header className="app-header sticky-top bg-white border-bottom">
      <nav className="navbar navbar-expand-lg navbar-light">
        <div className="container-fluid">
          {/* Logo */}
          <Link to="/app" className="navbar-brand d-flex align-items-center">
            <img src={logo} alt="Bibliofilia" height="50" className="me-2" />
            <span className="fw-bold text-primary">Bibliofilia</span>
          </Link>

          {/* Mobile menu button */}
          <button 
            className="navbar-toggler d-lg-none" 
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-controls="navbarNav" 
            aria-expanded={sidebarOpen}
            aria-label="Toggle navigation"
          >
            <span className="navbar-toggler-icon"></span>
          </button>

          {/* Desktop navigation */}
          <div className="collapse navbar-collapse" id="navbarNav">
            <ul className="navbar-nav me-auto">
              {navItems.map((item) => (
                <li key={item.path} className="nav-item">
                  <Link 
                    to={item.path} 
                    className={`nav-link d-flex align-items-center ${
                      location.pathname === item.path ? 'active' : ''
                    }`}
                  >
                    <i className={`${item.icon} me-2`}></i>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>

            {/* User menu */}
            <div className="navbar-nav">
              <div className="nav-item dropdown">
                <button 
                  className="nav-link dropdown-toggle btn btn-link text-decoration-none d-flex align-items-center" 
                  id="userDropdown" 
                  data-bs-toggle="dropdown" 
                  aria-expanded="false"
                >
                  <i className="bi-person-circle me-2"></i>
                  {user.name || 'Usuario'}
                </button>
                <ul className="dropdown-menu dropdown-menu-end" aria-labelledby="userDropdown">
                  <li>
                    <Link to="/app/profile" className="dropdown-item">
                      <i className="bi-person me-2"></i>
                      Mi perfil
                    </Link>
                  </li>
                  <li><hr className="dropdown-divider" /></li>
                  <li>
                    <button onClick={handleLogout} className="dropdown-item">
                      <i className="bi-box-arrow-right me-2"></i>
                      Cerrar sesión
                    </button>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="mobile-sidebar-overlay d-lg-none" onClick={() => setSidebarOpen(false)}>
          <div className="mobile-sidebar bg-white" onClick={(e) => e.stopPropagation()}>
            <div className="p-3 border-bottom">
              <div className="d-flex align-items-center justify-content-between">
                <span className="fw-bold">Menú</span>
                <button 
                  className="btn-close" 
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Cerrar menú"
                ></button>
              </div>
            </div>
            <div className="p-3">
              <ul className="nav flex-column">
                {navItems.map((item) => (
                  <li key={item.path} className="nav-item mb-2">
                    <Link 
                      to={item.path} 
                      className={`nav-link d-flex align-items-center ${
                        location.pathname === item.path ? 'active' : ''
                      }`}
                      onClick={() => setSidebarOpen(false)}
                    >
                      <i className={`${item.icon} me-3`}></i>
                      {item.label}
                    </Link>
                  </li>
                ))}
                <li className="nav-item mt-3 pt-3 border-top">
                  <button onClick={handleLogout} className="nav-link btn btn-link text-start w-100 text-decoration-none">
                    <i className="bi-box-arrow-right me-3"></i>
                    Cerrar sesión
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}

export default AppHeader
