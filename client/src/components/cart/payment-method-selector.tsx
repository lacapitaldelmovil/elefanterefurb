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
      <Card className="p-6 text-center">
        <CreditCard className="mx-auto h-12 w-12 text-muted-foreground mb-2" />
        <p className="text-sm text-muted-foreground">
          No hay métodos de pago disponibles para tu región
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

  const getProviderLogo = (provider: string | null | undefined) => {
    if (!provider) return "💰";
    const logos: Record<string, string> = {
      stripe: "💳",
      paypal: "🅿️",
      bizum: "🅱️",
      conekta: "🇲🇽",
      mercadopago: "🛒",
    };
    return logos[provider.toLowerCase()] || "💰";
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 mb-4">
        <Wallet className="h-5 w-5 text-primary" />
        <h3 className="font-semibold">Método de pago</h3>
      </div>

      <RadioGroup value={selectedMethodId || ""} onValueChange={onMethodSelect}>
        {sortedMethods.map((method) => {
          const fee = parseFloat(method.processingFee);
          const feeAmount = subtotal * fee;

          return (
            <Card
              key={method.id}
              className={`cursor-pointer transition-all ${
                selectedMethodId === method.id
                  ? "border-primary ring-2 ring-primary/20"
                  : "hover:border-primary/50"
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
                        <span className="text-2xl">
                          {getProviderLogo(method.provider)}
                        </span>
                        <div>
                          <p className="font-medium flex items-center gap-2">
                            {method.name}
                          </p>
                          {method.provider && (
                            <p className="text-sm text-muted-foreground">
                              {method.provider}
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
