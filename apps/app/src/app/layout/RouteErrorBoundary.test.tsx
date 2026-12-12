import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import '@/app/i18n'
import { RouteErrorBoundary } from '@/app/layout/RouteErrorBoundary'

let quebrar = true
function Tela() {
  if (quebrar) throw new Error('falhou')
  return <p>Tela ok</p>
}

describe('RouteErrorBoundary', () => {
  beforeEach(() => {
    quebrar = true
    // O React registra o erro no console; aqui ele é esperado.
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })
  afterEach(() => vi.restoreAllMocks())

  it('mostra o aviso no lugar da tela e tenta de novo', async () => {
    render(
      <RouteErrorBoundary>
        <Tela />
      </RouteErrorBoundary>,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('Algo deu errado nesta tela')

    quebrar = false
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(screen.getByText('Tela ok')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
