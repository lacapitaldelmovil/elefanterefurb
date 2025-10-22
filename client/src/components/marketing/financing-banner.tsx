/**
 * Financing Banner - Banner promocional para mostrar opciones de financiación
 * 
 * Banner llamativo para promover las opciones de financiación en la página principal
 */

import { CreditCard, Calculator, TrendingUp, Shield } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface FinancingBannerProps {
  className?: string;
}

export default function FinancingBanner({ className }: FinancingBannerProps) {
  return (
    <Card className={cn(
      "overflow-hidden bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-800 text-white border-0",
      className
    )}>
      <CardContent className="p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
          {/* Left Content */}
          <div className="flex-1 text-center lg:text-left">
            <div className="flex items-center justify-center lg:justify-start gap-2 mb-3">
              <CreditCard className="w-6 h-6" />
              <Badge variant="secondary" className="bg-white/20 text-white border-white/30">
                Nuevo
              </Badge>
            </div>
            
            <h2 className="text-2xl sm:text-3xl font-bold mb-2">
              ¡Compra hoy, paga después!
            </h2>
            
            <p className="text-blue-100 text-lg mb-4">
              Financiación hasta <strong>24 meses</strong> con pagos desde <strong>€15/mes</strong>
            </p>
            
            <div className="flex flex-wrap justify-center lg:justify-start gap-4 text-sm">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4" />
                <span>Sin costes ocultos</span>
              </div>
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                <span>Aprobación instantánea</span>
              </div>
              <div className="flex items-center gap-2">
                <Calculator className="w-4 h-4" />
                <span>Desde 3 meses sin intereses</span>
              </div>
            </div>
          </div>

          {/* Right Content */}
          <div className="flex-shrink-0">
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 text-center">
              <p className="text-sm text-blue-100 mb-2">Ejemplo: iPhone 15 Pro</p>
              <div className="text-3xl font-bold mb-1">€75</div>
              <div className="text-sm text-blue-200">por mes en 12 cuotas</div>
              <div className="text-xs text-blue-300 mt-2">
                Total: €900 | Sin entrada
              </div>
            </div>
          </div>
        </div>

        {/* Call to Action */}
        <div className="mt-6 pt-6 border-t border-white/20">
          <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
            <Button 
              variant="secondary" 
              size="lg"
              className="bg-white text-blue-700 hover:bg-blue-50 font-semibold"
            >
              Ver productos con financiación
            </Button>
            <p className="text-xs text-blue-200">
              * Sujeto a aprobación crediticia. TIN desde 0% TAE desde 0%.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Compact version for smaller spaces
 */
export function FinancingBannerCompact({ className }: FinancingBannerProps) {
  return (
    <div className={cn(
      "bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg p-4",
      className
    )}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <CreditCard className="w-5 h-5" />
          <div>
            <p className="font-semibold text-sm">Financiación disponible</p>
            <p className="text-xs text-blue-100">Desde €15/mes • 3-24 meses</p>
          </div>
        </div>
        <Button size="sm" variant="secondary" className="bg-white text-blue-700 hover:bg-blue-50">
          Ver más
        </Button>
      </div>
    </div>
  );
}