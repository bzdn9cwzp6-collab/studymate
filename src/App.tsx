import { Switch, Route } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { TimerProvider } from "@/shared/hooks";
import NotFound from "@/pages/not-found";

import { DashboardPage } from "@/features/dashboard";
import { PlannerPage } from "@/features/planner";
import { StudyPage } from "@/features/study";
import { MocksPage } from "@/features/mocks";
import { AnalyticsPage } from "@/features/analytics";
import { StrengthMapPage } from "@/features/strength-map";
import { SettingsPage } from "@/features/settings";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1 },
  },
});

function Router() {
  return (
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
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TimerProvider>
        <TooltipProvider>
          <Router />
          <Toaster />
        </TooltipProvider>
      </TimerProvider>
    </QueryClientProvider>
  );
}

export default App;
