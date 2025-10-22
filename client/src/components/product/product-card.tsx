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
import { isProductInStock } from "@/lib/product-stock";
import { usePrice } from "@/hooks/use-price";
import { useRegion } from "@/hooks/use-region";
import { getPriceForRegion } from "@/lib/i18n";
import ProductImageGallery from "@/components/product/product-image-gallery";
import ProductFinancingBadge from "@/components/product/product-financing-badge";
import { Link } from "wouter";
import { cn } from "@/lib/utils";
import { useProductStockUpdates } from "@/hooks/use-stock-monitor";
import { useState, useRef, memo, useMemo, useCallback } from "react";

interface ProductCardProps {
  product: Product;
}

function ProductCard({ product }: ProductCardProps) {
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
  
  // Real-time stock updates for this product (deshabilitado temporalmente para mejorar rendimiento)
  // const { data: updatedProduct } = useProductStockUpdates(product.id);
  
  // Use product data directly (optimización)
  const currentProduct = product;

  // Memoizar cálculo de precio para evitar recálculos
  const productPrice = useMemo(() => getPriceForRegion(
    parseFloat(currentProduct.priceEur || currentProduct.price || '0'),
    currentProduct.priceMxn ? parseFloat(currentProduct.priceMxn) : null,
    region
  ), [currentProduct.priceEur, currentProduct.price, currentProduct.priceMxn, region]);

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
    if (health >= 90) return "bg-accent";
    if (health >= 80) return "bg-secondary";
    return "bg-muted-foreground";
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
        return { text: 'Agotado', variant: 'destructive' as const, color: 'text-destructive' };
      case 'low_stock':
        return { text: `Solo ${quantity} disponibles`, variant: 'secondary' as const, color: 'text-secondary' };
      default:
        return { text: 'En Stock', variant: 'default' as const, color: 'text-accent' };
    }
  };

  const isOutOfStock = () => {
    return (currentProduct.stockQuantity || 0) <= 0;
  };

  const handleAddToCart = useCallback((e?: React.MouseEvent, showUndo = false) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    
    if (!isProductInStock(currentProduct)) {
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
  }, [currentProduct, product, addItem, removeItem, toast]);

  const handleWishlistToggle = useCallback(() => {
    toggleWishlist(product.id);
  }, [product.id, toggleWishlist]);

  // Swipe gesture handlers
  const handleSwipeRight = useCallback(() => {
    if (isOutOfStock()) return;
    setSwipeDirection('right');
    setTimeout(() => setSwipeDirection(null), 300);
    handleAddToCart(undefined, true);
  }, [isOutOfStock, handleAddToCart]);

  const handleSwipeLeft = useCallback(() => {
    setSwipeDirection('left');
    setTimeout(() => setSwipeDirection(null), 300);
    handleWishlistToggle();
  }, [handleWishlistToggle]);

  // Setup swipe gesture
  const { ref: swipeRef } = useSwipeGesture<HTMLDivElement>({
    onSwipeLeft: handleSwipeLeft,
    onSwipeRight: handleSwipeRight,
    minDistance: 80,
    maxTime: 500,
  });

  const handleCompareToggle = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (isInComparison(product.id)) {
      removeFromComparison(product.id);
    } else if (canAddToComparison()) {
      addToComparison(product);
    }
  }, [product.id, product, isInComparison, removeFromComparison, canAddToComparison, addToComparison]);

  const isProductInComparison = isInComparison(product.id);
  const canCompare = canAddToComparison();
  const isCompareDisabled = !isProductInComparison && !canCompare;

  return (
    <Card 
      ref={swipeRef}
      className={cn(
        "phone-card w-full overflow-hidden shadow-lg hover:shadow-xl cursor-pointer group relative transition-all duration-300 flex h-full flex-col",
        swipeDirection === 'right' && "bg-accent/10 border-accent/30",
        swipeDirection === 'left' && "bg-destructive/10 border-destructive/30"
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
        <div className="bg-accent text-accent-foreground rounded-full p-3 animate-bounce">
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
            ? "bg-muted-foreground text-muted-foreground-foreground" 
            : "bg-destructive text-destructive-foreground"
        )}>
          <Heart className={cn(
            "w-6 h-6 transition-all duration-200",
            isInWishlist(product.id) && "fill-current"
          )} />
        </div>
      </div>
      <Link href={`/product/${product.id}`} className="flex flex-1 flex-col">
        <div className="relative">
          <div className="h-44 sm:h-56 md:h-64 overflow-hidden">
            <ProductImageGallery
              images={product.images || []}
              productName={product.name}
              productId={product.id}
              className="h-full"
            />
          </div>
          <div className="absolute top-2 left-2 flex flex-col gap-2">
            <Badge className={cn("text-[11px] font-medium border", getConditionBadgeClass(product.condition))}>
              {getConditionText(product.condition)}
            </Badge>
            <Badge 
              variant={getStockBadge().variant}
              className="text-[11px] font-medium"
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
          <div className="absolute top-2 right-2">
            <div className="bg-card/80 hover:bg-card rounded-full backdrop-blur-sm shadow-sm">
              <WishlistButton 
                productId={product.id}
                variant="ghost"
                size="sm"
                className="p-2 rounded-full min-w-[40px] min-h-[40px]"
              />
            </div>
          </div>
        </div>
        
        <CardContent className="p-4 sm:p-6 flex flex-1 flex-col">
          <div className="flex items-start justify-between gap-3 mb-2">
            <h3 className="text-base sm:text-lg font-semibold text-foreground" data-testid={`text-product-name-${product.id}`}>
              {product.name}
            </h3>
            <span className="text-lg sm:text-xl font-bold text-foreground" data-testid={`text-price-${product.id}`}>
              {formatPrice(productPrice)}
            </span>
          </div>
          
          <p className="text-xs sm:text-sm text-muted-foreground mb-3 break-words" data-testid={`text-product-specs-${product.id}`}>
            {product.storage} • {product.color}
          </p>
          
          {/* Opción de financiación */}
          <div className="mb-3">
            <ProductFinancingBadge 
              price={productPrice} 
              variant="compact"
              className="w-fit"
            />
          </div>
          
          <div className="flex flex-wrap items-center gap-3 sm:gap-4 mb-4">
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
          
          <div className="mt-auto space-y-2">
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

// Memoizar componente para evitar re-renders innecesarios
export default memo(ProductCard, (prevProps, nextProps) => {
  // Solo re-renderizar si cambian estos campos críticos
  return prevProps.product.id === nextProps.product.id &&
    prevProps.product.stockQuantity === nextProps.product.stockQuantity &&
    prevProps.product.priceEur === nextProps.product.priceEur &&
    prevProps.product.priceMxn === nextProps.product.priceMxn;
});
