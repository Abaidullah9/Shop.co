import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    if (import.meta.env.DEV) {
      console.error('Uncaught error:', error, errorInfo);
    }
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="container" style={{ padding: '100px 0', textAlign: 'center' }} role="alert">
          <h1 style={{ fontSize: '2rem', marginBottom: '16px', color: 'var(--color-danger)' }}>
            Something went wrong.
          </h1>
          <p style={{ color: 'var(--color-gray-500)', marginBottom: '32px' }}>
            {import.meta.env.DEV && this.state.error?.message
              ? this.state.error.message
              : 'An unexpected error occurred. Please try returning to the home page.'}
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              this.setState({ hasError: false, error: undefined });
              window.location.assign('/');
            }}
          >
            Return to Home
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
