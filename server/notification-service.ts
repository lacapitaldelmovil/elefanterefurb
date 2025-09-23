import { storage } from "./storage";
import type { InsertNotification } from "@shared/schema";

export class NotificationService {
  /**
   * Create an order confirmation notification when a new order is placed
   */
  static async createOrderConfirmationNotification(
    userId: string,
    orderId: string,
    orderTotal: string,
    items: Array<{ productName: string; quantity: number }>
  ): Promise<void> {
    try {
      const itemsSummary = items.length === 1 
        ? `${items[0].productName} (${items[0].quantity})`
        : `${items.length} productos`;

      const notification: Omit<InsertNotification, 'id' | 'createdAt'> = {
        userId,
        type: 'order_update',
        title: '🛍️ Pedido confirmado',
        message: `Tu pedido #${orderId.slice(-8).toUpperCase()} por €${orderTotal} ha sido confirmado. Incluye: ${itemsSummary}`,
        data: {
          orderId,
          orderTotal,
          items,
          action: 'order_created'
        },
        deliveryMethod: 'in_app',
        isDelivered: true
      };

      await storage.createNotification(notification);
      console.log(`Order confirmation notification created for user ${userId}, order ${orderId}`);
    } catch (error) {
      console.error('Error creating order confirmation notification:', error);
    }
  }

  /**
   * Create a payment confirmation notification when payment succeeds
   */
  static async createPaymentConfirmationNotification(
    userId: string,
    orderId: string,
    orderTotal: string
  ): Promise<void> {
    try {
      const notification: Omit<InsertNotification, 'id' | 'createdAt'> = {
        userId,
        type: 'order_update',
        title: '💳 Pago confirmado',
        message: `El pago de €${orderTotal} para tu pedido #${orderId.slice(-8).toUpperCase()} ha sido procesado correctamente. ¡Comenzaremos a preparar tu pedido!`,
        data: {
          orderId,
          orderTotal,
          action: 'payment_confirmed'
        },
        deliveryMethod: 'in_app',
        isDelivered: true
      };

      await storage.createNotification(notification);
      console.log(`Payment confirmation notification created for user ${userId}, order ${orderId}`);
    } catch (error) {
      console.error('Error creating payment confirmation notification:', error);
    }
  }

  /**
   * Create an order status update notification when order status changes
   */
  static async createOrderStatusUpdateNotification(
    userId: string,
    orderId: string,
    newStatus: string,
    statusMessage?: string,
    location?: string
  ): Promise<void> {
    try {
      const statusMessages = {
        'processing': {
          title: '⚙️ Pedido en proceso',
          message: `Tu pedido #${orderId.slice(-8).toUpperCase()} está siendo preparado por nuestro equipo`
        },
        'shipped': {
          title: '📦 Pedido enviado',
          message: `¡Buenas noticias! Tu pedido #${orderId.slice(-8).toUpperCase()} ha sido enviado`
        },
        'delivered': {
          title: '🎉 Pedido entregado',
          message: `Tu pedido #${orderId.slice(-8).toUpperCase()} ha sido entregado. ¡Esperamos que disfrutes tu compra!`
        },
        'cancelled': {
          title: '❌ Pedido cancelado',
          message: `Tu pedido #${orderId.slice(-8).toUpperCase()} ha sido cancelado`
        }
      };

      const statusInfo = statusMessages[newStatus as keyof typeof statusMessages];
      if (!statusInfo) {
        console.log(`No notification template for status: ${newStatus}`);
        return;
      }

      let message = statusInfo.message;
      if (statusMessage) {
        message += `. ${statusMessage}`;
      }
      if (location && newStatus === 'shipped') {
        message += ` y está en camino hacia ${location}`;
      }

      const notification: Omit<InsertNotification, 'id' | 'createdAt'> = {
        userId,
        type: 'order_update',
        title: statusInfo.title,
        message,
        data: {
          orderId,
          status: newStatus,
          statusMessage,
          location,
          action: 'status_updated'
        },
        deliveryMethod: 'in_app',
        isDelivered: true
      };

      await storage.createNotification(notification);
      console.log(`Order status notification created for user ${userId}, order ${orderId}, status: ${newStatus}`);
    } catch (error) {
      console.error('Error creating order status update notification:', error);
    }
  }

  /**
   * Create stock alert notifications for users who want to be notified when a product is back in stock
   */
  static async createStockAlertNotifications(
    productId: string,
    productName: string,
    productPrice: string
  ): Promise<void> {
    try {
      // Get users who have this product in their wishlist (they would want stock alerts)
      const wishlistUsers = await storage.getUsersWithProductInWishlist(productId);
      
      if (wishlistUsers.length === 0) {
        console.log(`No users to notify for stock alert: ${productName}`);
        return;
      }

      const notifications: Array<Omit<InsertNotification, 'id' | 'createdAt'>> = wishlistUsers.map(user => ({
        userId: user.userId,
        type: 'stock_alert',
        title: '📱 ¡Ya disponible!',
        message: `El ${productName} que tienes en tu lista de deseos está de vuelta en stock por €${productPrice}. ¡No te lo pierdas!`,
        data: {
          productId,
          productName,
          productPrice,
          action: 'back_in_stock'
        },
        deliveryMethod: 'in_app',
        isDelivered: true,
        deliveredAt: new Date()
      }));

      // Create all notifications in bulk
      await storage.createBulkNotifications(notifications);
      console.log(`Stock alert notifications created for ${notifications.length} users for product: ${productName}`);
    } catch (error) {
      console.error('Error creating stock alert notifications:', error);
    }
  }

  /**
   * Create new product alert notifications for users who want to be notified about new products
   */
  static async createNewProductAlertNotifications(
    productId: string,
    productName: string,
    productPrice: string,
    category?: string
  ): Promise<void> {
    try {
      // Get users who have enabled new product alerts in their preferences
      const interestedUsers = await storage.getUsersWithNotificationPreference('newProductAlerts', true);
      
      if (interestedUsers.length === 0) {
        console.log(`No users to notify for new product: ${productName}`);
        return;
      }

      const notifications: Array<Omit<InsertNotification, 'id' | 'createdAt'>> = interestedUsers.map(user => ({
        userId: user.userId,
        type: 'new_product',
        title: '🆕 Nuevo producto disponible',
        message: `¡Hemos añadido un nuevo ${productName} a nuestro catálogo por €${productPrice}. ¡Échale un vistazo!`,
        data: {
          productId,
          productName,
          productPrice,
          category,
          action: 'new_product_added'
        },
        deliveryMethod: 'in_app',
        isDelivered: true,
        deliveredAt: new Date()
      }));

      // Create all notifications in bulk
      await storage.createBulkNotifications(notifications);
      console.log(`New product notifications created for ${notifications.length} users for product: ${productName}`);
    } catch (error) {
      console.error('Error creating new product alert notifications:', error);
    }
  }

  /**
   * Create price drop alert notifications for users who have products in their wishlist
   */
  static async createPriceDropAlertNotifications(
    productId: string,
    productName: string,
    oldPrice: string,
    newPrice: string
  ): Promise<void> {
    try {
      // Get users who have this product in their wishlist
      const wishlistUsers = await storage.getUsersWithProductInWishlist(productId);
      
      if (wishlistUsers.length === 0) {
        console.log(`No users to notify for price drop: ${productName}`);
        return;
      }

      const savings = (parseFloat(oldPrice) - parseFloat(newPrice)).toFixed(2);

      const notifications: Array<Omit<InsertNotification, 'id' | 'createdAt'>> = wishlistUsers.map(user => ({
        userId: user.userId,
        type: 'price_drop',
        title: '💰 ¡Precio rebajado!',
        message: `El ${productName} en tu lista de deseos ahora cuesta €${newPrice} (antes €${oldPrice}). ¡Ahorras €${savings}!`,
        data: {
          productId,
          productName,
          oldPrice,
          newPrice,
          savings,
          action: 'price_dropped'
        },
        deliveryMethod: 'in_app',
        isDelivered: true,
        deliveredAt: new Date()
      }));

      // Create all notifications in bulk
      await storage.createBulkNotifications(notifications);
      console.log(`Price drop notifications created for ${notifications.length} users for product: ${productName}`);
    } catch (error) {
      console.error('Error creating price drop alert notifications:', error);
    }
  }
}