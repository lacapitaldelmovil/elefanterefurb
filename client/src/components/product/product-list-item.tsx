import { Product } from "@shared/schema";
import { Heart, Star, Shield, Package, GitCompareArrows, Check, ShoppingCart, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useCartStore } from "@/lib/cart-store";
import { useComparisonStore } from "@/lib/comparison-store";
import { WishlistButton } from "@/components/ui/wishlist-button";
import { useWishlist } from "@/hooks/use-wishlist";
import { useToast } from "@/hooks/use-toast";
import { usePrice } from "@/hooks/use-price";
import { useRegion } from "@/hooks/use-region";
import { getPriceForRegion } from "@/lib/i18n";
import { isProductInStock } from "@/lib/product-stock";
import ProductFinancingBadge from "@/components/product/product-financing-badge";
import { Link } from "wouter";
import { cn } from "@/lib/utils";
import { useProductStockUpdates } from "@/hooks/use-stock-monitor";

interface ProductListItemProps {
  product: Product;
}

export default function ProductListItem({ product }: ProductListItemProps) {
  const { addItem } = useCartStore();
  const { 
    addToComparison, 
    removeFromComparison, 
    isInComparison, 
    canAddToComparison 
  } = useComparisonStore();
  const { isInWishlist } = useWishlist();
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

  const originalPrice = currentProduct.originalPriceEur || currentProduct.originalPrice;
  const originalPriceFormatted = originalPrice ? getPriceForRegion(
    parseFloat(originalPrice),
    currentProduct.originalPriceMxn ? parseFloat(currentProduct.originalPriceMxn) : null,
    region
  ) : null;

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
    const quantity = currentProduct?.stockQuantity || 0;
    const threshold = currentProduct?.lowStockThreshold || 5;
    
    if (quantity <= 0) return 'out_of_stock';
    if (quantity <= threshold) return 'low_stock';
    return 'in_stock';
  };

  const getStockBadge = () => {
    const status = getStockStatus();
    const quantity = currentProduct?.stockQuantity || 0;
    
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
    return (currentProduct?.stockQuantity || 0) <= 0;
  };

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isProductInStock(currentProduct)) {
      toast({
        title: "Producto agotado",
        description: "Este producto no está disponible en este momento",
        variant: "destructive",
      });
      return;
    }

    addItem(product);
    toast({
      title: "¡Agregado al carrito!",
      description: `${product.name} se agregó al carrito`,
    });
  };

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
    <Card className="overflow-hidden hover:shadow-lg transition-shadow duration-300 h-full">
      <Link href={`/product/${product.id}`} className="block h-full">
        <CardContent className="p-4 sm:p-6 h-full">
          <div className="flex flex-col md:flex-row gap-4 sm:gap-6 h-full">
            {/* Product Image */}
            <div className="relative flex-shrink-0">
              <div className="w-full md:w-48 h-48 sm:h-52 relative rounded-lg overflow-hidden bg-gray-50">
                <img
                  src={product.images?.[0] || 'https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-1.jpg'}
                  alt={`${product.name} refurbished`}
                  className="w-full h-full object-contain hover:scale-105 transition-transform duration-300"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.src = 'https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-1.jpg';
                  }}
                />
                <div className="absolute top-3 left-3">
                  <Badge className={cn("text-xs font-medium border", getConditionBadgeClass(currentProduct.condition))}>
                    {getConditionText(currentProduct.condition)}
                  </Badge>
                </div>
                <div className="absolute top-3 right-3">
                  <Badge 
                    variant={getStockBadge().variant}
                    className="text-xs font-medium"
                  >
                    {getStockBadge().text}
                  </Badge>
                </div>
              </div>
            </div>

            {/* Product Info */}
            <div className="flex-1 min-w-0">
              <div className="flex flex-col h-full">
                {/* Header */}
                <div className="flex-1">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="min-w-0 flex-1">
                      <h3 className="text-lg sm:text-xl font-semibold text-foreground truncate">
                        {product.name}
                      </h3>
                      <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                        {currentProduct.storage} • {currentProduct.color}
                      </p>
                    </div>
                    <div className="flex-shrink-0 ml-4">
                      <WishlistButton 
                        productId={product.id}
                        variant="ghost"
                        size="sm"
                        className="p-2 rounded-full"
                      />
                    </div>
                  </div>

                  {/* Description */}
                  {product.description && (
                    <p className="text-xs sm:text-sm text-muted-foreground mb-4 line-clamp-2">
                      {product.description}
                    </p>
                  )}

                  {/* Specs */}
                  <div className="grid grid-cols-2 gap-3 sm:gap-4 mb-4 text-xs sm:text-sm">
                    <div className="flex items-center">
                      <div className={cn("w-3 h-3 rounded-full mr-2", getBatteryColor(product.batteryHealth))}></div>
                      <span className="text-muted-foreground">
                        Batería {product.batteryHealth}%
                      </span>
                    </div>
                    <div className="flex items-center">
                      <Shield className="w-4 h-4 text-secondary mr-2" />
                      <span className="text-muted-foreground">Garantía 12m</span>
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-4 border-t">
                  {/* Price and Financing */}
                  <div className="flex-1">
                    <div className="flex items-baseline space-x-2 mb-2">
                      <span className="text-xl sm:text-2xl font-bold text-foreground">
                        {formatPrice(productPrice)}
                      </span>
                      {originalPriceFormatted && (
                        <span className="text-sm sm:text-base text-muted-foreground line-through">
                          {formatPrice(originalPriceFormatted)}
                        </span>
                      )}
                    </div>
                    <ProductFinancingBadge 
                      price={productPrice} 
                      variant="inline"
                      className="text-sm"
                    />
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    <Button
                      variant={isProductInComparison ? "default" : "outline"}
                      size="sm"
                      className={cn(
                        "transition-colors",
                        isProductInComparison 
                          ? "bg-blue-600 hover:bg-blue-700 text-white" 
                          : "border-blue-600 text-blue-600 hover:bg-blue-50",
                        isCompareDisabled && "opacity-50 cursor-not-allowed"
                      )}
                      onClick={handleCompareToggle}
                      disabled={isCompareDisabled}
                    >
                      {isProductInComparison ? (
                        <Check className="w-4 h-4" />
                      ) : (
                        <GitCompareArrows className="w-4 h-4" />
                      )}
                    </Button>

                    <Button
                      className={cn(
                        "transition-colors",
                        isOutOfStock() 
                          ? "bg-gray-300 hover:bg-gray-300 text-gray-600 cursor-not-allowed"
                          : "bg-primary hover:bg-primary/90 text-primary-foreground"
                      )}
                      onClick={handleAddToCart}
                      disabled={isOutOfStock()}
                    >
                      {isOutOfStock() ? (
                        <>
                          <Package className="w-4 h-4 mr-2" />
                          Agotado
                        </>
                      ) : (
                        <>
                          <ShoppingCart className="w-4 h-4 mr-2" />
                          Añadir
                        </>
                      )}
                    </Button>

                    <Button variant="ghost" size="sm" className="p-2">
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Link>
    </Card>
  );
}