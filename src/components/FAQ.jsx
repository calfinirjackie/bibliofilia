import React from 'react'

const FAQ = ({ faqs = [] }) => {
  return (
    <section id="faq" className="lp-faq py-5" data-section="faq">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-lg-8">
            <h2 className="text-center mb-5">Preguntas frecuentes</h2>

            <div className="accordion" id="faqAccordion">
              {faqs.map((faq) => (
                  <div key={faq.id} className="accordion-item">
                    <h3 className="accordion-header" id={`heading${faq.id}`}>
                      <button
                          className="accordion-button collapsed"
                          type="button"
                          data-bs-toggle="collapse"
                          data-bs-target={`#${faq.id}`}
                          aria-expanded="false"
                          aria-controls={faq.id}
                      >
                        {faq.question}
                      </button>
                    </h3>
                    <div
                        id={faq.id}
                        className="accordion-collapse collapse"
                        aria-labelledby={`heading${faq.id}`}
                        data-bs-parent="#faqAccordion"
                    >
                      <div className="accordion-body">
                        {faq.answer}
                      </div>
                    </div>
                  </div>
              ))}
            </div>
          </div>

          <div className="text-center mt-5">
            <a href="#hero" className="lp-next btn btn-outline-primary" aria-label="Volver al inicio">
              <i className="bi bi-arrow-up"></i> Volver arriba
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}

export default FAQ
