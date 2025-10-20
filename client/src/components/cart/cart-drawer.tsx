import { X, Minus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCartStore } from "@/lib/cart-store";
import { useSwipeGesture } from "@/hooks/use-swipe-gesture";
import { usePrice } from "@/hooks/use-price";
import { useRegion } from "@/hooks/use-region";
import { Link } from "wouter";
import { cn } from "@/lib/utils";
import { useState, useMemo } from "react";
import type { Product } from "@shared/schema";

export default function CartDrawer() {
  const { items, isOpen, removeItem, updateQuantity, setCartOpen, getTotal, clearCart } = useCartStore();
  const { format: formatPrice } = usePrice();
  const { region } = useRegion();
  const [isSwipeClosing, setIsSwipeClosing] = useState(false);
  
  // Function to get unit price based on region
  const getUnitPrice = useMemo(() => (product: Product): number => {
    const priceEur = typeof product.priceEur === 'number' 
      ? product.priceEur 
      : parseFloat(String(product.priceEur || product.price || '0'));
    
    const priceMxn = product.priceMxn 
      ? (typeof product.priceMxn === 'number' 
          ? product.priceMxn 
          : parseFloat(String(product.priceMxn)))
      : null;
    
    const price = region === 'mexico' && priceMxn !== null ? priceMxn : priceEur;
    return Number.isFinite(price) ? price : 0;
  }, [region]);

  // Handle swipe-to-close gestures with edge detection
  const handleSwipeClose = (touchInfo: { startX: number; startY: number; endX: number; endY: number; deltaX: number; deltaY: number }) => {
    // Only close if gesture started near right edge (within 50px of right side)
    if (touchInfo.startX > window.innerWidth - 50) {
      setIsSwipeClosing(true);
      setTimeout(() => {
        setCartOpen(false);
        setIsSwipeClosing(false);
      }, 200);
    }
  };

  const { ref: swipeRef } = useSwipeGesture<HTMLDivElement>({
    onSwipeRight: handleSwipeClose, // Right swipe to close (edge-restricted)
    minDistance: 60,
    maxTime: 800,
  });

  if (!isOpen) return null;

  const total = getTotal();

  return (
    <>
      {/* Drawer */}
      <div 
        ref={swipeRef}
        className={cn(
          "fixed inset-y-0 right-0 w-full max-w-md bg-card border-l border-border shadow-xl z-50 flex flex-col transition-transform duration-200",
          isSwipeClosing && "transform translate-x-full"
        )}
      >
        {/* Header */}
        <div className="p-6 border-b border-border">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-foreground" data-testid="text-cart-title">
              Carrito de compras
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCartOpen(false)}
              data-testid="button-close-cart"
              data-testid-alt="button-close-gesture"
              className="min-w-[44px] min-h-[44px] p-2"
            >
              <X className="w-6 h-6" />
            </Button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {items.length === 0 ? (
            <div className="p-6 text-center">
              <p className="text-muted-foreground mb-4" data-testid="text-empty-cart">
                Tu carrito está vacío
              </p>
              <Button onClick={() => setCartOpen(false)} data-testid="button-continue-shopping">
                <Link href="/catalog">Continuar comprando</Link>
              </Button>
            </div>
          ) : (
            <div className="p-6 space-y-4">
              {items.map((item) => (
                <div
                  key={item.product.id}
                  className="flex items-center space-x-4 bg-muted rounded-lg p-4"
                  data-testid={`cart-item-${item.product.id}`}
                >
                  <img
                    src={item.product.images[0]}
                    alt={item.product.name}
                    className="w-16 h-16 object-cover rounded"
                    data-testid={`img-cart-${item.product.id}`}
                  />
                  <div className="flex-1">
                    <h3 className="font-medium text-foreground" data-testid={`text-cart-name-${item.product.id}`}>
                      {item.product.name}
                    </h3>
                    <p className="text-sm text-muted-foreground" data-testid={`text-cart-specs-${item.product.id}`}>
                      {item.product.storage} • {item.product.color}
                    </p>
                    <p className="text-sm font-semibold text-foreground" data-testid={`text-cart-price-${item.product.id}`}>
                      {formatPrice(getUnitPrice(item.product))}
                    </p>
                    
                    <div className="flex items-center mt-2 space-x-3">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                        data-testid={`button-decrease-${item.product.id}`}
                        data-testid-alt={`button-cart-quantity-minus-${item.product.id}`}
                        className="min-w-[44px] min-h-[44px] p-3 flex items-center justify-center"
                      >
                        <Minus className="w-4 h-4" />
                      </Button>
                      <span className="min-w-[32px] text-center font-medium text-lg" data-testid={`text-quantity-${item.product.id}`}>
                        {item.quantity}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                        data-testid={`button-increase-${item.product.id}`}
                        data-testid-alt={`button-cart-quantity-plus-${item.product.id}`}
                        className="min-w-[44px] min-h-[44px] p-3 flex items-center justify-center"
                      >
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeItem(item.product.id)}
                    data-testid={`button-remove-${item.product.id}`}
                    className="min-w-[44px] min-h-[44px] p-2 flex items-center justify-center"
                  >
                    <Trash2 className="w-5 h-5 text-muted-foreground hover:text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="p-6 border-t border-border">
            <div className="space-y-4">
              <div className="flex justify-between text-lg font-semibold text-foreground">
                <span>Total:</span>
                <span data-testid="text-cart-total">{formatPrice(total)}</span>
              </div>
              <Link href="/cart">
                <Button
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground py-3 rounded-lg font-semibold transition-colors"
                  onClick={() => setCartOpen(false)}
                  data-testid="button-checkout"
                >
                  Proceder al pago
                </Button>
              </Link>
              <Button
                variant="outline"
                className="w-full py-3 rounded-lg font-semibold transition-colors"
                onClick={() => setCartOpen(false)}
                data-testid="button-continue-shopping-drawer"
              >
                Continuar comprando
              </Button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
