import React from 'react'

const Footer = () => {
  return (
    <footer className="bg-light py-4 mt-5">
      <div className="container">
        <div className="row align-items-center">
          <div className="col-md-6">
            <p className="mb-0 text-muted">
              © 2025 Bibliofilia. Todos los derechos reservados.
            </p>
          </div>
          <div className="col-md-6 text-md-end">
            <p className="mb-2">Síguenos en:</p>
            <div className="d-flex gap-3 justify-content-md-end">
              <a href="#" className="text-muted" aria-label="Facebook">
                <i className="bi bi-facebook fs-5"></i>
              </a>
              <a href="#" className="text-muted" aria-label="Twitter">
                <i className="bi bi-twitter fs-5"></i>
              </a>
              <a href="#" className="text-muted" aria-label="Instagram">
                <i className="bi bi-instagram fs-5"></i>
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default Footer
