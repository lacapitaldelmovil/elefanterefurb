/**
 * Inventory Management Service
 * 
 * Gestiona el stock de productos con:
 * - Reservas temporales durante checkout
 * - Validación de disponibilidad
 * - Liberación automática de reservas expiradas
 * - Sistema de reconciliación
 * - Gestión de unidades individuales de inventario
 */

import type { IStorage } from "./storage";
import { db } from "./db";
import { inventoryUnits, inventoryUnitHistory, products } from "@shared/schema";
import { eq, and } from "drizzle-orm";

export interface StockReservation {
  id: string;
  orderId: string;
  productId: string;
  quantity: number;
  expiresAt: Date;
  createdAt: Date;
}

// Almacenamiento en memoria para reservas temporales
// En producción, esto debería estar en Redis o la DB
const reservations = new Map<string, StockReservation>();

// Tiempo de expiración de reserva: 15 minutos
const RESERVATION_TIMEOUT_MS = 15 * 60 * 1000;

export class InventoryService {
  constructor(private storage: IStorage) {
    // Limpiar reservas expiradas cada 2 minutos
    setInterval(() => this.cleanExpiredReservations(), 2 * 60 * 1000);
  }

  /**
   * Reserva stock temporalmente durante el checkout
   */
  async reserveStock(orderId: string, items: Array<{ productId: string; quantity: number }>): Promise<{
    success: boolean;
    errors?: Array<{ productId: string; error: string; available: number }>;
  }> {
    const errors: Array<{ productId: string; error: string; available: number }> = [];

    try {
      // Validar disponibilidad de cada producto
      for (const item of items) {
        const available = await this.getAvailableStock(item.productId);
        
        if (available < item.quantity) {
          errors.push({
            productId: item.productId,
            error: `Stock insuficiente. Disponible: ${available}, Solicitado: ${item.quantity}`,
            available,
          });
        }
      }

      // Si hay errores, no reservar nada
      if (errors.length > 0) {
        return { success: false, errors };
      }

      // Crear reservas
      const now = new Date();
      const expiresAt = new Date(now.getTime() + RESERVATION_TIMEOUT_MS);

      for (const item of items) {
        const reservationId = `${orderId}-${item.productId}`;
        
        // Cancelar reserva anterior si existe
        if (reservations.has(reservationId)) {
          reservations.delete(reservationId);
        }

        // Crear nueva reserva
        reservations.set(reservationId, {
          id: reservationId,
          orderId,
          productId: item.productId,
          quantity: item.quantity,
          expiresAt,
          createdAt: now,
        });
      }

      console.log(`✅ Stock reservado para orden ${orderId} (expira en 15 min)`);
      return { success: true };

    } catch (error) {
      console.error('❌ Error reservando stock:', error);
      return {
        success: false,
        errors: [{ productId: 'unknown', error: 'Error interno del servidor', available: 0 }],
      };
    }
  }

  /**
   * Libera la reserva de stock (cuando se cancela o completa el checkout)
   */
  releaseReservation(orderId: string): void {
    const reservationsToDelete: string[] = [];

    reservations.forEach((reservation, key) => {
      if (reservation.orderId === orderId) {
        reservationsToDelete.push(key);
      }
    });

    for (const key of reservationsToDelete) {
      reservations.delete(key);
    }

    if (reservationsToDelete.length > 0) {
      console.log(`🔓 Liberadas ${reservationsToDelete.length} reservas para orden ${orderId}`);
    }
  }

  /**
   * Confirma la compra y decrementa el stock real
   */
  async confirmPurchase(orderId: string, items: Array<{ productId: string; quantity: number }>): Promise<{
    success: boolean;
    errors?: string[];
  }> {
    const errors: string[] = [];

    try {
      // Verificar disponibilidad nuevamente antes de confirmar
      const validation = await this.validateStock(items);
      if (!validation.success) {
        return validation;
      }

      // Decrementar stock de cada producto
      for (const item of items) {
        try {
          await this.storage.updateStock(
            item.productId,
            -item.quantity,
            'sale',
            orderId,
            `Venta confirmada - Orden ${orderId}`
          );
        } catch (error: any) {
          errors.push(`Error actualizando stock de ${item.productId}: ${error.message}`);
        }
      }

      // Liberar reservas
      this.releaseReservation(orderId);

      if (errors.length > 0) {
        console.error(`⚠️ Errores confirmando compra para orden ${orderId}:`, errors);
        return { success: false, errors };
      }

      console.log(`✅ Compra confirmada y stock decrementado para orden ${orderId}`);
      return { success: true };

    } catch (error: any) {
      console.error('❌ Error confirmando compra:', error);
      return { success: false, errors: [error.message || 'Error interno'] };
    }
  }

  /**
   * Obtiene el stock disponible (stock real - reservas activas)
   */
  async getAvailableStock(productId: string): Promise<number> {
    try {
      const product = await this.storage.getProduct(productId);
      if (!product) return 0;

      const physicalStock = product.stockQuantity || 0;
      const reserved = this.getReservedQuantity(productId);

      return Math.max(0, physicalStock - reserved);
    } catch (error) {
      console.error(`Error obteniendo stock disponible de ${productId}:`, error);
      return 0;
    }
  }

  /**
   * Obtiene la cantidad reservada de un producto
   */
  private getReservedQuantity(productId: string): number {
    let total = 0;
    const now = new Date();

    reservations.forEach((reservation) => {
      if (reservation.productId === productId && reservation.expiresAt > now) {
        total += reservation.quantity;
      }
    });

    return total;
  }

  /**
   * Valida que hay stock suficiente para todos los items
   */
  async validateStock(items: Array<{ productId: string; quantity: number }>): Promise<{
    success: boolean;
    errors?: string[];
  }> {
    const errors: string[] = [];

    for (const item of items) {
      const available = await this.getAvailableStock(item.productId);
      if (available < item.quantity) {
        const product = await this.storage.getProduct(item.productId);
        const productName = product?.name || item.productId;
        errors.push(
          `${productName}: Stock insuficiente (disponible: ${available}, solicitado: ${item.quantity})`
        );
      }
    }

    if (errors.length > 0) {
      return { success: false, errors };
    }

    return { success: true };
  }

  /**
   * Limpia reservas expiradas
   */
  private cleanExpiredReservations(): void {
    const now = new Date();
    const toDelete: string[] = [];

    reservations.forEach((reservation, key) => {
      if (reservation.expiresAt <= now) {
        toDelete.push(key);
      }
    });

    for (const key of toDelete) {
      reservations.delete(key);
    }

    if (toDelete.length > 0) {
      console.log(`🧹 Limpiadas ${toDelete.length} reservas expiradas`);
    }
  }

  /**
   * Obtiene información de reservas activas
   */
  getActiveReservations(orderId?: string): StockReservation[] {
    const now = new Date();
    const active: StockReservation[] = [];

    reservations.forEach((reservation) => {
      if (reservation.expiresAt > now) {
        if (!orderId || reservation.orderId === orderId) {
          active.push(reservation);
        }
      }
    });

    return active;
  }

  /**
   * Extiende el tiempo de una reserva (cuando usuario sigue activo en checkout)
   */
  extendReservation(orderId: string, extraMinutes: number = 10): boolean {
    let extended = 0;

    reservations.forEach((reservation) => {
      if (reservation.orderId === orderId) {
        reservation.expiresAt = new Date(
          reservation.expiresAt.getTime() + extraMinutes * 60 * 1000
        );
        extended++;
      }
    });

    if (extended > 0) {
      console.log(`⏰ Extendidas ${extended} reservas para orden ${orderId} (+${extraMinutes} min)`);
      return true;
    }

    return false;
  }

  /**
   * Sistema de reconciliación: compara stock físico vs registrado
   */
  async reconcileStock(updates: Array<{ productId: string; physicalCount: number; reason: string }>): Promise<{
    success: boolean;
    reconciled: number;
    errors?: string[];
  }> {
    const errors: string[] = [];
    let reconciled = 0;

    for (const update of updates) {
      try {
        const product = await this.storage.getProduct(update.productId);
        if (!product) {
          errors.push(`Producto ${update.productId} no encontrado`);
          continue;
        }

        const currentStock = product.stockQuantity || 0;
        const difference = update.physicalCount - currentStock;

        if (difference !== 0) {
          await this.storage.updateStock(
            update.productId,
            difference,
            'adjustment',
            'manual-reconciliation',
            `Reconciliación: ${update.reason}`
          );
          reconciled++;
          console.log(`📊 Stock reconciliado para ${product.name}: ${currentStock} → ${update.physicalCount}`);
        }
      } catch (error: any) {
        errors.push(`Error reconciliando ${update.productId}: ${error.message}`);
      }
    }

    if (errors.length > 0) {
      return { success: false, reconciled, errors };
    }

    return { success: true, reconciled };
  }

  // ==========================================
  // INVENTORY UNITS MANAGEMENT (for POS)
  // ==========================================

  /**
   * Obtiene unidades de inventario con filtros
   */
  async getInventoryUnits(filters: {
    productId?: string;
    status?: string;
    sku?: string;
  } = {}): Promise<any[]> {
    try {
      let query = db
        .select({
          id: inventoryUnits.id,
          productId: inventoryUnits.productId,
          sku: inventoryUnits.sku,
          imei: inventoryUnits.imei,
          serialNumber: inventoryUnits.serialNumber,
          costPrice: inventoryUnits.costPrice,
          sellingPriceWithoutTax: inventoryUnits.sellingPriceWithoutTax,
          taxRate: inventoryUnits.taxRate,
          sellingPriceWithTax: inventoryUnits.sellingPriceWithTax,
          condition: inventoryUnits.condition,
          batteryHealth: inventoryUnits.batteryHealth,
          status: inventoryUnits.status,
          location: inventoryUnits.location,
          hasOriginalBox: inventoryUnits.hasOriginalBox,
          hasCharger: inventoryUnits.hasCharger,
          hasCable: inventoryUnits.hasCable,
          hasEarphones: inventoryUnits.hasEarphones,
          productName: products.name,
          productModel: products.model,
          productStorage: products.storage,
          productColor: products.color,
          productImages: products.images,
        })
        .from(inventoryUnits)
        .leftJoin(products, eq(inventoryUnits.productId, products.id));

      if (filters.productId) {
        query = query.where(eq(inventoryUnits.productId, filters.productId)) as any;
      }
      if (filters.status) {
        query = query.where(eq(inventoryUnits.status, filters.status)) as any;
      }
      if (filters.sku) {
        query = query.where(eq(inventoryUnits.sku, filters.sku)) as any;
      }

      return await query;
    } catch (error) {
      console.error('Error fetching inventory units:', error);
      return [];
    }
  }

  /**
   * Obtiene una unidad de inventario por ID
   */
  async getInventoryUnitById(unitId: string): Promise<any | null> {
    try {
      const [unit] = await db
        .select()
        .from(inventoryUnits)
        .where(eq(inventoryUnits.id, unitId))
        .limit(1);

      return unit || null;
    } catch (error) {
      console.error('Error fetching inventory unit:', error);
      return null;
    }
  }

  /**
   * Actualiza una unidad de inventario
   */
  async updateInventoryUnit(unitId: string, data: Partial<any>): Promise<any | null> {
    try {
      const [updated] = await db
        .update(inventoryUnits)
        .set({
          ...data,
          updatedAt: new Date(),
        })
        .where(eq(inventoryUnits.id, unitId))
        .returning();

      return updated || null;
    } catch (error) {
      console.error('Error updating inventory unit:', error);
      return null;
    }
  }

  /**
   * Añade una entrada al historial de una unidad
   */
  async addInventoryHistory(data: {
    unitId: string;
    action: string;
    previousStatus?: string;
    newStatus?: string;
    performedBy?: string;
    orderId?: string;
    notes?: string;
  }): Promise<any | null> {
    try {
      const [history] = await db
        .insert(inventoryUnitHistory)
        .values(data as any)
        .returning();

      return history || null;
    } catch (error) {
      console.error('Error adding inventory history:', error);
      return null;
    }
  }

  /**
   * Obtiene el historial de una unidad de inventario
   */
  async getInventoryHistory(unitId: string): Promise<any[]> {
    try {
      return await db
        .select()
        .from(inventoryUnitHistory)
        .where(eq(inventoryUnitHistory.unitId, unitId))
        .orderBy(inventoryUnitHistory.createdAt);
    } catch (error) {
      console.error('Error fetching inventory history:', error);
      return [];
    }
  }
}
