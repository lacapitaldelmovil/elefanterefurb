import { Link } from "wouter";
import { Heart, ArrowLeft, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useWishlist } from "@/hooks/use-wishlist";
import { useAuth } from "@/hooks/use-auth";
import { useCartStore } from "@/lib/cart-store";
import { WishlistButton } from "@/components/ui/wishlist-button";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { Product } from "@shared/schema";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { isProductInStock } from "@/lib/product-stock";

export default function Wishlist() {
  const { user } = useAuth();
  const { wishlistItems, isLoading: wishlistLoading } = useWishlist();
  const { addItem } = useCartStore();
  const { toast } = useToast();

  // Fetch product details for wishlist items
  const { data: products = [], isLoading: productsLoading } = useQuery<Product[]>({
    queryKey: ["/api/products"],
    enabled: wishlistItems.length > 0,
  });

  const isLoading = wishlistLoading || productsLoading;

  if (!user) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Link href="/catalog">
            <Button variant="ghost" className="mb-8" data-testid="button-back">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Volver al catálogo
            </Button>
          </Link>

          <div className="text-center py-16">
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-6">
              <Heart className="w-8 h-8 text-muted-foreground" />
            </div>
            <h1 className="text-2xl font-bold text-foreground mb-2" data-testid="text-auth-required-title">
              Inicia sesión para ver tus favoritos
            </h1>
            <p className="text-muted-foreground mb-8" data-testid="text-auth-required-description">
              Guarda productos en tu lista de deseos y accede a ellos desde cualquier dispositivo
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/auth">
                <Button data-testid="button-login">
                  Iniciar sesión
                </Button>
              </Link>
              <Link href="/auth">
                <Button variant="outline" data-testid="button-register">
                  Crear cuenta
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Get product details for wishlist items
  const wishlistProducts = products.filter(product => 
    wishlistItems.some(item => item.productId === product.id)
  );

  const getConditionBadgeClass = (condition: string) => {
    switch (condition) {
      case "A": return "condition-a";
      case "B": return "condition-b";
      case "C": return "condition-c";
      default: return "condition-c";
    }
  };

  const getConditionText = (condition: string) => {
    switch (condition) {
      case "A": return "Grado A";
      case "B": return "Grado B";
      case "C": return "Grado C";
      default: return "Grado C";
    }
  };

  const getBatteryColor = (health: number) => {
    if (health >= 90) return "bg-green-500";
    if (health >= 80) return "bg-yellow-500";
    return "bg-orange-500";
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Link href="/catalog">
          <Button variant="ghost" className="mb-8" data-testid="button-back">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Volver al catálogo
          </Button>
        </Link>

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-4" data-testid="text-wishlist-title">
            Mi lista de deseos
          </h1>
          <p className="text-lg text-muted-foreground">
            Productos que has guardado para más tarde
          </p>
        </div>

        {isLoading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }, (_, i) => (
              <Card key={i} className="animate-pulse">
                <div className="w-full h-64 bg-muted-foreground/20"></div>
                <CardContent className="p-6 space-y-4">
                  <div className="h-4 bg-muted-foreground/20 rounded"></div>
                  <div className="h-4 bg-muted-foreground/20 rounded w-3/4"></div>
                  <div className="h-10 bg-muted-foreground/20 rounded"></div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : wishlistProducts.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-6">
              <Heart className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-semibold text-foreground mb-2" data-testid="text-empty-wishlist">
              Tu lista de deseos está vacía
            </h3>
            <p className="text-muted-foreground mb-8">
              Explora nuestro catálogo y guarda los productos que te interesen
            </p>
            <Link href="/catalog">
              <Button data-testid="button-explore-products">
                Explorar productos
              </Button>
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <p className="text-muted-foreground" data-testid="text-wishlist-count">
                {wishlistProducts.length} {wishlistProducts.length === 1 ? 'producto guardado' : 'productos guardados'}
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {wishlistProducts.map((product) => (
                <Card key={product.id} className="overflow-hidden shadow-lg hover:shadow-xl group" data-testid={`wishlist-item-${product.id}`}>
                  <Link href={`/product/${product.id}`}>
                    <div className="relative">
                      <img
                        src={product.images[0]}
                        alt={`${product.name} refurbished`}
                        className="w-full h-48 sm:h-64 object-cover group-hover:scale-105 transition-transform duration-300"
                        data-testid={`img-wishlist-product-${product.id}`}
                      />
                      <div className="absolute top-3 left-3">
                        <Badge className={cn("text-xs font-medium border", getConditionBadgeClass(product.condition))}>
                          {getConditionText(product.condition)}
                        </Badge>
                      </div>
                      <div className="absolute top-3 right-3">
                        <div className="bg-card/80 hover:bg-card rounded-full backdrop-blur-sm">
                          <WishlistButton 
                            productId={product.id}
                            variant="ghost"
                            size="sm"
                            className="p-2 rounded-full"
                          />
                        </div>
                      </div>
                    </div>
                  </Link>
                  
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="text-lg font-semibold text-foreground" data-testid={`text-wishlist-product-name-${product.id}`}>
                        {product.name}
                      </h3>
                      <span className="text-xl font-bold text-foreground" data-testid={`text-wishlist-price-${product.id}`}>
                        €{product.price}
                      </span>
                    </div>
                    
                    <p className="text-sm text-muted-foreground mb-3" data-testid={`text-wishlist-product-specs-${product.id}`}>
                      {product.storage} • {product.color}
                    </p>
                    
                    <div className="flex items-center space-x-4 mb-4">
                      <div className="flex items-center">
                        <div className={cn("w-3 h-3 rounded-full mr-2", getBatteryColor(product.batteryHealth))}></div>
                        <span className="text-xs text-muted-foreground">
                          Batería {product.batteryHealth}%
                        </span>
                      </div>
                    </div>
                    
                    <div className="flex gap-2">
                      <Button
                        className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();

                          if (!isProductInStock(product)) {
                            toast({
                              variant: "destructive",
                              title: "Sin stock",
                              description: "Este producto no está disponible en este momento.",
                            });
                            return;
                          }

                          addItem(product);
                          toast({
                            title: "¡Agregado al carrito!",
                            description: `${product.name} se agregó al carrito`,
                          });
                        }}
                        data-testid={`button-add-cart-wishlist-${product.id}`}
                      >
                        <ShoppingCart className="w-4 h-4 mr-2" />
                        Añadir al carrito
                      </Button>
                      <Link href={`/product/${product.id}`}>
                        <Button variant="outline" data-testid={`button-view-product-${product.id}`}>
                          Ver detalles
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}