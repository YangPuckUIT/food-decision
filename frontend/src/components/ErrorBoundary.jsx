import { Component } from 'react'

// Safety net: if a page crashes while drawing, show a friendly message instead of a blank
// screen. The header stays, so the visitor can still go elsewhere. App gives each page its
// own boundary (key = page name), so moving to another page always starts fresh.
// Error boundaries must be class components: React has no hook for this.
export default class ErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error, info) {
    console.error('Page crashed:', error, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main id="main-content" className="page-crash" role="alert">
        <h1>This page tripped over something.</h1>
        <p>Your choices are safe. Try the page again, or head back to the map.</p>
        <div className="page-crash__acts">
          <button type="button" onClick={() => this.setState({ failed: false })}>Try again</button>
          <button type="button" onClick={this.props.onHome}>Back to the map</button>
        </div>
      </main>
    )
  }
}
