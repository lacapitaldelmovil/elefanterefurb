import { X, Minus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCartStore } from "@/lib/cart-store";
import { Link } from "wouter";

export default function CartDrawer() {
  const { items, isOpen, removeItem, updateQuantity, setCartOpen, getTotal, clearCart } = useCartStore();

  if (!isOpen) return null;

  const total = getTotal();

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 z-40"
        onClick={() => setCartOpen(false)}
      />
      
      {/* Drawer */}
      <div className="fixed inset-y-0 right-0 w-full max-w-md bg-card border-l border-border shadow-xl z-50 flex flex-col">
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
                      €{item.product.price}
                    </p>
                    
                    <div className="flex items-center mt-2 space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                        data-testid={`button-decrease-${item.product.id}`}
                      >
                        <Minus className="w-4 h-4" />
                      </Button>
                      <span className="w-8 text-center" data-testid={`text-quantity-${item.product.id}`}>
                        {item.quantity}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                        data-testid={`button-increase-${item.product.id}`}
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
                <span data-testid="text-cart-total">€{total.toFixed(2)}</span>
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
