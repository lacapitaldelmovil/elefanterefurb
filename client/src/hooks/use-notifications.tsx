import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import type { 
  Notification, 
  UserNotificationPreferences,
  NotificationFilters 
} from "@shared/schema";

// Notification hooks for managing user notifications

export function useNotifications(filters?: NotificationFilters & { 
  limit?: number; 
  offset?: number; 
  sortBy?: 'newest' | 'oldest' 
}) {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ["/api/notifications", filters],
    enabled: !!user,
    staleTime: 30 * 1000, // Consider data fresh for 30 seconds
    refetchInterval: 60 * 1000, // Refetch every minute for real-time updates
  });
}

export function useUnreadNotificationCount() {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ["/api/notifications/unread-count"],
    enabled: !!user,
    staleTime: 15 * 1000, // Consider data fresh for 15 seconds
    refetchInterval: 30 * 1000, // Refetch every 30 seconds for real-time updates
    select: (data: { count: number }) => data?.count || 0,
  });
}

export function useNotificationPreferences() {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ["/api/notifications/preferences"],
    enabled: !!user,
    staleTime: 5 * 60 * 1000, // Consider data fresh for 5 minutes
  });
}

export function useMarkNotificationsAsRead() {
  return useMutation({
    mutationFn: async (params: { notificationIds?: string[]; all?: boolean }) => {
      return apiRequest("POST", "/api/notifications/mark-read", params);
    },
    onSuccess: () => {
      // Invalidate both notifications and unread count
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
      queryClient.invalidateQueries({ queryKey: ["/api/notifications/unread-count"] });
    },
  });
}

export function useDeleteNotification() {
  return useMutation({
    mutationFn: async (notificationId: string) => {
      return apiRequest("DELETE", `/api/notifications/${notificationId}`);
    },
    onSuccess: () => {
      // Invalidate both notifications and unread count
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
      queryClient.invalidateQueries({ queryKey: ["/api/notifications/unread-count"] });
    },
  });
}

export function useUpdateNotificationPreferences() {
  return useMutation({
    mutationFn: async (preferences: Partial<UserNotificationPreferences>) => {
      return apiRequest("PUT", "/api/notifications/preferences", preferences);
    },
    onSuccess: () => {
      // Invalidate preferences cache
      queryClient.invalidateQueries({ queryKey: ["/api/notifications/preferences"] });
    },
  });
}

// Helper hook for real-time notification updates
export function useNotificationPolling(enabled = true) {
  const { user } = useAuth();
  
  // Force refetch unread count and recent notifications
  const refetchNotifications = () => {
    if (user && enabled) {
      queryClient.invalidateQueries({ queryKey: ["/api/notifications/unread-count"] });
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
    }
  };

  return { refetchNotifications };
}

