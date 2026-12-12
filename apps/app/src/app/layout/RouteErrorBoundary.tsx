import { Component, type ErrorInfo, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'

type Props = { children: ReactNode }
type State = { error: Error | null }

/**
 * Segura o erro de uma tela para não derrubar o app inteiro: a navegação continua
 * de pé e a pessoa pode tentar de novo ou recarregar. Quem usa passa `key` com a
 * rota, então trocar de tela já limpa o erro.
 */
export class RouteErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return <RouteError onRetry={() => this.setState({ error: null })} />
  }
}

function RouteError({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation()
  return (
    <div
      role="alert"
      className="flex h-full min-h-40 flex-col items-center justify-center gap-3 p-6 text-center"
    >
      <TriangleAlert aria-hidden className="size-6 text-destructive" />
      <p className="font-semibold">{t('error.title')}</p>
      <p className="max-w-sm text-sm text-muted-foreground">{t('error.description')}</p>
      <div className="flex gap-2">
        <Button variant="outline" onClick={onRetry}>
          {t('error.retry')}
        </Button>
        {/* Depois de uma atualização, o pedaço da tela pode não existir mais: recarregar resolve. */}
        <Button onClick={() => window.location.reload()}>{t('error.reload')}</Button>
      </div>
    </div>
  )
}
