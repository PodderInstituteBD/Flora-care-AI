import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AuthProvider, useAuth } from "@/context/auth-context";
import { ThemeProvider } from "@/components/theme-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { NotificationBell } from "@/components/notifications";

import { AppSidebar } from "@/components/layout/app-sidebar";
import Dashboard from "@/pages/dashboard";
import PlantDetails from "@/pages/plant-details";
import Recognize from "@/pages/recognize";
import Disease from "@/pages/disease";
import Marketplace from "@/pages/marketplace";
import IotSensors from "@/pages/iot-sensors";
import AiChat from "@/pages/ai-chat";
import Recommendations from "@/pages/recommendations";
import Analytics from "@/pages/analytics";
import Login from "@/pages/login";
import Signup from "@/pages/signup";
import Profile from "@/pages/profile";
import EditProfile from "@/pages/edit-profile";
import Leaderboard from "@/pages/leaderboard";
import Scans from "@/pages/scans";
import NotFound from "@/pages/not-found";
import { Loader2, Leaf } from "lucide-react";

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const { user, isLoading } = useAuth();
  const [, navigate] = useLocation();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    navigate("/login");
    return null;
  }

  return <Component />;
}

function AppLayout() {
  const { user } = useAuth();
  const [location] = useLocation();

  const isAuthPage = location === "/login" || location === "/signup";

  if (isAuthPage || !user) {
    return (
      <Switch>
        <Route path="/login" component={Login} />
        <Route path="/signup" component={Signup} />
        <Route>
          <Login />
        </Route>
      </Switch>
    );
  }

  return (
    <SidebarProvider style={{ "--sidebar-width": "18rem" } as React.CSSProperties}>
      <div className="flex h-screen w-full bg-background selection:bg-primary/20">
        <AppSidebar />
        <div className="flex flex-col flex-1 overflow-hidden relative">

          {/* App header */}
          <header className="h-16 flex items-center px-4 md:px-6 border-b border-border/40 bg-card/60 backdrop-blur-xl sticky top-0 z-20 shadow-sm gap-3">
            <SidebarTrigger />
            <div className="ml-2 md:hidden font-display font-bold text-lg text-primary flex items-center gap-2">
              <Leaf className="h-5 w-5" /> <span className="italic">FloraCare AI</span>
            </div>
            <div className="flex-1" />
            {/* Header controls */}
            <NotificationBell />
            <ThemeToggle />
          </header>

          <main className="flex-1 overflow-y-auto overflow-x-hidden p-4 md:p-8 w-full">
            <Switch>
              <Route path="/"              component={() => <ProtectedRoute component={Dashboard} />} />
              <Route path="/plants/:id"   component={() => <ProtectedRoute component={PlantDetails} />} />
              <Route path="/recognize"    component={() => <ProtectedRoute component={Recognize} />} />
              <Route path="/disease"      component={() => <ProtectedRoute component={Disease} />} />
              <Route path="/marketplace"  component={() => <ProtectedRoute component={Marketplace} />} />
              <Route path="/iot-sensors"  component={() => <ProtectedRoute component={IotSensors} />} />
              <Route path="/ai-chat"      component={() => <ProtectedRoute component={AiChat} />} />
              <Route path="/recommendations" component={() => <ProtectedRoute component={Recommendations} />} />
              <Route path="/analytics"    component={() => <ProtectedRoute component={Analytics} />} />
              <Route path="/leaderboard"  component={() => <ProtectedRoute component={Leaderboard} />} />
              <Route path="/scans"        component={() => <ProtectedRoute component={Scans} />} />
              <Route path="/profile/edit" component={() => <ProtectedRoute component={EditProfile} />} />
              <Route path="/profile/:username" component={() => <ProtectedRoute component={Profile} />} />
              <Route path="/user/:username" component={() => <ProtectedRoute component={Profile} />} />
              <Route component={NotFound} />
            </Switch>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

function AuthGate() {
  const { isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <div className="text-center space-y-3">
          <Loader2 className="h-10 w-10 animate-spin text-primary mx-auto" />
          <p className="text-muted-foreground text-sm">Loading FloraCare...</p>
        </div>
      </div>
    );
  }

  return <AppLayout />;
}

export default function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <TooltipProvider>
            <AuthGate />
            <Toaster />
          </TooltipProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
