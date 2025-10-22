/**
 * Product Financing Filter - Filtro para productos con financiación
 * 
 * Permite filtrar productos que califican para financiación
 */

import { useState } from "react";
import { Filter, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuCheckboxItem,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

interface ProductFinancingFilterProps {
  onFilterChange: (filters: FinancingFilters) => void;
  currentFilters: FinancingFilters;
  className?: string;
}

export interface FinancingFilters {
  hasFinancing: boolean;
  maxMonthlyPayment?: number;
  maxMonths?: number;
  zeroInterest?: boolean;
}

export default function ProductFinancingFilter({ 
  onFilterChange, 
  currentFilters, 
  className 
}: ProductFinancingFilterProps) {
  const [isOpen, setIsOpen] = useState(false);

  const handleFilterChange = (key: keyof FinancingFilters, value: any) => {
    const newFilters = { ...currentFilters, [key]: value };
    onFilterChange(newFilters);
  };

  const getActiveFiltersCount = () => {
    let count = 0;
    if (currentFilters.hasFinancing) count++;
    if (currentFilters.maxMonthlyPayment) count++;
    if (currentFilters.maxMonths) count++;
    if (currentFilters.zeroInterest) count++;
    return count;
  };

  const clearFilters = () => {
    onFilterChange({
      hasFinancing: false,
      maxMonthlyPayment: undefined,
      maxMonths: undefined,
      zeroInterest: false,
    });
  };

  const activeCount = getActiveFiltersCount();

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button 
          variant={activeCount > 0 ? "default" : "outline"} 
          size="sm" 
          className={cn("gap-2", className)}
        >
          <CreditCard className="w-4 h-4" />
          Financiación
          {activeCount > 0 && (
            <Badge variant="secondary" className="ml-1 h-5 w-5 p-0 text-xs">
              {activeCount}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      
      <DropdownMenuContent className="w-56" align="end">
        <DropdownMenuLabel className="flex items-center gap-2">
          <CreditCard className="w-4 h-4" />
          Filtros de Financiación
        </DropdownMenuLabel>
        
        <DropdownMenuSeparator />
        
        <DropdownMenuCheckboxItem
          checked={currentFilters.hasFinancing}
          onCheckedChange={(checked) => handleFilterChange('hasFinancing', checked)}
        >
          Solo productos con financiación
        </DropdownMenuCheckboxItem>
        
        <DropdownMenuCheckboxItem
          checked={currentFilters.zeroInterest || false}
          onCheckedChange={(checked) => handleFilterChange('zeroInterest', checked)}
        >
          Solo planes sin intereses
        </DropdownMenuCheckboxItem>
        
        <DropdownMenuSeparator />
        
        <DropdownMenuLabel className="text-xs text-muted-foreground">
          Cuota mensual máxima
        </DropdownMenuLabel>
        
        <DropdownMenuItem 
          onClick={() => handleFilterChange('maxMonthlyPayment', 25)}
          className={cn(
            "cursor-pointer",
            currentFilters.maxMonthlyPayment === 25 && "bg-primary text-primary-foreground"
          )}
        >
          Hasta €25/mes
        </DropdownMenuItem>
        
        <DropdownMenuItem 
          onClick={() => handleFilterChange('maxMonthlyPayment', 50)}
          className={cn(
            "cursor-pointer",
            currentFilters.maxMonthlyPayment === 50 && "bg-primary text-primary-foreground"
          )}
        >
          Hasta €50/mes
        </DropdownMenuItem>
        
        <DropdownMenuItem 
          onClick={() => handleFilterChange('maxMonthlyPayment', 100)}
          className={cn(
            "cursor-pointer",
            currentFilters.maxMonthlyPayment === 100 && "bg-primary text-primary-foreground"
          )}
        >
          Hasta €100/mes
        </DropdownMenuItem>
        
        <DropdownMenuSeparator />
        
        <DropdownMenuLabel className="text-xs text-muted-foreground">
          Plazo máximo
        </DropdownMenuLabel>
        
        <DropdownMenuItem 
          onClick={() => handleFilterChange('maxMonths', 6)}
          className={cn(
            "cursor-pointer",
            currentFilters.maxMonths === 6 && "bg-primary text-primary-foreground"
          )}
        >
          Hasta 6 meses
        </DropdownMenuItem>
        
        <DropdownMenuItem 
          onClick={() => handleFilterChange('maxMonths', 12)}
          className={cn(
            "cursor-pointer",
            currentFilters.maxMonths === 12 && "bg-primary text-primary-foreground"
          )}
        >
          Hasta 12 meses
        </DropdownMenuItem>
        
        <DropdownMenuItem 
          onClick={() => handleFilterChange('maxMonths', 24)}
          className={cn(
            "cursor-pointer",
            currentFilters.maxMonths === 24 && "bg-primary text-primary-foreground"
          )}
        >
          Hasta 24 meses
        </DropdownMenuItem>
        
        {activeCount > 0 && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={clearFilters} className="text-red-600 cursor-pointer">
              Limpiar filtros
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * Hook para aplicar filtros de financiación a una lista de productos
 */
export function useFinancingFilter(products: any[], filters: FinancingFilters) {
  if (!filters.hasFinancing && !filters.maxMonthlyPayment && !filters.maxMonths && !filters.zeroInterest) {
    return products; // No hay filtros activos
  }

  return products.filter(product => {
    const price = parseFloat(product.priceEur || product.price || '0');
    
    // Verificar si el producto califica para financiación
    if (filters.hasFinancing && price < 200) {
      return false; // Precio mínimo para financiación
    }

    // Simular cálculo de mejor plan (similar al componente)
    const bestPlan = getBestFinancingPlanForFilter(price);
    
    if (!bestPlan && filters.hasFinancing) {
      return false; // No tiene financiación disponible
    }

    if (!bestPlan) {
      return true; // Si no se requiere financiación, mostrar todos
    }

    // Filtrar por cuota mensual máxima
    if (filters.maxMonthlyPayment && bestPlan.monthlyPayment > filters.maxMonthlyPayment) {
      return false;
    }

    // Filtrar por plazo máximo
    if (filters.maxMonths && bestPlan.months > filters.maxMonths) {
      return false;
    }

    // Filtrar por sin intereses
    if (filters.zeroInterest && bestPlan.interestRate > 0) {
      return false;
    }

    return true;
  });
}

// Función auxiliar para el filtro (simplificada)
function getBestFinancingPlanForFilter(price: number) {
  const plans = [
    { months: 3, interestRate: 0, minAmount: 200, maxAmount: 2000 },
    { months: 6, interestRate: 9, minAmount: 200, maxAmount: 5000 },
    { months: 12, interestRate: 12, minAmount: 300, maxAmount: 10000 },
    { months: 18, interestRate: 15, minAmount: 500, maxAmount: 15000 },
    { months: 24, interestRate: 18, minAmount: 1000, maxAmount: 25000 },
  ];

  const availablePlans = plans.filter(p => price >= p.minAmount && price <= p.maxAmount);
  
  if (availablePlans.length === 0) return null;

  // Retornar el plan con menor cuota mensual
  let bestPlan = availablePlans[0];
  let lowestPayment = calculateSimplePayment(price, bestPlan.interestRate, bestPlan.months);

  for (const plan of availablePlans) {
    const payment = calculateSimplePayment(price, plan.interestRate, plan.months);
    if (payment < lowestPayment) {
      lowestPayment = payment;
      bestPlan = plan;
    }
  }

  return {
    ...bestPlan,
    monthlyPayment: lowestPayment
  };
}

function calculateSimplePayment(price: number, rate: number, months: number) {
  const principal = price * 0.85; // Asumiendo 15% de enganche
  if (rate === 0) return principal / months;
  
  const monthlyRate = rate / 100 / 12;
  const factor = Math.pow(1 + monthlyRate, months);
  return (principal * monthlyRate * factor) / (factor - 1);
}