import { useComparisonStore } from "@/lib/comparison-store";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { X, GitCompareArrows, Eye, Trash2, ShoppingCart } from "lucide-react";
import { Link } from "wouter";
import { cn } from "@/lib/utils";
import { useCartStore } from "@/lib/cart-store";
import { Product } from "@shared/schema";

interface ComparisonDrawerProps {
  children: React.ReactNode;
}

export default function ComparisonDrawer({ children }: ComparisonDrawerProps) {
  const { 
    comparisonProducts, 
    removeFromComparison, 
    clearComparison, 
    getComparisonCount,
    isDrawerOpen,
    setDrawerOpen
  } = useComparisonStore();
  
  const { addItem } = useCartStore();
  
  const comparisonCount = getComparisonCount();
  
  const handleRemoveProduct = (productId: string) => {
    removeFromComparison(productId);
  };
  
  const handleClearAll = () => {
    clearComparison();
  };
  
  const handleAddToCart = (product: Product) => {
    addItem(product);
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

  return (
    <Sheet open={isDrawerOpen} onOpenChange={setDrawerOpen}>
      <SheetTrigger asChild>
        {children}
      </SheetTrigger>
      <SheetContent side="right" className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <GitCompareArrows className="w-5 h-5" />
            Comparación de productos
            {comparisonCount > 0 && (
              <Badge variant="secondary" className="ml-2">
                {comparisonCount}
              </Badge>
            )}
          </SheetTitle>
          <SheetDescription>
            Compara hasta 3 productos para encontrar el iPhone perfecto para ti.
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-4">
          {comparisonCount === 0 ? (
            <div className="text-center py-12">
              <GitCompareArrows className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">
                No hay productos para comparar
              </h3>
              <p className="text-muted-foreground text-sm">
                Añade productos desde el catálogo o las páginas de detalle para comenzar tu comparación.
              </p>
            </div>
          ) : (
            <>
              {/* Selected Products */}
              <div className="space-y-3">
                {comparisonProducts.map((product) => (
                  <Card 
                    key={product.id} 
                    className="relative overflow-hidden hover:shadow-md transition-shadow"
                    data-testid={`comparison-item-${product.id}`}
                  >
                    <CardContent className="p-4">
                      <div className="flex space-x-3">
                        <div className="relative">
                          <img
                            src={product.images[0]}
                            alt={product.name}
                            className="w-16 h-16 object-cover rounded-lg"
                            data-testid={`comparison-img-${product.id}`}
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-semibold text-sm text-foreground truncate" data-testid={`comparison-name-${product.id}`}>
                            {product.name}
                          </h4>
                          <p className="text-xs text-muted-foreground">
                            {product.storage} • {product.color}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {getConditionText(product.condition)}
                          </p>
                          <p className="font-bold text-sm text-foreground mt-1" data-testid={`comparison-price-${product.id}`}>
                            €{product.price}
                          </p>
                        </div>
                        <div className="flex flex-col space-y-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground"
                            onClick={() => handleRemoveProduct(product.id)}
                            data-testid={`button-remove-comparison-${product.id}`}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground"
                            onClick={() => handleAddToCart(product)}
                            data-testid={`button-add-cart-comparison-${product.id}`}
                          >
                            <ShoppingCart className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Action Buttons */}
              <div className="space-y-3 pt-4 border-t">
                <Link href="/comparison">
                  <Button 
                    className="w-full" 
                    size="lg"
                    onClick={() => setDrawerOpen(false)}
                    data-testid="button-view-comparison"
                  >
                    <Eye className="w-4 h-4 mr-2" />
                    Ver comparación detallada
                  </Button>
                </Link>
                
                <Button 
                  variant="outline" 
                  className="w-full" 
                  size="sm"
                  onClick={handleClearAll}
                  data-testid="button-clear-comparison"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Limpiar todo
                </Button>
              </div>

              {/* Progress indicator */}
              <div className="pt-4 border-t">
                <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
                  <span>Productos seleccionados</span>
                  <span>{comparisonCount}/3</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div 
                    className="bg-primary h-2 rounded-full transition-all duration-300"
                    style={{ width: `${(comparisonCount / 3) * 100}%` }}
                  />
                </div>
                {comparisonCount < 3 && (
                  <p className="text-xs text-muted-foreground mt-2">
                    Puedes añadir {3 - comparisonCount} producto{3 - comparisonCount > 1 ? 's' : ''} más
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}