import { useState } from "react";
import { Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, Minus, Plus, Trash2, CreditCard, Truck, Shield, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { useCartStore } from "@/lib/cart-store";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const shippingSchema = z.object({
  email: z.string().email("Introduce un email válido"),
  firstName: z.string().min(2, "El nombre debe tener al menos 2 caracteres"),
  lastName: z.string().min(2, "El apellido debe tener al menos 2 caracteres"),
  phone: z.string().min(9, "Introduce un teléfono válido"),
  address: z.string().min(5, "La dirección debe tener al menos 5 caracteres"),
  city: z.string().min(2, "Introduce una ciudad válida"),
  postalCode: z.string().min(5, "Introduce un código postal válido"),
  country: z.string().min(2, "Selecciona un país"),
});

type ShippingFormData = z.infer<typeof shippingSchema>;

export default function Cart() {
  const { items, updateQuantity, removeItem, clearCart, getTotal, getItemCount } = useCartStore();
  const [step, setStep] = useState<'cart' | 'shipping' | 'payment' | 'success'>('cart');
  const [paymentMethod, setPaymentMethod] = useState('');
  const { toast } = useToast();

  const form = useForm<ShippingFormData>({
    resolver: zodResolver(shippingSchema),
    defaultValues: {
      email: "",
      firstName: "",
      lastName: "",
      phone: "",
      address: "",
      city: "",
      postalCode: "",
      country: "",
    },
  });

  const total = getTotal();
  const subtotal = total;
  const tax = total * 0.21; // 21% IVA
  const finalTotal = subtotal + tax;

  const createOrderMutation = useMutation({
    mutationFn: async (orderData: any) => {
      // Create order first
      const orderResponse = await apiRequest("POST", "/api/orders", orderData);
      const order = await orderResponse.json();
      
      // Then process payment
      const paymentResponse = await apiRequest("POST", `/api/orders/${order.id}/pay`, { paymentMethod });
      const paidOrder = await paymentResponse.json();
      
      return paidOrder;
    },
    onSuccess: (order) => {
      // Only succeed after payment is complete
      setStep('success');
      clearCart();
      toast({
        title: "¡Pedido realizado!",
        description: "Tu pedido ha sido procesado correctamente",
      });
      // Invalidate orders cache to refresh user's order history
      queryClient.invalidateQueries({ queryKey: ['/api/orders'] });
    },
    onError: (error: any) => {
      console.error("Order or payment error:", error);
      
      // Handle authentication errors
      if (error?.status === 401 || error?.message?.includes('Authentication required')) {
        toast({
          title: "Sesión expirada",
          description: "Por favor, inicia sesión para completar tu pedido",
          variant: "destructive",
        });
        // Redirect to login with return path
        window.location.href = '/auth?redirect=/cart';
        return;
      }
      
      // Handle payment-specific errors
      if (error?.message?.includes('payment') || error?.message?.includes('Payment')) {
        toast({
          title: "Error en el pago",
          description: "Hubo un problema al procesar el pago. Tu pedido no ha sido completado.",
          variant: "destructive",
        });
        return;
      }
      
      // Handle other errors
      const errorMessage = error?.message || "Hubo un problema al procesar tu pedido";
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    },
  });

  const onShippingSubmit = (data: ShippingFormData) => {
    // Validate payment method is selected
    if (!paymentMethod) {
      toast({
        title: "Método de pago requerido",
        description: "Por favor, selecciona un método de pago antes de continuar",
        variant: "destructive",
      });
      return;
    }

    const orderData = {
      customerEmail: data.email,
      customerName: `${data.firstName} ${data.lastName}`,
      customerPhone: data.phone,
      shippingAddress: {
        address: data.address,
        city: data.city,
        postalCode: data.postalCode,
        country: data.country,
      },
      items: items.map((item: any) => ({
        productId: item.product.id,
        name: item.product.name,
        price: item.product.price,
        quantity: item.quantity,
        image: item.product.images[0],
      })),
      subtotal: subtotal.toFixed(2),
      tax: tax.toFixed(2),
      total: finalTotal.toFixed(2),
    };

    createOrderMutation.mutate(orderData);
  };

  if (items.length === 0 && step === 'cart') {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Link href="/catalog">
            <Button variant="ghost" className="mb-8" data-testid="button-back">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Continuar comprando
            </Button>
          </Link>

          <div className="text-center py-16">
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-6">
              <CreditCard className="w-8 h-8 text-muted-foreground" />
            </div>
            <h1 className="text-2xl font-bold text-foreground mb-2" data-testid="text-empty-cart-title">
              Tu carrito está vacío
            </h1>
            <p className="text-muted-foreground mb-8" data-testid="text-empty-cart-description">
              Agrega algunos productos para comenzar tu compra
            </p>
            <Link href="/catalog">
              <Button data-testid="button-shop-now">
                Explorar productos
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'success') {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center py-16">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <Check className="w-8 h-8 text-green-600" />
            </div>
            <h1 className="text-3xl font-bold text-foreground mb-4" data-testid="text-success-title">
              ¡Pedido confirmado!
            </h1>
            <p className="text-lg text-muted-foreground mb-2" data-testid="text-success-description">
              Gracias por tu compra. Recibirás un email de confirmación pronto.
            </p>
            <p className="text-muted-foreground mb-8">
              Tu iPhone reacondicionado será enviado en las próximas 24-48 horas.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/catalog">
                <Button variant="outline" data-testid="button-continue-shopping">
                  Continuar comprando
                </Button>
              </Link>
              <Link href="/">
                <Button data-testid="button-home">
                  Volver al inicio
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Link href="/catalog">
          <Button variant="ghost" className="mb-8" data-testid="button-back">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Continuar comprando
          </Button>
        </Link>

        {/* Progress indicator */}
        <div className="mb-8">
          <div className="flex items-center justify-center space-x-4">
            <div className={`flex items-center ${step !== 'cart' ? 'text-primary' : 'text-primary'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${step !== 'cart' ? 'bg-primary border-primary text-primary-foreground' : 'bg-primary border-primary text-primary-foreground'}`}>
                1
              </div>
              <span className="ml-2 font-medium">Carrito</span>
            </div>
            <div className={`w-12 h-0.5 ${step === 'shipping' || step === 'payment' ? 'bg-primary' : 'bg-muted-foreground/30'}`}></div>
            <div className={`flex items-center ${step === 'shipping' || step === 'payment' ? 'text-primary' : 'text-muted-foreground'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${step === 'shipping' || step === 'payment' ? 'bg-primary border-primary text-primary-foreground' : 'border-muted-foreground'}`}>
                2
              </div>
              <span className="ml-2 font-medium">Envío</span>
            </div>
            <div className={`w-12 h-0.5 ${step === 'payment' ? 'bg-primary' : 'bg-muted-foreground/30'}`}></div>
            <div className={`flex items-center ${step === 'payment' ? 'text-primary' : 'text-muted-foreground'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${step === 'payment' ? 'bg-primary border-primary text-primary-foreground' : 'border-muted-foreground'}`}>
                3
              </div>
              <span className="ml-2 font-medium">Pago</span>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main content */}
          <div className="lg:col-span-2">
            {step === 'cart' && (
              <Card>
                <CardHeader>
                  <CardTitle data-testid="text-cart-title">
                    Tu carrito ({getItemCount()} {getItemCount() === 1 ? 'producto' : 'productos'})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {items.map((item: any) => (
                    <div
                      key={item.product.id}
                      className="flex items-start space-x-4 p-4 border border-border rounded-lg"
                      data-testid={`cart-item-${item.product.id}`}
                    >
                      <img
                        src={item.product.images[0]}
                        alt={item.product.name}
                        className="w-20 h-20 object-cover rounded-lg"
                        data-testid={`img-cart-${item.product.id}`}
                      />
                      
                      <div className="flex-1">
                        <div className="flex items-start justify-between">
                          <div>
                            <h3 className="font-semibold text-foreground" data-testid={`text-cart-name-${item.product.id}`}>
                              {item.product.name}
                            </h3>
                            <p className="text-sm text-muted-foreground" data-testid={`text-cart-specs-${item.product.id}`}>
                              {item.product.storage} • {item.product.color}
                            </p>
                            <Badge className={`condition-${item.product.condition.toLowerCase()} mt-1`}>
                              Grado {item.product.condition}
                            </Badge>
                          </div>
                          <div className="text-right">
                            <p className="text-lg font-semibold text-foreground" data-testid={`text-cart-price-${item.product.id}`}>
                              €{item.product.price}
                            </p>
                            <p className="text-sm text-muted-foreground">por unidad</p>
                          </div>
                        </div>
                        
                        <div className="flex items-center justify-between mt-4">
                          <div className="flex items-center space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                              disabled={item.quantity <= 1}
                              data-testid={`button-decrease-${item.product.id}`}
                            >
                              <Minus className="w-4 h-4" />
                            </Button>
                            <span className="w-12 text-center font-medium" data-testid={`text-quantity-${item.product.id}`}>
                              {item.quantity}
                            </span>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                              data-testid={`button-increase-${item.product.id}`}
                            >
                              <Plus className="w-4 h-4" />
                            </Button>
                          </div>
                          
                          <div className="flex items-center space-x-2">
                            <p className="font-semibold text-foreground" data-testid={`text-item-total-${item.product.id}`}>
                              €{(parseFloat(item.product.price) * item.quantity).toFixed(2)}
                            </p>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => removeItem(item.product.id)}
                              data-testid={`button-remove-${item.product.id}`}
                            >
                              <Trash2 className="w-4 h-4 text-muted-foreground hover:text-destructive" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  <div className="pt-6">
                    <Button
                      className="w-full"
                      onClick={() => setStep('shipping')}
                      data-testid="button-proceed-checkout"
                    >
                      Continuar al checkout
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {step === 'shipping' && (
              <Card>
                <CardHeader>
                  <CardTitle>Información de envío</CardTitle>
                </CardHeader>
                <CardContent>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(() => setStep('payment'))} className="space-y-6">
                      <div className="grid md:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="firstName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Nombre *</FormLabel>
                              <FormControl>
                                <Input {...field} data-testid="input-first-name" />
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
                              <FormLabel>Apellidos *</FormLabel>
                              <FormControl>
                                <Input {...field} data-testid="input-last-name" />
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
                            <FormLabel>Email *</FormLabel>
                            <FormControl>
                              <Input type="email" {...field} data-testid="input-email" />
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
                            <FormLabel>Teléfono *</FormLabel>
                            <FormControl>
                              <Input type="tel" {...field} data-testid="input-phone" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="address"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Dirección *</FormLabel>
                            <FormControl>
                              <Input {...field} data-testid="input-address" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="grid md:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="city"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Ciudad *</FormLabel>
                              <FormControl>
                                <Input {...field} data-testid="input-city" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={form.control}
                          name="postalCode"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Código postal *</FormLabel>
                              <FormControl>
                                <Input {...field} data-testid="input-postal-code" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <FormField
                        control={form.control}
                        name="country"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>País *</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger data-testid="select-country">
                                  <SelectValue placeholder="Selecciona un país" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="ES">España</SelectItem>
                                <SelectItem value="PT">Portugal</SelectItem>
                                <SelectItem value="FR">Francia</SelectItem>
                                <SelectItem value="DE">Alemania</SelectItem>
                                <SelectItem value="IT">Italia</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="flex flex-col sm:flex-row gap-4">
                        <Button 
                          type="button" 
                          variant="outline" 
                          onClick={() => setStep('cart')}
                          className="sm:w-auto"
                          data-testid="button-back-to-cart"
                        >
                          Volver al carrito
                        </Button>
                        <Button 
                          type="submit" 
                          className="sm:flex-1"
                          data-testid="button-continue-payment"
                        >
                          Continuar al pago
                        </Button>
                      </div>
                    </form>
                  </Form>
                </CardContent>
              </Card>
            )}

            {step === 'payment' && (
              <Card>
                <CardHeader>
                  <CardTitle>Método de pago</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-4">
                    <div 
                      className={`border rounded-lg p-4 cursor-pointer transition-colors ${paymentMethod === 'card' ? 'border-primary bg-primary/5' : 'border-border'}`}
                      onClick={() => setPaymentMethod('card')}
                      data-testid="payment-option-card"
                    >
                      <div className="flex items-center space-x-3">
                        <CreditCard className="w-5 h-5" />
                        <div>
                          <h3 className="font-medium">Tarjeta de crédito/débito</h3>
                          <p className="text-sm text-muted-foreground">Visa, Mastercard, American Express</p>
                        </div>
                      </div>
                    </div>

                    <div 
                      className={`border rounded-lg p-4 cursor-pointer transition-colors ${paymentMethod === 'paypal' ? 'border-primary bg-primary/5' : 'border-border'}`}
                      onClick={() => setPaymentMethod('paypal')}
                      data-testid="payment-option-paypal"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="w-5 h-5 bg-blue-600 rounded flex items-center justify-center">
                          <span className="text-white text-xs font-bold">P</span>
                        </div>
                        <div>
                          <h3 className="font-medium">PayPal</h3>
                          <p className="text-sm text-muted-foreground">Paga de forma segura con tu cuenta PayPal</p>
                        </div>
                      </div>
                    </div>

                    <div 
                      className={`border rounded-lg p-4 cursor-pointer transition-colors ${paymentMethod === 'transfer' ? 'border-primary bg-primary/5' : 'border-border'}`}
                      onClick={() => setPaymentMethod('transfer')}
                      data-testid="payment-option-transfer"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="w-5 h-5 bg-green-600 rounded flex items-center justify-center">
                          <span className="text-white text-xs font-bold">€</span>
                        </div>
                        <div>
                          <h3 className="font-medium">Transferencia bancaria</h3>
                          <p className="text-sm text-muted-foreground">Pago por transferencia SEPA</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-4">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => setStep('shipping')}
                      className="sm:w-auto"
                      data-testid="button-back-to-shipping"
                    >
                      Volver al envío
                    </Button>
                    <Button 
                      onClick={form.handleSubmit(onShippingSubmit)}
                      disabled={!paymentMethod || createOrderMutation.isPending}
                      className="sm:flex-1"
                      data-testid="button-complete-order"
                    >
                      {createOrderMutation.isPending ? 'Procesando...' : 'Completar pedido'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Order summary */}
          <div className="lg:col-span-1">
            <Card className="sticky top-8">
              <CardHeader>
                <CardTitle>Resumen del pedido</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  {items.map((item) => (
                    <div key={item.product.id} className="flex items-center space-x-3" data-testid={`summary-item-${item.product.id}`}>
                      <img
                        src={item.product.images[0]}
                        alt={item.product.name}
                        className="w-12 h-12 object-cover rounded-lg"
                      />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-foreground truncate">
                          {item.product.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Cantidad: {item.quantity}
                        </p>
                      </div>
                      <span className="text-sm font-medium" data-testid={`summary-price-${item.product.id}`}>
                        €{(parseFloat(item.product.price) * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>

                <Separator />

                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span data-testid="text-subtotal">€{subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">IVA (21%)</span>
                    <span data-testid="text-tax">€{tax.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center" data-testid="text-shipping">
                    <div className="flex items-center space-x-2">
                      <Truck className="w-4 h-4 text-green-600" />
                      <span className="text-muted-foreground">Envío</span>
                    </div>
                    <span className="text-green-600 font-medium">Gratis</span>
                  </div>
                  <div className="bg-green-50 dark:bg-green-950/30 p-3 rounded-lg">
                    <div className="flex items-center space-x-2 text-sm">
                      <Truck className="w-4 h-4 text-green-600" />
                      <span className="text-green-700 dark:text-green-300 font-medium">
                        Envío siempre gratuito
                      </span>
                    </div>
                    <p className="text-xs text-green-600 dark:text-green-400 mt-1 ml-6" data-testid="text-delivery-estimate">
                      Entrega estimada: 24-48 horas laborables
                    </p>
                  </div>
                </div>

                <Separator />

                <div className="bg-primary/5 p-4 rounded-lg">
                  <div className="flex justify-between items-center">
                    <span className="text-lg font-semibold text-foreground">Total</span>
                    <span className="text-2xl font-bold text-primary" data-testid="text-final-total">
                      €{finalTotal.toFixed(2)}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    IVA incluido • Precio final
                  </p>
                </div>

                {/* Trust indicators */}
                <div className="space-y-3 pt-2">
                  <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                    Garantías incluidas
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center space-x-3 text-sm">
                      <div className="w-8 h-8 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                        <Shield className="w-4 h-4 text-green-600" />
                      </div>
                      <div>
                        <p className="font-medium text-foreground">Compra 100% segura</p>
                        <p className="text-xs text-muted-foreground">Pago protegido y cifrado</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3 text-sm">
                      <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                        <CreditCard className="w-4 h-4 text-blue-600" />
                      </div>
                      <div>
                        <p className="font-medium text-foreground">Pago fácil y seguro</p>
                        <p className="text-xs text-muted-foreground">Múltiples métodos de pago</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3 text-sm">
                      <div className="w-8 h-8 bg-amber-100 dark:bg-amber-900/30 rounded-full flex items-center justify-center">
                        <Check className="w-4 h-4 text-amber-600" />
                      </div>
                      <div>
                        <p className="font-medium text-foreground">Garantía extendida</p>
                        <p className="text-xs text-muted-foreground">12 meses de cobertura completa</p>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
