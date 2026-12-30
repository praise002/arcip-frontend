import { Component, type ReactNode } from 'react'
import { ErrorPage } from '@/components/ErrorPage'
import { reportError } from '@/lib/monitoring'

type Props = {
  children: ReactNode
  /** When this changes (the address, for example) a crashed page is cleared. */
  resetKey?: string
}

type State = { failed: boolean; resetKey?: string }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false, resetKey: this.props.resetKey }

  static getDerivedStateFromError(): Partial<State> {
    return { failed: true }
  }

  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    return props.resetKey === state.resetKey ? null : { failed: false, resetKey: props.resetKey }
  }

  componentDidCatch(error: unknown): void {
    reportError(error)
  }

  render(): ReactNode {
    if (this.state.failed) return <ErrorPage onRetry={() => this.setState({ failed: false })} />
    return this.props.children
  }
}
