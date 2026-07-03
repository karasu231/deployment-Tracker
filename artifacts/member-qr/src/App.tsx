import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/layout";
import { AuthProvider } from "@/contexts/auth-context";
import { useAuth } from "@/hooks/use-auth";

import Dashboard from "@/pages/dashboard";
import Members from "@/pages/members";
import NewMember from "@/pages/new-member";
import ImportMembers from "@/pages/import-members";
import MemberDetail from "@/pages/member-detail";
import Scan from "@/pages/scan";
import Events from "@/pages/events";
import EventDetail from "@/pages/event-detail";
import Login from "@/pages/login";
import IdCard from "@/pages/id-card";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false, refetchOnWindowFocus: false },
  },
});

function ProtectedRouter() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="h-10 w-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!user) return <Login />;

  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/members/new" component={NewMember} />
        <Route path="/members/import" component={ImportMembers} />
        <Route path="/members/:id" component={MemberDetail} />
        <Route path="/members" component={Members} />
        <Route path="/events/:id" component={EventDetail} />
        <Route path="/events" component={Events} />
        <Route path="/scan" component={Scan} />
        <Route path="/id-card" component={IdCard} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <ProtectedRouter />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
