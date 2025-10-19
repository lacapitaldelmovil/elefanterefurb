import { useState, useEffect } from "react";
import { X, ShoppingCart, Heart, Check, AlertCircle, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export interface NotificationData {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message: string;
  icon?: React.ReactNode;
  action?: {
    label: string;
    onClick: () => void;
  };
  duration?: number;
  persistent?: boolean;
}

interface EnhancedNotificationProps {
  notification: NotificationData;
  onClose: (id: string) => void;
}

export function EnhancedNotification({ notification, onClose }: EnhancedNotificationProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    // Animate in
    const timer = setTimeout(() => setIsVisible(true), 10);
    
    // Auto-dismiss
    if (!notification.persistent) {
      const dismissTimer = setTimeout(() => {
        handleClose();
      }, notification.duration || 5000);
      
      return () => {
        clearTimeout(timer);
        clearTimeout(dismissTimer);
      };
    }
    
    return () => clearTimeout(timer);
  }, [notification.duration, notification.persistent]);

  const handleClose = () => {
    setIsExiting(true);
    setTimeout(() => {
      onClose(notification.id);
    }, 300);
  };

  const getIcon = () => {
    if (notification.icon) return notification.icon;
    
    switch (notification.type) {
      case 'success':
        return <Check className="w-5 h-5" />;
      case 'error':
        return <AlertCircle className="w-5 h-5" />;
      case 'warning':
        return <AlertCircle className="w-5 h-5" />;
      case 'info':
        return <Info className="w-5 h-5" />;
      default:
        return <Info className="w-5 h-5" />;
    }
  };

  const getColorClasses = () => {
    switch (notification.type) {
      case 'success':
        return {
          container: "bg-green-50 border-green-200 dark:bg-green-950 dark:border-green-800",
          icon: "text-green-600 dark:text-green-400",
          title: "text-green-800 dark:text-green-200",
          message: "text-green-700 dark:text-green-300"
        };
      case 'error':
        return {
          container: "bg-red-50 border-red-200 dark:bg-red-950 dark:border-red-800",
          icon: "text-red-600 dark:text-red-400",
          title: "text-red-800 dark:text-red-200",
          message: "text-red-700 dark:text-red-300"
        };
      case 'warning':
        return {
          container: "bg-yellow-50 border-yellow-200 dark:bg-yellow-950 dark:border-yellow-800",
          icon: "text-yellow-600 dark:text-yellow-400",
          title: "text-yellow-800 dark:text-yellow-200",
          message: "text-yellow-700 dark:text-yellow-300"
        };
      case 'info':
        return {
          container: "bg-blue-50 border-blue-200 dark:bg-blue-950 dark:border-blue-800",
          icon: "text-blue-600 dark:text-blue-400",
          title: "text-blue-800 dark:text-blue-200",
          message: "text-blue-700 dark:text-blue-300"
        };
      default:
        return {
          container: "bg-card border-border",
          icon: "text-foreground",
          title: "text-foreground",
          message: "text-muted-foreground"
        };
    }
  };

  const colors = getColorClasses();

  return (
    <Card 
      className={cn(
        "relative overflow-hidden shadow-lg border transition-all duration-300 ease-out",
        colors.container,
        isVisible && !isExiting ? "opacity-100 translate-y-0 scale-100" : "opacity-0 translate-y-2 scale-95",
        isExiting && "opacity-0 translate-y-[-8px] scale-95"
      )}
    >
      <CardContent className="p-4">
        <div className="flex items-start space-x-3">
          {/* Icon */}
          <div className={cn("flex-shrink-0 mt-0.5", colors.icon)}>
            {getIcon()}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <h4 className={cn("text-sm font-semibold", colors.title)}>
              {notification.title}
            </h4>
            <p className={cn("text-sm mt-1", colors.message)}>
              {notification.message}
            </p>
            
            {/* Action button */}
            {notification.action && (
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={notification.action.onClick}
              >
                {notification.action.label}
              </Button>
            )}
          </div>

          {/* Close button */}
          <Button
            variant="ghost"
            size="sm"
            className="flex-shrink-0 h-6 w-6 p-0 hover:bg-black/10 dark:hover:bg-white/10"
            onClick={handleClose}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      </CardContent>

      {/* Progress bar for auto-dismiss */}
      {!notification.persistent && (
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/10 dark:bg-white/10">
          <div 
            className={cn(
              "h-full transition-all ease-linear",
              notification.type === 'success' && "bg-green-500",
              notification.type === 'error' && "bg-red-500", 
              notification.type === 'warning' && "bg-yellow-500",
              notification.type === 'info' && "bg-blue-500"
            )}
            style={{
              width: '100%',
              animation: `shrink ${notification.duration || 5000}ms linear`
            }}
          />
        </div>
      )}


    </Card>
  );
}

// Enhanced notification container
interface EnhancedNotificationContainerProps {
  notifications: NotificationData[];
  onRemove: (id: string) => void;
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center' | 'bottom-center';
}

export function EnhancedNotificationContainer({ 
  notifications, 
  onRemove, 
  position = 'top-right' 
}: EnhancedNotificationContainerProps) {
  const getPositionClasses = () => {
    switch (position) {
      case 'top-right':
        return 'top-4 right-4';
      case 'top-left':
        return 'top-4 left-4';
      case 'bottom-right':
        return 'bottom-4 right-4';
      case 'bottom-left':
        return 'bottom-4 left-4';
      case 'top-center':
        return 'top-4 left-1/2 transform -translate-x-1/2';
      case 'bottom-center':
        return 'bottom-4 left-1/2 transform -translate-x-1/2';
      default:
        return 'top-4 right-4';
    }
  };

  if (notifications.length === 0) return null;

  return (
    <div 
      className={cn(
        "fixed z-50 flex flex-col space-y-3 w-full max-w-sm pointer-events-none",
        getPositionClasses()
      )}
    >
      {notifications.map((notification) => (
        <div key={notification.id} className="pointer-events-auto">
          <EnhancedNotification
            notification={notification}
            onClose={onRemove}
          />
        </div>
      ))}
    </div>
  );
}