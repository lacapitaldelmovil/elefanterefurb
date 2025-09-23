import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { Bell, Package, Tag, TrendingDown, AlertCircle, Trash2, Check, CheckCheck, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { useNotifications, useMarkNotificationsAsRead, useDeleteNotification } from "@/hooks/use-notifications";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import type { Notification, NotificationListResponse } from "@shared/schema";

interface NotificationPanelProps {
  onClose?: () => void;
}

export function NotificationPanel({ onClose }: NotificationPanelProps) {
  const [selectedNotifications, setSelectedNotifications] = useState<string[]>([]);
  const [actionLoading, setActionLoading] = useState<{ [key: string]: boolean }>({});
  const { toast } = useToast();
  
  const { data: notificationsData, isLoading } = useNotifications({
    limit: 10,
    sortBy: 'newest'
  });
  
  const markAsReadMutation = useMarkNotificationsAsRead();
  const deleteNotificationMutation = useDeleteNotification();

  const notificationResponse = notificationsData as NotificationListResponse | undefined;
  const notifications = notificationResponse?.notifications || [];
  const hasUnread = notifications.some((n: Notification) => !n.isRead);

  const handleMarkAsRead = async (notificationIds?: string[]) => {
    const loadingKey = notificationIds ? `mark-${notificationIds.join(',')}` : 'mark-all';
    setActionLoading(prev => ({ ...prev, [loadingKey]: true }));
    
    try {
      await markAsReadMutation.mutateAsync({ 
        notificationIds,
        all: !notificationIds 
      });
      
      toast({
        title: "✅ Notificaciones marcadas",
        description: notificationIds ? 
          `${notificationIds.length} notificación(es) marcada(s) como leída(s)` :
          "Todas las notificaciones marcadas como leídas",
        duration: 3000
      });
    } catch (error) {
      console.error('Error marking notifications as read:', error);
      toast({
        title: "❌ Error al marcar notificaciones",
        description: "No se pudieron marcar las notificaciones. ¿Quieres intentar de nuevo?",
        variant: "destructive",
        duration: 5000,
        action: (
          <Button variant="outline" size="sm" onClick={() => handleMarkAsRead(notificationIds)}>
            Reintentar
          </Button>
        )
      });
    } finally {
      setActionLoading(prev => ({ ...prev, [loadingKey]: false }));
    }
  };

  const handleDeleteNotification = async (notificationId: string) => {
    setActionLoading(prev => ({ ...prev, [`delete-${notificationId}`]: true }));
    
    try {
      await deleteNotificationMutation.mutateAsync(notificationId);
      toast({
        title: "🗑️ Notificación eliminada",
        description: "La notificación ha sido eliminada correctamente",
        duration: 3000
      });
    } catch (error) {
      console.error('Error deleting notification:', error);
      toast({
        title: "❌ Error al eliminar",
        description: "No se pudo eliminar la notificación. ¿Quieres intentar de nuevo?",
        variant: "destructive",
        duration: 5000,
        action: (
          <Button variant="outline" size="sm" onClick={() => handleDeleteNotification(notificationId)}>
            Reintentar
          </Button>
        )
      });
    } finally {
      setActionLoading(prev => ({ ...prev, [`delete-${notificationId}`]: false }));
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'new_product':
        return <Package className="w-5 h-5 text-blue-500" />;
      case 'price_drop':
        return <TrendingDown className="w-5 h-5 text-green-500" />;
      case 'stock_alert':
        return <AlertCircle className="w-5 h-5 text-orange-500" />;
      case 'order_update':
        return <Package className="w-5 h-5 text-purple-500" />;
      case 'promotion':
        return <Tag className="w-5 h-5 text-pink-500" />;
      default:
        return <Bell className="w-5 h-5 text-gray-500" />;
    }
  };

  const formatNotificationDate = (date: string | Date | null) => {
    if (!date) return 'Hace un momento';
    return formatDistanceToNow(new Date(date), { 
      addSuffix: true, 
      locale: es 
    });
  };

  if (isLoading) {
    return (
      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-sm">Notificaciones</h3>
        </div>
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-start space-x-3">
              <div className="w-5 h-5 bg-muted rounded animate-pulse" />
              <div className="flex-1 space-y-2">
                <div className="h-3 bg-muted rounded animate-pulse" />
                <div className="h-2 bg-muted rounded animate-pulse w-3/4" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Header */}
      <div className="p-4 border-b">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-sm" data-testid="text-notifications-title">
            Notificaciones
          </h3>
          {hasUnread && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleMarkAsRead()}
              disabled={markAsReadMutation.isPending}
              data-testid="button-mark-all-read"
              className="text-xs h-8 px-3 bg-primary/5 hover:bg-primary/10 border-primary/20 text-primary font-medium"
            >
              {markAsReadMutation.isPending ? (
                <div className="w-3 h-3 border-2 border-primary/30 border-t-primary rounded-full animate-spin mr-1" />
              ) : (
                <CheckCheck className="w-3 h-3 mr-1" />
              )}
              {markAsReadMutation.isPending ? 'Marcando...' : 'Marcar todas como leídas'}
            </Button>
          )}
        </div>
      </div>

      {/* Notifications List */}
      <ScrollArea className="max-h-96">
        {notifications.length === 0 && !isLoading ? (
          <div className="p-8 text-center" data-testid="text-no-notifications">
            <div className="relative">
              <Bell className="w-16 h-16 text-muted-foreground mx-auto mb-4 opacity-40" />
              <div className="absolute -top-1 -right-1 w-6 h-6 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center">
                <Check className="w-3 h-3 text-green-600 dark:text-green-400" />
              </div>
            </div>
            <h4 className="font-semibold text-sm mb-2">¡Todo al día!</h4>
            <p className="text-xs text-muted-foreground mb-4 max-w-xs mx-auto leading-relaxed">
              No tienes notificaciones pendientes. Te avisaremos sobre nuevos productos, ofertas especiales y actualizaciones de pedidos.
            </p>
            <div className="flex flex-col sm:flex-row gap-2 justify-center">
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-xs h-7"
                onClick={onClose}
                data-testid="button-close-notifications"
              >
                Cerrar panel
              </Button>
            </div>
          </div>
        ) : (
          <div className="p-1">
            {notifications.map((notification: Notification, index: number) => (
              <div key={notification.id}>
                <div
                  className={cn(
                    "p-3 hover:bg-muted/50 transition-colors rounded-lg mx-1 group",
                    !notification.isRead && "bg-blue-50/50 dark:bg-blue-950/20"
                  )}
                  data-testid={`notification-item-${notification.id}`}
                >
                  <div className="flex items-start space-x-3">
                    {/* Notification Icon */}
                    <div className="flex-shrink-0 mt-0.5">
                      {getNotificationIcon(notification.type)}
                    </div>

                    {/* Notification Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h4 className={cn(
                            "text-sm font-medium mb-1",
                            !notification.isRead && "text-foreground font-semibold"
                          )}>
                            {notification.title}
                          </h4>
                          <p className="text-sm text-muted-foreground mb-2 line-clamp-2">
                            {notification.message}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatNotificationDate(notification.createdAt)}
                          </p>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-all duration-200 ease-in-out">
                          {!notification.isRead && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleMarkAsRead([notification.id])}
                              disabled={markAsReadMutation.isPending}
                              data-testid={`button-mark-read-${notification.id}`}
                              className="h-6 w-6 p-0"
                            >
                              <Check className="w-3 h-3" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteNotification(notification.id)}
                            disabled={deleteNotificationMutation.isPending}
                            data-testid={`button-delete-${notification.id}`}
                            className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>

                      {/* Unread Indicator */}
                      {!notification.isRead && (
                        <div className="w-2 h-2 bg-blue-500 rounded-full absolute right-2 top-4" />
                      )}
                    </div>
                  </div>
                </div>
                {index < notifications.length - 1 && <Separator className="my-1" />}
              </div>
            ))}
          </div>
        )}
      </ScrollArea>

      {/* Footer */}
      {notifications.length > 0 && (
        <div className="p-3 border-t bg-muted/30">
          <Button
            variant="ghost"
            size="sm"
            className="w-full text-xs"
            onClick={onClose}
            data-testid="button-view-all-notifications"
          >
            Ver todas las notificaciones
          </Button>
        </div>
      )}
    </div>
  );
}