import { useOrder } from "@/hooks/use-orders";
import { useAuth } from "@/hooks/use-auth";
import { type Order } from "@shared/schema";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link, useParams } from "wouter";
import { ArrowLeft, Package, Calendar, CreditCard, Truck, MapPin, User, Phone, Mail, Smartphone } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { data: order, isLoading, error } = useOrder(id!);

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

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="space-y-6">
            <div className="h-8 bg-muted rounded animate-pulse w-48" />
            <Card>
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="h-6 bg-muted rounded animate-pulse w-64" />
                  <div className="h-4 bg-muted rounded animate-pulse w-48" />
                  <div className="h-4 bg-muted rounded animate-pulse w-32" />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <Button asChild variant="ghost" size="sm" data-testid="button-back-orders">
              <Link href="/orders">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Volver a Pedidos
              </Link>
            </Button>
          </div>
          <Alert>
            <AlertDescription>
              No se pudo encontrar el pedido solicitado o no tienes permiso para verlo.
            </AlertDescription>
          </Alert>
        </div>
      </div>
    );
  }

  const shippingAddress =
    order.shippingAddress && typeof order.shippingAddress === 'object'
      ? (order.shippingAddress as Record<string, unknown>)
      : null;

  const getStringField = (value: unknown): string => (typeof value === 'string' ? value : '');

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <Button asChild variant="ghost" size="sm" data-testid="button-back-orders">
              <Link href="/orders">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Volver a Pedidos
              </Link>
            </Button>
          </div>
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground flex items-center gap-2" data-testid="text-order-title">
                <Package className="w-8 h-8" />
                Pedido #{order.id.slice(-8).toUpperCase()}
              </h1>
              <p className="text-muted-foreground mt-2 flex items-center gap-2" data-testid="text-order-date">
                <Calendar className="w-4 h-4" />
                Realizado el {new Date(order.createdAt!).toLocaleDateString('es-ES', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </p>
            </div>
            <div className="flex flex-col gap-2 items-end">
              <Badge variant={getStatusBadgeVariant(order.status!)} className="text-sm">
                <Truck className="w-4 h-4 mr-2" />
                {getStatusText(order.status!)}
              </Badge>
              <Badge variant={getPaymentStatusVariant(order.paymentStatus!)} className="text-sm">
                <CreditCard className="w-4 h-4 mr-2" />
                {getPaymentStatusText(order.paymentStatus!)}
              </Badge>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Order Items */}
          <Card data-testid="card-order-items">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Smartphone className="w-5 h-5" />
                Productos Pedidos
              </CardTitle>
            </CardHeader>
            <CardContent>
              {Array.isArray(order.items) && order.items.length > 0 ? (
                <div className="space-y-4">
                  {(order.items as any[]).map((item: { productName?: string; productPrice?: string; quantity?: number; total?: string }, index: number) => (
                    <div key={index} className="flex justify-between items-start p-4 border border-border rounded-lg" data-testid={`order-item-${index}`}>
                      <div className="flex-1">
                        <h4 className="font-medium">{item.productName || 'Producto'}</h4>
                        <p className="text-sm text-muted-foreground">
                          Precio unitario: €{item.productPrice || '0.00'}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          Cantidad: {item.quantity || 1}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">€{item.total || '0.00'}</p>
                      </div>
                    </div>
                  ))}
                  <Separator />
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>Subtotal:</span>
                      <span>€{order.subtotal}</span>
                    </div>
                    {order.tax && parseFloat(order.tax) > 0 && (
                      <div className="flex justify-between text-sm text-muted-foreground">
                        <span>Impuestos:</span>
                        <span>€{order.tax}</span>
                      </div>
                    )}
                    <Separator />
                    <div className="flex justify-between font-semibold text-lg">
                      <span>Total:</span>
                      <span>€{order.total}</span>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground">Sin información de productos</p>
              )}
            </CardContent>
          </Card>

          {/* Order Information */}
          <div className="space-y-6">
            {/* Customer Information */}
            <Card data-testid="card-customer-info">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="w-5 h-5" />
                  Información del Cliente
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {order.customerName ? (
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-muted-foreground" />
                    <span>{order.customerName}</span>
                  </div>
                ) : null}
                {order.customerEmail ? (
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-muted-foreground" />
                    <span>{order.customerEmail}</span>
                  </div>
                ) : null}
                {order.customerPhone ? (
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-muted-foreground" />
                    <span>{order.customerPhone}</span>
                  </div>
                ) : null}
              </CardContent>
            </Card>

            {/* Shipping Address */}
            {shippingAddress ? (
              <Card data-testid="card-shipping-address">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MapPin className="w-5 h-5" />
                    Dirección de Envío
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="font-medium">
                      {getStringField(shippingAddress['firstName'])} {getStringField(shippingAddress['lastName'])}
                    </div>
                    <div className="text-muted-foreground">
                      <div>{getStringField(shippingAddress['address'])}</div>
                      <div>
                        {getStringField(shippingAddress['city'])}, {getStringField(shippingAddress['postalCode'])}
                      </div>
                      <div>{getStringField(shippingAddress['country'])}</div>
                    </div>
                    {getStringField(shippingAddress['phone']) ? (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Phone className="w-4 h-4" />
                        <span>{getStringField(shippingAddress['phone'])}</span>
                      </div>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            ) : null}

            {/* Payment Information */}
            <Card data-testid="card-payment-info">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="w-5 h-5" />
                  Información de Pago
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between">
                  <span>Estado del Pago:</span>
                  <Badge variant={getPaymentStatusVariant(order.paymentStatus!)}>
                    {getPaymentStatusText(order.paymentStatus!)}
                  </Badge>
                </div>
                {order.stripePaymentIntentId && (
                  <div>
                    <span className="text-sm text-muted-foreground">
                      ID de Transacción: {order.stripePaymentIntentId}
                    </span>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}