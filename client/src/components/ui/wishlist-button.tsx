import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWishlist } from "@/hooks/use-wishlist";
import { cn } from "@/lib/utils";

interface WishlistButtonProps {
  productId: string;
  variant?: "default" | "ghost" | "outline";
  size?: "default" | "sm" | "lg" | "icon";
  className?: string;
}

export function WishlistButton({ 
  productId, 
  variant = "ghost", 
  size = "icon", 
  className 
}: WishlistButtonProps) {
  const { 
    isInWishlist, 
    toggleWishlist, 
    isAddingToWishlist, 
    isRemovingFromWishlist 
  } = useWishlist();

  const isInList = isInWishlist(productId);
  const isLoading = isAddingToWishlist || isRemovingFromWishlist;

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(productId);
  };

  return (
    <Button
      variant={variant}
      size={size}
      onClick={handleClick}
      disabled={isLoading}
      className={cn(
        "transition-colors duration-200",
        isInList && "text-red-500 hover:text-red-600",
        !isInList && "text-muted-foreground hover:text-red-500",
        className
      )}
      data-testid={`wishlist-button-${productId}`}
      title={isInList ? "Remover de favoritos" : "Agregar a favoritos"}
    >
      <Heart 
        className={cn(
          "h-4 w-4 transition-all duration-200",
          isInList && "fill-current",
          isLoading && "animate-pulse"
        )} 
      />
      <span className="sr-only">
        {isInList ? "Remover de favoritos" : "Agregar a favoritos"}
      </span>
    </Button>
  );
}