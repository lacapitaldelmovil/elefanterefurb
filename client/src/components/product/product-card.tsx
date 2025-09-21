import { Product } from "@shared/schema";
import { Heart, Star, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useCartStore } from "@/lib/cart-store";
import { Link } from "wouter";
import { cn } from "@/lib/utils";

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const { addItem } = useCartStore();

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

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addItem(product);
  };

  return (
    <Card className="phone-card overflow-hidden shadow-lg hover:shadow-xl cursor-pointer group" data-testid={`card-product-${product.id}`}>
      <Link href={`/product/${product.id}`}>
        <div className="relative">
          <img
            src={product.images[0]}
            alt={`${product.name} refurbished`}
            className="w-full h-64 object-cover group-hover:scale-105 transition-transform duration-300"
            data-testid={`img-product-${product.id}`}
          />
          <div className="absolute top-3 left-3">
            <Badge className={cn("text-xs font-medium border", getConditionBadgeClass(product.condition))}>
              {getConditionText(product.condition)}
            </Badge>
          </div>
          <div className="absolute top-3 right-3">
            <Button
              variant="ghost"
              size="sm"
              className="bg-card/80 hover:bg-card p-2 rounded-full"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              data-testid={`button-favorite-${product.id}`}
            >
              <Heart className="w-5 h-5 text-muted-foreground" />
            </Button>
          </div>
        </div>
        
        <CardContent className="p-6">
          <div className="flex items-start justify-between mb-2">
            <h3 className="text-lg font-semibold text-foreground" data-testid={`text-product-name-${product.id}`}>
              {product.name}
            </h3>
            <span className="text-xl font-bold text-foreground" data-testid={`text-price-${product.id}`}>
              €{product.price}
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
          
          <Button
            className="w-full bg-primary hover:bg-primary/90 text-primary-foreground py-3 rounded-lg font-semibold transition-colors"
            onClick={handleAddToCart}
            data-testid={`button-add-cart-${product.id}`}
          >
            Añadir al carrito
          </Button>
        </CardContent>
      </Link>
    </Card>
  );
}
