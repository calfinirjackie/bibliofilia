import React from 'react'
import { render, screen } from '@testing-library/react'
import HowItWorks from '../HowItWorks'

const stepsMock = [
  { icon: 'bi-book-half', title: 'Registra', description: 'Agrega libros' },
  { icon: 'bi-list-ol', title: 'Prioriza', description: 'Ordena tu pila' },
  { icon: 'bi-graph-up', title: 'Progresa', description: 'Marca páginas' }
]

describe('HowItWorks component', () => {
  it('renders all steps passed via props', () => {
    render(<HowItWorks steps={stepsMock} />)

    expect(screen.getByText(/Cómo funciona|Como funciona/i)).toBeInTheDocument()

    stepsMock.forEach(step => {
      expect(screen.getByText(step.title)).toBeInTheDocument()
      expect(screen.getByText(step.description)).toBeInTheDocument()
    })
  })

  it('has a CTA link to the signup section (by aria-label)', () => {
    render(<HowItWorks steps={stepsMock} />)
    const cta = screen.getByRole('link', { name: /Ir a formulario de registro/i })
    expect(cta).toBeInTheDocument()
    expect(cta).toHaveAttribute('href', '#apuntate')
  })
})
