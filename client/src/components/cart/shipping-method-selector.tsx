import { useQuery } from "@tanstack/react-query";
import { useRegion } from "@/hooks/use-region";
import { Card } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Truck, Clock } from "lucide-react";
import { usePrice } from "@/hooks/use-price";

interface ShippingMethod {
  id: string;
  name: string;
  carrier: string;
  region: string;
  estimatedDays: string;
  priceEur: string;
  priceMxn: string;
  isActive: boolean;
  displayOrder: number;
}

interface ShippingMethodSelectorProps {
  selectedMethodId: string | null;
  onMethodSelect: (methodId: string) => void;
}

export function ShippingMethodSelector({
  selectedMethodId,
  onMethodSelect,
}: ShippingMethodSelectorProps) {
  const { region } = useRegion();
  const { format: formatPrice } = usePrice();

  const { data: methods, isLoading } = useQuery<ShippingMethod[]>({
    queryKey: ["/api/shipping-methods", region],
    queryFn: async () => {
      const response = await fetch(`/api/shipping-methods?region=${region}`);
      if (!response.ok) {
        throw new Error("Failed to fetch shipping methods");
      }
      return response.json();
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2].map((i) => (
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
          <Truck className="h-10 w-10 text-muted-foreground" />
        </div>
        <h3 className="font-semibold text-lg mb-2">Sin métodos de envío</h3>
        <p className="text-sm text-muted-foreground max-w-sm mx-auto">
          No hay métodos de envío disponibles para tu región. Por favor, contacta con soporte.
        </p>
      </Card>
    );
  }

  // Sort by display order
  const sortedMethods = [...methods].sort(
    (a, b) => a.displayOrder - b.displayOrder
  );

  const getCarrierLogo = (carrier: string) => {
    const carrierLower = carrier.toLowerCase();
    
    if (carrierLower.includes('dhl')) {
      return (
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[#FFCC00]/10 rounded-md border border-[#FFCC00]/20">
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
            <path d="M2 8h20l-2 8H4L2 8z" fill="#FFCC00"/>
            <path d="M4 8l2-4h12l2 4" fill="#D40511"/>
          </svg>
          <span className="text-xs font-bold text-[#D40511]">DHL</span>
        </div>
      );
    }
    
    if (carrierLower.includes('fedex')) {
      return (
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[#4D148C]/10 rounded-md border border-[#4D148C]/20">
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
            <path d="M2 6h10l2 6-2 6H2l2-6-2-6z" fill="#4D148C"/>
            <path d="M12 6h10l-2 6 2 6H12" fill="#FF6600"/>
          </svg>
          <span className="text-xs font-bold text-[#4D148C]">FedEx</span>
        </div>
      );
    }
    
    if (carrierLower.includes('ups')) {
      return (
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[#351C15]/10 rounded-md border border-[#351C15]/20">
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
            <rect x="2" y="6" width="20" height="12" rx="2" fill="#351C15"/>
            <path d="M6 9h4v6H6V9zm6 0h4v3h-4V9z" fill="#FFB500"/>
          </svg>
          <span className="text-xs font-bold text-[#351C15]">UPS</span>
        </div>
      );
    }
    
    if (carrierLower.includes('correos')) {
      return (
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[#FFCC29]/10 rounded-md border border-[#FFCC29]/20">
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="10" fill="#FFCC29"/>
            <path d="M8 10h8M8 14h8M10 8v8M14 8v8" stroke="#003B7A" strokeWidth="2"/>
          </svg>
          <span className="text-xs font-bold text-[#003B7A]">Correos</span>
        </div>
      );
    }
    
    if (carrierLower.includes('seur')) {
      return (
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[#E30613]/10 rounded-md border border-[#E30613]/20">
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
            <path d="M12 2L2 8l10 5 10-5-10-5z" fill="#E30613"/>
            <path d="M2 12l10 5 10-5" stroke="#E30613" strokeWidth="2"/>
          </svg>
          <span className="text-xs font-bold text-[#E30613]">SEUR</span>
        </div>
      );
    }
    
    if (carrierLower.includes('estafeta')) {
      return (
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[#ED1C24]/10 rounded-md border border-[#ED1C24]/20">
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
            <path d="M3 6l9-4 9 4v12l-9 4-9-4V6z" fill="#ED1C24"/>
            <path d="M12 2v20M3 6l9 5M21 6l-9 5" stroke="white" strokeWidth="1.5"/>
          </svg>
          <span className="text-xs font-bold text-[#ED1C24]">Estafeta</span>
        </div>
      );
    }
    
    // Fallback genérico con icono
    return (
      <div className="flex items-center gap-1.5 px-3 py-1.5 bg-muted rounded-md border">
        <Truck className="w-4 h-4 text-primary" />
        <span className="text-xs font-semibold">{carrier}</span>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20 rounded-lg border-2 border-green-200 dark:border-green-800">
        <div className="w-10 h-10 bg-green-100 dark:bg-green-900/50 rounded-full flex items-center justify-center">
          <Truck className="h-5 w-5 text-green-600 dark:text-green-400" />
        </div>
        <div>
          <h3 className="font-semibold text-lg">Método de envío</h3>
          <p className="text-sm text-muted-foreground">Selecciona cómo quieres recibir tu pedido</p>
        </div>
      </div>

      <RadioGroup value={selectedMethodId || ""} onValueChange={onMethodSelect}>
        {sortedMethods.map((method) => {
          const price =
            region === "spain"
              ? parseFloat(method.priceEur)
              : parseFloat(method.priceMxn);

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
                    className="flex-1 cursor-pointer space-y-3"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-2">
                        <p className="font-semibold text-base">{method.name}</p>
                        {getCarrierLogo(method.carrier)}
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-xl whitespace-nowrap">
                          {price === 0 ? (
                            <span className="text-green-600 flex items-center gap-1">
                              ✓ GRATIS
                            </span>
                          ) : (
                            formatPrice(price)
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-sm bg-muted/50 px-3 py-2 rounded-lg">
                      <Clock className="h-4 w-4 text-primary" />
                      <span className="font-medium">{method.estimatedDays}</span>
                    </div>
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
