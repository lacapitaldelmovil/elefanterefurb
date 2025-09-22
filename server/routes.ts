import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertProductSchema, insertTradeInSchema, insertOrderSchema, insertReviewSchema, insertWishlistSchema } from "@shared/schema";
import { z } from "zod";
import { setupAuth } from "./auth";

// CSRF Protection: Validate Origin/Referer for state-changing endpoints
function validateOrigin(req: any, res: any): boolean {
  if (process.env.NODE_ENV !== 'production') {
    return true; // Skip in development
  }
  
  let originHeader = req.get('Origin');
  if (!originHeader) {
    // Fallback to Referer if Origin is missing
    const referer = req.get('Referer');
    if (referer) {
      try {
        originHeader = new URL(referer).origin;
      } catch {
        res.status(403).json({ message: "Invalid Referer header" });
        return false;
      }
    }
  }
  
  if (!originHeader) {
    res.status(403).json({ message: "Origin or Referer header required" });
    return false;
  }
  
  // Parse origin URL safely
  let originUrl;
  try {
    originUrl = new URL(originHeader);
  } catch {
    res.status(403).json({ message: "Invalid Origin header" });
    return false;
  }
  
  // SECURITY: Exact host matching, no prefix attacks
  const allowedHosts = [
    process.env.FRONTEND_URL ? new URL(process.env.FRONTEND_URL).host : null,
    req.get('Host'), // Same-origin requests
  ].filter(Boolean);
  
  // Require HTTPS in production
  if (originUrl.protocol !== 'https:') {
    console.warn(`CSRF: Blocked non-HTTPS origin: ${originHeader}`);
    res.status(403).json({ message: "HTTPS required" });
    return false;
  }
  
  // Exact host matching
  const isAllowed = allowedHosts.includes(originUrl.host);
  
  if (!isAllowed) {
    console.warn(`CSRF: Blocked request from origin: ${originHeader}, allowed: ${allowedHosts.join(', ')}`);
    res.status(403).json({ message: "Invalid origin" });
    return false;
  }
  
  return true;
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup authentication routes - from javascript_auth_all_persistance integration
  setupAuth(app);

  // Products routes
  app.get("/api/products", async (req, res) => {
    try {
      const { model, condition, category, priceRange, search, storage: storageParam, color } = req.query;
      const filters = {
        model: model as string,
        condition: condition as string,
        category: category as string,
        priceRange: priceRange as string,
        search: search as string,
        storage: storageParam as string,
        color: color as string,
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

  // Trade-ins routes - require authentication
  app.post("/api/trade-ins", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      // CSRF Protection
      if (!validateOrigin(req, res)) {
        return;
      }

      // SECURITY: Add userId from authenticated user
      const tradeInData = insertTradeInSchema.parse({
        ...req.body,
        userId: req.user!.id,
        customerEmail: req.user!.email,
      });
      
      const tradeIn = await storage.createTradeIn(tradeInData);
      console.log(`Trade-in created for user ${req.user!.id}`);
      res.json(tradeIn);
    } catch (error) {
      console.error("Error creating trade-in:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid trade-in data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create trade-in" });
    }
  });

  app.get("/api/trade-ins/:id", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const tradeIn = await storage.getTradeIn(req.params.id);
      if (!tradeIn) {
        return res.status(404).json({ message: "Trade-in not found" });
      }

      // SECURITY: Verify ownership
      if (tradeIn.userId !== req.user!.id) {
        return res.status(403).json({ message: "Access denied" });
      }

      res.json(tradeIn);
    } catch (error) {
      console.error("Error fetching trade-in:", error);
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

  // Orders routes - require authentication
  app.get("/api/orders", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }
      
      const orders = await storage.getOrdersByUser(req.user!.id);
      res.json(orders);
    } catch (error) {
      console.error("Error fetching user orders:", error);
      res.status(500).json({ message: "Failed to fetch orders" });
    }
  });

  app.post("/api/orders", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      // CSRF Protection
      if (!validateOrigin(req, res)) {
        return;
      }

      const { items, shippingAddress, tradeInId } = req.body;

      // Validate items array exists
      if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ message: "Order must contain at least one item" });
      }

      // SECURITY: Validate all products exist and calculate totals server-side
      let calculatedSubtotal = 0;
      const validatedItems = [];

      for (const item of items) {
        const { productId, quantity } = item;
        
        if (!productId || !quantity || quantity <= 0) {
          return res.status(400).json({ message: "Invalid item data" });
        }

        // Get authoritative product price from database
        const product = await storage.getProduct(productId);
        if (!product) {
          return res.status(400).json({ message: `Product not found: ${productId}` });
        }

        if (!product.inStock) {
          return res.status(400).json({ message: `Product out of stock: ${product.name}` });
        }

        // Use database price, not client price
        const itemTotal = parseFloat(product.price) * quantity;
        calculatedSubtotal += itemTotal;

        validatedItems.push({
          productId: product.id,
          productName: product.name,
          productPrice: product.price,
          quantity: quantity,
          total: itemTotal.toFixed(2)
        });
      }

      // SECURITY: Validate trade-in ownership if provided
      if (tradeInId) {
        const tradeIn = await storage.getTradeIn(tradeInId);
        if (!tradeIn) {
          return res.status(400).json({ message: "Trade-in not found" });
        }
        if (tradeIn.userId !== req.user!.id) {
          return res.status(403).json({ message: "Trade-in access denied - not your trade-in" });
        }
        console.log(`Trade-in ${tradeInId} ownership verified for user ${req.user!.id}`);
      }

      // SECURITY: Calculate tax and total server-side (21% IVA)
      const calculatedTax = calculatedSubtotal * 0.21;
      const calculatedTotal = calculatedSubtotal + calculatedTax;

      // Create order with server-calculated totals
      const orderData = insertOrderSchema.parse({
        customerEmail: req.user!.email,
        customerName: `${req.user!.firstName} ${req.user!.lastName}`,
        shippingAddress,
        items: validatedItems,
        subtotal: calculatedSubtotal.toFixed(2),
        tax: calculatedTax.toFixed(2),
        total: calculatedTotal.toFixed(2),
        userId: req.user!.id,
        tradeInId: tradeInId || null,
      });
      
      const order = await storage.createOrder(orderData);
      console.log(`Order created with server-calculated total: €${calculatedTotal.toFixed(2)} for user ${req.user!.id}`);
      res.status(201).json(order);
    } catch (error) {
      console.error("Error creating order:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid order data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create order" });
    }
  });

  app.get("/api/orders/:id", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const order = await storage.getOrder(req.params.id);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }

      // Ensure user can only access their own orders
      if (order.userId !== req.user!.id) {
        return res.status(403).json({ message: "Access denied" });
      }

      res.json(order);
    } catch (error) {
      console.error("Error fetching order:", error);
      res.status(500).json({ message: "Failed to fetch order" });
    }
  });

  // Simulate payment processing
  app.post("/api/orders/:id/pay", async (req, res) => {
    try {
      // SECURITY: Require authentication
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      // CSRF Protection
      if (!validateOrigin(req, res)) {
        return;
      }

      const { paymentMethod } = req.body;
      
      if (!paymentMethod) {
        return res.status(400).json({ message: "Payment method required" });
      }

      const order = await storage.getOrder(req.params.id);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }

      // SECURITY: Verify order ownership
      if (order.userId !== req.user!.id) {
        return res.status(403).json({ message: "Access denied" });
      }

      // IDEMPOTENCY: Check if order is already paid
      if (order.paymentStatus === "paid") {
        console.log(`Payment already processed for order ${req.params.id}`);
        return res.json(order);
      }

      // VALIDATION: Only allow payment for pending orders
      if (order.paymentStatus !== "pending") {
        return res.status(400).json({ 
          message: `Cannot process payment for order with status: ${order.paymentStatus}` 
        });
      }

      // Simulate payment processing
      const updatedOrder = await storage.updateOrder(req.params.id, {
        paymentStatus: "paid",
        status: "processing"
      });

      if (!updatedOrder) {
        return res.status(500).json({ message: "Failed to update order after payment" });
      }

      console.log(`Payment processed for order ${req.params.id} by user ${req.user!.id} via ${paymentMethod}`);
      res.json(updatedOrder);
    } catch (error) {
      console.error("Payment processing error:", error);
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

  // Wishlist routes
  app.get("/api/wishlist", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const wishlistItems = await storage.getWishlistByUser(req.user!.id);
      res.json(wishlistItems);
    } catch (error) {
      console.error("Error fetching wishlist:", error);
      res.status(500).json({ message: "Failed to fetch wishlist" });
    }
  });

  app.post("/api/wishlist", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      // CSRF Protection
      if (!validateOrigin(req, res)) {
        return;
      }

      // Validate request body with Zod
      const validatedData = insertWishlistSchema.parse({
        userId: req.user!.id,
        productId: req.body.productId,
      });
      
      if (!validatedData.productId) {
        return res.status(400).json({ message: "Product ID is required" });
      }

      // Check if product exists
      const product = await storage.getProduct(validatedData.productId);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }

      // Check if already in wishlist
      const isAlreadyInWishlist = await storage.isInWishlist(req.user!.id, validatedData.productId);
      if (isAlreadyInWishlist) {
        return res.status(409).json({ message: "Product already in wishlist" });
      }

      const wishlistItem = await storage.addToWishlist(validatedData);

      console.log(`User ${req.user!.id} added product ${validatedData.productId} to wishlist`);
      res.status(201).json(wishlistItem);
    } catch (error) {
      console.error("Error adding to wishlist:", error);
      res.status(500).json({ message: "Failed to add to wishlist" });
    }
  });

  app.delete("/api/wishlist/:productId", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      // CSRF Protection
      if (!validateOrigin(req, res)) {
        return;
      }

      const { productId } = req.params;

      const removed = await storage.removeFromWishlist(req.user!.id, productId);
      
      if (!removed) {
        return res.status(404).json({ message: "Product not found in wishlist" });
      }

      console.log(`User ${req.user!.id} removed product ${productId} from wishlist`);
      res.json({ message: "Product removed from wishlist" });
    } catch (error) {
      console.error("Error removing from wishlist:", error);
      res.status(500).json({ message: "Failed to remove from wishlist" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
