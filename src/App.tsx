import { lazy, Suspense } from "react";
import { Switch, Route } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/shared/ui";
import { TooltipProvider } from "@/shared/ui";
import { TimerProvider } from "@/shared/hooks";
import NotFound from "@/shared/components/NotFound";
import { PageLoader } from "@/shared/components/PageLoader";
import { ErrorBoundary } from "@/shared/components/ErrorBoundary";

const DashboardPage = lazy(() => import("@/features/dashboard"));
const PlannerPage = lazy(() => import("@/features/planner"));
const StudyPage = lazy(() => import("@/features/study"));
const MocksPage = lazy(() => import("@/features/mocks"));
const AnalyticsPage = lazy(() => import("@/features/analytics"));
const StrengthMapPage = lazy(() => import("@/features/strength-map"));
const SettingsPage = lazy(() => import("@/features/settings"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1 },
  },
});

function Router() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Switch>
        <Route path="/" component={DashboardPage} />
        <Route path="/planner" component={PlannerPage} />
        <Route path="/study" component={StudyPage} />
        <Route path="/mocks" component={MocksPage} />
        <Route path="/analytics" component={AnalyticsPage} />
        <Route path="/strength-map" component={StrengthMapPage} />
        <Route path="/settings" component={SettingsPage} />
        <Route component={NotFound} />
      </Switch>
    </Suspense>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TimerProvider>
        <TooltipProvider>
          <ErrorBoundary>
            <Router />
          </ErrorBoundary>
          <Toaster />
        </TooltipProvider>
      </TimerProvider>
    </QueryClientProvider>
  );
}

export default App;
