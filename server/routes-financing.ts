/**
 * Financing and Inventory Routes
 * Endpoints para el sistema de financiación y gestión de inventario
 */

import type { Express } from "express";
import { FinancingService } from "./financing-service";
import { InventoryService } from "./inventory-service";
import type { IStorage } from "./storage";

export function registerFinancingRoutes(
  app: Express,
  storage: IStorage,
  requireAdmin: any
) {
  const financingService = new FinancingService(storage);
  const inventoryService = new InventoryService(storage);

  // ===================================
  // FINANCING ENDPOINTS
  // ===================================

  // Get available financing plans for an amount
  app.get("/api/financing/plans", async (req, res) => {
    try {
      const amount = parseFloat(req.query.amount as string);
      
      if (isNaN(amount) || amount <= 0) {
        return res.status(400).json({ error: "Valid amount is required" });
      }

      const plans = financingService.getAvailablePlans(amount);
      res.json(plans);
    } catch (error) {
      console.error("Error fetching financing plans:", error);
      res.status(500).json({ error: "Failed to fetch financing plans" });
    }
  });

  // Calculate financing quote
  app.post("/api/financing/quote", async (req, res) => {
    try {
      const { totalAmount, planId, downPayment } = req.body;

      if (!totalAmount || !planId) {
        return res.status(400).json({ error: "Total amount and plan ID are required" });
      }

      const quote = await financingService.createQuote(totalAmount, planId);
      res.json(quote);
    } catch (error: any) {
      console.error("Error calculating quote:", error);
      res.status(400).json({ error: error.message || "Failed to calculate quote" });
    }
  });

  // Submit financing application
  app.post("/api/financing/apply", async (req, res) => {
    try {
      if (!req.isAuthenticated() || !req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const {
        planId,
        totalAmount,
        downPayment,
        financedAmount,
        monthlyPayment,
        months,
        interestRate,
        totalWithInterest,
        orderId,
        monthlyIncome,
        employmentStatus,
        currentDebts,
        creditScore,
      } = req.body;

      // Validate required fields
      if (!planId || !totalAmount || downPayment === undefined || !orderId) {
        return res.status(400).json({ 
          error: "Plan ID, total amount, down payment, and order ID are required" 
        });
      }

      const user = req.user;
      
      // Create application object with all required fields
      const application = await financingService.submitApplication({
        orderId,
        userId: user.id.toString(),
        customerEmail: user.email,
        customerName: `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email,
        customerPhone: user.phone || '',
        totalAmount,
        downPayment,
        financedAmount: financedAmount || (totalAmount - downPayment),
        planId,
        months,
        interestRate,
        monthlyPayment,
        totalWithInterest,
        monthlyIncome,
        employmentStatus,
        currentDebts,
        creditScore,
      });

      res.json(application);
    } catch (error: any) {
      console.error("Error creating financing application:", error);
      res.status(400).json({ error: error.message || "Failed to create application" });
    }
  });

  // Get payment schedule for financing
  app.get("/api/financing/:id/payments", async (req, res) => {
    try {
      if (!req.isAuthenticated() || !req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const financingId = req.params.id;

      const status = await financingService.getFinancingStatus(financingId);

      // Verify ownership
      if (status.financing.userId !== req.user.id.toString() && !req.user.isAdmin) {
        return res.status(403).json({ error: "Access denied" });
      }

      res.json(status.payments);
    } catch (error) {
      console.error("Error fetching payment schedule:", error);
      res.status(500).json({ error: "Failed to fetch payment schedule" });
    }
  });

  // Record a payment
  app.post("/api/financing/:id/payments/:paymentId/pay", async (req, res) => {
    try {
      if (!req.isAuthenticated() || !req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const financingId = req.params.id;
      const paymentId = req.params.paymentId;
      
      const { amount, paymentMethod, transactionId } = req.body;

      // Verify ownership
      const status = await financingService.getFinancingStatus(financingId);
      if (status.financing.userId !== req.user.id.toString() && !req.user.isAdmin) {
        return res.status(403).json({ error: "Access denied" });
      }

      // recordPayment signature: (paymentId, amount, method, txId)
      const payment = await financingService.recordPayment(
        paymentId,
        amount,
        paymentMethod || "stripe",
        transactionId || `manual_${Date.now()}`
      );

      res.json(payment);
    } catch (error: any) {
      console.error("Error recording payment:", error);
      res.status(400).json({ error: error.message || "Failed to record payment" });
    }
  });

  // ===================================
  // INVENTORY ENDPOINTS
  // ===================================

  // Get available stock for product
  app.get("/api/products/:id/available-stock", async (req, res) => {
    try {
      const productId = req.params.id; // string, no parseInt

      const availableStock = await inventoryService.getAvailableStock(productId);
      res.json({ productId, availableStock });
    } catch (error) {
      console.error("Error fetching available stock:", error);
      res.status(500).json({ error: "Failed to fetch available stock" });
    }
  });

  // Reserve stock for order
  app.post("/api/orders/:id/reserve-stock", async (req, res) => {
    try {
      if (!req.isAuthenticated() || !req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const orderId = req.params.id; // string, no parseInt
      const { items } = req.body;

      if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: "Items array is required" });
      }

      // reserveStock only takes 2 parameters: orderId and items
      const result = await inventoryService.reserveStock(orderId, items);
      
      res.json({ 
        ...result,
        expiresIn: 15 * 60 * 1000 // 15 minutes
      });
    } catch (error: any) {
      console.error("Error reserving stock:", error);
      res.status(400).json({ error: error.message || "Failed to reserve stock" });
    }
  });

  // Confirm purchase (convert reservation to actual sale)
  app.post("/api/orders/:id/confirm-purchase", async (req, res) => {
    try {
      if (!req.isAuthenticated() || !req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const orderId = req.params.id; // string
      const { items } = req.body;

      if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: "Items array is required" });
      }

      // confirmPurchase takes orderId and items
      const result = await inventoryService.confirmPurchase(orderId, items);
      
      res.json({ 
        ...result,
        message: "Purchase confirmed and stock updated"
      });
    } catch (error: any) {
      console.error("Error confirming purchase:", error);
      res.status(400).json({ error: error.message || "Failed to confirm purchase" });
    }
  });

  // Release stock reservation (e.g., cart abandoned or checkout cancelled)
  app.post("/api/orders/:id/release-reservation", async (req, res) => {
    try {
      const orderId = req.params.id; // string, no parseInt

      // releaseReservation is void, doesn't return a promise
      inventoryService.releaseReservation(orderId);
      res.json({ success: true, message: "Reservation released" });
    } catch (error: any) {
      console.error("Error releasing reservation:", error);
      res.status(400).json({ error: error.message || "Failed to release reservation" });
    }
  });

  // Admin: Reconcile inventory
  app.post("/api/admin/inventory/reconcile", requireAdmin, async (req, res) => {
    try {
      const { updates } = req.body;

      if (!Array.isArray(updates) || updates.length === 0) {
        return res.status(400).json({ error: "Updates array is required" });
      }

      // Validate format
      for (const update of updates) {
        if (!update.productId || update.physicalCount === undefined || !update.reason) {
          return res.status(400).json({ 
            error: "Each update must have productId, physicalCount, and reason" 
          });
        }
      }

      // reconcileStock takes an array of updates
      const result = await inventoryService.reconcileStock(updates);

      res.json({ 
        ...result,
        message: "Inventory reconciled successfully"
      });
    } catch (error: any) {
      console.error("Error reconciling inventory:", error);
      res.status(400).json({ error: error.message || "Failed to reconcile inventory" });
    }
  });
}
