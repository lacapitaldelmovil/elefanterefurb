import { useRegion } from "./use-region";
import { formatPrice } from "@/lib/i18n";

export function usePrice() {
  const { currency } = useRegion();

  const format = (price: string | number, withDecimals = false): string => {
    const numPrice = typeof price === 'string' ? parseFloat(price) : price;
    if (isNaN(numPrice)) return formatPrice(0, currency);
    
    return formatPrice(numPrice, currency);
  };

  return { format, currency };
}
