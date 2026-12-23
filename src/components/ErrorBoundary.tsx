import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let readable = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed && parsed.error) readable = parsed.error;
    } catch {
      // plain message
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error): void {
    console.error('QVIZORA ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen arena-backdrop flex items-center justify-center p-6">
          <div className="qvizora-panel max-w-md w-full rounded-2xl p-8 text-center">
            <div className="mx-auto mb-4 h-12 w-12 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 flex items-center justify-center">
              <AlertTriangle size={24} />
            </div>
            <h1 className="font-display text-2xl font-bold text-white mb-2">Something interrupted the arena</h1>
            <p className="text-sm text-[#9AA7C7] mb-6">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm text-white qvizora-gradient-btn cursor-pointer"
            >
              <RotateCcw size={16} />
              Reload QVIZORA
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
