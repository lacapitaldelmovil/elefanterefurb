// ElefanteRefurb Protected Route Component - from javascript_auth_all_persistance integration
import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";
import { Route, useLocation } from "wouter";
import { useEffect, ComponentType, LazyExoticComponent } from "react";

export function ProtectedRoute({
  path,
  component: Component,
}: {
  path: string;
  component: (() => React.JSX.Element) | LazyExoticComponent<() => React.JSX.Element>;
}) {
  const { user, isLoading } = useAuth();
  const [location, setLocation] = useLocation();

  useEffect(() => {
    // Si no está cargando y no hay usuario, guardar la ruta actual y redirigir a auth
    if (!isLoading && !user) {
      console.log(`[ProtectedRoute] Redirecting to /auth - no authenticated user`);
      // Guardar la ruta a la que el usuario quería ir
      sessionStorage.setItem('redirectAfterLogin', location);
      setLocation("/auth");
    }
  }, [isLoading, user, setLocation, location]);

  return (
    <Route path={path}>
      {isLoading ? (
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
            <p className="text-muted-foreground">Cargando...</p>
          </div>
        </div>
      ) : user ? (
        <Component />
      ) : null}
    </Route>
  );
}