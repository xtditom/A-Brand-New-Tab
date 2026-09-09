import { Component, type ComponentChildren } from 'preact';
export class ErrorBoundary extends Component<{ children: ComponentChildren }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed)
      return (
        <div class="error-state" role="alert">
          <h2>Something didn’t load.</h2>
          <p>Your saved data is still here. Reload to try again.</p>
          <button class="button" onClick={() => location.reload()}>
            Reload page
          </button>
        </div>
      );
    return this.props.children;
  }
}
