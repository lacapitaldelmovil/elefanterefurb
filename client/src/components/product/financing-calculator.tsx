import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CreditCard, Info } from "lucide-react";
import { usePrice } from "@/hooks/use-price";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface FinancingCalculatorProps {
  totalPrice: number;
  financingEnabled?: boolean;
  financingMonths?: number;
  financingInterestRate?: number;
  minFinancingAmount?: number;
  className?: string;
}

export default function FinancingCalculator({
  totalPrice,
  financingEnabled = true,
  financingMonths = 6,
  financingInterestRate = 9.0,
  minFinancingAmount = 100,
  className = "",
}: FinancingCalculatorProps) {
  const { format: formatPrice } = usePrice();
  const [selectedMonths, setSelectedMonths] = useState(financingMonths);

  // Available installment options
  const installmentOptions = [3, 6, 12, 24];

  // Check if financing is available for this amount
  const isFinancingAvailable = financingEnabled && totalPrice >= minFinancingAmount;

  if (!isFinancingAvailable) {
    return null;
  }

  // Calculate monthly payment
  const calculateMonthlyPayment = (months: number) => {
    const monthlyRate = financingInterestRate / 100 / 12;
    const principal = totalPrice;
    
    if (monthlyRate === 0) {
      return principal / months;
    }
    
    const monthlyPayment = (principal * monthlyRate * Math.pow(1 + monthlyRate, months)) / 
                          (Math.pow(1 + monthlyRate, months) - 1);
    
    return monthlyPayment;
  };

  const monthlyPayment = calculateMonthlyPayment(selectedMonths);
  const totalWithInterest = monthlyPayment * selectedMonths;
  const totalInterest = totalWithInterest - totalPrice;

  return (
    <Card className={`border-2 border-blue-200 bg-blue-50/50 dark:bg-blue-950/20 dark:border-blue-800 ${className}`}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
          <CreditCard className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          <span>Financiación Disponible</span>
          <Tooltip>
            <TooltipTrigger>
              <Info className="w-4 h-4 text-muted-foreground" />
            </TooltipTrigger>
            <TooltipContent className="max-w-xs">
              <p className="text-xs">
                Financia tu compra sin intereses o con condiciones especiales. 
                TAE aplicable según la opción seleccionada.
              </p>
            </TooltipContent>
          </Tooltip>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Price breakdown */}
        <div className="space-y-1">
          <div className="flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-bold text-blue-600 dark:text-blue-400">
              desde {formatPrice(monthlyPayment)}/mes
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>en {selectedMonths} cuotas</span>
            <span>•</span>
            <span>{financingInterestRate}% TAE</span>
          </div>
        </div>

        {/* Installment options */}
        <div>
          <label className="text-sm font-medium mb-2 block">
            Selecciona el plazo:
          </label>
          <div className="grid grid-cols-4 gap-2">
            {installmentOptions.map((months) => {
              const payment = calculateMonthlyPayment(months);
              const isSelected = selectedMonths === months;
              
              return (
                <button
                  key={months}
                  onClick={() => setSelectedMonths(months)}
                  className={`
                    p-2 sm:p-3 rounded-lg border-2 transition-all text-center
                    ${isSelected 
                      ? 'border-blue-600 bg-blue-100 dark:bg-blue-900 shadow-md' 
                      : 'border-gray-200 dark:border-gray-700 hover:border-blue-400 dark:hover:border-blue-600'
                    }
                  `}
                >
                  <div className="font-bold text-sm sm:text-base">{months}x</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {formatPrice(payment)}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Total breakdown */}
        <div className="pt-3 border-t space-y-1 text-xs">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Precio base:</span>
            <span className="font-medium">{formatPrice(totalPrice)}</span>
          </div>
          {totalInterest > 0 && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Intereses:</span>
              <span className="font-medium">{formatPrice(totalInterest)}</span>
            </div>
          )}
          <div className="flex justify-between pt-1 border-t">
            <span className="font-semibold">Total a pagar:</span>
            <span className="font-bold">{formatPrice(totalWithInterest)}</span>
          </div>
        </div>

        {/* Info badge */}
        <div className="flex items-center gap-2 p-2 bg-blue-100/50 dark:bg-blue-900/20 rounded-lg">
          <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 flex-shrink-0" />
          <p className="text-xs text-muted-foreground">
            Sin comisiones de apertura. Aprobación inmediata sujeta a estudio.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
