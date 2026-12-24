import { Component } from 'react'
import Button from './Button'
import { ErrorState } from './Feedback'

export default class ErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="mx-auto max-w-lg space-y-4 p-8">
        <ErrorState>This page could not load. Reload to try again.</ErrorState>
        <Button onClick={() => window.location.reload()}>Reload</Button>
      </div>
    )
  }
}
