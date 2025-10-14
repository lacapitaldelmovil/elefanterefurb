import { Product } from "@shared/schema";
import { Heart, Star, Shield, Package, GitCompareArrows, Check, ShoppingCart, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ToastAction } from "@/components/ui/toast";
import { useCartStore } from "@/lib/cart-store";
import { useComparisonStore } from "@/lib/comparison-store";
import { WishlistButton } from "@/components/ui/wishlist-button";
import { useSwipeGesture } from "@/hooks/use-swipe-gesture";
import { useWishlist } from "@/hooks/use-wishlist";
import { useToast } from "@/hooks/use-toast";
import { usePrice } from "@/hooks/use-price";
import { useRegion } from "@/hooks/use-region";
import { getPriceForRegion } from "@/lib/i18n";
import { Link } from "wouter";
import { cn } from "@/lib/utils";
import { useProductStockUpdates } from "@/hooks/use-stock-monitor";
import { useState, useRef } from "react";

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const { addItem, removeItem } = useCartStore();
  const { 
    addToComparison, 
    removeFromComparison, 
    isInComparison, 
    canAddToComparison 
  } = useComparisonStore();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { toast } = useToast();
  const { format: formatPrice } = usePrice();
  const { region } = useRegion();
  
  // Real-time stock updates for this product
  const { data: updatedProduct } = useProductStockUpdates(product.id);
  
  // Use updated product data if available, fallback to original product
  const currentProduct = updatedProduct || product;

  // Calculate price based on region
  const productPrice = getPriceForRegion(
    parseFloat(currentProduct.priceEur || currentProduct.price || '0'),
    currentProduct.priceMxn ? parseFloat(currentProduct.priceMxn) : null,
    region
  );

  // Visual feedback states
  const [swipeDirection, setSwipeDirection] = useState<'left' | 'right' | null>(null);
  const [undoToastId, setUndoToastId] = useState<string | null>(null);

  const getConditionBadgeClass = (condition: string) => {
    switch (condition) {
      case "A":
        return "condition-a";
      case "B":
        return "condition-b";
      case "C":
        return "condition-c";
      default:
        return "condition-c";
    }
  };

  const getConditionText = (condition: string) => {
    switch (condition) {
      case "A":
        return "Grado A";
      case "B":
        return "Grado B";
      case "C":
        return "Grado C";
      default:
        return "Grado C";
    }
  };

  const getBatteryColor = (health: number) => {
    if (health >= 90) return "bg-green-500";
    if (health >= 80) return "bg-yellow-500";
    return "bg-orange-500";
  };

  const getStockStatus = () => {
    const quantity = currentProduct.stockQuantity || 0;
    const threshold = currentProduct.lowStockThreshold || 5;
    
    if (quantity <= 0) return 'out_of_stock';
    if (quantity <= threshold) return 'low_stock';
    return 'in_stock';
  };

  const getStockBadge = () => {
    const status = getStockStatus();
    const quantity = currentProduct.stockQuantity || 0;
    
    switch (status) {
      case 'out_of_stock':
        return { text: 'Agotado', variant: 'destructive' as const, color: 'text-red-600' };
      case 'low_stock':
        return { text: `Solo ${quantity} disponibles`, variant: 'secondary' as const, color: 'text-yellow-600' };
      default:
        return { text: 'En Stock', variant: 'default' as const, color: 'text-green-600' };
    }
  };

  const isOutOfStock = () => {
    return (currentProduct.stockQuantity || 0) <= 0;
  };

  const handleAddToCart = (e?: React.MouseEvent, showUndo = false) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    
    if (isOutOfStock()) {
      toast({
        title: "Producto agotado",
        description: "Este producto no está disponible en este momento",
        variant: "destructive",
      });
      return;
    }
    
    addItem(product);
    
    if (showUndo) {
      const toastResponse = toast({
        title: "¡Agregado al carrito!",
        description: `${product.name} se agregó al carrito`,
        action: (
          <ToastAction
            altText="Deshacer"
            onClick={() => {
              // Real undo functionality - actually remove the item from cart
              removeItem(product.id);
              toast({
                title: "Producto eliminado",
                description: `${product.name} se eliminó del carrito`,
              });
            }}
          >
            Deshacer
          </ToastAction>
        ),
      });
      setUndoToastId(toastResponse.id);
    } else {
      toast({
        title: "¡Agregado al carrito!",
        description: `${product.name} se agregó al carrito`,
      });
    }
  };

  const handleWishlistToggle = () => {
    toggleWishlist(product.id);
  };

  // Swipe gesture handlers
  const handleSwipeRight = () => {
    if (isOutOfStock()) return;
    setSwipeDirection('right');
    setTimeout(() => setSwipeDirection(null), 300);
    handleAddToCart(undefined, true);
  };

  const handleSwipeLeft = () => {
    setSwipeDirection('left');
    setTimeout(() => setSwipeDirection(null), 300);
    handleWishlistToggle();
  };

  // Setup swipe gesture
  const { ref: swipeRef } = useSwipeGesture<HTMLDivElement>({
    onSwipeLeft: handleSwipeLeft,
    onSwipeRight: handleSwipeRight,
    minDistance: 80,
    maxTime: 500,
  });

  const handleCompareToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (isInComparison(product.id)) {
      removeFromComparison(product.id);
    } else if (canAddToComparison()) {
      addToComparison(product);
    }
  };

  const isProductInComparison = isInComparison(product.id);
  const canCompare = canAddToComparison();
  const isCompareDisabled = !isProductInComparison && !canCompare;

  return (
    <Card 
      ref={swipeRef}
      className={cn(
        "phone-card overflow-hidden shadow-lg hover:shadow-xl cursor-pointer group relative transition-all duration-300",
        swipeDirection === 'right' && "bg-green-50 border-green-200",
        swipeDirection === 'left' && "bg-red-50 border-red-200"
      )} 
      data-testid={`card-product-${product.id}`}
    >
      {/* Swipe feedback overlays */}
      <div 
        className={cn(
          "absolute inset-0 z-10 pointer-events-none transition-all duration-300 flex items-center justify-start pl-8",
          swipeDirection === 'right' ? "opacity-100" : "opacity-0"
        )}
        data-testid={`gesture-swipe-add-${product.id}`}
      >
        <div className="bg-green-500 text-white rounded-full p-3 animate-bounce">
          <ShoppingCart className="w-6 h-6" />
        </div>
      </div>
      
      <div 
        className={cn(
          "absolute inset-0 z-10 pointer-events-none transition-all duration-300 flex items-center justify-end pr-8",
          swipeDirection === 'left' ? "opacity-100" : "opacity-0"
        )}
        data-testid={`gesture-swipe-wishlist-${product.id}`}
      >
        <div className={cn(
          "rounded-full p-3 animate-bounce transition-colors duration-200",
          isInWishlist(product.id) 
            ? "bg-gray-500 text-white" 
            : "bg-red-500 text-white"
        )}>
          <Heart className={cn(
            "w-6 h-6 transition-all duration-200",
            isInWishlist(product.id) && "fill-current"
          )} />
        </div>
      </div>

      <Link href={`/product/${product.id}`}>
        <div className="relative">
          <img
            src={product.images[0]}
            alt={`${product.name} refurbished`}
            className="w-full h-64 object-cover group-hover:scale-105 transition-transform duration-300"
            data-testid={`img-product-${product.id}`}
          />
          <div className="absolute top-3 left-3 flex flex-col gap-2">
            <Badge className={cn("text-xs font-medium border", getConditionBadgeClass(product.condition))}>
              {getConditionText(product.condition)}
            </Badge>
            <Badge 
              variant={getStockBadge().variant}
              className="text-xs font-medium"
              data-testid={`badge-stock-${product.id}`}
            >
              {getStockBadge().text}
            </Badge>
            {isProductInComparison && (
              <Badge 
                variant="secondary"
                className="text-xs font-medium bg-blue-100 text-blue-800 border-blue-200"
                data-testid={`badge-comparison-${product.id}`}
              >
                <Check className="w-3 h-3 mr-1" />
                En comparación
              </Badge>
            )}
          </div>
          <div className="absolute top-3 right-3">
            <div className="bg-card/80 hover:bg-card rounded-full backdrop-blur-sm">
              <WishlistButton 
                productId={product.id}
                variant="ghost"
                size="sm"
                className="p-2 rounded-full min-w-[44px] min-h-[44px]"
              />
            </div>
          </div>
        </div>
        
        <CardContent className="p-6">
          <div className="flex items-start justify-between mb-2">
            <h3 className="text-lg font-semibold text-foreground" data-testid={`text-product-name-${product.id}`}>
              {product.name}
            </h3>
            <span className="text-xl font-bold text-foreground" data-testid={`text-price-${product.id}`}>
              {formatPrice(productPrice)}
            </span>
          </div>
          
          <p className="text-sm text-muted-foreground mb-3" data-testid={`text-product-specs-${product.id}`}>
            {product.storage} • {product.color}
          </p>
          
          <div className="flex items-center space-x-4 mb-4">
            <div className="flex items-center">
              <div className={cn("w-3 h-3 rounded-full mr-2", getBatteryColor(product.batteryHealth))}></div>
              <span className="text-xs text-muted-foreground" data-testid={`text-battery-${product.id}`}>
                Batería {product.batteryHealth}%
              </span>
            </div>
            <div className="flex items-center">
              <Shield className="w-4 h-4 text-secondary mr-1" />
              <span className="text-xs text-muted-foreground">Garantía 12m</span>
            </div>
          </div>
          
          <div className="space-y-2">
            <Button
              className={cn(
                "w-full py-3 rounded-lg font-semibold transition-colors",
                isOutOfStock() 
                  ? "bg-gray-300 hover:bg-gray-300 text-gray-600 cursor-not-allowed"
                  : "bg-primary hover:bg-primary/90 text-primary-foreground"
              )}
              onClick={handleAddToCart}
              disabled={isOutOfStock()}
              data-testid={`button-add-cart-${product.id}`}
            >
              {isOutOfStock() ? 'Agotado' : 'Añadir al carrito'}
            </Button>
            
            <Button
              variant={isProductInComparison ? "default" : "outline"}
              size="sm"
              className={cn(
                "w-full transition-colors",
                isProductInComparison 
                  ? "bg-blue-600 hover:bg-blue-700 text-white" 
                  : "border-blue-600 text-blue-600 hover:bg-blue-50",
                isCompareDisabled && "opacity-50 cursor-not-allowed"
              )}
              onClick={handleCompareToggle}
              disabled={isCompareDisabled}
              data-testid={`button-compare-${product.id}`}
            >
              {isProductInComparison ? (
                <>
                  <Check className="w-4 h-4 mr-2" />
                  En comparación
                </>
              ) : (
                <>
                  <GitCompareArrows className="w-4 h-4 mr-2" />
                  {canCompare ? 'Comparar' : 'Comparación llena'}
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Link>
    </Card>
  );
}
