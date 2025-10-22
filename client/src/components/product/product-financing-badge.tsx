/**
 * Product Financing Badge - Componente para mostrar opciones de financiación en productos
 * 
 * Muestra "desde €X/mes" como gancho de venta en cada producto
 * Se calcula automáticamente basado en el mejor plan disponible
 */

import { useMemo } from "react";
import { CreditCard, Calculator } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { usePrice } from "@/hooks/use-price";
import { cn } from "@/lib/utils";

interface ProductFinancingBadgeProps {
  price: number;
  className?: string;
  variant?: "default" | "compact" | "inline";
}

// Planes de financiación (sincronizado con el backend)
const FINANCING_PLANS = [
  {
    id: 'plan-3m',
    name: '3 meses sin intereses',
    months: 3,
    interestRate: 0,
    minAmount: 200,
    maxAmount: 2000,
    downPaymentPercentage: 10,
  },
  {
    id: 'plan-6m',
    name: '6 meses',
    months: 6,
    interestRate: 9,
    minAmount: 200,
    maxAmount: 5000,
    downPaymentPercentage: 10,
  },
  {
    id: 'plan-12m',
    name: '12 meses',
    months: 12,
    interestRate: 12,
    minAmount: 300,
    maxAmount: 10000,
    downPaymentPercentage: 15,
  },
  {
    id: 'plan-18m',
    name: '18 meses',
    months: 18,
    interestRate: 15,
    minAmount: 500,
    maxAmount: 15000,
    downPaymentPercentage: 20,
  },
  {
    id: 'plan-24m',
    name: '24 meses',
    months: 24,
    interestRate: 18,
    minAmount: 1000,
    maxAmount: 25000,
    downPaymentPercentage: 20,
  },
];

/**
 * Calcula la cuota mensual usando la fórmula de amortización francesa
 */
function calculateMonthlyPayment(
  principal: number,
  annualInterestRate: number,
  months: number
): number {
  if (annualInterestRate === 0) {
    return principal / months;
  }

  const monthlyInterestRate = annualInterestRate / 100 / 12;
  const factor = Math.pow(1 + monthlyInterestRate, months);
  
  return (principal * monthlyInterestRate * factor) / (factor - 1);
}

/**
 * Encuentra el mejor plan de financiación (cuota más baja) para un precio
 */
function getBestFinancingPlan(price: number) {
  const availablePlans = FINANCING_PLANS.filter(
    plan => price >= plan.minAmount && price <= plan.maxAmount
  );

  if (availablePlans.length === 0) return null;

  let bestPlan = null;
  let lowestPayment = Infinity;

  for (const plan of availablePlans) {
    const downPayment = price * (plan.downPaymentPercentage / 100);
    const financedAmount = price - downPayment;
    const monthlyPayment = calculateMonthlyPayment(
      financedAmount,
      plan.interestRate,
      plan.months
    );

    if (monthlyPayment < lowestPayment) {
      lowestPayment = monthlyPayment;
      bestPlan = {
        ...plan,
        monthlyPayment,
        downPayment,
        financedAmount
      };
    }
  }

  return bestPlan;
}

export default function ProductFinancingBadge({ 
  price, 
  className,
  variant = "default" 
}: ProductFinancingBadgeProps) {
  const { format: formatPrice } = usePrice();

  const financingInfo = useMemo(() => {
    return getBestFinancingPlan(price);
  }, [price]);

  if (!financingInfo) {
    return null; // No hay financiación disponible para este precio
  }

  if (variant === "compact") {
    return (
      <Badge 
        variant="secondary" 
        className={cn(
          "bg-gradient-to-r from-blue-50 to-indigo-50 text-blue-700 border-blue-200 font-medium",
          className
        )}
      >
        <CreditCard className="w-3 h-3 mr-1" />
        desde {formatPrice(financingInfo.monthlyPayment)}/mes
      </Badge>
    );
  }

  if (variant === "inline") {
    return (
      <span className={cn(
        "inline-flex items-center text-sm text-blue-600 font-medium",
        className
      )}>
        <Calculator className="w-4 h-4 mr-1" />
        o desde {formatPrice(financingInfo.monthlyPayment)}/mes
      </span>
    );
  }

  // Variant "default"
  return (
    <div className={cn(
      "flex items-center justify-between p-2 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200",
      className
    )}>
      <div className="flex items-center">
        <CreditCard className="w-4 h-4 text-blue-600 mr-2" />
        <div>
          <p className="text-sm font-semibold text-blue-900">
            desde {formatPrice(financingInfo.monthlyPayment)}/mes
          </p>
          <p className="text-xs text-blue-600">
            en {financingInfo.months} cuotas
          </p>
        </div>
      </div>
      <Badge variant="outline" className="bg-white text-blue-700 border-blue-300">
        {financingInfo.interestRate === 0 ? 'Sin intereses' : `${financingInfo.interestRate}% TAE`}
      </Badge>
    </div>
  );
}

/**
 * Hook para obtener información de financiación de un producto
 * Útil para otros componentes que necesiten acceso a esta data
 */
export function useProductFinancing(price: number) {
  return useMemo(() => {
    const plan = getBestFinancingPlan(price);
    return {
      isAvailable: !!plan,
      monthlyPayment: plan?.monthlyPayment || 0,
      months: plan?.months || 0,
      interestRate: plan?.interestRate || 0,
      downPayment: plan?.downPayment || 0,
      plan: plan
    };
  }, [price]);
}