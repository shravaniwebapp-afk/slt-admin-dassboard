import React from 'react';
import { RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected interface error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F8F7FA] p-6">
          <div className="w-full max-w-md rounded-xl border border-[#E6DFE5] bg-white p-8">
            <h1 className="font-display text-xl font-bold text-[#1E1520]">
              Dashboard needs a quick reload
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#665868]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#A61B55] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#8C1547]"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Reload Dashboard</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
