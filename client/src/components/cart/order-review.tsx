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
      <Card className="border-2 hover:shadow-lg transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4 bg-muted/30">
          <CardTitle className="flex items-center gap-2">
            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
              <ShoppingBag className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-lg font-semibold">Productos</p>
              <p className="text-sm text-muted-foreground font-normal">{items.length} {items.length === 1 ? 'artículo' : 'artículos'}</p>
            </div>
          </CardTitle>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => onEdit('cart')}
            className="hover:bg-primary hover:text-primary-foreground"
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
      <Card className="border-2 hover:shadow-lg transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4 bg-muted/30">
          <CardTitle className="flex items-center gap-2">
            <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
              <MapPin className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <span>Dirección de envío</span>
          </CardTitle>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => onEdit('shipping')}
            className="hover:bg-primary hover:text-primary-foreground"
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
        <Card className="border-2 hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4 bg-muted/30">
            <CardTitle className="flex items-center gap-2">
              <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                <Truck className="w-5 h-5 text-green-600 dark:text-green-400" />
              </div>
              <span>Método de envío</span>
            </CardTitle>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => onEdit('shipping')}
              className="hover:bg-primary hover:text-primary-foreground"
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
        <Card className="border-2 hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4 bg-muted/30">
            <CardTitle className="flex items-center gap-2">
              <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center">
                <CreditCard className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              </div>
              <span>Método de pago</span>
            </CardTitle>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => onEdit('payment')}
              className="hover:bg-primary hover:text-primary-foreground"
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
      <Card className="border-2 border-primary/20 shadow-lg">
        <CardHeader className="bg-gradient-to-r from-primary/10 to-primary/5">
          <CardTitle className="flex items-center gap-2">
            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
              <span className="text-2xl">💰</span>
            </div>
            <span>Resumen del pedido</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 pt-6">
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

          <Separator className="my-4" />

          <div className="flex justify-between font-bold text-xl bg-primary/5 p-4 rounded-lg">
            <span>Total a pagar</span>
            <span className="text-primary">{formatPrice(finalTotal)}</span>
          </div>
        </CardContent>
      </Card>

      {/* Botón de confirmar */}
      <Button 
        onClick={onConfirm}
        disabled={loading}
        size="lg"
        className="w-full h-14 text-lg font-semibold shadow-lg hover:shadow-xl transition-all"
      >
        {loading ? (
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            <span>Procesando...</span>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span>Confirmar y proceder al pago</span>
            <span className="text-xl">→</span>
          </div>
        )}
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
