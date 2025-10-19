import { useState, useCallback } from "react";
import { NotificationData } from "@/components/ui/enhanced-notification";

interface UseEnhancedNotificationsReturn {
  notifications: NotificationData[];
  addNotification: (notification: Omit<NotificationData, 'id'>) => string;
  removeNotification: (id: string) => void;
  showCartNotification: (productName: string, action?: () => void) => void;
  showWishlistNotification: (productName: string, isAdded: boolean) => void;
  showSuccessNotification: (title: string, message: string) => void;
  showErrorNotification: (title: string, message: string) => void;
  clearAllNotifications: () => void;
}

export function useEnhancedNotifications(): UseEnhancedNotificationsReturn {
  const [notifications, setNotifications] = useState<NotificationData[]>([]);

  const addNotification = useCallback((notification: Omit<NotificationData, 'id'>) => {
    const id = Math.random().toString(36).substr(2, 9);
    const newNotification: NotificationData = {
      ...notification,
      id,
    };
    
    setNotifications(prev => [...prev, newNotification]);
    return id;
  }, []);

  const removeNotification = useCallback((id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  }, []);

  const showCartNotification = useCallback((productName: string, action?: () => void) => {
    addNotification({
      type: 'success',
      title: '¡Agregado al carrito!',
      message: `${productName} se agregó exitosamente al carrito`,
      action: action ? {
        label: 'Ver carrito',
        onClick: action
      } : undefined,
      duration: 4000
    });
  }, [addNotification]);

  const showWishlistNotification = useCallback((productName: string, isAdded: boolean) => {
    addNotification({
      type: isAdded ? 'success' : 'info',
      title: isAdded ? '¡Agregado a favoritos!' : 'Eliminado de favoritos',
      message: `${productName} ${isAdded ? 'se agregó a' : 'se eliminó de'} tu lista de favoritos`,
      duration: 3000
    });
  }, [addNotification]);

  const showSuccessNotification = useCallback((title: string, message: string) => {
    addNotification({
      type: 'success',
      title,
      message,
      duration: 3000
    });
  }, [addNotification]);

  const showErrorNotification = useCallback((title: string, message: string) => {
    addNotification({
      type: 'error',
      title,
      message,
      duration: 5000
    });
  }, [addNotification]);

  const clearAllNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  return {
    notifications,
    addNotification,
    removeNotification,
    showCartNotification,
    showWishlistNotification,
    showSuccessNotification,
    showErrorNotification,
    clearAllNotifications
  };
}