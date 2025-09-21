import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertProductSchema, insertTradeInSchema, insertOrderSchema, insertReviewSchema } from "@shared/schema";
import { z } from "zod";
import { setupAuth } from "./auth";

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup authentication routes - from javascript_auth_all_persistance integration
  setupAuth(app);

  // Products routes
  app.get("/api/products", async (req, res) => {
    try {
      const { model, condition, category, priceRange } = req.query;
      const filters = {
        model: model as string,
        condition: condition as string,
        category: category as string,
        priceRange: priceRange as string,
      };
      
      // Remove undefined values
      Object.keys(filters).forEach(key => {
        if (filters[key as keyof typeof filters] === undefined) {
          delete filters[key as keyof typeof filters];
        }
      });

      const products = await storage.getProducts(Object.keys(filters).length > 0 ? filters : undefined);
      res.json(products);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch products" });
    }
  });

  app.get("/api/products/:id", async (req, res) => {
    try {
      const product = await storage.getProduct(req.params.id);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch product" });
    }
  });

  // Trade-ins routes
  app.post("/api/trade-ins", async (req, res) => {
    try {
      const tradeInData = insertTradeInSchema.parse(req.body);
      const tradeIn = await storage.createTradeIn(tradeInData);
      res.json(tradeIn);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid trade-in data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create trade-in" });
    }
  });

  app.get("/api/trade-ins/:id", async (req, res) => {
    try {
      const tradeIn = await storage.getTradeIn(req.params.id);
      if (!tradeIn) {
        return res.status(404).json({ message: "Trade-in not found" });
      }
      res.json(tradeIn);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch trade-in" });
    }
  });

  // Calculate trade-in value endpoint
  app.post("/api/trade-ins/calculate", async (req, res) => {
    try {
      const { deviceModel, deviceStorage, deviceCondition } = req.body;
      
      if (!deviceModel || !deviceStorage || !deviceCondition) {
        return res.status(400).json({ message: "Missing required fields" });
      }

      // Mock calculation logic based on model, storage, and condition
      let baseValue = 0;
      
      switch(deviceModel) {
        case 'iphone-14-pro':
          baseValue = 650;
          break;
        case 'iphone-14':
          baseValue = 550;
          break;
        case 'iphone-13-pro':
          baseValue = 500;
          break;
        case 'iphone-13':
          baseValue = 450;
          break;
        case 'iphone-12-pro':
          baseValue = 400;
          break;
        case 'iphone-12':
          baseValue = 350;
          break;
        case 'iphone-se':
          baseValue = 200;
          break;
        default:
          baseValue = 200;
      }

      // Storage multiplier
      switch(deviceStorage) {
        case '256GB':
          baseValue *= 1.2;
          break;
        case '512GB':
          baseValue *= 1.4;
          break;
        case '1TB':
          baseValue *= 1.6;
          break;
      }

      // Condition multiplier
      switch(deviceCondition) {
        case 'excellent':
          baseValue *= 0.8;
          break;
        case 'good':
          baseValue *= 0.65;
          break;
        case 'fair':
          baseValue *= 0.5;
          break;
      }

      res.json({ estimatedValue: Math.round(baseValue) });
    } catch (error) {
      res.status(500).json({ message: "Failed to calculate trade-in value" });
    }
  });

  // Orders routes
  app.post("/api/orders", async (req, res) => {
    try {
      const orderData = insertOrderSchema.parse(req.body);
      const order = await storage.createOrder(orderData);
      res.json(order);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid order data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create order" });
    }
  });

  app.get("/api/orders/:id", async (req, res) => {
    try {
      const order = await storage.getOrder(req.params.id);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }
      res.json(order);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch order" });
    }
  });

  // Simulate payment processing
  app.post("/api/orders/:id/pay", async (req, res) => {
    try {
      const { paymentMethod } = req.body;
      
      if (!paymentMethod) {
        return res.status(400).json({ message: "Payment method required" });
      }

      const order = await storage.getOrder(req.params.id);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }

      // Simulate payment processing
      const updatedOrder = await storage.updateOrder(req.params.id, {
        paymentStatus: "paid",
        status: "processing"
      });

      res.json(updatedOrder);
    } catch (error) {
      res.status(500).json({ message: "Payment failed" });
    }
  });

  // Reviews routes
  app.get("/api/reviews", async (req, res) => {
    try {
      const { productId } = req.query;
      const reviews = await storage.getReviews(productId as string);
      res.json(reviews);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch reviews" });
    }
  });

  app.post("/api/reviews", async (req, res) => {
    try {
      const reviewData = insertReviewSchema.parse(req.body);
      const review = await storage.createReview(reviewData);
      res.json(review);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid review data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create review" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
