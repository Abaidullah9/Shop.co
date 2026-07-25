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
    hasError: false
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="container" style={{ padding: '100px 0', textAlign: 'center' }}>
          <h1 style={{ fontSize: '2rem', marginBottom: '16px', color: 'var(--color-danger)' }}>Something went wrong.</h1>
          <p style={{ color: 'var(--color-gray-500)', marginBottom: '32px' }}>
            {this.state.error?.message || 'An unexpected error occurred.'}
          </p>
          <button 
            className="btn btn-primary" 
            onClick={() => window.location.href = '/'}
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
