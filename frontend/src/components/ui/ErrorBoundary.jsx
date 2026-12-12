import React from 'react';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7F5F0] text-[#30352F] flex items-center justify-center p-4">
          <div className="max-w-md w-full p-7 rounded-2xl bg-[#FCFBF8] border border-[#E2DDD4] text-center space-y-4 shadow-sm">
            <div className="w-12 h-12 rounded-xl bg-[#FBF3EE] text-[#9A6544] flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="font-heading text-xl font-bold text-[#30352F]">
              Something interrupted the studio
            </h1>
            <p className="text-sm text-[#5E6158] leading-relaxed">
              {this.state.errorMessage}
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2 justify-center">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#9A6544] text-[#FCFBF8] text-sm font-semibold hover:bg-[#8D5A3B]"
              >
                <RotateCcw className="w-4 h-4" />
                Reload Page
              </button>
              <a
                href="/"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#E2DDD4] bg-[#F7F5F0] text-sm font-medium text-[#30352F] hover:bg-[#EDEAE2]"
              >
                <Home className="w-4 h-4" />
                Return Home
              </a>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
