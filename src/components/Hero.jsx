import React from 'react'
import appMockup from '../assets/img/app.jpg'

const Hero = () => {
  return (
    <section id="hero" className="lp-hero" data-section="hero">
      <div className="container">
        <div className="row align-items-center min-vh-100 py-5">
          <div className="col-lg-6 mb-4 mb-lg-0">
            <h1 className="display-3 fw-bold mb-4">
              Tus colecciones y progresos en un solo lugar
            </h1>
            <p className="lead mb-4">
              Registra lo que lees, prioriza lo que viene y cierra más libros cada mes.
            </p>
            <a 
              href="#apuntate" 
              className="btn btn-primary btn-lg px-4 py-3 text-white"
              aria-label="Ir a formulario de registro"
            >
              Quiero leer más
            </a>
          </div>
          <div className="col-lg-6 text-center">
            <img 
              src={appMockup} 
              alt="Vista previa de la aplicación Bibliofilia" 
              className="img-fluid" 
              loading="lazy"
            />
          </div>
        </div>
        
        <div className="text-center pb-5">
          <a 
            href="#como-funciona" 
            className="lp-next btn btn-outline-primary"
            aria-label="Ir a cómo funciona"
          >
            Ver cómo funciona <i className="bi bi-arrow-down"></i>
          </a>
        </div>
      </div>
    </section>
  )
}

export default Hero
