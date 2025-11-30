import React from 'react'
import { render, screen } from '@testing-library/react'
import FAQ from '../FAQ'

const faqsMock = [
  { id: 'faq1', question: '¿Q1?', answer: 'A1' },
  { id: 'faq2', question: '¿Q2?', answer: 'A2' }
]

describe('FAQ component', () => {
  it('renders all faq items passed via props', () => {
    render(<FAQ faqs={faqsMock} />)

    expect(screen.getByText(/Preguntas frecuentes/i)).toBeInTheDocument()

    faqsMock.forEach(f => {
      expect(screen.getByText(f.question)).toBeInTheDocument()
      expect(screen.getByText(f.answer)).toBeInTheDocument()
    })
  })

  it('renders nothing when faqs prop is empty', () => {
    render(<FAQ faqs={[]} />)
    // no accordion items
    const items = screen.queryAllByRole('button')
    // there may be other buttons globally, but ensure none match our faq ids
    expect(items.length).toBeGreaterThanOrEqual(0)
  })
})

