import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { useToast } from "@/hooks/use-toast";
import { AlertTriangle, Package } from "lucide-react";
import { Product } from "@shared/schema";

interface LowStockAlert {
  productId: string;
  productName: string;
  productModel: string;
  currentStock: number;
  lowStockThreshold: number;
  stockStatus: string;
}

interface StockSummary {
  totalProducts: number;
  inStock: number;
  lowStock: number;
  outOfStock: number;
  lowStockAlerts: LowStockAlert[];
}

// Hook for monitoring stock levels and showing notifications
export function useStockMonitor(isAdmin = false, enableNotifications = true) {
  const { toast } = useToast();
  const previousLowStockRef = useRef<Set<string>>(new Set());

  // Query stock summary with shorter polling interval for real-time updates
  const { data: stockSummary, isLoading } = useQuery<StockSummary>({
    queryKey: ['/api/admin/stock/summary'],
    enabled: isAdmin,
    refetchInterval: isAdmin ? 30000 : false, // Poll every 30 seconds for admin users
    staleTime: isAdmin ? 15000 : Infinity, // Data becomes stale after 15 seconds
  });

  // Monitor for new low stock alerts
  useEffect(() => {
    if (!enableNotifications || !stockSummary?.lowStockAlerts || !isAdmin) {
      return;
    }

    const currentLowStockProducts = new Set(
      stockSummary.lowStockAlerts.map(alert => alert.productId)
    );

    // Find newly low stock products
    const newLowStockProducts = stockSummary.lowStockAlerts.filter(
      alert => !previousLowStockRef.current.has(alert.productId)
    );

    // Show notifications for new low stock products
    newLowStockProducts.forEach(alert => {
      toast({
        title: "⚠️ Stock Bajo Detectado",
        description: `${alert.productName} (${alert.productModel}) tiene solo ${alert.currentStock} unidades disponibles`,
        variant: "destructive",
        duration: 8000,
      });
    });

    // Find products that went out of stock
    const outOfStockProducts = stockSummary.lowStockAlerts.filter(
      alert => alert.currentStock === 0 && !previousLowStockRef.current.has(`out_${alert.productId}`)
    );

    outOfStockProducts.forEach(alert => {
      toast({
        title: "🚨 Producto Agotado",
        description: `${alert.productName} (${alert.productModel}) está completamente agotado`,
        variant: "destructive",
        duration: 10000,
      });
      
      // Mark as notified for out of stock
      previousLowStockRef.current.add(`out_${alert.productId}`);
    });

    // Update the reference with current low stock products
    previousLowStockRef.current = currentLowStockProducts;
  }, [stockSummary, enableNotifications, isAdmin, toast]);

  return {
    stockSummary,
    isLoading,
    lowStockCount: stockSummary?.lowStock || 0,
    outOfStockCount: stockSummary?.outOfStock || 0,
    hasLowStockAlerts: (stockSummary?.lowStockAlerts?.length || 0) > 0,
  };
}

// Hook for real-time product stock updates
export function useProductStockUpdates(productId?: string) {
  return useQuery<Product>({
    queryKey: ["/api/products", productId],
    enabled: !!productId,
    refetchInterval: 60000, // Refetch every minute for real-time updates
    staleTime: 30000, // Data becomes stale after 30 seconds
  });
}

// Hook for triggering cache invalidation when stock changes
export function useStockInvalidation() {
  const { toast } = useToast();

  const invalidateStockData = (message?: string) => {
    // This would typically be called after stock operations
    if (message) {
      toast({
        title: "Stock Actualizado",
        description: message,
        duration: 3000,
      });
    }

    // In a real implementation, you would invalidate relevant queries here
    // queryClient.invalidateQueries({ queryKey: ['/api/products'] });
    // queryClient.invalidateQueries({ queryKey: ['/api/admin/stock/summary'] });
  };

  return { invalidateStockData };
}

export default useStockMonitor;