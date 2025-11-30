import React from 'react'
import logoSvg from '../assets/img/bibliofilia_logo.png'

const Header = () => {
  return (
      <header className="lp-header">
        <nav className="navbar navbar-expand-lg navbar-light">
          <div className="container">
            <a
                className="navbar-brand"
                href="#hero"
            >
              <img
                  src={logoSvg}
                  alt="Bibliofilia"
                  height="150"
              />
            </a>

            <ul className="navbar-nav ms-auto flex-row">
            <li className="nav-item">
              <a 
                className="nav-link" 
                href="#como-funciona"
                onClick={(e) => {
                  e.preventDefault()
                  handleNavClick('#como-funciona', 'Cómo funciona')
                  scrollToSection('#como-funciona')
                }}
              >
                Cómo funciona
              </a>
            </li>
            <li className="nav-item">
              <a 
                className="nav-link" 
                href="#faq"
                onClick={(e) => {
                  e.preventDefault()
                  handleNavClick('#faq', 'FAQ')
                  scrollToSection('#faq')
                }}
              >
                FAQ
              </a>
            </li>
            <li className="nav-item">
              <a 
                className="nav-link" 
                href="/login"
                onClick={(e) => {
                  handleNavClick('/login', 'Iniciar sesión')
                }}
              >
                Iniciar sesión
              </a>
            </li>
            <li className="nav-item">
              <a 
                className="nav-link btn btn-primary text-white px-3 py-2 ms-2" 
                href="/signup"
                onClick={(e) => {
                  handleNavClick('/signup', 'Regístrate')
                }}
              >
                Regístrate
              </a>
            </li>
          </ul>
        </div>
      </nav>
    </header>
  )
}

export default Header
