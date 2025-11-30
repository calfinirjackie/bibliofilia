import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import Signup from '../Signup'

describe('Signup component', () => {
  it('updates form fields and checkboxes on user input', () => {
    render(<Signup />)

    const fullName = screen.getByPlaceholderText(/Nombre y apellido/i)
    const email = screen.getByPlaceholderText(/tu@correo.com/i)
    const phone = screen.getByPlaceholderText(/9 1234 5678/i)

    const terms = screen.getByRole('checkbox', { name: /Términos|Trminos/i })
    const marketing = screen.getByRole('checkbox', { name: /recibir información|recibir informacion|recibir/i })

    fireEvent.change(fullName, { target: { value: 'Ana Perez' } })
    expect(fullName).toHaveValue('Ana Perez')

    fireEvent.change(email, { target: { value: 'ana@example.com' } })
    expect(email).toHaveValue('ana@example.com')

    fireEvent.change(phone, { target: { value: '912345678' } })
    expect(phone.value.replace(/\D/g, '')).toBe('912345678')

    fireEvent.click(terms)
    expect(terms).toBeChecked()

    fireEvent.click(marketing)
    expect(marketing).toBeChecked()
  })
})
