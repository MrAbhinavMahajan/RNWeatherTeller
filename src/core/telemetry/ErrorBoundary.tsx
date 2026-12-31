import { Component, type ReactNode } from 'react';

import { logger } from './logger';

interface ErrorBoundaryProps {
  /** Names the part that failed, in the log. */
  name: string;
  fallback: (retry: () => void) => ReactNode;
  children: ReactNode;
}

/** Keeps a render error in one part of the screen. React has no hook for this. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch(error: Error) {
    logger.warn(`Render failed: ${this.props.name}`, error);
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return this.props.fallback(() => this.setState({ failed: false }));
  }
}
