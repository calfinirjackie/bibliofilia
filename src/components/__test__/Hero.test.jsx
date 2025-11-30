import React from 'react'
import { render, screen } from '@testing-library/react'
import Hero from '../Hero'

describe('Hero component', () => {
  it('renders heading and CTA links with correct hrefs', () => {
    render(<Hero />)

    expect(screen.getByText(/Tus colecciones y progresos/i)).toBeInTheDocument()

    // CTA has an aria-label; prefer locating by aria-label or href
    const ctaByAria = screen.getByRole('link', { name: /Ir a formulario de registro/i })
    expect(ctaByAria).toBeInTheDocument()
    expect(ctaByAria).toHaveAttribute('href', '#apuntate')

    // 'Ver cómo funciona' link uses aria-label too
    const how = screen.getByRole('link', { name: /Ir a c[oó]mo funciona|Ir a cmo funciona/i })
    expect(how).toBeInTheDocument()
    expect(how).toHaveAttribute('href', '#como-funciona')
  })
})
