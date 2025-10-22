import { useState, useMemo, useCallback } from "react";
import { Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, Minus, Plus, Trash2, CreditCard, Truck, Shield, Check, AlertCircle } from "lucide-react";
import { Elements } from '@stripe/react-stripe-js';
import { stripePromise, publishableKey } from "@/lib/stripe";
import { StripePaymentForm } from "@/components/payment/stripe-payment-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { useCartStore } from "@/lib/cart-store";
import type { Product } from "@shared/schema";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient, ApiError } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useScrollToTop } from "@/hooks/use-scroll-to-top";
import { useSEO, SEOTemplates } from "@/hooks/use-seo";
import { useAuth } from "@/hooks/use-auth";
import { usePrice } from "@/hooks/use-price";
import { useRegion } from "@/hooks/use-region";
import { Checkbox } from "@/components/ui/checkbox";
import { ShippingMethodSelector } from "@/components/cart/shipping-method-selector";
import { PaymentMethodSelector } from "@/components/cart/payment-method-selector";
import { OrderReview } from "@/components/cart/order-review";
import { PaymentStep } from "@/components/cart/payment-step";
import { TradeInSelector } from "@/components/cart/trade-in-selector";
import FinancingOption from "@/components/payment/financing-option";

const shippingSchema = z.object({
  email: z.string().email("Introduce un email válido"),
  firstName: z.string().min(2, "El nombre debe tener al menos 2 caracteres"),
  lastName: z.string().min(2, "El apellido debe tener al menos 2 caracteres"),
  phone: z.string().min(9, "Introduce un teléfono válido"),
  address: z.string().min(5, "La dirección debe tener al menos 5 caracteres"),
  city: z.string().min(2, "Introduce una ciudad válida"),
  postalCode: z.string().min(5, "Introduce un código postal válido"),
  country: z.string().min(2, "Selecciona un país"),
  createAccount: z.boolean().optional(),
  password: z.string().optional(),
}).refine((data) => {
  if (data.createAccount && (!data.password || data.password.length < 6)) {
    return false;
  }
  return true;
}, {
  message: "La contraseña debe tener al menos 6 caracteres",
  path: ["password"],
});

type ShippingFormData = z.infer<typeof shippingSchema>;

export default function Cart() {
  // SEO optimization for cart page
  useSEO(SEOTemplates.cart());

  // Scroll to top when cart loads
  useScrollToTop();

  const { items, updateQuantity, removeItem, clearCart, getTotal, getItemCount, selectedTradeInId } = useCartStore();
  const { format: formatPrice } = usePrice();
  const { region, currency } = useRegion();
  
  // Memoizar función de cálculo de precio para evitar recalcular en cada render
  const getUnitPrice = useCallback((product: Product): number => {
    // Parse prices from strings to numbers
    const priceEur = typeof product.priceEur === 'number' 
      ? product.priceEur 
      : parseFloat(String(product.priceEur || product.price || '0'));
    
    const priceMxn = product.priceMxn 
      ? (typeof product.priceMxn === 'number' 
          ? product.priceMxn 
          : parseFloat(String(product.priceMxn)))
      : null;
    
    // Use getPriceForRegion to get correct price based on region
    const price = region === 'mexico' && priceMxn !== null ? priceMxn : priceEur;
    
    return Number.isFinite(price) ? price : 0;
  }, [region]);
  
  const [step, setStep] = useState<'cart' | 'shipping' | 'financing' | 'review' | 'payment' | 'success'>('cart');
  const [clientSecret, setClientSecret] = useState<string>("");
  const [currentOrderId, setCurrentOrderId] = useState<string>("");
  const [temporaryOrderId, setTemporaryOrderId] = useState<string>("");
  const [createAccount, setCreateAccount] = useState(false);
  const [billingCountry, setBillingCountry] = useState<string>("");
  const [outOfStockItems, setOutOfStockItems] = useState<Set<string>>(new Set());
  const [selectedShippingMethodId, setSelectedShippingMethodId] = useState<string | null>(null);
  const [selectedPaymentMethodId, setSelectedPaymentMethodId] = useState<string | null>(null);
  const [shippingFormData, setShippingFormData] = useState<ShippingFormData | null>(null);
  const [financingData, setFinancingData] = useState<any>(null);
  const { toast } = useToast();
  const { user } = useAuth();

  // Fetch selected shipping method details
  const { data: selectedShippingMethod } = useQuery({
    queryKey: ["/api/shipping-methods", selectedShippingMethodId],
    queryFn: async () => {
      if (!selectedShippingMethodId) return null;
      const response = await fetch(`/api/shipping-methods/${selectedShippingMethodId}`);
      if (!response.ok) return null;
      return response.json();
    },
    enabled: !!selectedShippingMethodId,
  });

  // Fetch selected payment method details
  const { data: selectedPaymentMethod } = useQuery({
    queryKey: ["/api/payment-methods", selectedPaymentMethodId],
    queryFn: async () => {
      if (!selectedPaymentMethodId) return null;
      const response = await fetch(`/api/payment-methods/${selectedPaymentMethodId}`);
      if (!response.ok) return null;
      return response.json();
    },
    enabled: !!selectedPaymentMethodId,
  });

  // Fetch selected trade-in details
  const { data: selectedTradeIn } = useQuery({
    queryKey: ["/api/trade-ins", selectedTradeInId],
    queryFn: async () => {
      if (!selectedTradeInId) return null;
      const response = await fetch(`/api/trade-ins/${selectedTradeInId}`);
      if (!response.ok) return null;
      return response.json();
    },
    enabled: !!selectedTradeInId,
  });

  // Memoizar función de verificación de stock
  const checkProductStock = useCallback((product: Product, quantity: number): boolean => {
    const stockQty = typeof product.stockQuantity === 'number' 
      ? product.stockQuantity 
      : parseInt(String(product.stockQuantity ?? 0), 10);
    return stockQty >= quantity && product.isActive !== false;
  }, []);

  // Verificar stock al continuar al checkout
  const handleProceedToCheckout = useCallback(() => {
    const outOfStock = new Set<string>();
    
    items.forEach(item => {
      if (!checkProductStock(item.product, item.quantity)) {
        outOfStock.add(item.product.id);
      }
    });

    if (outOfStock.size > 0) {
      setOutOfStockItems(outOfStock);
      toast({
        title: "Productos sin stock",
        description: "Algunos productos en tu carrito no tienen stock suficiente. Por favor, actualiza las cantidades o elimina los productos.",
        variant: "destructive",
      });
      return;
    }

    setStep('shipping');
  }, [items, checkProductStock, toast]);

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
      createAccount: false,
      password: "",
    },
  });

  // Memoizar cálculos de precio para evitar recalcular en cada render
  const { total, subtotal, tax, finalTotal, taxRate, shippingCost, paymentFee, tradeInDiscount } = useMemo(() => {
    // Calculate total from items directly to ensure reactivity
    const calculatedTotal = items.reduce((sum, item) => {
      return sum + (getUnitPrice(item.product) * item.quantity);
    }, 0);
    
    const calculatedSubtotal = calculatedTotal;
    
    // Get trade-in discount
    const tradeInValue = selectedTradeIn?.approvedValue || selectedTradeIn?.estimatedValue || 0;
    const calculatedTradeInDiscount = Number.isFinite(tradeInValue) ? tradeInValue : 0;
    
    // Apply trade-in discount to subtotal
    const subtotalAfterTradeIn = Math.max(0, calculatedSubtotal - calculatedTradeInDiscount);
    
    // Calculate payment processing fee if payment method selected
    let calculatedPaymentFee = 0;
    if (selectedPaymentMethod) {
      const feeRate = parseFloat(selectedPaymentMethod.processingFee || '0');
      calculatedPaymentFee = subtotalAfterTradeIn * feeRate;
    }
    
    // Add payment fee to subtotal before tax
    const totalBeforeTax = subtotalAfterTradeIn + calculatedPaymentFee;
    
    const calculatedTaxRate = region === 'spain' ? 0.21 : 0.16; // 21% España, 16% México
    const calculatedTax = totalBeforeTax * calculatedTaxRate;
    
    // Calculate shipping cost if shipping method selected
    let calculatedShippingCost = 0;
    if (selectedShippingMethod) {
      const shippingPrice = region === 'spain' 
        ? parseFloat(selectedShippingMethod.priceEur || '0')
        : parseFloat(selectedShippingMethod.priceMxn || '0');
      calculatedShippingCost = Number.isFinite(shippingPrice) ? shippingPrice : 0;
    }
    
    const calculatedFinalTotal = totalBeforeTax + calculatedTax + calculatedShippingCost;
    
    return {
      total: calculatedTotal,
      subtotal: calculatedSubtotal,
      tax: calculatedTax,
      finalTotal: calculatedFinalTotal,
      taxRate: calculatedTaxRate,
      shippingCost: calculatedShippingCost,
      paymentFee: calculatedPaymentFee,
      tradeInDiscount: calculatedTradeInDiscount
    };
  }, [items, region, getUnitPrice, selectedShippingMethod, selectedPaymentMethod, selectedTradeIn]);

  const createOrderMutation = useMutation({
    mutationFn: async (orderData: any) => {
      // Create order first
      const orderResponse = await apiRequest("POST", "/api/orders", orderData);
      const order = await orderResponse.json();
      
      // Only create payment intent for Stripe payments
      let paymentIntent = null;
      if (selectedPaymentMethod?.provider === 'stripe') {
        const paymentIntentResponse = await apiRequest("POST", `/api/orders/${order.id}/create-payment-intent`, {});
        paymentIntent = await paymentIntentResponse.json();
      }
      
      return { order, paymentIntent };
    },
    onSuccess: (data) => {
      // Store the order ID
      setCurrentOrderId(data.order.id);
      
      // For Stripe, store client secret
      if (data.paymentIntent) {
        setClientSecret(data.paymentIntent.clientSecret);
      }
      
      setStep('payment');
      
      toast({
        title: "Pedido creado",
        description: "Procede con el pago para completar tu pedido",
      });
    },
    onError: (error: unknown) => {
      console.error("Order or payment error:", error);

      if (error instanceof ApiError) {
        if (error.status === 401 || error.message.includes('Authentication required')) {
          toast({
            title: "Sesión expirada",
            description: "Por favor, inicia sesión para completar tu pedido",
            variant: "destructive",
          });
          window.location.href = '/auth?redirect=/cart';
          return;
        }

        if (error.message.toLowerCase().includes('payment')) {
          toast({
            title: "Error en el pago",
            description: error.message,
            variant: "destructive",
          });
          return;
        }

        toast({
          title: "Error",
          description: error.message,
          variant: "destructive",
        });
        return;
      }

      if (typeof error === 'object' && error !== null) {
        const maybeStatus = (error as { status?: number }).status;
        const maybeMessage = (error as { message?: string }).message;

        if (maybeStatus === 401 || maybeMessage?.includes('Authentication required')) {
          toast({
            title: "Sesión expirada",
            description: "Por favor, inicia sesión para completar tu pedido",
            variant: "destructive",
          });
          window.location.href = '/auth?redirect=/cart';
          return;
        }

        if (maybeMessage?.toLowerCase().includes('payment')) {
          toast({
            title: "Error en el pago",
            description: maybeMessage,
            variant: "destructive",
          });
          return;
        }

        if (maybeMessage) {
          toast({
            title: "Error",
            description: maybeMessage,
            variant: "destructive",
          });
          return;
        }
      }

      toast({
        title: "Error",
        description: "Hubo un problema al procesar tu pedido",
        variant: "destructive",
      });
    },
  });

  // Handlers for payment - Memoizados para evitar recrear funciones
  const handlePaymentSuccess = useCallback(async (paymentIntentId?: string) => {
    try {
      // For Stripe payments, confirm with backend
      if (paymentIntentId) {
        const confirmResponse = await apiRequest("POST", `/api/orders/${currentOrderId}/pay`, {
          paymentIntentId
        });
        await confirmResponse.json();
      }
      
      setStep('success');
      clearCart();
      toast({
        title: "¡Pago completado!",
        description: "Tu pedido ha sido procesado correctamente",
      });
      
      // Invalidate orders cache to refresh user's order history
      queryClient.invalidateQueries({ queryKey: ['/api/orders'] });
    } catch (error) {
      console.error("Error confirming payment:", error);
      toast({
        title: "Error confirmando pago",
        description: "El pago se procesó pero hubo un error confirmando el pedido",
        variant: "destructive",
      });
    }
  }, [currentOrderId, clearCart, toast]);

  const handlePaymentError = useCallback((errorMessage: string) => {
    toast({
      title: "Error en el pago",
      description: errorMessage,
      variant: "destructive",
    });
  }, [toast]);

  const onShippingSubmit = useCallback((data: ShippingFormData) => {
    // Validate shipping and payment methods are selected
    if (!selectedShippingMethodId) {
      toast({
        title: "Método de envío requerido",
        description: "Por favor, selecciona un método de envío",
        variant: "destructive",
      });
      return;
    }

    if (!selectedPaymentMethodId) {
      toast({
        title: "Método de pago requerido",
        description: "Por favor, selecciona un método de pago",
        variant: "destructive",
      });
      return;
    }

    // Store shipping form data and move to financing step
    setShippingFormData(data);
    setBillingCountry(data.country);
    
    // Generate temporary order ID for financing if not already generated
    if (!temporaryOrderId) {
      const tempId = `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      setTemporaryOrderId(tempId);
    }
    
    setStep('financing');
  }, [selectedShippingMethodId, selectedPaymentMethodId, toast]);

  // New handler for confirming order from review step
  const handleConfirmOrder = useCallback(() => {
    if (!shippingFormData) return;
    
    // Si hay financiación, usar el monto del enganche en lugar del total
    const amountToCharge = financingData 
      ? financingData.downPayment 
      : finalTotal;
    
    const orderData = {
      customerEmail: shippingFormData.email,
      customerName: `${shippingFormData.firstName} ${shippingFormData.lastName}`,
      customerPhone: shippingFormData.phone,
      shippingAddress: {
        address: shippingFormData.address,
        city: shippingFormData.city,
        postalCode: shippingFormData.postalCode,
        country: shippingFormData.country,
      },
      shippingMethodId: selectedShippingMethodId,
      paymentMethodId: selectedPaymentMethodId,
      items: items.map((item: any) => {
        const unitPrice = getUnitPrice(item.product);
        return {
          productId: item.product.id,
          name: item.product.name,
          price: unitPrice.toFixed(2),
          priceEur: item.product.priceEur,
          priceMxn: item.product.priceMxn,
          quantity: item.quantity,
          image: item.product.images[0],
          region,
          currency,
        };
      }),
      subtotal: subtotal.toFixed(2),
      tax: tax.toFixed(2),
      total: financingData ? amountToCharge.toFixed(2) : finalTotal.toFixed(2),
      region: region,
      currency: currency,
      tradeInId: selectedTradeInId || undefined,
      financingId: financingData?.id || undefined, // Añadir ID de financiación si existe
      temporaryOrderId: temporaryOrderId || undefined, // Para vincular con financiación existente
      createAccount: shippingFormData.createAccount,
      password: shippingFormData.password,
    };

    createOrderMutation.mutate(orderData);
  }, [shippingFormData, items, getUnitPrice, region, currency, subtotal, tax, finalTotal, selectedShippingMethodId, selectedPaymentMethodId, selectedTradeInId, financingData, createOrderMutation]);

  // Handler for editing sections from review
  const handleEditFromReview = useCallback((section: 'cart' | 'shipping' | 'payment') => {
    if (section === 'cart') {
      setStep('cart');
    } else if (section === 'shipping' || section === 'payment') {
      setStep('shipping');
    }
  }, []);

  if (items.length === 0 && step === 'cart') {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <Link href="/catalog">
            <Button variant="ghost" className="mb-6 sm:mb-8" data-testid="button-back">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Continuar comprando
            </Button>
          </Link>

          <div className="text-center py-12 sm:py-16">
            <div className="w-12 h-12 sm:w-16 sm:h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4 sm:mb-6">
              <CreditCard className="w-6 h-6 sm:w-8 sm:h-8 text-muted-foreground" />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-foreground mb-2" data-testid="text-empty-cart-title">
              Tu carrito está vacío
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground mb-6 sm:mb-8" data-testid="text-empty-cart-description">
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
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div className="text-center py-12 sm:py-16">
            <div className="w-12 h-12 sm:w-16 sm:h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4 sm:mb-6">
              <Check className="w-6 h-6 sm:w-8 sm:h-8 text-green-600" />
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
                  {items.map((item: any) => {
                    const isOutOfStock = outOfStockItems.has(item.product.id);
                    const stockQty = typeof item.product.stockQuantity === 'number' 
                      ? item.product.stockQuantity 
                      : parseInt(String(item.product.stockQuantity ?? 0), 10);
                    
                    return (
                    <div
                      key={item.product.id}
                      className={`flex items-start space-x-4 p-4 border rounded-lg ${isOutOfStock ? 'border-destructive bg-destructive/5' : 'border-border'}`}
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
                            {isOutOfStock && (
                              <Alert variant="destructive" className="mt-2 py-2">
                                <AlertCircle className="h-4 w-4" />
                                <AlertDescription className="text-xs">
                                  Stock insuficiente. Solo quedan {stockQty} unidad{stockQty !== 1 ? 'es' : ''} disponible{stockQty !== 1 ? 's' : ''}.
                                </AlertDescription>
                              </Alert>
                            )}
                          </div>
                          <div className="text-right">
                            <p className="text-lg font-semibold text-foreground" data-testid={`text-cart-price-${item.product.id}`}>
                              {formatPrice(getUnitPrice(item.product))}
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
                              onClick={() => {
                                if (item.quantity < stockQty) {
                                  updateQuantity(item.product.id, item.quantity + 1);
                                } else {
                                  toast({
                                    title: "Stock máximo alcanzado",
                                    description: `Solo hay ${stockQty} unidades disponibles de este producto.`,
                                    variant: "destructive",
                                  });
                                }
                              }}
                              disabled={item.quantity >= stockQty}
                              data-testid={`button-increase-${item.product.id}`}
                            >
                              <Plus className="w-4 h-4" />
                            </Button>
                          </div>
                          
                          <div className="flex items-center space-x-2">
                            <p className="font-semibold text-foreground" data-testid={`text-item-total-${item.product.id}`}>
                              {formatPrice(getUnitPrice(item.product) * item.quantity)}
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
                  );
                  })}
                  
                  {/* Trade-In Selector */}
                  <div className="pt-6 border-t">
                    <TradeInSelector />
                  </div>
                  
                  <div className="pt-6">
                    <Button
                      className="w-full"
                      onClick={handleProceedToCheckout}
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
                  <CardTitle>Información de contacto y envío</CardTitle>
                </CardHeader>
                <CardContent>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onShippingSubmit)} className="space-y-8">
                      
                      {/* Sección: Información de Contacto */}
                      <div className="space-y-4">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                            <span className="text-primary font-semibold text-sm">1</span>
                          </div>
                          <h3 className="text-lg font-semibold">Información de contacto</h3>
                        </div>
                        
                        <div className="grid md:grid-cols-2 gap-4 pl-10">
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

                        <div className="space-y-4 pl-10">
                          <FormField
                            control={form.control}
                            name="email"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Email *</FormLabel>
                                <FormControl>
                                  <Input type="email" {...field} data-testid="input-email" placeholder="tu@email.com" />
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
                                  <Input type="tel" {...field} data-testid="input-phone" placeholder="+34 612 345 678" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      </div>

                      <Separator />

                      {/* Sección: Dirección de Envío */}
                      <div className="space-y-4">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                            <span className="text-primary font-semibold text-sm">2</span>
                          </div>
                          <h3 className="text-lg font-semibold">Dirección de envío</h3>
                        </div>

                        <div className="space-y-4 pl-10">
                          <FormField
                            control={form.control}
                            name="address"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Dirección completa *</FormLabel>
                                <FormControl>
                                  <Input {...field} data-testid="input-address" placeholder="Calle, número, piso, puerta" />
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
                                {region === 'spain' ? (
                                  <>
                                    <SelectItem value="ES">🇪🇸 España</SelectItem>
                                    <SelectItem value="PT">🇵🇹 Portugal</SelectItem>
                                    <SelectItem value="FR">🇫🇷 Francia</SelectItem>
                                    <SelectItem value="DE">🇩🇪 Alemania</SelectItem>
                                    <SelectItem value="IT">🇮🇹 Italia</SelectItem>
                                    <SelectItem value="GB">🇬🇧 Reino Unido</SelectItem>
                                    <SelectItem value="NL">🇳🇱 Países Bajos</SelectItem>
                                    <SelectItem value="BE">🇧🇪 Bélgica</SelectItem>
                                    <SelectItem value="AT">🇦🇹 Austria</SelectItem>
                                    <SelectItem value="CH">🇨🇭 Suiza</SelectItem>
                                  </>
                                ) : (
                                  <>
                                    <SelectItem value="MX">🇲🇽 México</SelectItem>
                                    <SelectItem value="US">🇺🇸 Estados Unidos</SelectItem>
                                    <SelectItem value="CA">🇨🇦 Canadá</SelectItem>
                                    <SelectItem value="CO">🇨🇴 Colombia</SelectItem>
                                    <SelectItem value="AR">🇦🇷 Argentina</SelectItem>
                                    <SelectItem value="CL">🇨🇱 Chile</SelectItem>
                                    <SelectItem value="PE">🇵🇪 Perú</SelectItem>
                                    <SelectItem value="BR">🇧🇷 Brasil</SelectItem>
                                  </>
                                )}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                        </div>
                      </div>

                      <Separator />

                      {/* Sección: Método de Envío */}
                      <div className="space-y-4">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                            <span className="text-primary font-semibold text-sm">3</span>
                          </div>
                          <h3 className="text-lg font-semibold">Método de envío</h3>
                        </div>
                        
                        <div className="pl-10">
                          <ShippingMethodSelector
                            selectedMethodId={selectedShippingMethodId}
                            onMethodSelect={setSelectedShippingMethodId}
                          />
                        </div>
                      </div>

                      <Separator />

                      {/* Sección: Método de Pago */}
                      <div className="space-y-4">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                            <span className="text-primary font-semibold text-sm">4</span>
                          </div>
                          <h3 className="text-lg font-semibold">Método de pago</h3>
                        </div>
                        
                        <div className="pl-10">
                          <PaymentMethodSelector
                            selectedMethodId={selectedPaymentMethodId}
                            onMethodSelect={setSelectedPaymentMethodId}
                            subtotal={subtotal}
                          />
                        </div>
                      </div>

                      {!user && (
                        <>
                          <Separator />
                          
                          <div className="bg-muted/30 p-4 rounded-lg space-y-4">
                            <FormField
                              control={form.control}
                              name="createAccount"
                              render={({ field }) => (
                                <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                                  <FormControl>
                                    <Checkbox
                                      checked={field.value}
                                      onCheckedChange={(checked) => {
                                        field.onChange(checked);
                                        setCreateAccount(checked as boolean);
                                      }}
                                      data-testid="checkbox-create-account"
                                    />
                                  </FormControl>
                                  <div className="space-y-1 leading-none">
                                    <FormLabel className="cursor-pointer">
                                      Crear una cuenta para futuras compras
                                    </FormLabel>
                                    <p className="text-sm text-muted-foreground">
                                      Guarda tus datos y realiza un seguimiento de tus pedidos
                                    </p>
                                  </div>
                                </FormItem>
                              )}
                            />

                            {createAccount && (
                              <FormField
                                control={form.control}
                                name="password"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Contraseña *</FormLabel>
                                    <FormControl>
                                      <Input 
                                        type="password" 
                                        placeholder="Mínimo 6 caracteres"
                                        {...field} 
                                        data-testid="input-password" 
                                      />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                            )}
                          </div>
                        </>
                      )}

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
                          data-testid="button-continue-review"
                        >
                          Revisar pedido
                        </Button>
                      </div>
                    </form>
                  </Form>
                </CardContent>
              </Card>
            )}

            {step === 'financing' && (
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Button 
                      type="button" 
                      variant="ghost" 
                      onClick={() => setStep('shipping')}
                      className="w-auto p-2"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </Button>
                    <div>
                      <CardTitle>Opciones de Financiación</CardTitle>
                      <p className="text-sm text-muted-foreground mt-1">
                        Elige pagar a plazos o continúa con el pago completo
                      </p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <FinancingOption
                    totalAmount={total}
                    orderId={temporaryOrderId}
                    onFinancingSelected={(data) => {
                      setFinancingData(data);
                      setStep('review');
                      toast({
                        title: "Financiación Aplicada",
                        description: `Solo pagarás el enganche de €${data.downPayment.toFixed(2)} ahora.`,
                      });
                    }}
                    onSkip={() => {
                      setFinancingData(null);
                      setStep('review');
                    }}
                  />
                </CardContent>
              </Card>
            )}

            {step === 'review' && shippingFormData && selectedShippingMethod && selectedPaymentMethod && (
              <div className="space-y-6">
                <div className="flex items-center gap-2 mb-6">
                  <Button 
                    type="button" 
                    variant="ghost" 
                    onClick={() => setStep('financing')}
                    className="w-auto"
                  >
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Volver
                  </Button>
                  <div className="flex-1">
                    <h2 className="text-2xl font-bold">Revisa tu pedido</h2>
                    <p className="text-sm text-muted-foreground">
                      Verifica que todo esté correcto antes de proceder al pago
                    </p>
                  </div>
                </div>

                {financingData && (
                  <Alert className="border-blue-200 bg-blue-50">
                    <CreditCard className="h-4 w-4 text-blue-600" />
                    <AlertTitle className="text-blue-900">Financiación Activa</AlertTitle>
                    <AlertDescription className="text-blue-800">
                      <div className="space-y-1">
                        <p>Has elegido pagar a plazos en <strong>{financingData.months} meses</strong></p>
                        <p>• Enganche (ahora): <strong>€{financingData.downPayment.toFixed(2)}</strong></p>
                        <p>• Cuota mensual: <strong>€{financingData.monthlyPayment.toFixed(2)}</strong></p>
                        <p>• Total a pagar: €{financingData.totalWithInterest.toFixed(2)}</p>
                      </div>
                    </AlertDescription>
                  </Alert>
                )}

                <OrderReview
                  items={items.map(item => ({
                    id: item.product.id,
                    product: {
                      name: item.product.name,
                      color: item.product.color,
                      storage: item.product.storage,
                      images: item.product.images,
                    },
                    quantity: item.quantity,
                    unitPrice: getUnitPrice(item.product),
                  }))}
                  shippingAddress={{
                    fullName: `${shippingFormData.firstName} ${shippingFormData.lastName}`,
                    street: shippingFormData.address,
                    city: shippingFormData.city,
                    state: shippingFormData.city, // Using city as state for simplicity
                    postalCode: shippingFormData.postalCode,
                    country: shippingFormData.country,
                  }}
                  shippingMethod={{
                    name: selectedShippingMethod.name,
                    carrier: selectedShippingMethod.carrier,
                    estimatedDays: selectedShippingMethod.estimatedDays,
                    price: region === 'spain' 
                      ? parseFloat(selectedShippingMethod.priceEur || '0')
                      : parseFloat(selectedShippingMethod.priceMxn || '0'),
                  }}
                  paymentMethod={{
                    name: selectedPaymentMethod.name,
                    provider: selectedPaymentMethod.provider,
                    processingFee: parseFloat(selectedPaymentMethod.processingFee || '0'),
                  }}
                  subtotal={subtotal}
                  tax={tax}
                  taxRate={taxRate}
                  region={region}
                  onEdit={handleEditFromReview}
                  onConfirm={handleConfirmOrder}
                  loading={createOrderMutation.isPending}
                />
              </div>
            )}

            {step === 'payment' && selectedPaymentMethod && (
              <div className="space-y-6">
                <div className="flex items-center gap-2 mb-6">
                  <Button 
                    type="button" 
                    variant="ghost" 
                    onClick={() => setStep('review')}
                    className="w-auto"
                  >
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Volver
                  </Button>
                  <div className="flex-1">
                    <h2 className="text-2xl font-bold">Completa el pago</h2>
                    <p className="text-sm text-muted-foreground">
                      {formatPrice(finalTotal)} • {selectedPaymentMethod.name}
                    </p>
                  </div>
                </div>

                <PaymentStep
                  paymentMethod={selectedPaymentMethod}
                  clientSecret={clientSecret}
                  orderId={currentOrderId}
                  onBack={() => setStep('review')}
                  onSuccess={handlePaymentSuccess}
                />
              </div>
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
                        {formatPrice(getUnitPrice(item.product) * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <Separator />

                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span data-testid="text-subtotal">{formatPrice(subtotal)}</span>
                  </div>
                  
                  {tradeInDiscount > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-green-600 font-medium">Descuento Trade-In</span>
                      <span className="text-green-600 font-medium" data-testid="text-trade-in-discount">-{formatPrice(tradeInDiscount)}</span>
                    </div>
                  )}
                  
                  {paymentFee > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Comisión de pago</span>
                      <span data-testid="text-payment-fee">+{formatPrice(paymentFee)}</span>
                    </div>
                  )}
                  
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">IVA ({(taxRate * 100).toFixed(0)}%)</span>
                    <span data-testid="text-tax">{formatPrice(tax)}</span>
                  </div>
                  
                  <div className="flex justify-between items-center" data-testid="text-shipping">
                    <div className="flex items-center space-x-2">
                      <Truck className="w-4 h-4" />
                      <span className="text-muted-foreground">Envío</span>
                    </div>
                    {shippingCost === 0 ? (
                      <span className="text-green-600 font-medium">Gratis</span>
                    ) : (
                      <span>{formatPrice(shippingCost)}</span>
                    )}
                  </div>
                  
                  {selectedShippingMethod && (
                    <div className="bg-muted/50 p-3 rounded-lg">
                      <div className="flex items-center space-x-2 text-sm">
                        <Truck className="w-4 h-4 text-primary" />
                        <span className="font-medium">
                          {selectedShippingMethod.name}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1 ml-6" data-testid="text-delivery-estimate">
                        {selectedShippingMethod.estimatedDays}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1 ml-6">
                        {selectedShippingMethod.carrier}
                      </p>
                    </div>
                  )}
                </div>

                <Separator />

                <div className="bg-primary/5 p-4 rounded-lg">
                  <div className="flex justify-between items-center">
                    <span className="text-lg font-semibold text-foreground">Total</span>
                    <span className="text-2xl font-bold text-primary" data-testid="text-final-total">
                      {formatPrice(finalTotal)}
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
