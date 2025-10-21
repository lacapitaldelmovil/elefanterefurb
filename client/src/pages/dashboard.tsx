import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useScrollToTop } from "@/hooks/use-scroll-to-top";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { User, Order, TradeIn, Wishlist } from "@shared/schema";
import { UserIcon, ShoppingBag, Package, Heart, Settings, Mail, Phone, Calendar, Shield, Eye, Smartphone, Bell } from "lucide-react";
import { Link } from "wouter";
import TradeInStatus from "@/components/trade-in/trade-in-status";

// Profile edit form schema
const profileFormSchema = z.object({
  firstName: z.string().min(2, "El nombre debe tener al menos 2 caracteres"),
  lastName: z.string().min(2, "El apellido debe tener al menos 2 caracteres"),
  phone: z.string().optional(),
  email: z.string().email("Introduce un email válido"),
});

type ProfileFormData = z.infer<typeof profileFormSchema>;

export default function Dashboard() {
  const { toast } = useToast();

  // Fetch user data
  const { data: user, isLoading: userLoading } = useQuery<User>({
    queryKey: ['/api/user'],
  });

  // Fetch user orders
  const { data: orders = [], isLoading: ordersLoading } = useQuery<Order[]>({
    queryKey: ['/api/orders'],
  });

  // Fetch user trade-ins
  const { data: tradeIns = [], isLoading: tradeInsLoading } = useQuery<TradeIn[]>({
    queryKey: ['/api/trade-ins'],
  });

  // Fetch user wishlist
  const { data: wishlist = [], isLoading: wishlistLoading } = useQuery<Wishlist[]>({
    queryKey: ['/api/wishlist'],
  });

  // Profile update mutation
  const updateProfileMutation = useMutation({
    mutationFn: async (data: ProfileFormData) => {
      return apiRequest('PATCH', '/api/user/profile', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/user'] });
      toast({
        title: "Perfil actualizado",
        description: "Tus datos han sido actualizados correctamente.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo actualizar el perfil. Inténtalo de nuevo.",
        variant: "destructive",
      });
    },
  });

  // Form setup
  const form = useForm<ProfileFormData>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      firstName: user?.firstName || "",
      lastName: user?.lastName || "",
      phone: user?.phone || "",
      email: user?.email || "",
    },
  });

  // Scroll to top when dashboard loads
  useScrollToTop();

  // Update form when user data loads
  useEffect(() => {
    if (user && !form.formState.isDirty) {
      form.reset({
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone || "",
        email: user.email,
      });
    }
  }, [user, form]);

  const onSubmit = (data: ProfileFormData) => {
    updateProfileMutation.mutate(data);
  };

  if (userLoading) {
    return (
      <div className="min-h-screen bg-muted flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Cargando tu dashboard...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-muted flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle>Acceso requerido</CardTitle>
            <CardDescription>
              Necesitas iniciar sesión para acceder a tu dashboard
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <Link href="/auth">
                <Button className="w-full" data-testid="button-login">
                  Iniciar Sesión
                </Button>
              </Link>
              <Link href="/auth">
                <Button variant="outline" className="w-full" data-testid="button-register">
                  Registrarse
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <UserIcon className="w-8 h-8 text-primary" />
            <h1 className="text-3xl font-bold text-foreground" data-testid="text-dashboard-title">
              Mi Dashboard
            </h1>
            {user.isAdmin && (
              <Badge variant="secondary" className="ml-auto">
                <Shield className="w-3 h-3 mr-1" />
                Admin
              </Badge>
            )}
          </div>
          <p className="text-lg text-muted-foreground" data-testid="text-welcome-message">
            Bienvenido/a de vuelta, {user.firstName}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Profile & Settings */}
          <div className="lg:col-span-2 space-y-6">
            {/* Profile Information */}
            <Card data-testid="card-profile-edit">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="w-5 h-5" />
                  Información Personal
                </CardTitle>
                <CardDescription>
                  Actualiza tu información de contacto y preferencias
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="firstName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Nombre</FormLabel>
                            <FormControl>
                              <Input 
                                {...field} 
                                data-testid="input-first-name"
                                placeholder="Tu nombre"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="lastName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Apellido</FormLabel>
                            <FormControl>
                              <Input 
                                {...field} 
                                data-testid="input-last-name"
                                placeholder="Tu apellido"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email</FormLabel>
                          <FormControl>
                            <Input 
                              {...field} 
                              data-testid="input-email"
                              type="email"
                              placeholder="tu@email.com"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Teléfono (opcional)</FormLabel>
                          <FormControl>
                            <Input 
                              {...field} 
                              data-testid="input-phone"
                              type="tel"
                              placeholder="+34 123 456 789"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button 
                      type="submit" 
                      disabled={updateProfileMutation.isPending}
                      data-testid="button-update-profile"
                    >
                      {updateProfileMutation.isPending ? "Actualizando..." : "Actualizar Perfil"}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>

            {/* Account Information */}
            <Card data-testid="card-account-info">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <UserIcon className="w-5 h-5" />
                  Información de Cuenta
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                    <Mail className="w-4 h-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">Email de cuenta</p>
                      <p className="text-sm text-muted-foreground" data-testid="text-account-email">
                        {user.email}
                      </p>
                    </div>
                  </div>
                  {user.phone && (
                    <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                      <Phone className="w-4 h-4 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium">Teléfono</p>
                        <p className="text-sm text-muted-foreground" data-testid="text-account-phone">
                          {user.phone}
                        </p>
                      </div>
                    </div>
                  )}
                  <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">Miembro desde</p>
                      <p className="text-sm text-muted-foreground" data-testid="text-member-since">
                        {user.createdAt ? new Date(user.createdAt).toLocaleDateString('es-ES', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        }) : 'Fecha no disponible'}
                      </p>
                    </div>
                  </div>
                  
                  {/* Notification Preferences Link */}
                  <Separator />
                  <div className="pt-4">
                    <Button asChild variant="outline" className="w-full" data-testid="button-notification-preferences">
                      <Link href="/notification-preferences">
                        <Bell className="w-4 h-4 mr-2" />
                        Preferencias de Notificaciones
                      </Link>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Recent Orders */}
            <Card data-testid="card-orders">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5" />
                  Pedidos Recientes
                </CardTitle>
                <CardDescription>
                  Tus últimas compras y su estado
                </CardDescription>
              </CardHeader>
              <CardContent>
                {ordersLoading ? (
                  <div className="space-y-3">
                    <div className="h-4 bg-muted rounded animate-pulse" />
                    <div className="h-4 bg-muted rounded animate-pulse w-2/3" />
                  </div>
                ) : orders.length === 0 ? (
                  <>
                    <p className="text-sm text-muted-foreground mb-4">
                      No tienes pedidos recientes
                    </p>
                    <Button asChild variant="outline" size="sm" data-testid="button-browse-catalog">
                      <Link href="/catalog">
                        Explorar Productos
                      </Link>
                    </Button>
                  </>
                ) : (
                  <div className="space-y-4">
                    {orders.slice(0, 3).map((order) => (
                      <div key={order.id} className="flex items-center justify-between p-3 border border-border rounded-lg" data-testid={`order-item-${order.id}`}>
                        <div className="flex items-center gap-3">
                          <Package className="w-4 h-4 text-muted-foreground" />
                          <div>
                            <p className="text-sm font-medium">
                              Pedido #{order.id.slice(-8).toUpperCase()}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {new Date(order.createdAt!).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <Badge variant={order.status === 'delivered' ? 'default' : order.status === 'processing' ? 'secondary' : 'outline'}>
                            {order.status === 'pending' && 'Pendiente'}
                            {order.status === 'processing' && 'Procesando'}
                            {order.status === 'shipped' && 'Enviado'}
                            {order.status === 'delivered' && 'Entregado'}
                            {order.status === 'cancelled' && 'Cancelado'}
                          </Badge>
                          <p className="text-sm font-medium mt-1">€{order.total}</p>
                        </div>
                      </div>
                    ))}
                    {orders.length > 3 && (
                      <Button asChild variant="outline" size="sm" className="w-full" data-testid="button-view-all-orders">
                        <Link href="/orders">
                          <Eye className="w-4 h-4 mr-2" />
                          Ver todos los pedidos ({orders.length})
                        </Link>
                      </Button>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Trade-Ins Section */}
            <Card data-testid="card-trade-ins">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Smartphone className="w-5 h-5" />
                      Mis Intercambios
                    </CardTitle>
                    <CardDescription>
                      Estado de tus dispositivos enviados
                    </CardDescription>
                  </div>
                  <Link href="/trade-in">
                    <Button variant="outline" size="sm">
                      Nuevo
                    </Button>
                  </Link>
                </div>
              </CardHeader>
              <CardContent>
                <TradeInStatus />
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Quick Stats & Actions */}
          <div className="space-y-6">
            {/* Quick Stats */}
            <Card data-testid="card-activity-summary">
              <CardHeader>
                <CardTitle>Resumen de Actividad</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Link href="/orders">
                  <div className="flex items-center justify-between p-3 bg-muted rounded-lg hover:bg-muted/80 transition-colors cursor-pointer" data-testid="link-orders-summary">
                    <div className="flex items-center gap-3">
                      <ShoppingBag className="w-5 h-5 text-primary" />
                      <div>
                        <p className="font-medium">Órdenes</p>
                        <p className="text-sm text-muted-foreground">Ver historial</p>
                      </div>
                    </div>
                    <Badge variant="outline" data-testid="badge-orders-count">
                      {ordersLoading ? "..." : orders.length}
                    </Badge>
                  </div>
                </Link>

                <Link href="/trade-in">
                  <div className="flex items-center justify-between p-3 bg-muted rounded-lg hover:bg-muted/80 transition-colors cursor-pointer" data-testid="link-tradein-summary">
                    <div className="flex items-center gap-3">
                      <Smartphone className="w-5 h-5 text-primary" />
                      <div>
                        <p className="font-medium">Trade-ins</p>
                        <p className="text-sm text-muted-foreground">Dispositivos enviados</p>
                      </div>
                    </div>
                    <Badge variant="outline" data-testid="badge-tradein-count">
                      {tradeInsLoading ? "..." : tradeIns.length}
                    </Badge>
                  </div>
                </Link>

                <div className="flex items-center justify-between p-3 bg-muted rounded-lg" data-testid="div-wishlist-summary">
                  <div className="flex items-center gap-3">
                    <Heart className="w-5 h-5 text-primary" />
                    <div>
                      <p className="font-medium">Lista de Deseos</p>
                      <p className="text-sm text-muted-foreground">Productos guardados</p>
                    </div>
                  </div>
                  <Badge variant="outline" data-testid="badge-wishlist-count">
                    {wishlistLoading ? "..." : wishlist.length}
                  </Badge>
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card data-testid="card-quick-actions">
              <CardHeader>
                <CardTitle>Acciones Rápidas</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Link href="/catalog">
                  <Button className="w-full justify-start" variant="outline" data-testid="button-browse-products">
                    <ShoppingBag className="w-4 h-4 mr-2" />
                    Explorar Productos
                  </Button>
                </Link>
                <Link href="/trade-in">
                  <Button className="w-full justify-start" variant="outline" data-testid="button-start-tradein">
                    <Smartphone className="w-4 h-4 mr-2" />
                    Nuevo Trade-in
                  </Button>
                </Link>
                {user.isAdmin && (
                  <Link href="/admin">
                    <Button className="w-full justify-start" variant="outline" data-testid="button-admin-panel">
                      <Shield className="w-4 h-4 mr-2" />
                      Panel de Admin
                    </Button>
                  </Link>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}