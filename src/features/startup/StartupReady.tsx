import { HelpContent } from '@/features/help/HelpPage'
import { Component, useLayoutEffect, type ReactNode } from 'react'

declare global {
  interface Window {
    padelStartup?: {
      ready: () => void
      fail: () => void
      mounted: () => void
    }
  }
}

/** Mount only around a real destination, never around a guard or redirect. */
export function StartupReady({ children, enabled = true }: { children: ReactNode; enabled?: boolean }) {
  useLayoutEffect(() => { if (enabled) window.padelStartup?.ready() }, [enabled])
  return <>{children}</>
}

export function StartupRouteError() {
  useLayoutEffect(() => { window.padelStartup?.ready() }, [])
  return <HelpContent failure back={() => window.location.reload()} />
}

export class StartupErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { window.padelStartup?.fail() }
  render() { return this.state.failed ? <StartupRouteError /> : this.props.children }
}
