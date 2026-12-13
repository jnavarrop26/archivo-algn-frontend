import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'

interface Props {
  children: ReactNode
}

/** Catches render errors so one broken view does not blank the whole app. */
export class ErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div role="alert" className="m-4 rounded-card border border-destructive/50 bg-card p-6 text-destructive">
        <p className="font-semibold">Algo salió mal al mostrar esta pantalla.</p>
        <Button type="button" variant="outline" className="mt-3" onClick={() => this.setState({ failed: false })}>
          Reintentar
        </Button>
      </div>
    )
  }
}
