import React from 'react'

const HowItWorks = ({ steps = [] }) => {
  return (
    <section id="como-funciona" className="lp-howitworks py-5" data-section="como-funciona">
      <div className="container">
        <div className="row">
          <div className="col-12 text-center mb-5">
            <h2>Cómo funciona</h2>
            <p className="lead text-muted">
              Cuatro pasos simples para leer más y mejor
            </p>
          </div>
        </div>
        
        <div className="row g-4 mb-5">
          {steps.map((step, index) => (
            <div key={index} className="col-lg-3 col-md-6">
              <div className="lp-card card h-100 border-0 shadow-sm">
                <div className="card-body text-center p-4">
                  <div className="lp-card__icon mb-3">
                    <i className={`bi ${step.icon} display-4 text-primary`}></i>
                  </div>
                  <h3 className="h5 fw-semibold mb-3">{step.title}</h3>
                  <p className="text-muted">{step.description}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
        
        <div className="text-center mt-5">
          <a 
            href="#apuntate" 
            className="lp-next btn btn-outline-primary"
            aria-label="Ir a formulario de registro"
          >
            Apuntarme al lanzamiento <i className="bi bi-arrow-down"></i>
          </a>
        </div>
      </div>
    </section>
  )
}

export default HowItWorks
