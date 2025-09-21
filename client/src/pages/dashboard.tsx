import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { User, ShoppingBag, Smartphone, Settings } from "lucide-react";

export default function Dashboard() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground" data-testid="text-dashboard-title">
            Mi Cuenta
          </h1>
          <p className="text-muted-foreground mt-2" data-testid="text-welcome-message">
            Bienvenido, {user?.firstName} {user?.lastName}
          </p>
        </div>

        {/* Dashboard Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Account Info Card */}
          <Card data-testid="card-account-info">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5" />
                Información Personal
              </CardTitle>
              <CardDescription>
                Gestiona tu información de cuenta
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <div>
                  <strong>Email:</strong> {user?.email}
                </div>
                <div>
                  <strong>Nombre:</strong> {user?.firstName} {user?.lastName}
                </div>
                {user?.phone && (
                  <div>
                    <strong>Teléfono:</strong> {user.phone}
                  </div>
                )}
              </div>
              <Button variant="outline" size="sm" className="mt-4" data-testid="button-edit-profile">
                <Settings className="w-4 h-4 mr-2" />
                Editar Perfil
              </Button>
            </CardContent>
          </Card>

          {/* Orders Card */}
          <Card data-testid="card-orders">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5" />
                Mis Pedidos
              </CardTitle>
              <CardDescription>
                Revisa el estado de tus pedidos
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                No tienes pedidos recientes
              </p>
              <Button asChild variant="outline" size="sm" data-testid="button-view-orders">
                <Link href="/catalog">
                  Explorar Productos
                </Link>
              </Button>
            </CardContent>
          </Card>

          {/* Trade-ins Card */}
          <Card data-testid="card-trade-ins">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Smartphone className="w-5 h-5" />
                Intercambios
              </CardTitle>
              <CardDescription>
                Gestiona tus dispositivos de intercambio
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                No tienes intercambios activos
              </p>
              <Button asChild variant="outline" size="sm" data-testid="button-start-trade-in">
                <Link href="/trade-in">
                  Iniciar Intercambio
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="mt-12">
          <h2 className="text-xl font-semibold mb-6">Acciones Rápidas</h2>
          <div className="flex flex-wrap gap-4">
            <Button asChild data-testid="button-browse-products">
              <Link href="/catalog">
                Explorar iPhones
              </Link>
            </Button>
            <Button asChild variant="outline" data-testid="button-trade-in">
              <Link href="/trade-in">
                Intercambiar Dispositivo
              </Link>
            </Button>
            <Button variant="outline" disabled data-testid="button-support">
              Contactar Soporte
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}