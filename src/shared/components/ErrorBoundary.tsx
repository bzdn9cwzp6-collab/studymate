import { Component, ReactNode } from "react";
import { Button } from "@/shared/ui";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";
import { Link } from "wouter";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
    logError(error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-background p-4">
          <div className="w-full max-w-md rounded-3xl border bg-card p-8 shadow-lg">
            <div className="flex flex-col items-center text-center">
              <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-destructive/10">
                <AlertTriangle className="h-8 w-8 text-destructive" />
              </div>
              <h2 className="mb-2 text-2xl font-bold text-foreground">Something went wrong</h2>
              <p className="mb-6 text-sm text-muted-foreground">
                Please try again or return to the dashboard.
              </p>
              <div className="flex gap-3">
                <Button onClick={this.handleRetry} className="gap-2 rounded-xl">
                  <RefreshCw className="h-4 w-4" />
                  Retry
                </Button>
                <Link href="/">
                  <Button variant="outline" className="gap-2 rounded-xl">
                    <Home className="h-4 w-4" />
                    Dashboard
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export function logError(error: Error, errorInfo?: React.ErrorInfo): void {
  const timestamp = new Date().toISOString();
  const errorData = {
    timestamp,
    message: error.message,
    stack: error.stack,
    componentStack: errorInfo?.componentStack,
  };
  console.error("[StudyMate Error]", errorData);
}