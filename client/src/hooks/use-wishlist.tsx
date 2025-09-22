import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Wishlist } from "@shared/schema";

export function useWishlist() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const {
    data: wishlistItems = [],
    isLoading,
    error,
  } = useQuery<Wishlist[]>({
    queryKey: ["/api/wishlist"],
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const addToWishlistMutation = useMutation({
    mutationFn: async (productId: string) => {
      return apiRequest("POST", "/api/wishlist", { productId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/wishlist"] });
      toast({
        title: "¡Agregado a favoritos!",
        description: "El producto se ha agregado a tu lista de deseos",
      });
    },
    onError: (error: any) => {
      if (error.status === 401) {
        toast({
          title: "Inicia sesión",
          description: "Debes iniciar sesión para agregar productos a favoritos",
          variant: "destructive",
        });
      } else if (error.status === 409) {
        toast({
          title: "Ya está en favoritos",
          description: "Este producto ya está en tu lista de deseos",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Error",
          description: "No se pudo agregar el producto a favoritos",
          variant: "destructive",
        });
      }
    },
  });

  const removeFromWishlistMutation = useMutation({
    mutationFn: async (productId: string) => {
      return apiRequest("DELETE", `/api/wishlist/${productId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/wishlist"] });
      toast({
        title: "Removido de favoritos",
        description: "El producto se ha removido de tu lista de deseos",
      });
    },
    onError: (error: any) => {
      if (error.status === 401) {
        toast({
          title: "Inicia sesión",
          description: "Debes iniciar sesión para modificar tu lista de deseos",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Error",
          description: "No se pudo remover el producto de favoritos",
          variant: "destructive",
        });
      }
    },
  });

  const isInWishlist = (productId: string): boolean => {
    return wishlistItems.some(item => item.productId === productId);
  };

  const toggleWishlist = (productId: string) => {
    if (isInWishlist(productId)) {
      removeFromWishlistMutation.mutate(productId);
    } else {
      addToWishlistMutation.mutate(productId);
    }
  };

  return {
    wishlistItems,
    isLoading,
    error,
    addToWishlist: addToWishlistMutation.mutate,
    removeFromWishlist: removeFromWishlistMutation.mutate,
    toggleWishlist,
    isInWishlist,
    isAddingToWishlist: addToWishlistMutation.isPending,
    isRemovingFromWishlist: removeFromWishlistMutation.isPending,
  };
}