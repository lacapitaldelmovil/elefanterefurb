import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Smartphone, CheckCircle2 } from "lucide-react";
import type { TradeIn } from "@shared/schema";
import { useCartStore } from "@/lib/cart-store";

export function TradeInSelector() {
  const { selectedTradeInId, setSelectedTradeIn } = useCartStore();
  
  const { data: tradeIns, isLoading } = useQuery<TradeIn[]>({
    queryKey: ['/api/trade-ins'],
    queryFn: async () => {
      const response = await fetch('/api/trade-ins');
      if (!response.ok) {
        throw new Error('Failed to fetch trade-ins');
      }
      return response.json();
    },
  });

  // Filter only approved trade-ins that haven't been used
  const availableTradeIns = (tradeIns || []).filter(
    (tradeIn) => tradeIn.status === 'approved' && !tradeIn.completedAt
  );

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Smartphone className="w-5 h-5" />
            Usar Trade-in como descuento
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-muted-foreground">Cargando...</div>
        </CardContent>
      </Card>
    );
  }

  if (availableTradeIns.length === 0) {
    return null; // Don't show if no approved trade-ins
  }

  return (
    <Card className="border-secondary/20">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <Smartphone className="w-5 h-5 text-secondary" />
          Usar Trade-in como descuento
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Tienes {availableTradeIns.length} trade-in{availableTradeIns.length !== 1 ? 's' : ''} aprobado
          {availableTradeIns.length !== 1 ? 's' : ''} disponible{availableTradeIns.length !== 1 ? 's' : ''}
        </p>
      </CardHeader>
      <CardContent>
        <RadioGroup 
          value={selectedTradeInId || "none"} 
          onValueChange={(value) => setSelectedTradeIn(value === "none" ? null : value)}
        >
          {/* Option to not use trade-in */}
          <div className="flex items-center space-x-3 p-3 rounded-lg border hover:border-secondary/50 transition-colors cursor-pointer">
            <RadioGroupItem value="none" id="no-tradein" />
            <Label htmlFor="no-tradein" className="flex-1 cursor-pointer">
              <div className="font-medium">No usar trade-in</div>
              <div className="text-sm text-muted-foreground">Continuar sin descuento</div>
            </Label>
          </div>

          {/* Available trade-ins */}
          {availableTradeIns.map((tradeIn) => {
            const value = parseFloat(tradeIn.approvedValue || tradeIn.estimatedValue || '0');
            
            return (
              <div 
                key={tradeIn.id} 
                className="flex items-center space-x-3 p-3 rounded-lg border hover:border-secondary/50 transition-colors cursor-pointer data-[state=checked]:border-secondary data-[state=checked]:bg-secondary/5"
              >
                <RadioGroupItem value={tradeIn.id} id={tradeIn.id} />
                <Label htmlFor={tradeIn.id} className="flex-1 cursor-pointer">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <div className="font-medium flex items-center gap-2">
                        {tradeIn.deviceModel.replace(/-/g, ' ').toUpperCase()}
                        <Badge variant="default" className="text-xs">
                          <CheckCircle2 className="w-3 h-3 mr-1" />
                          Aprobado
                        </Badge>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {tradeIn.deviceStorage} • {tradeIn.deviceCondition}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-secondary">-€{value.toFixed(2)}</div>
                      <div className="text-xs text-muted-foreground">Descuento</div>
                    </div>
                  </div>
                </Label>
              </div>
            );
          })}
        </RadioGroup>

        {selectedTradeInId && (
          <div className="mt-4 p-3 bg-secondary/10 rounded-lg border border-secondary/20">
            <div className="flex items-center gap-2 text-sm font-medium text-secondary">
              <CheckCircle2 className="w-4 h-4" />
              Trade-in seleccionado
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              El descuento se aplicará automáticamente al total
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
