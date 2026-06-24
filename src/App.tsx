import { Switch, Route } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { TimerProvider } from "@/hooks/useTimerContext";
import NotFound from "@/pages/not-found";

import Dashboard from "@/pages/dashboard";
import Planner from "@/pages/planner";
import Study from "@/pages/study";
import Mocks from "@/pages/mocks";
import Analytics from "@/pages/analytics";
import StrengthMap from "@/pages/strength-map";
import Settings from "@/pages/settings";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1 },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/planner" component={Planner} />
      <Route path="/study" component={Study} />
      <Route path="/mocks" component={Mocks} />
      <Route path="/analytics" component={Analytics} />
      <Route path="/strength-map" component={StrengthMap} />
      <Route path="/settings" component={Settings} />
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
