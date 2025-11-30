import React from 'react'
import { render, screen } from '@testing-library/react'
import Footer from '../Footer'

describe('Footer component', () => {
  it('renders social links with correct aria-labels', () => {
    render(<Footer />)

    const fb = screen.getByRole('link', { name: /facebook/i })
    expect(fb).toBeInTheDocument()
    expect(fb).toHaveAttribute('href', '#')

    const tw = screen.getByRole('link', { name: /twitter/i })
    expect(tw).toBeInTheDocument()
    expect(tw).toHaveAttribute('href', '#')

    const ig = screen.getByRole('link', { name: /instagram/i })
    expect(ig).toBeInTheDocument()
    expect(ig).toHaveAttribute('href', '#')
  })
})
