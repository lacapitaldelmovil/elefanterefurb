import { useQuery } from "@tanstack/react-query";
import { Order } from "@shared/schema";
import { getQueryFn } from "@/lib/queryClient";

export function useOrders() {
  return useQuery<Order[]>({
    queryKey: ["/api/orders"],
    queryFn: getQueryFn({ on401: "throw" }),
  });
}

export function useOrder(orderId: string) {
  return useQuery<Order>({
    queryKey: ["/api/orders", orderId],
    queryFn: getQueryFn({ on401: "throw" }),
    enabled: !!orderId,
  });
}