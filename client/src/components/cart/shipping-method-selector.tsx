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
      <Card className="p-6 text-center">
        <Truck className="mx-auto h-12 w-12 text-muted-foreground mb-2" />
        <p className="text-sm text-muted-foreground">
          No hay métodos de envío disponibles para tu región
        </p>
      </Card>
    );
  }

  // Sort by display order
  const sortedMethods = [...methods].sort(
    (a, b) => a.displayOrder - b.displayOrder
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 mb-4">
        <Truck className="h-5 w-5 text-primary" />
        <h3 className="font-semibold">Método de envío</h3>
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
                      <div>
                        <p className="font-medium">{method.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {method.carrier}
                        </p>
                      </div>
                      <p className="font-semibold text-lg whitespace-nowrap">
                        {price === 0 ? (
                          <span className="text-green-600">GRATIS</span>
                        ) : (
                          formatPrice(price)
                        )}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <Clock className="h-4 w-4" />
                      <span>{method.estimatedDays}</span>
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
