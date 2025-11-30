// Form validation utilities
export function validateForm(formData) {
  const errors = {}

  // Name validation (2 words minimum)
  if (!formData.fullName.trim()) {
    errors.fullName = 'El nombre es requerido'
  } else {
    const words = formData.fullName.trim().split(/\s+/)
    if (words.length < 2) {
      errors.fullName = 'Indica nombre y apellido'
    }
  }

  // Email validation
  if (!formData.email.trim()) {
    errors.email = 'El email es requerido'
  } else {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(formData.email)) {
      errors.email = 'Ingresa un email válido'
    }
  }

  // Phone validation (9 digits for Chile)
  if (!formData.phone.trim()) {
    errors.phone = 'El teléfono es requerido'
  } else {
    const digitsOnly = formData.phone.replace(/\D/g, '')
    if (digitsOnly.length !== 9) {
      errors.phone = 'Ingresa 9 dígitos (ej: 9 1234 5678)'
    }
  }

  // Terms validation
  if (!formData.terms) {
    errors.terms = 'Debes aceptar los términos y condiciones'
  }

  // Marketing validation
  if (!formData.marketing) {
    errors.marketing = 'Debes aceptar recibir información'
  }

  return errors
}

// Phone number normalization
export function normalizePhone(value) {
  // Remove all non-digits
  let normalized = value.replace(/\D/g, '')
  
  // Limit to 9 digits
  if (normalized.length > 9) {
    normalized = normalized.substring(0, 9)
  }
  
  // Format for display (9 1234 5678)
  if (normalized.length > 1) {
    normalized = normalized.replace(/(\d{1})(\d{4})(\d{4})/, '$1 $2 $3')
  }
  
  return normalized
}

export function validateEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

export function validateName(name) {
  if (!name || !name.trim()) return false
  const words = name.trim().split(/\s+/)
  return words.length >= 2 && words.every(word => word.length > 0)
}

export function validatePassword(password) {
  return password && password.length >= 8
}

export function validateRequired(value) {
  return value && value.toString().trim().length > 0
}
