import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Minus, Plus, Heart, Share2, Shield, Truck, ArrowLeft } from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useCartStore } from "@/lib/cart-store";
import { Product, Review } from "@shared/schema";
import ReviewCard from "@/components/reviews/review-card";
import { cn } from "@/lib/utils";

export default function ProductDetail() {
  const { id } = useParams();
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const { addItem } = useCartStore();

  const { data: product, isLoading } = useQuery<Product>({
    queryKey: ["/api/products", id],
    enabled: !!id,
  });

  const { data: reviews = [] } = useQuery<Review[]>({
    queryKey: ["/api/reviews"],
    select: (data) => data.filter(review => review.productId === id),
    enabled: !!id,
  });

  if (isLoading || !product) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse">
            <div className="h-8 bg-muted rounded mb-8 w-32"></div>
            <div className="grid lg:grid-cols-2 gap-12">
              <div className="space-y-4">
                <div className="w-full h-96 bg-muted rounded-lg"></div>
                <div className="flex space-x-4">
                  {Array.from({ length: 3 }, (_, i) => (
                    <div key={i} className="w-20 h-20 bg-muted rounded-lg"></div>
                  ))}
                </div>
              </div>
              <div className="space-y-6">
                <div className="h-8 bg-muted rounded w-3/4"></div>
                <div className="h-6 bg-muted rounded w-1/2"></div>
                <div className="h-16 bg-muted rounded"></div>
                <div className="h-12 bg-muted rounded w-32"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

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
        return "Grado A - Como nuevo";
      case "B":
        return "Grado B - Muy bueno";
      case "C":
        return "Grado C - Bueno";
      default:
        return "Grado C - Bueno";
    }
  };

  const getBatteryColor = (health: number) => {
    if (health >= 90) return "bg-green-500";
    if (health >= 80) return "bg-yellow-500";
    return "bg-orange-500";
  };

  const handleAddToCart = () => {
    for (let i = 0; i < quantity; i++) {
      addItem(product);
    }
  };

  const averageRating = reviews.length > 0 
    ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length 
    : 0;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back button */}
        <Link href="/catalog">
          <Button variant="ghost" className="mb-8" data-testid="button-back">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Volver al catálogo
          </Button>
        </Link>

        <div className="grid lg:grid-cols-2 gap-12">
          {/* Product Images */}
          <div className="space-y-4">
            <div className="relative">
              <img
                src={product.images[selectedImage]}
                alt={product.name}
                className="w-full h-96 object-cover rounded-lg"
                data-testid="img-product-main"
              />
              <div className="absolute top-4 left-4">
                <Badge className={cn("text-xs font-medium border", getConditionBadgeClass(product.condition))}>
                  {getConditionText(product.condition)}
                </Badge>
              </div>
            </div>
            
            {/* Thumbnail images */}
            <div className="flex space-x-4">
              {product.images.map((image, index) => (
                <button
                  key={index}
                  onClick={() => setSelectedImage(index)}
                  className={cn(
                    "w-20 h-20 rounded-lg overflow-hidden border-2",
                    selectedImage === index ? "border-primary" : "border-transparent"
                  )}
                  data-testid={`button-image-${index}`}
                >
                  <img
                    src={image}
                    alt={`${product.name} view ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Product Info */}
          <div className="space-y-6">
            <div>
              <h1 className="text-3xl font-bold text-foreground mb-2" data-testid="text-product-name">
                {product.name}
              </h1>
              <p className="text-lg text-muted-foreground" data-testid="text-product-specs">
                {product.storage} • {product.color}
              </p>
            </div>

            {/* Rating */}
            {reviews.length > 0 && (
              <div className="flex items-center space-x-2">
                <div className="flex items-center space-x-1">
                  {Array.from({ length: 5 }, (_, i) => (
                    <svg
                      key={i}
                      className={cn(
                        "w-4 h-4",
                        i < Math.round(averageRating) ? "text-yellow-400 fill-current" : "text-gray-300"
                      )}
                      viewBox="0 0 20 20"
                    >
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                  ))}
                </div>
                <span className="text-sm text-muted-foreground" data-testid="text-review-count">
                  {averageRating.toFixed(1)} ({reviews.length} reseñas)
                </span>
              </div>
            )}

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-3xl font-bold text-foreground" data-testid="text-product-price">
                    €{product.price}
                  </span>
                  {product.originalPrice && (
                    <span className="text-lg text-muted-foreground line-through ml-2" data-testid="text-original-price">
                      €{product.originalPrice}
                    </span>
                  )}
                </div>
                <div className="flex items-center space-x-2">
                  <Button variant="ghost" size="sm" data-testid="button-favorite">
                    <Heart className="w-5 h-5" />
                  </Button>
                  <Button variant="ghost" size="sm" data-testid="button-share">
                    <Share2 className="w-5 h-5" />
                  </Button>
                </div>
              </div>

              {/* Device condition details */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Estado de la batería:</span>
                  <div className="flex items-center space-x-2">
                    <div className={cn("w-3 h-3 rounded-full", getBatteryColor(product.batteryHealth))}></div>
                    <span className="font-medium" data-testid="text-battery-health">{product.batteryHealth}%</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Condición:</span>
                  <span className="font-medium" data-testid="text-condition">{getConditionText(product.condition)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Garantía:</span>
                  <span className="font-medium">12 meses</span>
                </div>
              </div>

              {/* Description */}
              {product.description && (
                <div>
                  <h3 className="font-semibold text-foreground mb-2">Descripción</h3>
                  <p className="text-muted-foreground" data-testid="text-description">
                    {product.description}
                  </p>
                </div>
              )}

              {/* Specs */}
              {product.specs && (
                <div>
                  <h3 className="font-semibold text-foreground mb-2">Especificaciones</h3>
                  <div className="space-y-2">
                    {Object.entries(product.specs as Record<string, string | number>).map(([key, value]) => (
                      <div key={key} className="flex items-center justify-between">
                        <span className="text-muted-foreground capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}:</span>
                        <span className="font-medium" data-testid={`text-spec-${key}`}>{String(value)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Quantity selector */}
              <div className="flex items-center space-x-4">
                <span className="text-muted-foreground">Cantidad:</span>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    disabled={quantity <= 1}
                    data-testid="button-decrease-quantity"
                  >
                    <Minus className="w-4 h-4" />
                  </Button>
                  <span className="w-12 text-center font-medium" data-testid="text-quantity">
                    {quantity}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setQuantity(quantity + 1)}
                    data-testid="button-increase-quantity"
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* Add to cart */}
              <Button
                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground py-4 rounded-lg text-lg font-semibold transition-colors"
                onClick={handleAddToCart}
                data-testid="button-add-to-cart"
              >
                Añadir al carrito - €{(parseFloat(product.price) * quantity).toFixed(2)}
              </Button>

              {/* Trust indicators */}
              <div className="flex items-center space-x-6 py-4 border-t border-border">
                <div className="flex items-center space-x-2">
                  <Shield className="w-5 h-5 text-secondary" />
                  <span className="text-sm text-muted-foreground">Garantía 12 meses</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Truck className="w-5 h-5 text-secondary" />
                  <span className="text-sm text-muted-foreground">Envío gratis</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Reviews Section */}
        {reviews.length > 0 && (
          <div className="mt-16">
            <h2 className="text-2xl font-bold text-foreground mb-8" data-testid="text-reviews-title">
              Reseñas de clientes ({reviews.length})
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {reviews.map((review) => (
                <ReviewCard key={review.id} review={review} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
