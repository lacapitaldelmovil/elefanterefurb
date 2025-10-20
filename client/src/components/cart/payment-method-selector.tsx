import { useQuery } from "@tanstack/react-query";
import { useRegion } from "@/hooks/use-region";
import { Card } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { CreditCard, Wallet, Building2, Smartphone } from "lucide-react";
import { usePrice } from "@/hooks/use-price";

interface PaymentMethod {
  id: string;
  name: string;
  type: string;
  provider: string;
  region: string;
  processingFee: string;
  isActive: boolean;
  displayOrder: number;
  config?: Record<string, any>;
}

interface PaymentMethodSelectorProps {
  selectedMethodId: string | null;
  onMethodSelect: (methodId: string) => void;
  subtotal: number;
}

export function PaymentMethodSelector({
  selectedMethodId,
  onMethodSelect,
  subtotal,
}: PaymentMethodSelectorProps) {
  const { region } = useRegion();
  const { format: formatPrice } = usePrice();

  const { data: methods, isLoading } = useQuery<PaymentMethod[]>({
    queryKey: ["/api/payment-methods", region],
    queryFn: async () => {
      const response = await fetch(`/api/payment-methods?region=${region}`);
      if (!response.ok) {
        throw new Error("Failed to fetch payment methods");
      }
      return response.json();
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="p-4 animate-pulse">
            <div className="h-16 bg-muted rounded" />
          </Card>
        ))}
      </div>
    );
  }

  if (!methods || methods.length === 0) {
    return (
      <Card className="p-8 text-center border-2 border-dashed border-muted-foreground/20">
        <div className="w-20 h-20 bg-muted/50 rounded-full flex items-center justify-center mx-auto mb-4">
          <CreditCard className="h-10 w-10 text-muted-foreground" />
        </div>
        <h3 className="font-semibold text-lg mb-2">Sin métodos de pago</h3>
        <p className="text-sm text-muted-foreground max-w-sm mx-auto">
          No hay métodos de pago disponibles para tu región. Por favor, contacta con soporte.
        </p>
      </Card>
    );
  }

  // Sort by display order
  const sortedMethods = [...methods].sort(
    (a, b) => a.displayOrder - b.displayOrder
  );

  const getMethodIcon = (type: string) => {
    switch (type) {
      case "card":
        return <CreditCard className="h-5 w-5" />;
      case "wallet":
        return <Wallet className="h-5 w-5" />;
      case "bank_transfer":
        return <Building2 className="h-5 w-5" />;
      case "cash":
        return <Smartphone className="h-5 w-5" />;
      default:
        return <CreditCard className="h-5 w-5" />;
    }
  };

  const getProviderLogo = (provider: string | null | undefined, type: string) => {
    if (!provider) {
      // Iconos basados en tipo si no hay provider
      const typeIcons: Record<string, JSX.Element> = {
        card: <CreditCard className="w-6 h-6 text-blue-600" />,
        wallet: <Wallet className="w-6 h-6 text-purple-600" />,
        bank_transfer: <Building2 className="w-6 h-6 text-green-600" />,
        cash: <Smartphone className="w-6 h-6 text-orange-600" />,
      };
      return typeIcons[type] || <CreditCard className="w-6 h-6 text-gray-600" />;
    }

    const providerLower = provider.toLowerCase();
    
    // SVG logos profesionales para cada proveedor
    if (providerLower === 'stripe') {
      return (
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[#635BFF]/10 rounded-md border border-[#635BFF]/20">
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
            <path d="M13.5 8.5c0-1.1-.8-1.8-2-1.8-1.8 0-2.7 1.3-2.7 3.3 0 2.5 1.3 3.3 2.8 3.3.8 0 1.5-.2 2-.5v-2.8c-.4.3-1 .5-1.6.5-.8 0-1.4-.5-1.4-1.5h2.9v-.5zm-2-1c.6 0 .9.3.9.8h-1.9c0-.5.4-.8 1-.8zM3 4h18v16H3V4z" fill="#635BFF"/>
          </svg>
          <span className="text-xs font-semibold text-[#635BFF]">Stripe</span>
        </div>
      );
    }
    
    if (providerLower === 'paypal') {
      return (
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[#0070BA]/10 rounded-md border border-[#0070BA]/20">
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
            <path d="M8.32 21.97a.546.546 0 0 1-.54-.46L6.24 14.5h3.59l.71 4.14c.04.23.23.4.46.4h2.15c1.79 0 3.15-.36 4.05-1.08.9-.72 1.36-1.84 1.36-3.35 0-1.36-.38-2.4-1.13-3.12-.76-.72-1.85-1.08-3.28-1.08h-2.68a.546.546 0 0 1-.54-.46L9.8 4h3.88c2.05 0 3.6.47 4.63 1.4 1.04.93 1.56 2.32 1.56 4.16 0 2.04-.6 3.67-1.8 4.88-1.2 1.22-2.92 1.83-5.15 1.83h-4.6z" fill="#0070BA"/>
          </svg>
          <span className="text-xs font-semibold text-[#0070BA]">PayPal</span>
        </div>
      );
    }
    
    if (providerLower === 'bizum') {
      return (
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[#00C3A4]/10 rounded-md border border-[#00C3A4]/20">
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="9" fill="#00C3A4"/>
            <path d="M9 12l2 2 4-4" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <span className="text-xs font-semibold text-[#00C3A4]">Bizum</span>
        </div>
      );
    }
    
    if (providerLower === 'conekta') {
      return (
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[#414B5B]/10 rounded-md border border-[#414B5B]/20">
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="#414B5B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <span className="text-xs font-semibold text-[#414B5B]">Conekta</span>
        </div>
      );
    }
    
    if (providerLower === 'mercadopago') {
      return (
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[#00B1EA]/10 rounded-md border border-[#00B1EA]/20">
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z" fill="#00B1EA"/>
          </svg>
          <span className="text-xs font-semibold text-[#00B1EA]">MercadoPago</span>
        </div>
      );
    }
    
    // Fallback genérico
    return (
      <div className="flex items-center gap-1.5 px-3 py-1.5 bg-muted rounded-md border">
        <CreditCard className="w-4 h-4" />
        <span className="text-xs font-semibold capitalize">{provider}</span>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950/20 dark:to-pink-950/20 rounded-lg border-2 border-purple-200 dark:border-purple-800">
        <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/50 rounded-full flex items-center justify-center">
          <Wallet className="h-5 w-5 text-purple-600 dark:text-purple-400" />
        </div>
        <div>
          <h3 className="font-semibold text-lg">Método de pago</h3>
          <p className="text-sm text-muted-foreground">Elige cómo prefieres pagar</p>
        </div>
      </div>

      <RadioGroup value={selectedMethodId || ""} onValueChange={onMethodSelect}>
        {sortedMethods.map((method) => {
          const fee = parseFloat(method.processingFee);
          const feeAmount = subtotal * fee;

          return (
            <Card
              key={method.id}
              className={`cursor-pointer transition-all duration-200 ${
                selectedMethodId === method.id
                  ? "border-2 border-primary ring-4 ring-primary/20 shadow-lg scale-[1.02]"
                  : "border-2 border-transparent hover:border-primary/50 hover:shadow-md"
              }`}
              onClick={() => onMethodSelect(method.id)}
            >
              <div className="p-4">
                <div className="flex items-start gap-3">
                  <RadioGroupItem
                    value={method.id}
                    id={method.id}
                    className="mt-1"
                  />
                  <Label
                    htmlFor={method.id}
                    className="flex-1 cursor-pointer space-y-2"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="flex-shrink-0">
                          {getProviderLogo(method.provider, method.type)}
                        </div>
                        <div>
                          <p className="font-medium flex items-center gap-2">
                            {method.name}
                          </p>
                          {method.type && (
                            <p className="text-xs text-muted-foreground capitalize">
                              {method.type === 'card' && '💳 Tarjeta de crédito/débito'}
                              {method.type === 'wallet' && '👛 Monedero digital'}
                              {method.type === 'bank_transfer' && '🏦 Transferencia bancaria'}
                              {method.type === 'cash' && '💵 Pago en efectivo'}
                            </p>
                          )}
                        </div>
                      </div>
                      {fee > 0 && (
                        <div className="text-right">
                          <p className="text-sm text-muted-foreground">
                            Comisión
                          </p>
                          <p className="font-medium">
                            +{formatPrice(feeAmount)}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Additional info based on payment type */}
                    {method.type === "cash" && (
                      <p className="text-sm text-muted-foreground">
                        💵 Paga en efectivo en tiendas autorizadas
                      </p>
                    )}
                    {method.type === "bank_transfer" && (
                      <p className="text-sm text-muted-foreground">
                        🏦 Transferencia bancaria directa
                      </p>
                    )}
                    {method.provider && method.provider.toLowerCase() === "bizum" && (
                      <p className="text-sm text-muted-foreground">
                        📱 Pago instantáneo desde tu banco
                      </p>
                    )}
                  </Label>
                </div>
              </div>
            </Card>
          );
        })}
      </RadioGroup>
    </div>
  );
}
