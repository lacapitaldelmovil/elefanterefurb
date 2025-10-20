import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { MapPin, Truck, CreditCard, ShoppingBag, Edit } from "lucide-react";
import { usePrice } from "@/hooks/use-price";

interface OrderReviewProps {
  // Cart items
  items: Array<{
    id: string;
    product: {
      name: string;
      color?: string;
      storage?: string;
      images?: string[];
    };
    quantity: number;
    unitPrice: number;
  }>;
  
  // Shipping info
  shippingAddress: {
    fullName: string;
    street: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  
  shippingMethod: {
    name: string;
    carrier: string;
    estimatedDays: string;
    price: number;
  } | null;
  
  // Payment info
  paymentMethod: {
    name: string;
    provider: string;
    processingFee: number;
  } | null;
  
  // Prices
  subtotal: number;
  tax: number;
  taxRate: number;
  region: 'spain' | 'mexico';
  
  // Actions
  onEdit: (section: 'cart' | 'shipping' | 'payment') => void;
  onConfirm: () => void;
  loading?: boolean;
}

export function OrderReview({
  items,
  shippingAddress,
  shippingMethod,
  paymentMethod,
  subtotal,
  tax,
  taxRate,
  region,
  onEdit,
  onConfirm,
  loading = false,
}: OrderReviewProps) {
  const { format: formatPrice } = usePrice();
  
  // Calculate totals
  const paymentFee = paymentMethod 
    ? subtotal * paymentMethod.processingFee 
    : 0;
  
  const shippingCost = shippingMethod?.price || 0;
  
  const totalBeforeTax = subtotal + paymentFee;
  const finalTotal = totalBeforeTax + tax + shippingCost;

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-300">
      {/* Productos */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <CardTitle className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5" />
            Productos ({items.length})
          </CardTitle>
          <Button 
            variant="ghost" 
            size="sm"
            onClick={() => onEdit('cart')}
          >
            <Edit className="w-4 h-4 mr-2" />
            Editar
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {items.map((item) => {
            const image = item.product.images?.[0] || '/placeholder.png';
            
            return (
              <div key={item.id} className="flex gap-4">
                <img 
                  src={image} 
                  alt={item.product.name}
                  className="w-16 h-16 object-cover rounded-lg"
                />
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{item.product.name}</p>
                  {(item.product.color || item.product.storage) && (
                    <div className="flex gap-2 mt-1">
                      {item.product.color && (
                        <Badge variant="secondary" className="text-xs">
                          {item.product.color}
                        </Badge>
                      )}
                      {item.product.storage && (
                        <Badge variant="secondary" className="text-xs">
                          {item.product.storage}
                        </Badge>
                      )}
                    </div>
                  )}
                  <p className="text-sm text-muted-foreground mt-1">
                    Cantidad: {item.quantity}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">
                    {formatPrice(item.unitPrice * item.quantity)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatPrice(item.unitPrice)} c/u
                  </p>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Dirección de envío */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <CardTitle className="flex items-center gap-2">
            <MapPin className="w-5 h-5" />
            Dirección de envío
          </CardTitle>
          <Button 
            variant="ghost" 
            size="sm"
            onClick={() => onEdit('shipping')}
          >
            <Edit className="w-4 h-4 mr-2" />
            Editar
          </Button>
        </CardHeader>
        <CardContent>
          <div className="space-y-1 text-sm">
            <p className="font-semibold">{shippingAddress.fullName}</p>
            <p>{shippingAddress.street}</p>
            <p>{shippingAddress.city}, {shippingAddress.state} {shippingAddress.postalCode}</p>
            <p>{shippingAddress.country}</p>
          </div>
        </CardContent>
      </Card>

      {/* Método de envío */}
      {shippingMethod && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <CardTitle className="flex items-center gap-2">
              <Truck className="w-5 h-5" />
              Método de envío
            </CardTitle>
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => onEdit('shipping')}
            >
              <Edit className="w-4 h-4 mr-2" />
              Cambiar
            </Button>
          </CardHeader>
          <CardContent>
            <div className="flex items-start justify-between">
              <div>
                <p className="font-medium">{shippingMethod.name}</p>
                <p className="text-sm text-muted-foreground">
                  {shippingMethod.carrier} • {shippingMethod.estimatedDays}
                </p>
              </div>
              <p className="font-semibold">
                {shippingMethod.price === 0 
                  ? 'GRATIS' 
                  : formatPrice(shippingMethod.price)
                }
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Método de pago */}
      {paymentMethod && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="w-5 h-5" />
              Método de pago
            </CardTitle>
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => onEdit('payment')}
            >
              <Edit className="w-4 h-4 mr-2" />
              Cambiar
            </Button>
          </CardHeader>
          <CardContent>
            <div className="flex items-start justify-between">
              <div>
                <p className="font-medium">{paymentMethod.name}</p>
                {paymentMethod.processingFee > 0 && (
                  <p className="text-sm text-muted-foreground">
                    Comisión: {(paymentMethod.processingFee * 100).toFixed(2)}%
                  </p>
                )}
              </div>
              {paymentFee > 0 && (
                <p className="text-sm">
                  +{formatPrice(paymentFee)}
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Resumen de precios */}
      <Card>
        <CardHeader>
          <CardTitle>Resumen del pedido</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex justify-between text-sm">
            <span>Subtotal</span>
            <span>{formatPrice(subtotal)}</span>
          </div>

          {paymentFee > 0 && (
            <div className="flex justify-between text-sm">
              <span>Comisión de pago</span>
              <span>{formatPrice(paymentFee)}</span>
            </div>
          )}

          <div className="flex justify-between text-sm">
            <span>IVA ({(taxRate * 100).toFixed(0)}%)</span>
            <span>{formatPrice(tax)}</span>
          </div>

          {shippingCost > 0 && (
            <div className="flex justify-between text-sm">
              <span>Envío</span>
              <span>{formatPrice(shippingCost)}</span>
            </div>
          )}

          <Separator />

          <div className="flex justify-between font-bold text-lg">
            <span>Total</span>
            <span className="text-primary">{formatPrice(finalTotal)}</span>
          </div>
        </CardContent>
      </Card>

      {/* Botón de confirmar */}
      <Button 
        onClick={onConfirm}
        disabled={loading}
        size="lg"
        className="w-full"
      >
        {loading ? "Procesando..." : "Confirmar y proceder al pago"}
      </Button>

      {/* Política de devoluciones */}
      <p className="text-xs text-center text-muted-foreground">
        Al confirmar tu pedido, aceptas nuestros{" "}
        <a href="/terms" className="underline hover:text-foreground">
          términos y condiciones
        </a>{" "}
        y{" "}
        <a href="/privacy" className="underline hover:text-foreground">
          política de privacidad
        </a>
      </p>
    </div>
  );
}
