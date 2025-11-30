import React from 'react'
import { render, screen } from '@testing-library/react'
import Header from '../Header'

describe('Header component', () => {
  it('renders navigation links with correct hrefs', () => {
    render(<Header />)

    const brand = screen.getByRole('link', { name: /bibliofilia|nombre_app|logo/i })
    expect(brand).toBeInTheDocument()
    expect(brand).toHaveAttribute('href', '#hero')

    const how = screen.getByText(/Cómo funciona|Cómo funciona/i)
    expect(how.closest('a')).toHaveAttribute('href', '#como-funciona')

    const faq = screen.getByText(/FAQ/i)
    expect(faq.closest('a')).toHaveAttribute('href', '#faq')

    const signup = screen.getByText(/Apúntate|Apuntate/i)
    expect(signup.closest('a')).toHaveAttribute('href', '#apuntate')
  })
})

