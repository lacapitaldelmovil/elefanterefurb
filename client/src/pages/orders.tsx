import { useOrders } from "@/hooks/use-orders";
import { useAuth } from "@/hooks/use-auth";
import { type Order } from "@shared/schema";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";
import { ArrowLeft, Package, Eye, Calendar, CreditCard, Truck } from "lucide-react";
import { Separator } from "@/components/ui/separator";

export default function OrdersPage() {
  const { user } = useAuth();
  const { data: orders = [], isLoading } = useOrders();

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'delivered': return 'default';
      case 'shipped': return 'secondary';
      case 'processing': return 'secondary';
      case 'cancelled': return 'destructive';
      default: return 'outline';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending': return 'Pendiente';
      case 'processing': return 'Procesando';
      case 'shipped': return 'Enviado';
      case 'delivered': return 'Entregado';
      case 'cancelled': return 'Cancelado';
      default: return status;
    }
  };

  const getPaymentStatusText = (status: string) => {
    switch (status) {
      case 'paid': return 'Pagado';
      case 'pending': return 'Pendiente';
      case 'failed': return 'Fallido';
      case 'refunded': return 'Reembolsado';
      default: return status;
    }
  };

  const getPaymentStatusVariant = (status: string) => {
    switch (status) {
      case 'paid': return 'default';
      case 'failed': return 'destructive';
      case 'refunded': return 'secondary';
      default: return 'outline';
    }
  };

  const getStringField = (value: unknown): string => (typeof value === 'string' ? value : '');

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <Button asChild variant="ghost" size="sm" data-testid="button-back-dashboard">
              <Link href="/dashboard">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Volver al Dashboard
              </Link>
            </Button>
          </div>
          <h1 className="text-3xl font-bold text-foreground" data-testid="text-orders-title">
            Historial de Pedidos
          </h1>
          <p className="text-muted-foreground mt-2" data-testid="text-orders-subtitle">
            Revisa todos tus pedidos y su estado actual
          </p>
        </div>

        {/* Orders Content */}
        {isLoading ? (
          <div className="space-y-6">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <div className="space-y-3">
                    <div className="h-5 bg-muted rounded animate-pulse w-48" />
                    <div className="h-4 bg-muted rounded animate-pulse w-32" />
                    <div className="h-4 bg-muted rounded animate-pulse w-64" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : orders.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <Package className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Sin pedidos aún</h3>
              <p className="text-muted-foreground mb-6">
                Cuando realices tu primera compra, aparecerá aquí
              </p>
              <Button asChild data-testid="button-explore-products">
                <Link href="/catalog">
                  Explorar iPhones
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => {
              const shippingAddress =
                order.shippingAddress && typeof order.shippingAddress === 'object'
                  ? (order.shippingAddress as Record<string, unknown>)
                  : null;

              return (
              <Card key={order.id} data-testid={`order-card-${order.id}`}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2 text-lg">
                        <Package className="w-5 h-5" />
                        Pedido #{order.id.slice(-8).toUpperCase()}
                      </CardTitle>
                      <CardDescription className="flex items-center gap-4 mt-2">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          {new Date(order.createdAt!).toLocaleDateString('es-ES', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                          })}
                        </span>
                        <span className="flex items-center gap-1">
                          <CreditCard className="w-4 h-4" />
                          Total: €{order.total}
                        </span>
                      </CardDescription>
                    </div>
                    <div className="flex flex-col gap-2 items-end">
                      <Badge variant={getStatusBadgeVariant(order.status!)}>
                        <Truck className="w-3 h-3 mr-1" />
                        {getStatusText(order.status!)}
                      </Badge>
                      <Badge variant={getPaymentStatusVariant(order.paymentStatus!)}>
                        <CreditCard className="w-3 h-3 mr-1" />
                        {getPaymentStatusText(order.paymentStatus!)}
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <Separator />
                <CardContent className="pt-6">
                  <div className="space-y-4">
                    {/* Order Items Summary */}
                    <div>
                      <h4 className="font-medium mb-2">Productos</h4>
                      <div className="text-sm text-muted-foreground">
                        {Array.isArray(order.items) && order.items.length > 0 ? (
                          <div className="space-y-1">
                            {(order.items as any[]).slice(0, 2).map((item: { productName?: string; productPrice?: string; quantity?: number; total?: string }, index: number) => (
                              <div key={index} className="flex justify-between">
                                <span>{item.productName || 'Producto'} (x{item.quantity || 1})</span>
                                <span>€{item.total || '0.00'}</span>
                              </div>
                            ))}
                            {(order.items as any[]).length > 2 ? (
                              <div className="text-muted-foreground">
                                +{(order.items as any[]).length - 2} productos más
                              </div>
                            ) : null}
                          </div>
                        ) : (
                          <span>Sin información de productos</span>
                        )}
                      </div>
                    </div>

                    {/* Shipping Address */}
                    {shippingAddress ? (
                      <div>
                        <h4 className="font-medium mb-2">Dirección de Envío</h4>
                        <div className="text-sm text-muted-foreground">
                          <div>
                            <div>
                              {getStringField(shippingAddress['firstName'])} {getStringField(shippingAddress['lastName'])}
                            </div>
                            <div>{getStringField(shippingAddress['address'])}</div>
                            <div>
                              {getStringField(shippingAddress['city'])}, {getStringField(shippingAddress['postalCode'])}
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : null}

                    {/* Actions */}
                    <div className="flex justify-end pt-4">
                      <Button asChild variant="outline" size="sm" data-testid={`button-view-order-${order.id}`}>
                        <Link href={`/orders/${order.id}`}>
                          <Eye className="w-4 h-4 mr-2" />
                          Ver Detalles
                        </Link>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}