// Este archivo contiene el componente `Signup`.
// Propósito: mostrar un formulario para que las personas se "apunten" y
// gestionar todo lo necesario: guardar lo que escriben, validar, enviar y
// mostrar mensajes de éxito/error.
// Piensa en este componente como una pequeña máquina con cuatro partes:
// 1) Entradas: los campos que el usuario completa (nombre, email, teléfono, casillas).
// 2) Memoria: donde guardamos temporalmente lo que el usuario escribe.
// 3) Reglas: funciones que comprueban si lo escrito tiene el formato correcto.
// 4) Acción: enviar esa información a un servidor (aquí simulada) y mostrar resultados.

// Importamos React y una herramienta llamada useState.
// - React: la librería que permite crear la interfaz que verá el usuario.
// - useState: es una "cajita" para guardar datos que cambian con el tiempo dentro del componente.
//   Piensa en useState como una cajita donde guardas valores y puedes cambiarlos cuando el usuario
//   interactúa con el formulario.
import React, {useState} from 'react'

// Importamos dos funciones auxiliares desde utils/formValidation:
// - normalizePhone: toma el texto que escribe la persona en el campo "teléfono" y lo transforma
//   a un formato más consistente (por ejemplo, quitando espacios o colocando los números donde corresponde).
//   Ejemplo: si el usuario escribe "9 1234 5678" normalizePhone puede dejarlo como "9 1234 5678" o "912345678"
//   según la implementación. La idea es que todas las entradas de teléfono queden parecidas.
// - validateForm: recibe los datos del formulario y devuelve un objeto con mensajes de error
//   para cada campo que no cumpla las reglas. Por ejemplo: { email: 'Formato inválido' }.
//   validateForm es la lista de reglas o el 'revisor' que nos dice qué corregir.
import {normalizePhone, validateForm} from '../utils/formValidation'

// Definimos el componente Signup como una función.
// Un componente es una pieza de la interfaz que agrupa su aspecto (lo que se ve)
// y su comportamiento (lo que pasa cuando el usuario hace cosas).
const Signup = () => {
  // ------------------------------------------------------------------
  // Estados principales del formulario (explicación ampliada):
  // Cada línea con useState crea una 'cajita' diferente donde guardamos datos.
  // Cuando decimos "estado" o "state" hablamos de estos valores guardados.

  // 1) formData: aquí ponemos lo que el usuario escribe en cada campo.
  //    Es un objeto con varias propiedades. Ejemplo de contenido:
  //    { fullName: 'Ana Perez', email: 'ana@mail.com', phone: '9 1234 5678', terms: true, marketing: false }
  //    - fullName: texto con el nombre completo.
  //    - email: texto con el correo.
  //    - phone: texto con el teléfono (lo mostramos con formato legible).
  //    - terms: true si la persona marcó que acepta los términos.
  //    - marketing: true si acepta recibir info comercial.
  //    Para cambiar algo usamos setFormData (la 'función que abre la cajita y pone dentro el nuevo valor').
  const [formData, setFormData] = useState({
    fullName: '', // nombre completo que escribe el usuario
    email: '',    // correo electrónico
    phone: '',    // teléfono (mostrado en formato amigable)
    terms: false, // si aceptó los términos (casilla)
    marketing: false // si acepta recibir información comercial (casilla)
  })

  // 2) errors: este objeto guarda mensajes de error para cada campo.
  //    Ejemplo de contenido si el email está mal: { email: 'Formato de email inválido' }
  //    Si el objeto está vacío ({}), significa que por ahora no hay errores.
  //    Usamos setErrors para actualizar estos mensajes.
  const [errors, setErrors] = useState({})

  // 3) isSubmitting: un true/false que nos dice si ya se está enviando el formulario.
  //    Sirve para desactivar el botón mientras esperamos la respuesta del servidor,
  //    evitando que el usuario haga clic muchas veces.
  const [isSubmitting, setIsSubmitting] = useState(false)

  // 4) showSuccess / showError: muestran mensajes finales después del envío.
  //    - showSuccess: si es true mostramos un cartel de éxito.
  //    - showError: si es true mostramos un cartel con el mensaje de error.
  const [showSuccess, setShowSuccess] = useState(false)
  const [showError, setShowError] = useState(false)

  // 5) errorMessage: cuando hay un error general (por ejemplo el servidor respondió mal)
  //    guardamos el texto aquí para mostrárselo al usuario.
  const [errorMessage, setErrorMessage] = useState('')

  // ------------------------------------------------------------------
  // Función: handleInputChange (explicación detallada y con analogía)
  // ¿Cuándo se ejecuta? Cada vez que el usuario cambia algo en un campo (escribe una letra,
  // marca una casilla, pega texto, etc.).
  // Analogía: imagina que el formulario es una hoja con cajas. Cada vez que la persona
  // escribe en una caja, esta función toma lo que escribió y lo guarda en la memoria (formData).
  const handleInputChange = (e) => {
    // e.target es el elemento donde ocurrió el cambio (por ejemplo el input del email).
    // Extraemos información útil del elemento:
    // - name: cómo se llama la caja (por ejemplo 'email').
    // - value: el texto actual que tiene esa caja.
    // - type: el tipo de caja (por ejemplo 'checkbox' para casillas de verificación).
    // - checked: si es una casilla, indica si está marcada o no.
    const {name, value, type, checked} = e.target

    // newValue será el valor que guardaremos: para casillas usamos checked, para todo lo demás usamos value.
    let newValue = type === 'checkbox' ? checked : value

    // Si la caja es el teléfono, aplicamos normalizePhone para "ordenar" la forma del número.
    // Esto evita que haya muchos formatos distintos que compliquen la validación y el envío.
    if (name === 'phone') {
      newValue = normalizePhone(value)
    }

    // Guardamos el nuevo valor en formData sin tocar los demás campos.
    // Usamos la función setFormData con la versión anterior (prev) para asegurarnos de
    // no perder otras entradas que ya estuvieran.
    setFormData(prev => ({
      ...prev,
      [name]: newValue
    }))

    // Validación en tiempo real: creamos una versión del formulario con el valor nuevo
    // y pedimos a validateForm que nos diga si hay errores.
    // Esto permite mostrarle al usuario al instante si un campo está mal.
    const fieldErrors = validateForm({...formData, [name]: newValue})

    // Actualizamos la lista de errores: cambiamos sólo lo relativo al campo que modificó.
    setErrors(prev => {
      const next = {...prev}
      if (fieldErrors[name]) {
        // Si validateForm dice que hay un problema, lo guardamos aquí.
        next[name] = fieldErrors[name]
      } else {
        // Si no hay problema, nos aseguramos de eliminar cualquier mensaje previo.
        delete next[name]
      }
      return next
    })
  }

  // ------------------------------------------------------------------
  // Función: handleSubmit (explicación paso a paso, como una receta)
  // 1) Evitar que la página se recargue.
  // 2) Comprobar si todo está bien con validateForm.
  // 3) Si hay errores detenerse y mostrarlos.
  // 4) Si no hay errores: cambiar el estado a "estamos enviando", llamar a la API
  //    (aquí simulada), y según la respuesta mostrar éxito o error.
  const handleSubmit = async (e) => {
    e.preventDefault() // evita la recarga automática

    // Validamos el formulario completo antes de enviar.
    const formErrors = validateForm(formData)
    setErrors(formErrors)

    // Si existen errores detenemos el envío para que el usuario corrija.
    if (Object.keys(formErrors).length > 0) {
      return
    }

    // Indicamos que empezamos el envío: esto desactiva el botón y muestra un spinner.
    setIsSubmitting(true)
    // Limpiamos mensajes previos para no confundir al usuario.
    setShowSuccess(false)
    setShowError(false)

    try {
      // Preparamos los datos y llamamos a submitToAPI.
      // Nota: limpiamos el teléfono con replace(/\D/g, '') para enviar sólo los números.
      const response = await submitToAPI({
        ...formData,
        phone: formData.phone.replace(/\D/g, ''),
        timestamp: Date.now(),
        userAgent: navigator.userAgent,
        referrer: document.referrer
      })

      // Si el servidor (o la simulación) dice que todo salió bien...
      if (response.success) {
        setShowSuccess(true)
        // Reseteamos el formulario para que quede listo para otro registro si se desea.
        setFormData({
          fullName: '',
          email: '',
          phone: '',
          terms: false,
          marketing: false
        })
        setErrors({})

        // Hacemos scroll al mensaje de éxito para hacerlo más visible y accesible.
        setTimeout(() => {
          const successEl = document.querySelector('#success-message')
          if (successEl) {
            successEl.scrollIntoView({behavior: 'smooth', block: 'center'})
            successEl.focus()
          }
        }, 100)
      } else {
        // Si la respuesta indica fallo, convertimos ese fallo en una excepción
        // para que caiga en el bloque catch y sea tratada de forma centralizada.
        throw new Error(response.message || 'Error desconocido')
      }

    } catch (error) {
      // Si algo sale mal (por ejemplo problemas de red), llegamos aquí.
      console.error('Form submission error:', error)
      setErrorMessage(error.message)
      setShowError(true)

      // Hacemos scroll al mensaje de error para que sea visible.
      setTimeout(() => {
        const errorEl = document.querySelector('#error-message')
        if (errorEl) {
          errorEl.scrollIntoView({behavior: 'smooth', block: 'center'})
          errorEl.focus()
        }
      }, 100)
    } finally {
      // Esto se ejecuta siempre: quitamos el estado de "enviando" para reactivar UI.
      setIsSubmitting(false)
    }
  }

  // ------------------------------------------------------------------
  // Función: submitToAPI (simulación)
  // En un proyecto real aquí haríamos una petición de red con fetch/axios.
  // Para no depender de servidores en este ejemplo simulamos la espera y la respuesta.
  const submitToAPI = async (_data) => {
    // `_data` representa los datos que normalmente enviaríamos (formData y metadatos).
    // No los usamos en esta simulación, pero los dejamos para mostrar la firma real.
    return new Promise((resolve) => {
      setTimeout(() => {
        if (Math.random() > 0.1) {
          resolve({success: true})
        } else {
          resolve({
            success: false,
            message: 'Error del servidor. Inténtalo de nuevo.'
          })
        }
      }, 1500)
    })
  }

  // ------------------------------------------------------------------
  // Función: isFormValid (explicación con ejemplos)
  // Devuelve true si el formulario tiene los datos mínimos correctos.
  // Ejemplo: si formData.phone es "9 1234 5678" al quitar caracteres no numéricos queda "912345678"
  // y su longitud es 9, por lo que esa condición pasa.
  const isFormValid = () => {
    return formData.fullName.trim() &&
        formData.email.trim() &&
        formData.phone.replace(/\D/g, '').length === 9 &&
        formData.terms &&
        formData.marketing &&
        Object.keys(errors).length === 0
  }

  return (
      <section id="apuntate" className="lp-signup py-5" data-section="apuntate">
        <div className="container">
          <div className="row justify-content-center">
            <div className="col-lg-6">
              {/* Título principal del formulario */}
              <h2 className="text-center mb-4">Apúntate</h2>

              {/* Descripción corta */}
              <p className="text-center text-muted mb-5">
                Sé de los primeros en probar Bibliofilia cuando esté lista.
              </p>

              {/*
                El formulario en sí. onSubmit indica qué función se ejecuta cuando
                el usuario pulsa enviar. noValidate evita que el navegador haga
                su propia validación automática para que controlemos todo desde aquí.
              */}
              <form onSubmit={handleSubmit} className="needs-validation"
                    noValidate>
                <div className="mb-3">
                  <label htmlFor="fullName" className="form-label">Nombre
                    completo *</label>
                  <input
                      type="text"
                      // La clase cambia según si hay error o si ya hay algo válido.
                      className={`form-control ${errors.fullName ? 'is-invalid'
                          : formData.fullName ? 'is-valid' : ''}`}
                      id="fullName"
                      name="fullName"
                      placeholder="Nombre y apellido"
                      // value muestra lo que tenemos en formData.fullName
                      value={formData.fullName}
                      // onChange llama a handleInputChange cuando el usuario escribe
                      onChange={handleInputChange}
                      required
                  />
                  {/* Si hay error para fullName se muestra aquí */}
                  {errors.fullName && (
                      <div className="invalid-feedback">
                        {errors.fullName}
                      </div>
                  )}
                </div>

                <div className="mb-3">
                  <label htmlFor="email" className="form-label">Email *</label>
                  <input
                      type="email"
                      className={`form-control ${errors.email ? 'is-invalid'
                          : formData.email ? 'is-valid' : ''}`}
                      id="email"
                      name="email"
                      placeholder="tu@correo.com"
                      value={formData.email}
                      onChange={handleInputChange}
                      required
                  />
                  {/* Mensaje de error para el email, si existe */}
                  {errors.email && (
                      <div className="invalid-feedback">
                        {errors.email}
                      </div>
                  )}
                </div>

                <div className="mb-3">
                  <label htmlFor="phone" className="form-label">Teléfono (Chile)
                    *</label>
                  <div className="input-group">
                    <span className="input-group-text">+56</span>
                    <input
                        type="tel"
                        // La clase cambia según si hay error o si el teléfono tiene 9 dígitos.
                        className={`form-control ${errors.phone ? 'is-invalid'
                            : formData.phone.replace(/\D/g, '').length === 9
                                ? 'is-valid' : ''}`}
                        id="phone"
                        name="phone"
                        placeholder="9 1234 5678"
                        value={formData.phone}
                        onChange={handleInputChange}
                        // inputMode sugiere al teclado móvil que muestre números.
                        inputMode="numeric"
                        required
                    />
                    {/* Mensaje de error para teléfono, si existe */}
                    {errors.phone && (
                        <div className="invalid-feedback">
                          {errors.phone}
                        </div>
                    )}
                  </div>
                </div>

                <div className="mb-3">
                  <div className="form-check">
                    <input
                        className={`form-check-input ${errors.terms
                            ? 'is-invalid' : formData.terms ? 'is-valid' : ''}`}
                        type="checkbox"
                        id="terms"
                        name="terms"
                        // checked se usa en casillas en vez de value
                        checked={formData.terms}
                        onChange={handleInputChange}
                        required
                    />
                    <label className="form-check-label" htmlFor="terms">
                      Acepto los <a href="/terminos.html" target="_blank">Términos
                      y Condiciones</a> *
                    </label>
                    {/* Mensaje de error para términos, si existe */}
                    {errors.terms && (
                        <div className="invalid-feedback">
                          {errors.terms}
                        </div>
                    )}
                  </div>
                </div>

                <div className="mb-4">
                  <div className="form-check">
                    <input
                        className={`form-check-input ${errors.marketing
                            ? 'is-invalid' : formData.marketing ? 'is-valid'
                                : ''}`}
                        type="checkbox"
                        id="marketing"
                        name="marketing"
                        checked={formData.marketing}
                        onChange={handleInputChange}
                        required
                    />
                    <label className="form-check-label" htmlFor="marketing">
                      Acepto recibir información por email y/o celular *
                    </label>
                    {/* Mensaje de error para marketing, si existe */}
                    {errors.marketing && (
                        <div className="invalid-feedback">
                          {errors.marketing}
                        </div>
                    )}
                  </div>
                </div>

                {/*
                  Botón de enviar. Está deshabilitado si el formulario no está válido
                  o si ya estamos enviando (isSubmitting).
                */}
                <button
                    type="submit"
                    className="btn btn-primary w-100 py-3"
                    disabled={!isFormValid() || isSubmitting}
                >
                  {/* Si está enviando mostramos un pequeño indicador y el texto "Enviando..." */}
                  {isSubmitting ? (
                      <div>
                        <span className="spinner-border spinner-border-sm me-2"
                              role="status" aria-hidden="true"></span>
                        Enviando...
                      </div>
                  ) : (
                      'Enviar'
                  )}
                </button>

                <p className="text-center text-muted mt-3 small">
                  Cero spam. Puedes darte de baja cuando quieras.
                </p>
              </form>

              {/* Success Message: sólo se muestra (renderiza) si showSuccess es true */}
              {showSuccess && (
                  <div id="success-message" className="alert alert-success mt-4"
                       role="alert" aria-live="polite" tabIndex="-1">
                    <i className="bi bi-check-circle-fill me-2"></i>
                    ¡Estás dentro! Te avisaremos para el lanzamiento.
                  </div>
              )}

              {/* Error Message: sólo se muestra si showError es true */}
              {showError && (
                  <div id="error-message" className="alert alert-danger mt-4"
                       role="alert" aria-live="polite" tabIndex="-1">
                    <i className="bi bi-exclamation-triangle-fill me-2"></i>
                    <span>{errorMessage}</span>
                  </div>
              )}
            </div>
          </div>

          <div className="text-center mt-5">
            <a
                href="#faq"
                className="lp-next btn btn-outline-primary"
                aria-label="Ir a preguntas frecuentes"
            >
              Preguntas frecuentes <i className="bi bi-arrow-down"></i>
            </a>
          </div>
        </div>
      </section>
  )
}

export default Signup
