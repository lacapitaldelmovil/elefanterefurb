import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Bell, Mail, Smartphone, Package, TrendingDown, AlertCircle, Tag, ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { useNotificationPreferences, useUpdateNotificationPreferences } from "@/hooks/use-notifications";
import { useAuth } from "@/hooks/use-auth";
import type { UserNotificationPreferences } from "@shared/schema";

const notificationPreferencesSchema = z.object({
  emailNotifications: z.boolean().default(true),
  pushNotifications: z.boolean().default(true),
  newProductAlerts: z.boolean().default(true),
  priceDropAlerts: z.boolean().default(true),
  stockAlerts: z.boolean().default(true),
  orderUpdates: z.boolean().default(true),
  marketingEmails: z.boolean().default(false),
});

type NotificationPreferencesData = z.infer<typeof notificationPreferencesSchema>;

export default function NotificationPreferencesPage() {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();
  
  const { data: preferences, isLoading: preferencesLoading } = useNotificationPreferences();
  const updatePreferencesMutation = useUpdateNotificationPreferences();

  const typedPreferences = preferences as UserNotificationPreferences | undefined;

  const form = useForm<NotificationPreferencesData>({
    resolver: zodResolver(notificationPreferencesSchema),
    defaultValues: {
      emailNotifications: typedPreferences?.emailNotifications ?? true,
      pushNotifications: typedPreferences?.pushNotifications ?? true,
      newProductAlerts: typedPreferences?.newProductAlerts ?? true,
      priceDropAlerts: typedPreferences?.priceDropAlerts ?? true,
      stockAlerts: typedPreferences?.stockAlerts ?? true,
      orderUpdates: typedPreferences?.orderUpdates ?? true,
      marketingEmails: typedPreferences?.marketingEmails ?? false,
    },
  });

  // Update form values when preferences data loads
  if (preferences && !preferencesLoading && typedPreferences) {
    form.reset({
      emailNotifications: typedPreferences.emailNotifications ?? true,
      pushNotifications: typedPreferences.pushNotifications ?? true,
      newProductAlerts: typedPreferences.newProductAlerts ?? true,
      priceDropAlerts: typedPreferences.priceDropAlerts ?? true,
      stockAlerts: typedPreferences.stockAlerts ?? true,
      orderUpdates: typedPreferences.orderUpdates ?? true,
      marketingEmails: typedPreferences.marketingEmails ?? false,
    });
  }

  const onSubmit = async (data: NotificationPreferencesData) => {
    setIsLoading(true);
    try {
      await updatePreferencesMutation.mutateAsync(data);
      toast({
        title: "Preferencias guardadas",
        description: "Tus preferencias de notificación han sido actualizadas correctamente",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudieron guardar las preferencias. Inténtalo de nuevo.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Redirect to login if not authenticated
  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <Card>
          <CardHeader className="text-center">
            <CardTitle>Acceso requerido</CardTitle>
            <CardDescription>
              Debes iniciar sesión para gestionar tus preferencias de notificación
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <Button asChild>
              <Link href="/auth">Iniciar Sesión</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const notificationTypes = [
    {
      key: 'newProductAlerts' as const,
      title: 'Nuevos Productos',
      description: 'Recibir notificaciones cuando lleguen nuevos iPhone al catálogo',
      icon: <Package className="w-5 h-5 text-blue-500" />,
      example: '🆕 Nuevo iPhone 15 Pro Max disponible en Space Gray'
    },
    {
      key: 'priceDropAlerts' as const,
      title: 'Bajadas de Precio',
      description: 'Alertas cuando productos en tu lista de deseos bajen de precio',
      icon: <TrendingDown className="w-5 h-5 text-green-500" />,
      example: '💰 El iPhone 14 Plus ahora cuesta €799 (antes €899)'
    },
    {
      key: 'stockAlerts' as const,
      title: 'Disponibilidad de Stock',
      description: 'Notificaciones cuando productos agotados vuelvan a estar disponibles',
      icon: <AlertCircle className="w-5 h-5 text-orange-500" />,
      example: '📱 El iPhone 13 Pro en Pacific Blue ya está disponible'
    },
    {
      key: 'orderUpdates' as const,
      title: 'Actualizaciones de Pedidos',
      description: 'Información sobre el estado de tus pedidos y envíos',
      icon: <Package className="w-5 h-5 text-purple-500" />,
      example: '📦 Tu pedido #12345 ha sido enviado'
    },
    {
      key: 'marketingEmails' as const,
      title: 'Ofertas y Promociones',
      description: 'Ofertas especiales, descuentos y promociones exclusivas',
      icon: <Tag className="w-5 h-5 text-pink-500" />,
      example: '🎉 Oferta especial: 20% de descuento en iPhone 14'
    },
  ];

  if (preferencesLoading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="space-y-6">
          <div className="h-8 bg-muted rounded animate-pulse" />
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="space-y-2 flex-1">
                      <div className="h-4 bg-muted rounded animate-pulse w-1/3" />
                      <div className="h-3 bg-muted rounded animate-pulse w-2/3" />
                    </div>
                    <div className="w-10 h-6 bg-muted rounded animate-pulse" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center space-x-4 mb-4">
          <Button variant="ghost" size="sm" asChild data-testid="button-back">
            <Link href="/dashboard">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Volver al Panel
            </Link>
          </Button>
        </div>
        <h1 className="text-3xl font-bold text-foreground mb-2" data-testid="text-page-title">
          Preferencias de Notificaciones
        </h1>
        <p className="text-muted-foreground">
          Personaliza cómo y cuándo quieres recibir notificaciones sobre productos, ofertas y pedidos
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          {/* Delivery Methods */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Bell className="w-5 h-5" />
                <span>Métodos de Entrega</span>
              </CardTitle>
              <CardDescription>
                Elige cómo quieres recibir las notificaciones
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <FormField
                control={form.control}
                name="emailNotifications"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between space-y-0 pb-4">
                    <div className="flex items-center space-x-4">
                      <Mail className="w-5 h-5 text-blue-500" />
                      <div>
                        <FormLabel className="text-base font-medium">
                          Notificaciones por Email
                        </FormLabel>
                        <FormDescription>
                          Recibir notificaciones en tu dirección de correo electrónico
                        </FormDescription>
                      </div>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-email-notifications"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              <Separator />
              <FormField
                control={form.control}
                name="pushNotifications"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between space-y-0">
                    <div className="flex items-center space-x-4">
                      <Smartphone className="w-5 h-5 text-green-500" />
                      <div>
                        <FormLabel className="text-base font-medium">
                          Notificaciones en la App
                        </FormLabel>
                        <FormDescription>
                          Mostrar notificaciones directamente en la aplicación
                        </FormDescription>
                      </div>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-push-notifications"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Notification Types */}
          <Card>
            <CardHeader>
              <CardTitle>Tipos de Notificaciones</CardTitle>
              <CardDescription>
                Activa o desactiva tipos específicos de notificaciones según tus intereses
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {notificationTypes.map((type, index) => (
                <div key={type.key}>
                  <FormField
                    control={form.control}
                    name={type.key}
                    render={({ field }) => (
                      <FormItem className="flex items-start justify-between space-y-0">
                        <div className="flex items-start space-x-4 flex-1">
                          <div className="mt-1">{type.icon}</div>
                          <div className="space-y-2 flex-1">
                            <FormLabel className="text-base font-medium">
                              {type.title}
                            </FormLabel>
                            <FormDescription className="text-sm">
                              {type.description}
                            </FormDescription>
                            <div className="bg-muted/50 rounded-lg p-3 text-sm text-muted-foreground">
                              <strong>Ejemplo:</strong> {type.example}
                            </div>
                          </div>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            data-testid={`switch-${type.key}`}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  {index < notificationTypes.length - 1 && <Separator className="mt-6" />}
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Save Button */}
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Los cambios se aplicarán inmediatamente después de guardar
            </p>
            <Button
              type="submit"
              disabled={isLoading || updatePreferencesMutation.isPending}
              data-testid="button-save-preferences"
            >
              {isLoading || updatePreferencesMutation.isPending ? "Guardando..." : "Guardar Preferencias"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}