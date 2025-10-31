import type { Express } from "express";
import express from "express";
import { createServer, type Server } from "http";
import rateLimit from "express-rate-limit";
import { storage } from "./storage";
import { insertProductSchema, insertTradeInSchema, insertOrderSchema, insertReviewSchema, insertWishlistSchema, insertStockMovementSchema, insertSearchAnalyticsSchema, insertUserNotificationPreferencesSchema, insertNotificationSchema, insertNotificationTemplateSchema, type SearchFilters, type Order } from "@shared/schema";
import { z } from "zod";
import { setupAuth, hashPassword } from "./auth";
import { StripeService, createPaymentIntentSchema, confirmPaymentSchema } from "./stripe";
import { NotificationService } from "./notification-service";
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";
import { FinancingService } from "./financing-service";
import { InventoryService } from "./inventory-service";
import { registerFinancingRoutes } from "./routes-financing";
import feedRoutes from "./routes/feed";

// Input sanitization and validation helpers
function sanitizeSearchInput(input: string): string {
  if (!input || typeof input !== 'string') return '';
  
  // Remove potentially harmful characters and PII patterns
  return input
    .trim()
    .substring(0, 100) // Limit query length
    .replace(/[<>\"'`]/g, '') // Remove HTML/script injection chars
    .replace(/\b\d{3}-\d{2}-\d{4}\b/g, '') // Remove SSN patterns
    .replace(/\b\d{16}\b/g, '') // Remove credit card patterns
    .replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, '') // Remove email patterns
    .replace(/\s+/g, ' '); // Normalize whitespace
}

// Notification content sanitization
function sanitizeNotificationContent(input: string, maxLength: number = 1000): string {
  if (!input || typeof input !== 'string') return '';
  
  return input
    .trim()
    .substring(0, maxLength)
    .replace(/[<>]/g, '') // Remove HTML brackets to prevent injection
    .replace(/[\"'`]/g, '') // Remove quotes that could break out of attributes
    .replace(/javascript:/gi, '') // Remove javascript: protocol
    .replace(/data:/gi, '') // Remove data: protocol
    .replace(/vbscript:/gi, '') // Remove vbscript: protocol
    .replace(/on\w+\s*=/gi, '') // Remove event handlers like onclick=
    .replace(/\s+/g, ' '); // Normalize whitespace
}

function validateLimit(limit: any, maxLimit: number, defaultLimit: number): number {
  if (!limit) return defaultLimit;
  const parsed = parseInt(limit as string, 10);
  if (isNaN(parsed) || parsed < 1) return defaultLimit;
  return Math.min(parsed, maxLimit);
}

// Rate limiting configurations for search endpoints
const searchRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  limit: 100, // Limit each IP to 100 requests per windowMs
  message: {
    message: "Demasiadas búsquedas. Intenta de nuevo en un minuto.",
    code: "RATE_LIMIT_EXCEEDED"
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const suggestionsRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  limit: 200, // Higher limit for autocomplete (more frequent)
  message: {
    message: "Demasiadas solicitudes de sugerencias. Intenta de nuevo en un minuto.",
    code: "RATE_LIMIT_EXCEEDED"
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const analyticsRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  limit: 50, // Lower limit for analytics tracking
  message: {
    message: "Demasiadas solicitudes de analíticas. Intenta de nuevo en un minuto.",
    code: "RATE_LIMIT_EXCEEDED"
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Notification rate limiting
const notificationRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  limit: 30, // Limit for notification actions
  message: {
    message: "Demasiadas solicitudes de notificaciones. Intenta de nuevo en un minuto.",
    code: "RATE_LIMIT_EXCEEDED"
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const adminNotificationRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  limit: 10, // Lower limit for admin actions (broadcasting, etc.)
  message: {
    message: "Demasiadas solicitudes administrativas. Intenta de nuevo en un minuto.", 
    code: "RATE_LIMIT_EXCEEDED"
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Admin authentication middleware
const requireAdmin = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (!req.user || !req.user.isAdmin) {
    return res.status(403).json({ message: "Admin access required" });
  }
  next();
};

// Analytics query parameter schemas
const analyticsDateRangeSchema = z.object({
  from: z.string().transform((val) => new Date(val)).optional(),
  to: z.string().transform((val) => new Date(val)).optional(),
  interval: z.enum(['day', 'week', 'month']).optional(),
});

const topProductsSchema = z.object({
  from: z.string().transform((val) => new Date(val)).optional(),
  to: z.string().transform((val) => new Date(val)).optional(),
  by: z.enum(['units', 'revenue']).optional(),
  limit: z.string().transform((val) => parseInt(val, 10)).optional(),
});

const lowInventorySchema = z.object({
  threshold: z.string().transform((val) => parseInt(val, 10)).optional(),
});

// Notification validation schemas
const notificationQuerySchema = z.object({
  type: z.string().optional(),
  isRead: z.string().transform((val) => val === 'true').optional(),
  limit: z.string().transform((val) => parseInt(val, 10)).optional(),
  offset: z.string().transform((val) => parseInt(val, 10)).optional(),
  sortBy: z.enum(['newest', 'oldest']).optional(),
  // Delta fetching support
  since: z.string().transform((val) => new Date(val)).optional(),
  // ETag support 
  ifNoneMatch: z.string().optional(),
});

const markReadSchema = z.object({
  notificationIds: z.array(z.string()).optional(), // For bulk mark as read
  all: z.boolean().optional(), // Mark all as read
});

const bulkNotificationSchema = z.object({
  type: z.enum(['new_product', 'price_drop', 'stock_alert', 'order_update', 'promotion', 'system']),
  title: z.string().min(1, "El título es requerido").max(200, "El título no puede exceder 200 caracteres")
    .transform((val) => sanitizeNotificationContent(val, 200)),
  message: z.string().min(1, "El mensaje es requerido").max(1000, "El mensaje no puede exceder 1000 caracteres")
    .transform((val) => sanitizeNotificationContent(val, 1000)),
  data: z.object({}).optional(),
  userFilters: z.object({
    hasProduct: z.string().optional(),
    inWishlist: z.string().optional(),
  }).optional(),
});

const notificationStatsSchema = z.object({
  from: z.string().transform((val) => new Date(val)).optional(),
  to: z.string().transform((val) => new Date(val)).optional(),
});

// Standardized error response helper
function sendError(res: any, status: number, messageEs: string, details?: string, code?: string, errors?: any[]) {
  const response: any = { message: messageEs };
  if (details) response.details = details;
  if (code) response.code = code;
  if (errors) response.errors = errors;
  return res.status(status).json(response);
}

// Enhanced error handling utilities
function handleValidationError(res: any, error: z.ZodError) {
  return sendError(res, 400, "Datos inválidos", "Verifique que todos los campos estén completos y correctos.", "VALIDATION_ERROR", 
    error.errors.map(err => ({
      field: err.path.join('.'),
      message: err.message,
      code: err.code
    }))
  );
}

function handleDatabaseError(res: any, error: any, operation: string) {
  console.error(`Database error during ${operation}:`, error);
  
  if (error?.code === '23505') {
    return sendError(res, 409, "Datos duplicados", "Ya existe un registro con estos datos.", "DUPLICATE_ERROR");
  }
  
  if (error?.code === '23503') {
    return sendError(res, 400, "Referencias inválidas", "Los datos hacen referencia a registros que no existen.", "FOREIGN_KEY_ERROR");
  }
  
  return sendError(res, 500, "Error interno del servidor", `Ocurrió un problema durante ${operation}.`, "DATABASE_ERROR");
}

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

  // Register Google Shopping Feed routes
  app.use('/feed', feedRoutes);

  // User profile update route
  app.patch("/api/user/profile", async (req, res) => {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }

    // CSRF Protection for profile updates
    if (!validateOrigin(req, res)) {
      return;
    }

    try {
      const updateData = req.body;
      
      // Validate the update data
      const allowedFields = ['firstName', 'lastName', 'phone', 'email'];
      const filteredData: any = {};
      
      for (const [key, value] of Object.entries(updateData)) {
        if (allowedFields.includes(key) && value !== undefined) {
          filteredData[key] = value;
        }
      }

      if (Object.keys(filteredData).length === 0) {
        return res.status(400).json({ message: "No valid fields to update" });
      }

      // Check if email is already taken by another user
      if (filteredData.email && filteredData.email !== req.user.email) {
        const existingUser = await storage.getUserByEmail(filteredData.email);
        if (existingUser && existingUser.id !== req.user.id) {
          return res.status(400).json({ message: "Email already in use" });
        }
      }

      const updatedUser = await storage.updateUser(req.user.id, filteredData);
      
      if (!updatedUser) {
        return res.status(404).json({ message: "User not found" });
      }

      res.json(updatedUser);
    } catch (error) {
      console.error('Error updating user profile:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Notification routes - require authentication
  app.get("/api/notifications", notificationRateLimit, async (req, res) => {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }

    try {
      const queryResult = notificationQuerySchema.safeParse(req.query);
      
      if (!queryResult.success) {
        return handleValidationError(res, queryResult.error);
      }

      const filters = queryResult.data;
      
      // Generate ETag based on user, filters, and timestamp
      const etagData = {
        userId: req.user.id,
        filters: JSON.stringify(filters),
        timestamp: Math.floor(Date.now() / (60 * 1000)) // Update every minute
      };
      const etag = `"${Buffer.from(JSON.stringify(etagData)).toString('base64').slice(0, 16)}"`;
      
      // Check If-None-Match header for conditional requests
      const clientEtag = req.headers['if-none-match'];
      if (clientEtag && clientEtag === etag) {
        return res.status(304).end(); // Not Modified
      }
      
      const result = await storage.getNotifications(req.user.id, filters);
      
      // Set caching headers for performance
      res.set({
        'ETag': etag,
        'Cache-Control': 'private, max-age=30', // Cache for 30 seconds
        'Last-Modified': new Date().toUTCString(),
        'X-Total-Count': result.total.toString(),
        'X-Unread-Count': result.unreadCount.toString()
      });
      
      // Enhanced response format with metadata
      res.json({
        notifications: result.data,
        totalCount: result.total,
        unreadCount: result.unreadCount,
        hasMore: (filters.offset || 0) + (filters.limit || 20) < result.total,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error fetching notifications:', error);
      return handleDatabaseError(res, error, 'obtener notificaciones');
    }
  });

  app.post("/api/notifications/mark-read", notificationRateLimit, async (req, res) => {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }

    // CSRF Protection
    if (!validateOrigin(req, res)) {
      return;
    }

    try {
      const bodyResult = markReadSchema.safeParse(req.body);
      
      if (!bodyResult.success) {
        return handleValidationError(res, bodyResult.error);
      }

      const { notificationIds, all } = bodyResult.data;

      if (all) {
        // Mark all notifications as read
        const success = await storage.markAllNotificationsAsRead(req.user.id);
        return res.json({ success, message: "Todas las notificaciones marcadas como leídas" });
      } else if (notificationIds && notificationIds.length > 0) {
        // Mark specific notifications as read
        const results = await Promise.all(
          notificationIds.map(id => storage.markNotificationAsRead(id, req.user!.id))
        );
        const successCount = results.filter(Boolean).length;
        return res.json({ 
          success: successCount > 0, 
          markedCount: successCount,
          message: `${successCount} notificaciones marcadas como leídas` 
        });
      } else {
        return res.status(400).json({ message: "No se especificaron notificaciones para marcar" });
      }
    } catch (error) {
      console.error('Error marking notifications as read:', error);
      return handleDatabaseError(res, error, 'marcar notificaciones como leídas');
    }
  });

  app.delete("/api/notifications/:id", notificationRateLimit, async (req, res) => {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }

    // CSRF Protection
    if (!validateOrigin(req, res)) {
      return;
    }

    try {
      const { id } = req.params;
      
      if (!id) {
        return res.status(400).json({ message: "ID de notificación requerido" });
      }

      const success = await storage.deleteNotification(id, req.user.id);
      
      if (success) {
        res.json({ success: true, message: "Notificación eliminada" });
      } else {
        res.status(404).json({ message: "Notificación no encontrada" });
      }
    } catch (error) {
      console.error('Error deleting notification:', error);
      return handleDatabaseError(res, error, 'eliminar notificación');
    }
  });

  app.get("/api/notifications/unread-count", notificationRateLimit, async (req, res) => {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }

    try {
      // Enhanced caching for unread count (lightweight optimization)
      const count = await storage.getUnreadNotificationCount(req.user.id);
      
      // Generate ETag for unread count caching
      const etag = `"unread-${req.user.id}-${Math.floor(Date.now() / (30 * 1000))}"`;
      
      // Check If-None-Match header
      const clientEtag = req.headers['if-none-match'];
      if (clientEtag && clientEtag === etag) {
        return res.status(304).end();
      }
      
      // Set performance headers
      res.set({
        'ETag': etag,
        'Cache-Control': 'private, max-age=30',
        'X-Count': count.toString()
      });
      
      res.json({ count, timestamp: new Date().toISOString() });
    } catch (error) {
      console.error('Error getting unread notification count:', error);
      return handleDatabaseError(res, error, 'obtener contador de notificaciones');
    }
  });

  app.get("/api/notifications/preferences", notificationRateLimit, async (req, res) => {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }

    try {
      const preferences = await storage.getUserNotificationPreferences(req.user.id);
      res.json(preferences);
    } catch (error) {
      console.error('Error getting notification preferences:', error);
      return handleDatabaseError(res, error, 'obtener preferencias de notificación');
    }
  });

  app.put("/api/notifications/preferences", notificationRateLimit, async (req, res) => {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }

    // CSRF Protection
    if (!validateOrigin(req, res)) {
      return;
    }

    try {
      const bodyResult = insertUserNotificationPreferencesSchema.partial().safeParse(req.body);
      
      if (!bodyResult.success) {
        return handleValidationError(res, bodyResult.error);
      }

      const updates = bodyResult.data;
      const updatedPreferences = await storage.updateUserNotificationPreferences(req.user.id, updates);
      
      if (updatedPreferences) {
        res.json(updatedPreferences);
      } else {
        // Create new preferences if none exist
        const newPreferences = await storage.createUserNotificationPreferences({
          ...updates,
          userId: req.user.id
        });
        res.status(201).json(newPreferences);
      }
    } catch (error) {
      console.error('Error updating notification preferences:', error);
      return handleDatabaseError(res, error, 'actualizar preferencias de notificación');
    }
  });

  // Enhanced Products routes with intelligent search
  app.get("/api/products", searchRateLimit, async (req, res) => {
    try {
      const { model, condition, category, priceRange, search, storage: storageParam, color, minPrice, maxPrice, sortBy, sortOrder, enhanced } = req.query;
      const filters: SearchFilters = {
        model: model as string,
        condition: condition as string,
        category: category as string,
        priceRange: priceRange as string,
        search: search as string,
        storage: storageParam as string,
        color: color as string,
        minPrice: minPrice ? parseInt(minPrice as string) : undefined,
        maxPrice: maxPrice ? parseInt(maxPrice as string) : undefined,
        sortBy: sortBy as string,
        sortOrder: sortOrder as string,
      };
      
      // Remove undefined values
      Object.keys(filters).forEach(key => {
        if (filters[key as keyof typeof filters] === undefined) {
          delete filters[key as keyof typeof filters];
        }
      });

      // Sanitize search input if present
      if (filters.search) {
        filters.search = sanitizeSearchInput(filters.search);
        if (filters.search.length > 100) {
          return res.status(400).json({ message: "Search query too long. Maximum 100 characters." });
        }
      }
      
      // Use enhanced search if requested or if there's a search query
      if (enhanced === 'true' || search) {
        const searchResult = await storage.searchProducts(filters);
        res.json(searchResult);
      } else {
        const products = await storage.getProducts(Object.keys(filters).length > 0 ? filters : undefined);
        res.json(products);
      }
    } catch (error: any) {
      return handleDatabaseError(res, error, "consulta de productos");
    }
  });

  // Enhanced Search endpoints for autocomplete and analytics
  app.get("/api/search/suggestions", suggestionsRateLimit, async (req, res) => {
    try {
      const { q, limit } = req.query;
      
      if (!q || typeof q !== 'string') {
        return res.status(400).json({ message: "Query parameter 'q' is required" });
      }
      
      // Sanitize and validate input
      const sanitizedQuery = sanitizeSearchInput(q as string);
      
      if (sanitizedQuery.length < 2) {
        return res.json([]);
      }
      
      if (sanitizedQuery.length > 100) {
        return res.status(400).json({ message: "Query too long. Maximum 100 characters." });
      }
      
      // Cap suggestions to max 20 for security
      const limitNum = validateLimit(limit, 20, 10);
      const suggestions = await storage.getSearchSuggestions(sanitizedQuery, limitNum);
      
      res.json(suggestions);
    } catch (error: any) {
      return handleDatabaseError(res, error, "búsqueda de sugerencias");
    }
  });

  app.get("/api/search/popular", searchRateLimit, async (req, res) => {
    try {
      const { limit } = req.query;
      const limitNum = validateLimit(limit, 50, 10);
      
      const popularTerms = await storage.getPopularSearchTerms(limitNum);
      res.json(popularTerms);
    } catch (error: any) {
      return handleDatabaseError(res, error, "consulta de términos populares");
    }
  });

  app.get("/api/search/facets", searchRateLimit, async (req, res) => {
    try {
      const { model, condition, category, priceRange, search, storage: storageParam, color, minPrice, maxPrice } = req.query;
      const filters: SearchFilters = {
        model: model as string,
        condition: condition as string,
        category: category as string,
        priceRange: priceRange as string,
        search: search as string,
        storage: storageParam as string,
        color: color as string,
        minPrice: minPrice ? parseInt(minPrice as string) : undefined,
        maxPrice: maxPrice ? parseInt(maxPrice as string) : undefined,
      };
      
      // Remove undefined values
      Object.keys(filters).forEach(key => {
        if (filters[key as keyof typeof filters] === undefined) {
          delete filters[key as keyof typeof filters];
        }
      });
      
      const facets = await storage.getSearchFacets(Object.keys(filters).length > 0 ? filters : undefined);
      res.json(facets);
    } catch (error: any) {
      return handleDatabaseError(res, error, "consulta de facetas");
    }
  });

  app.post("/api/search/analytics", analyticsRateLimit, async (req, res) => {
    try {
      const validationResult = insertSearchAnalyticsSchema.safeParse(req.body);
      if (!validationResult.success) {
        return handleValidationError(res, validationResult.error);
      }
      
      const analytics = await storage.trackSearchAnalytics(validationResult.data);
      res.status(201).json(analytics);
    } catch (error: any) {
      return handleDatabaseError(res, error, "registro de analíticas de búsqueda");
    }
  });

  app.get("/api/search/stats", async (req, res) => {
    if (!req.user || !req.user.isAdmin) {
      return res.status(403).json({ message: "Admin access required" });
    }
    
    try {
      const { from, to } = req.query;
      
      const fromDate = from ? new Date(from as string) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // 30 days ago
      const toDate = to ? new Date(to as string) : new Date();
      
      const stats = await storage.getSearchStats(fromDate, toDate);
      res.json(stats);
    } catch (error: any) {
      return handleDatabaseError(res, error, "consulta de estadísticas de búsqueda");
    }
  });

  app.get("/api/products/:id", async (req, res) => {
    try {
      const product = await storage.getProduct(req.params.id);
      if (!product) {
        return sendError(res, 404, "Producto no encontrado", "El producto solicitado no existe o ha sido eliminado.");
      }
      res.json(product);
    } catch (error: any) {
      return handleDatabaseError(res, error, "consulta de producto");
    }
  });

  // Get all variants for a specific model
  app.get("/api/products/model/:model/variants", async (req, res) => {
    try {
      const model = req.params.model;
      const variants = await storage.getProductsByModel(model);
      res.json(variants);
    } catch (error: any) {
      return handleDatabaseError(res, error, "consulta de variantes de modelo");
    }
  });

  // Product Add-ons endpoints
  app.get("/api/products/:id/add-ons", async (req, res) => {
  try {
    const productId = req.params.id;
    const addOns = await storage.getProductAddOns(productId);
    res.json(addOns);
  } catch (error: any) {
    return handleDatabaseError(res, error, "consulta de opciones adicionales");
  }
});

// Create product add-on
app.post("/api/products/:id/add-ons", requireAdmin, async (req, res) => {
  try {
    const productId = req.params.id;
    const addOnData = { ...req.body, productId };
    const addOn = await storage.createProductAddOn(addOnData);
    res.json(addOn);
  } catch (error: any) {
    return handleDatabaseError(res, error, "creación de opción adicional");
  }
});

// Update product add-on
app.put("/api/products/:productId/add-ons/:addOnId", requireAdmin, async (req, res) => {
  try {
    const { addOnId } = req.params;
    const updates = req.body;
    const addOn = await storage.updateProductAddOn(addOnId, updates);
    if (!addOn) {
      return res.status(404).json({ message: "Opción adicional no encontrada" });
    }
    res.json(addOn);
  } catch (error: any) {
    return handleDatabaseError(res, error, "actualización de opción adicional");
  }
});

// Delete product add-on
app.delete("/api/products/:productId/add-ons/:addOnId", requireAdmin, async (req, res) => {
  try {
    const { addOnId } = req.params;
    const success = await storage.deleteProductAddOn(addOnId);
    if (!success) {
      return res.status(404).json({ message: "Opción adicional no encontrada" });
    }
    res.json({ message: "Opción adicional eliminada correctamente" });
  } catch (error: any) {
    return handleDatabaseError(res, error, "eliminación de opción adicional");
  }
});  // Shipping Methods - Public endpoints
  app.get("/api/shipping-methods", async (req, res) => {
    try {
      const { region } = req.query;
      const methods = await storage.getShippingMethods(region as string);
      res.json(methods);
    } catch (error: any) {
      return handleDatabaseError(res, error, "consulta de métodos de envío");
    }
  });

  app.get("/api/shipping-methods/:id", async (req, res) => {
    try {
      const method = await storage.getShippingMethod(req.params.id);
      if (!method) {
        return sendError(res, 404, "Método de envío no encontrado", "El método de envío solicitado no existe.");
      }
      res.json(method);
    } catch (error: any) {
      return handleDatabaseError(res, error, "consulta de método de envío");
    }
  });

  // Payment Methods - Public endpoints
  app.get("/api/payment-methods", async (req, res) => {
    try {
      const { region } = req.query;
      const methods = await storage.getPaymentMethods(region as string);
      res.json(methods);
    } catch (error: any) {
      return handleDatabaseError(res, error, "consulta de métodos de pago");
    }
  });

  app.get("/api/payment-methods/:id", async (req, res) => {
    try {
      const method = await storage.getPaymentMethod(req.params.id);
      if (!method) {
        return sendError(res, 404, "Método de pago no encontrado", "El método de pago solicitado no existe.");
      }
      res.json(method);
    } catch (error: any) {
      return handleDatabaseError(res, error, "consulta de método de pago");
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
    } catch (error: any) {
      console.error("Error creating trade-in:", error);
      if (error instanceof z.ZodError) {
        return handleValidationError(res, error);
      }
      return handleDatabaseError(res, error, "creación de intercambio");
    }
  });

  // Get all trade-ins for current user
  app.get("/api/trade-ins", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const tradeIns = await storage.getTradeInsByUser(req.user!.id);
      res.json(tradeIns);
    } catch (error: any) {
      console.error("Error fetching user trade-ins:", error);
      return handleDatabaseError(res, error, "consulta de intercambios");
    }
  });

  app.get("/api/trade-ins/:id", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const tradeIn = await storage.getTradeIn(req.params.id);
      if (!tradeIn) {
        return sendError(res, 404, "Intercambio no encontrado", "El intercambio solicitado no existe.");
      }

      // SECURITY: Verify ownership
      if (tradeIn.userId !== req.user!.id) {
        return sendError(res, 403, "Acceso denegado", "No tienes permisos para acceder a este intercambio.");
      }

      res.json(tradeIn);
    } catch (error: any) {
      console.error("Error fetching trade-in:", error);
      return handleDatabaseError(res, error, "consulta de intercambio");
    }
  });

  // Calculate trade-in value endpoint
  app.post("/api/trade-ins/calculate", async (req, res) => {
    try {
      const { 
        deviceModel, 
        deviceStorage, 
        deviceCondition,
        batteryHealth,
        screenCondition,
        bodyCondition,
        camerasWorking,
        buttonsWorking,
        speakersWorking,
        microphoneWorking,
        faceIdTouchIdWorking,
        chargingPortWorking,
        wifiWorking,
        bluetoothWorking,
        hasOriginalBox,
        hasCharger,
        hasCable,
        hasEarphones 
      } = req.body;
      
      if (!deviceModel || !deviceStorage || !deviceCondition) {
        return sendError(res, 400, "Campos requeridos faltantes", "Debe proporcionar modelo, almacenamiento y condición del dispositivo.");
      }

      // 1. Obtener configuración de precios del modelo desde la base de datos
      const pricingConfig = await storage.getPricingConfigByModel(deviceModel);
      
      if (!pricingConfig) {
        return sendError(res, 404, "Modelo no encontrado", "No se encontró configuración de precios para este modelo.");
      }

      // 2. Calcular precio base en EUR
      let basePrice = parseFloat(pricingConfig.basePriceEur || '0');
      const originalBasePrice = basePrice;

      // 3. Aplicar multiplicador por almacenamiento
      const storageMultipliers: Record<string, string | null> = {
        '64GB': pricingConfig.storage64gbMultiplier,
        '128GB': pricingConfig.storage128gbMultiplier,
        '256GB': pricingConfig.storage256gbMultiplier,
        '512GB': pricingConfig.storage512gbMultiplier,
        '1TB': pricingConfig.storage1tbMultiplier,
      };
      const storageMultiplier = parseFloat(storageMultipliers[deviceStorage] || '1.00');
      basePrice *= storageMultiplier;

      // 4. Aplicar multiplicador por condición
      const conditionMultipliers: Record<string, string | null> = {
        'Excelente': pricingConfig.conditionExcellentMultiplier,
        'Bueno': pricingConfig.conditionGoodMultiplier,
        'Aceptable': pricingConfig.conditionAcceptableMultiplier,
      };
      const conditionMultiplier = parseFloat(conditionMultipliers[deviceCondition] || '1.00');
      const basePriceAfterStorage = basePrice;
      basePrice *= conditionMultiplier;

      // 5. Aplicar penalizaciones
      let totalPenalties = 0;

      // Batería
      if (batteryHealth === 'Regular') {
        totalPenalties += parseFloat(pricingConfig.batteryFairPenalty || '0');
      } else if (batteryHealth === 'Pobre') {
        totalPenalties += parseFloat(pricingConfig.batteryPoorPenalty || '0');
      } else if (batteryHealth === 'Bueno') {
        totalPenalties += parseFloat(pricingConfig.batteryGoodPenalty || '0');
      }

      // Pantalla
      if (screenCondition === 'Rayones Visibles') {
        totalPenalties += parseFloat(pricingConfig.screenScratchedPenalty || '0');
      } else if (screenCondition === 'Grietas') {
        totalPenalties += parseFloat(pricingConfig.screenCrackedPenalty || '0');
      }

      // Cuerpo
      if (bodyCondition === 'Rayones Notorios') {
        totalPenalties += parseFloat(pricingConfig.bodyScratchedPenalty || '0');
      } else if (bodyCondition === 'Abolladuras') {
        totalPenalties += parseFloat(pricingConfig.bodyDentedPenalty || '0');
      }

      // Funcionalidad
      if (camerasWorking && camerasWorking !== 'Todas funcionan') {
        totalPenalties += parseFloat(pricingConfig.cameraDefectPenalty || '0');
      }
      if (buttonsWorking && buttonsWorking !== 'Todos') {
        totalPenalties += parseFloat(pricingConfig.buttonDefectPenalty || '0');
      }
      if (speakersWorking && speakersWorking !== 'Perfecto') {
        totalPenalties += parseFloat(pricingConfig.speakerDefectPenalty || '0');
      }
      if (microphoneWorking && microphoneWorking !== 'Perfecto') {
        totalPenalties += parseFloat(pricingConfig.microphoneDefectPenalty || '0');
      }
      if (faceIdTouchIdWorking && faceIdTouchIdWorking === 'No funciona') {
        totalPenalties += parseFloat(pricingConfig.faceidDefectPenalty || '0');
      }
      if (chargingPortWorking && chargingPortWorking !== 'Perfecto') {
        totalPenalties += parseFloat(pricingConfig.chargingPortDefectPenalty || '0');
      }
      if (wifiWorking && wifiWorking !== 'Perfecto') {
        totalPenalties += parseFloat(pricingConfig.wifiDefectPenalty || '0');
      }
      if (bluetoothWorking && bluetoothWorking !== 'Perfecto') {
        totalPenalties += parseFloat(pricingConfig.bluetoothDefectPenalty || '0');
      }

      // 6. Aplicar bonificaciones por accesorios
      let totalBonuses = 0;
      if (hasOriginalBox) {
        totalBonuses += parseFloat(pricingConfig.hasBoxBonus || '0');
      }
      if (hasCharger) {
        totalBonuses += parseFloat(pricingConfig.hasChargerBonus || '0');
      }
      if (hasCable) {
        totalBonuses += parseFloat(pricingConfig.hasCableBonus || '0');
      }
      if (hasEarphones) {
        totalBonuses += parseFloat(pricingConfig.hasEarphonesBonus || '0');
      }

      // 7. Calcular valor final
      const estimatedValue = Math.max(0, basePrice - totalPenalties + totalBonuses);

      // 8. Retornar con desglose detallado
      res.json({
        estimatedValue: Math.round(estimatedValue * 100) / 100,
        breakdown: {
          basePrice: Math.round(originalBasePrice * 100) / 100,
          storageAdjustment: Math.round((basePriceAfterStorage - originalBasePrice) * 100) / 100,
          conditionAdjustment: Math.round((basePrice - basePriceAfterStorage) * 100) / 100,
          penalties: Math.round(totalPenalties * 100) / 100,
          bonuses: Math.round(totalBonuses * 100) / 100,
        }
      });
    } catch (error: any) {
      console.error("Error calculating trade-in value:", error);
      return handleDatabaseError(res, error, "cálculo de valor de intercambio");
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
    } catch (error: any) {
      console.error("Error fetching user orders:", error);
      return handleDatabaseError(res, error, "consulta de pedidos");
    }
  });

  app.post("/api/orders", async (req, res) => {
    try {
      // CSRF Protection
      if (!validateOrigin(req, res)) {
        return;
      }

      const { items, shippingAddress, tradeInId, customerEmail, customerName, customerPhone, createAccount, password, shippingMethodId, paymentMethodId, financingId, temporaryOrderId } = req.body;
      
      let userId = null;
      let userEmail = customerEmail;
      let userName = customerName;
      
      // If user is authenticated, use their info
      if (req.isAuthenticated()) {
        userId = req.user!.id;
        userEmail = req.user!.email;
        userName = `${req.user!.firstName} ${req.user!.lastName}`;
      } 
      // If not authenticated but wants to create account
      else if (createAccount && password) {
        // Check if email already exists
        const existingUser = await storage.getUserByEmail(customerEmail);
        if (existingUser) {
          return sendError(res, 400, "Email ya registrado", "Este email ya tiene una cuenta. Por favor inicia sesión.", "EMAIL_EXISTS");
        }
        
        // Parse names
        const names = customerName.split(' ');
        const firstName = names[0];
        const lastName = names.slice(1).join(' ') || firstName;
        
        // Create new user account
        try {
          const hashedPassword = await hashPassword(password);
          const newUser = await storage.createUser({
            email: customerEmail,
            firstName,
            lastName,
            phone: customerPhone,
            passwordHash: hashedPassword,
          });
          userId = newUser.id;
          userEmail = newUser.email;
          userName = `${newUser.firstName} ${newUser.lastName}`;
          console.log(`New account created for ${customerEmail} during checkout`);
        } catch (error: any) {
          console.error("Error creating user account:", error);
          return sendError(res, 500, "Error al crear cuenta", "No se pudo crear la cuenta de usuario.", "ACCOUNT_CREATION_FAILED");
        }
      }
      // Guest checkout - just use provided info
      else {
        userEmail = customerEmail;
        userName = customerName;
        console.log(`Guest checkout for ${customerEmail}`);
      }

      // Validate items array exists
      if (!items || !Array.isArray(items) || items.length === 0) {
        return sendError(res, 400, "Pedido vacío", "El pedido debe contener al menos un producto.", "EMPTY_ORDER");
      }

      const requestedRegion = typeof req.body.region === 'string' ? req.body.region : items[0]?.region;
      const normalizedRegion = typeof requestedRegion === 'string'
        ? (requestedRegion.toLowerCase().includes('mex') ? 'mexico' : 'spain')
        : 'spain';
      const requestedCurrency = typeof req.body.currency === 'string' ? req.body.currency : items[0]?.currency;
      const normalizedCurrency = typeof requestedCurrency === 'string' && requestedCurrency.toUpperCase() === 'MXN' ? 'MXN' : 'EUR';

      // SECURITY: Validate all products exist and calculate totals server-side
      let calculatedSubtotal = 0;
      const validatedItems = [];

      for (const item of items) {
        const { productId, quantity } = item;
        
        if (!productId || !quantity || quantity <= 0) {
          return sendError(res, 400, "Datos de producto inválidos", "Cada producto debe tener un ID válido y cantidad mayor a 0.", "INVALID_ITEM_DATA");
        }

        // Get authoritative product price from database
        const product = await storage.getProduct(productId);
        if (!product) {
          return sendError(res, 404, "Producto no encontrado", `El producto ${productId} no existe o no está disponible.`, "PRODUCT_NOT_FOUND");
        }

        // Check if product is active
        if (!product.isActive) {
          return sendError(res, 400, "Producto no disponible", `El producto ${product.name} no está disponible en este momento.`, "PRODUCT_INACTIVE");
        }

        // STOCK VALIDATION: Check if enough stock is available
        console.log(`🔍 Validating stock for product ${product.name} (${productId})`);
        console.log(`   Requested quantity: ${quantity}`);
        console.log(`   Product stockQuantity: ${product.stockQuantity}`);
        
        const hasStock = await storage.validateStock(productId, quantity);
        console.log(`   validateStock result: ${hasStock}`);
        
        if (!hasStock) {
          const availableUnits = typeof product.stockQuantity === "number" ? product.stockQuantity : parseInt(String(product.stockQuantity ?? 0), 10);
          console.log(`   ❌ INSUFFICIENT STOCK: available=${availableUnits}, requested=${quantity}`);
          return sendError(res, 400, "Stock insuficiente", `Solo quedan ${availableUnits} unidades de ${product.name}. Solicitado: ${quantity}`, "INSUFFICIENT_STOCK");
        }
        
        console.log(`   ✅ Stock validation passed`);


        // Use database price, not client price
        const itemCurrencyPreference = typeof item.currency === 'string' ? item.currency : normalizedCurrency;
        const shouldUseMxn = itemCurrencyPreference && itemCurrencyPreference.toUpperCase() === 'MXN';
        const priceSource = shouldUseMxn && product.priceMxn
          ? product.priceMxn
          : (product.priceEur ?? product.price);

        const parsedUnitPrice = typeof priceSource === 'number'
          ? priceSource
          : parseFloat(String(priceSource ?? '0'));
        const unitPrice = Number.isFinite(parsedUnitPrice) ? parsedUnitPrice : 0;
        const itemTotal = unitPrice * quantity;
        calculatedSubtotal += itemTotal;

        validatedItems.push({
          productId: product.id,
          productName: product.name,
          quantity,
          productPrice: unitPrice.toFixed(2),
          currency: shouldUseMxn && product.priceMxn ? 'MXN' : 'EUR',
          total: itemTotal.toFixed(2),
          storage: product.storage,
          color: product.color,
          condition: product.condition,
          batteryHealth: product.batteryHealth,
          image: Array.isArray(product.images) && product.images.length > 0 ? product.images[0] : null,
        });
      }

      // SECURITY: Validate trade-in ownership if provided (only for authenticated users)
      let tradeInDiscount = 0;
      if (tradeInId && userId) {
        const tradeIn = await storage.getTradeIn(tradeInId);
        if (!tradeIn) {
          return res.status(400).json({ message: "Trade-in not found" });
        }
        if (tradeIn.userId !== userId) {
          return res.status(403).json({ message: "Trade-in access denied - not your trade-in" });
        }
        // Apply trade-in discount (use approved value if available, otherwise estimated)
        const approvedVal = typeof tradeIn.approvedValue === 'number' 
          ? tradeIn.approvedValue 
          : parseFloat(String(tradeIn.approvedValue || '0'));
        const estimatedVal = typeof tradeIn.estimatedValue === 'number'
          ? tradeIn.estimatedValue
          : parseFloat(String(tradeIn.estimatedValue || '0'));
        tradeInDiscount = approvedVal || estimatedVal || 0;
        console.log(`Trade-in ${tradeInId} ownership verified for user ${userId}, discount: ${tradeInDiscount}`);
      }

      // Apply trade-in discount to subtotal
      const subtotalAfterTradeIn = Math.max(0, calculatedSubtotal - tradeInDiscount);

      // SECURITY: Calculate tax and total server-side (region-based IVA)
      const taxRate = normalizedRegion === 'mexico' ? 0.16 : 0.21;

      // Calculate shipping cost if shipping method provided
      let shippingCost = 0;
      if (shippingMethodId) {
        const shippingMethod = await storage.getShippingMethod(shippingMethodId);
        if (shippingMethod) {
          const shippingPrice = normalizedRegion === 'mexico' 
            ? parseFloat(shippingMethod.priceMxn || '0') 
            : parseFloat(shippingMethod.priceEur || '0');
          shippingCost = Number.isFinite(shippingPrice) ? shippingPrice : 0;
        }
      }

      // Calculate payment processing fee if payment method provided
      let paymentFee = 0;
      if (paymentMethodId) {
        const paymentMethod = await storage.getPaymentMethod(paymentMethodId);
        if (paymentMethod) {
          const feeRate = parseFloat(paymentMethod.processingFee || '0');
          paymentFee = subtotalAfterTradeIn * feeRate; // Apply fee to discounted subtotal
        }
      }

      // Recalculate total including shipping and payment fees
      const totalBeforeTax = subtotalAfterTradeIn + paymentFee;
      const recalculatedTax = totalBeforeTax * taxRate;
      const recalculatedTotal = totalBeforeTax + recalculatedTax + shippingCost;

      // Create order with server-calculated totals
      const orderData = insertOrderSchema.parse({
        customerEmail: userEmail,
        customerName: userName,
        customerPhone: customerPhone,
        shippingAddress,
        items: validatedItems,
        subtotal: calculatedSubtotal.toFixed(2),
        tax: recalculatedTax.toFixed(2),
        total: recalculatedTotal.toFixed(2),
        shippingCost: shippingCost.toFixed(2),
        shippingMethodId: shippingMethodId || null,
        paymentMethodId: paymentMethodId || null,
        userId: userId,
        tradeInId: tradeInId || null,
        financingId: financingId || null,
      });
      
      const order = await storage.createOrder(orderData);
      console.log(`Order created with server-calculated total: ${recalculatedTotal.toFixed(2)} ${userId ? `for user ${userId}` : 'as guest'}`);
      
      // If there's a temporaryOrderId, update the financing application with the real order ID
      if (temporaryOrderId && financingId) {
        try {
          const financingService = new FinancingService(storage);
          await financingService.updateFinancingOrderId(financingId, order.id);
          console.log(`Updated financing ${financingId} with real order ID: ${order.id}`);
        } catch (error) {
          console.error(`Failed to update financing ${financingId} with order ID:`, error);
          // Don't fail the order creation if this fails
        }
      }
      
      // Create order confirmation notification (only for registered users)
      if (userId) {
        await NotificationService.createOrderConfirmationNotification(
          userId,
          order.id,
          order.total,
          validatedItems.map(item => ({ 
            productName: item.productName, 
            quantity: item.quantity 
          }))
        );
      }
      
      res.status(201).json(order);
    } catch (error: any) {
      console.error("Error creating order:", error);
      if (error instanceof z.ZodError) {
        return handleValidationError(res, error);
      }
      return handleDatabaseError(res, error, "creación de pedido");
    }
  });

  app.get("/api/orders/:id", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const order = await storage.getOrder(req.params.id);
      if (!order) {
        return sendError(res, 404, "Pedido no encontrado", "El pedido solicitado no existe.");
      }

      // Ensure user can only access their own orders
      if (order.userId !== req.user!.id) {
        return sendError(res, 403, "Acceso denegado", "No tienes permisos para acceder a este pedido.");
      }

      res.json(order);
    } catch (error: any) {
      console.error("Error fetching order:", error);
      return handleDatabaseError(res, error, "consulta de pedido");
    }
  });

  // Create Stripe Payment Intent for an order
  app.post("/api/orders/:id/create-payment-intent", async (req, res) => {
    try {
      // CSRF Protection
      if (!validateOrigin(req, res)) {
        return;
      }

      const order = await storage.getOrder(req.params.id);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }

      // SECURITY: Verify order ownership (for registered users)
      if (order.userId && req.isAuthenticated()) {
        if (order.userId !== req.user!.id) {
          return res.status(403).json({ message: "Access denied" });
        }
      } else if (order.userId && !req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required for this order" });
      }
      // Guest orders (userId is null) can proceed without authentication

      // Check if payment intent already exists
      if (order.stripePaymentIntentId) {
        try {
          const existingPaymentIntent = await StripeService.getPaymentIntent(order.stripePaymentIntentId);
          
          // If payment intent exists and is not succeeded/canceled, return it
          if (!['succeeded', 'canceled'].includes(existingPaymentIntent.status)) {
            return res.json({
              clientSecret: existingPaymentIntent.client_secret,
              paymentIntentId: existingPaymentIntent.id,
            });
          }
        } catch (error) {
          console.log(`Existing payment intent ${order.stripePaymentIntentId} not found, creating new one`);
        }
      }

      // Determine currency from order items (all items should have same currency)
      const orderItems = Array.isArray(order.items) ? order.items : [];
      const itemCurrency = orderItems.length > 0 && orderItems[0]?.currency 
        ? String(orderItems[0].currency).toLowerCase()
        : 'eur';
      const stripeCurrency = itemCurrency === 'mxn' ? 'mxn' : 'eur';

      // Create new payment intent
      const paymentIntent = await StripeService.createPaymentIntent({
        amount: parseFloat(order.total),
        currency: stripeCurrency,
        orderId: order.id,
        metadata: {
          customerEmail: order.customerEmail || "",
          customerName: order.customerName || "",
          orderCurrency: stripeCurrency,
        },
      });

      // Update order with payment intent ID
      await storage.updateOrder(order.id, {
        stripePaymentIntentId: paymentIntent.id,
      });

      console.log(`Payment intent ${paymentIntent.id} created for order ${order.id}`);
      res.json({
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
      });
    } catch (error: any) {
      console.error("Payment error:", error);
      
      // Enhanced payment error handling
      if (error?.type === 'StripeCardError') {
        return res.status(400).json({ 
          message: "Error en el procesamiento del pago",
          details: "Su tarjeta fue rechazada. Verifique los datos o use otro método de pago.",
          decline_code: error.decline_code
        });
      }
      
      if (error?.type === 'StripeInvalidRequestError') {
        return res.status(400).json({ 
          message: "Datos de pago inválidos",
          details: "Verifique que todos los campos estén completos y correctos."
        });
      }
      
      res.status(500).json({ 
        message: "Error interno del servidor",
        details: "Ocurrió un problema procesando el pago. Inténtelo nuevamente."
      });
    }
  });

  // Process Stripe payment confirmation
  app.post("/api/orders/:id/pay", async (req, res) => {
    try {
      // CSRF Protection
      if (!validateOrigin(req, res)) {
        return;
      }

      const { paymentIntentId } = req.body;
      
      if (!paymentIntentId) {
        return sendError(res, 400, "ID de intención de pago requerido", "Debe proporcionar un ID de intención de pago válido.");
      }

      const order = await storage.getOrder(req.params.id);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }

      // SECURITY: Verify order ownership (for registered users)
      if (order.userId && req.isAuthenticated()) {
        if (order.userId !== req.user!.id) {
          return res.status(403).json({ message: "Access denied" });
        }
      } else if (order.userId && !req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required for this order" });
      }
      // Guest orders (userId is null) can proceed without authentication

      // IDEMPOTENCY: Check if order is already paid
      if (order.paymentStatus === "paid") {
        console.log(`Payment already processed for order ${req.params.id}`);
        return res.json({ 
          message: "Pago ya procesado",
          details: "Este pedido ya ha sido pagado exitosamente.",
          order 
        });
      }

      // VALIDATION: Only allow payment for pending orders
      if (order.paymentStatus !== "pending") {
        return res.status(400).json({ 
          message: `Cannot process payment for order with status: ${order.paymentStatus}` 
        });
      }

      // Verify the payment intent with Stripe
      const paymentIntent = await StripeService.getPaymentIntent(paymentIntentId);
      
      // SECURITY: Strict verification of payment intent
      if (paymentIntent.metadata.orderId !== order.id) {
        return res.status(400).json({ message: "Payment Intent does not match this order" });
      }
      
      // Verify payment intent ID matches what's stored in order
      if (order.stripePaymentIntentId && order.stripePaymentIntentId !== paymentIntentId) {
        return res.status(400).json({ message: "Payment Intent ID mismatch" });
      }
      
      // Verify amount matches order total (Stripe amounts are in cents)
      const expectedAmountInCents = Math.round(parseFloat(order.total) * 100);
      if (paymentIntent.amount !== expectedAmountInCents) {
        return res.status(400).json({ message: "Payment amount does not match order total" });
      }
      
      // Verify currency
      if (paymentIntent.currency !== "eur") {
        return res.status(400).json({ message: "Payment currency does not match expected currency" });
      }

      // Check payment status
      if (paymentIntent.status === "succeeded") {
        // STOCK DEDUCTION: Deduct stock for all items in the order
        try {
          const orderItems = order.items as any[];
          for (const item of orderItems) {
            await storage.updateStock(
              item.productId,
              -item.quantity, // Negative quantity for sale
              'sale',
              order.id,
              `Order ${order.id} payment confirmed`
            );
          }
        } catch (stockError: any) {
          console.error(`Stock deduction failed for order ${order.id}:`, stockError);
          // If stock deduction fails, we should not process the payment
          // This should ideally be handled in a transaction, but for now we'll log the error
          // and continue with order processing since payment already succeeded
        }

        // Payment succeeded, update order
        const updatedOrder = await storage.updateOrder(req.params.id, {
          paymentStatus: "paid",
          status: "processing",
          stripePaymentIntentId: paymentIntent.id,
        });

        if (!updatedOrder) {
          return sendError(res, 500, "Error interno", "No se pudo actualizar el estado del pedido después del pago.");
        }

        console.log(`Stripe payment confirmed for order ${req.params.id} - Payment Intent: ${paymentIntent.id}`);
        res.json(updatedOrder);
      } else if (paymentIntent.status === "requires_action" || paymentIntent.status === "requires_payment_method") {
        // Payment requires additional action
        res.status(400).json({ 
          message: "Payment requires additional action",
          requiresAction: true,
          clientSecret: paymentIntent.client_secret,
        });
      } else {
        // Payment failed or in other state
        const updatedOrder = await storage.updateOrder(req.params.id, {
          paymentStatus: "failed",
        });
        
        res.status(400).json({ 
          message: `Payment failed. Status: ${paymentIntent.status}`,
          paymentStatus: paymentIntent.status,
        });
      }
    } catch (error: any) {
      console.error("Payment processing error:", error);
      
      // Enhanced Stripe payment error handling
      if (error?.type === 'StripeCardError') {
        return sendError(res, 400, "Error en el procesamiento del pago", 
          "Su tarjeta fue rechazada. Verifique los datos o use otro método de pago.", 
          "STRIPE_CARD_ERROR"
        );
      }
      
      if (error?.type === 'StripeInvalidRequestError') {
        return sendError(res, 400, "Datos de pago inválidos", 
          "Los datos del pago son incorrectos. Verifique la información e inténtelo nuevamente.", 
          "STRIPE_INVALID_REQUEST"
        );
      }
      
      if (error?.type === 'StripeAuthenticationError') {
        return sendError(res, 500, "Error de autenticación del pago", 
          "Error en la configuración del sistema de pagos. Contacte al soporte.", 
          "STRIPE_AUTH_ERROR"
        );
      }
      
      return sendError(res, 500, "Error procesando el pago", 
        "Ocurrió un problema durante el procesamiento. Inténtelo nuevamente o contacte al soporte.", 
        "PAYMENT_PROCESSING_ERROR"
      );
    }
  });

  // PayPal payment endpoints
  app.post("/api/orders/:id/pay-paypal", async (req, res) => {
    try {
      if (!validateOrigin(req, res)) return;

      const order = await storage.getOrder(req.params.id);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }

      // TODO: Implementar PayPalService.createOrder() cuando tengas las credenciales
      // const paypalOrder = await PayPalService.createOrder(order.total, order.currency || 'EUR', order.id);
      
      // Por ahora, respuesta dummy
      res.json({
        success: true,
        provider: 'paypal',
        orderId: order.id,
        approvalUrl: `https://www.sandbox.paypal.com/checkoutnow?token=DUMMY_TOKEN`,
        message: 'PayPal payment endpoint - implementar con credenciales reales'
      });
    } catch (error) {
      console.error("PayPal payment error:", error);
      res.status(500).json({ message: "Error creating PayPal payment" });
    }
  });

  app.post("/api/orders/:id/pay-paypal/capture", async (req, res) => {
    try {
      if (!validateOrigin(req, res)) return;

      const { paypalOrderId } = req.body;
      const order = await storage.getOrder(req.params.id);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }

      // TODO: Implementar PayPalService.captureOrder(paypalOrderId)
      
      // Por ahora, simular captura exitosa
      await storage.updateOrder(order.id, {
        paymentStatus: "paid",
        status: "processing",
      });

      res.json({
        success: true,
        message: 'PayPal payment captured (dummy)',
        order
      });
    } catch (error) {
      console.error("PayPal capture error:", error);
      res.status(500).json({ message: "Error capturing PayPal payment" });
    }
  });

  // Conekta (OXXO) payment endpoints
  app.post("/api/orders/:id/pay-oxxo", async (req, res) => {
    try {
      if (!validateOrigin(req, res)) return;

      const order = await storage.getOrder(req.params.id);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }

      // TODO: Implementar ConektaService.createOXXOOrder()
      
      // Por ahora, respuesta dummy con referencia OXXO ficticia
      res.json({
        success: true,
        provider: 'conekta-oxxo',
        orderId: order.id,
        oxxoReference: `9876${Date.now().toString().slice(-10)}`,
        barcodeUrl: 'https://via.placeholder.com/300x100?text=OXXO+Barcode',
        amount: order.total,
        expiresAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
        message: 'OXXO payment endpoint - implementar con credenciales reales',
        instructions: [
          '1. Acude a cualquier tienda OXXO',
          '2. Proporciona la referencia al cajero',
          '3. Realiza el pago en efectivo',
          '4. Guarda tu comprobante'
        ]
      });
    } catch (error) {
      console.error("OXXO payment error:", error);
      res.status(500).json({ message: "Error creating OXXO payment" });
    }
  });

  // Mercado Pago payment endpoints
  app.post("/api/orders/:id/pay-mercadopago", async (req, res) => {
    try {
      if (!validateOrigin(req, res)) return;

      const order = await storage.getOrder(req.params.id);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }

      // TODO: Implementar MercadoPagoService.createPreference()
      
      // Por ahora, respuesta dummy
      res.json({
        success: true,
        provider: 'mercadopago',
        orderId: order.id,
        checkoutUrl: `https://www.mercadopago.com.mx/checkout/v1/redirect?pref_id=DUMMY_PREF_ID`,
        preferenceId: 'DUMMY_PREF_ID',
        message: 'Mercado Pago payment endpoint - implementar con credenciales reales'
      });
    } catch (error) {
      console.error("Mercado Pago payment error:", error);
      res.status(500).json({ message: "Error creating Mercado Pago payment" });
    }
  });

  // Bizum payment endpoint (España)
  app.post("/api/orders/:id/pay-bizum", async (req, res) => {
    try {
      if (!validateOrigin(req, res)) return;

      const order = await storage.getOrder(req.params.id);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }

      // Bizum requiere integración con banco específico
      res.json({
        success: true,
        provider: 'bizum',
        orderId: order.id,
        phoneNumber: '+34600000000', // Número dummy para testing
        amount: order.total,
        message: 'Bizum payment endpoint - requiere integración bancaria',
        instructions: [
          '1. Abre tu app bancaria',
          '2. Selecciona Bizum',
          '3. Envía el pago al número indicado',
          '4. Incluye como concepto el número de pedido'
        ]
      });
    } catch (error) {
      console.error("Bizum payment error:", error);
      res.status(500).json({ message: "Error creating Bizum payment" });
    }
  });

  // SPEI/Bank Transfer payment endpoint (México)
  app.post("/api/orders/:id/pay-spei", async (req, res) => {
    try {
      if (!validateOrigin(req, res)) return;

      const order = await storage.getOrder(req.params.id);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }

      // SPEI requiere CLABE interbancaria
      res.json({
        success: true,
        provider: 'spei',
        orderId: order.id,
        clabe: '012345678901234567', // CLABE dummy
        beneficiary: 'RefurbSwap México SA de CV',
        bank: 'BBVA México',
        reference: order.id.slice(-8).toUpperCase(),
        amount: order.total,
        message: 'SPEI payment endpoint - configurar cuenta bancaria real',
        instructions: [
          '1. Ingresa a tu banca en línea',
          '2. Selecciona Transferencia SPEI',
          '3. Usa la CLABE proporcionada',
          '4. Incluye la referencia en el concepto',
          '5. El pago se refleja en 24-48 horas'
        ]
      });
    } catch (error) {
      console.error("SPEI payment error:", error);
      res.status(500).json({ message: "Error creating SPEI payment" });
    }
  });

  // Webhook endpoints (dummy por ahora)
  app.post("/api/webhooks/paypal", async (req, res) => {
    try {
      // TODO: Verificar firma del webhook con PayPalService.verifyWebhook()
      console.log("PayPal webhook received:", req.body);
      res.status(200).send("Webhook received");
    } catch (error) {
      console.error("PayPal webhook error:", error);
      res.status(500).send("Webhook processing failed");
    }
  });

  app.post("/api/webhooks/conekta", async (req, res) => {
    try {
      // TODO: Verificar firma del webhook con ConektaService.verifyWebhook()
      console.log("Conekta webhook received:", req.body);
      res.status(200).send("Webhook received");
    } catch (error) {
      console.error("Conekta webhook error:", error);
      res.status(500).send("Webhook processing failed");
    }
  });

  app.post("/api/webhooks/mercadopago", async (req, res) => {
    try {
      // TODO: Verificar firma del webhook con MercadoPagoService.verifyWebhook()
      console.log("Mercado Pago webhook received:", req.body);
      res.status(200).send("Webhook received");
    } catch (error) {
      console.error("Mercado Pago webhook error:", error);
      res.status(500).send("Webhook processing failed");
    }
  });

  // Order Tracking routes
  
  // Get order tracking information with status history
  app.get("/api/orders/:id/tracking", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const order = await storage.getOrder(req.params.id);
      if (!order) {
        return sendError(res, 404, "Pedido no encontrado", "El pedido solicitado no existe.");
      }

      // SECURITY: Verify order ownership
      if (order.userId !== req.user!.id) {
        return res.status(403).json({ message: "Access denied" });
      }

      // Get status history
      const statusHistory = await storage.getOrderStatusHistory(req.params.id);

      res.json({
        order,
        statusHistory,
        tracking: {
          trackingNumber: order.trackingNumber,
          carrier: order.carrier,
          estimatedDeliveryDate: order.estimatedDeliveryDate,
          actualDeliveryDate: order.actualDeliveryDate,
        }
      });
    } catch (error: any) {
      console.error("Error fetching order tracking:", error);
      return handleDatabaseError(res, error, "consulta de seguimiento");
    }
  });

  // Track order by tracking number (public endpoint)
  app.get("/api/orders/track/:trackingNumber", async (req, res) => {
    try {
      const order = await storage.getOrderByTrackingNumber(req.params.trackingNumber);
      if (!order) {
        return sendError(res, 404, "Número de seguimiento no encontrado", "No se encontró ningún pedido con este número de seguimiento.");
      }

      // Get public status history only
      const allStatusHistory = await storage.getOrderStatusHistory(order.id);
      const publicStatusHistory = allStatusHistory.filter(history => history.isPublic);

      res.json({
        order: {
          id: order.id.slice(-8).toUpperCase(), // Only show last 8 chars of order ID
          status: order.status,
          customerName: order.customerName,
          total: order.total,
          createdAt: order.createdAt,
        },
        statusHistory: publicStatusHistory,
        tracking: {
          trackingNumber: order.trackingNumber,
          carrier: order.carrier,
          estimatedDeliveryDate: order.estimatedDeliveryDate,
          actualDeliveryDate: order.actualDeliveryDate,
        }
      });
    } catch (error: any) {
      console.error("Error tracking order by tracking number:", error);
      return handleDatabaseError(res, error, "seguimiento de pedido");
    }
  });

  // Admin: Update order status
  app.patch("/api/admin/orders/:id/status", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      // CSRF Protection
      if (!validateOrigin(req, res)) {
        return;
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { status, statusMessage, location } = req.body;
      
      if (!status) {
        return sendError(res, 400, "Estado requerido", "Debe proporcionar un estado válido.");
      }

      const order = await storage.getOrder(req.params.id);
      if (!order) {
        return sendError(res, 404, "Pedido no encontrado", "El pedido solicitado no existe.");
      }

      // Update order status with history
      const success = await storage.updateOrderStatus(
        req.params.id,
        status,
        statusMessage,
        location,
        req.user!.id,
        true // isPublic
      );

      if (!success) {
        return sendError(res, 500, "Error al actualizar estado", "No se pudo actualizar el estado del pedido.");
      }

      // Get updated order and status history
      const updatedOrder = await storage.getOrder(req.params.id);
      const statusHistory = await storage.getOrderStatusHistory(req.params.id);

      res.json({
        order: updatedOrder,
        statusHistory,
        message: "Estado actualizado exitosamente"
      });
    } catch (error: any) {
      console.error("Error updating order status:", error);
      return handleDatabaseError(res, error, "actualización de estado");
    }
  });

  // Admin: Add/Update tracking information
  app.post("/api/admin/orders/:id/tracking", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      // CSRF Protection
      if (!validateOrigin(req, res)) {
        return;
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { trackingNumber, carrier, estimatedDeliveryDate } = req.body;
      
      if (!trackingNumber || !carrier) {
        return sendError(res, 400, "Información de seguimiento requerida", "Debe proporcionar número de seguimiento y transportista.");
      }

      const order = await storage.getOrder(req.params.id);
      if (!order) {
        return sendError(res, 404, "Pedido no encontrado", "El pedido solicitado no existe.");
      }

      // Update order with tracking information
      const updatedOrder = await storage.updateOrder(req.params.id, {
        trackingNumber,
        carrier,
        estimatedDeliveryDate: estimatedDeliveryDate ? new Date(estimatedDeliveryDate) : undefined,
      });

      if (!updatedOrder) {
        return sendError(res, 500, "Error al actualizar seguimiento", "No se pudo actualizar la información de seguimiento.");
      }

      // Add status history entry if status should be updated to 'shipped'
      if (order.status !== 'shipped') {
        await storage.updateOrderStatus(
          req.params.id,
          'shipped',
          `Pedido enviado con ${carrier} - Número de seguimiento: ${trackingNumber}`,
          undefined,
          req.user!.id,
          true
        );
      }

      // Get updated order and status history
      const finalOrder = await storage.getOrder(req.params.id);
      const statusHistory = await storage.getOrderStatusHistory(req.params.id);

      res.json({
        order: finalOrder,
        statusHistory,
        message: "Información de seguimiento actualizada exitosamente"
      });
    } catch (error: any) {
      console.error("Error updating tracking information:", error);
      return handleDatabaseError(res, error, "actualización de seguimiento");
    }
  });

  // Reviews routes
  app.get("/api/reviews", async (req, res) => {
    try {
      const { productId, rating, verified, sortBy, page, pageSize } = req.query;
      
      const filters = {
        rating: rating ? parseInt(rating as string) : undefined,
        verified: verified === 'true' ? true : verified === 'false' ? false : undefined,
        sortBy: sortBy as 'newest' | 'oldest' | 'helpful' | 'rating-high' | 'rating-low' | undefined,
        page: page ? parseInt(page as string) : 1,
        pageSize: pageSize ? parseInt(pageSize as string) : 10,
      };
      
      // Remove undefined values (but keep page and pageSize defaults)
      const cleanFilters = Object.fromEntries(
        Object.entries(filters).filter(([key, v]) => v !== undefined || key === 'page' || key === 'pageSize')
      );
      
      const result = await storage.getReviews(productId as string, cleanFilters);
      
      // Backward compatibility: return array format if no pagination requested
      if (!req.query.page && !req.query.pageSize) {
        res.json(result.data);
      } else {
        res.json(result);
      }
    } catch (error: any) {
      return handleDatabaseError(res, error, "consulta de reseñas");
    }
  });

  app.post("/api/reviews", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      // CSRF Protection
      if (!validateOrigin(req, res)) {
        return;
      }

      // SECURITY: Use server-side user identity, ignore client userId
      const reviewData = insertReviewSchema.parse({
        ...req.body,
        userId: req.user!.id, // Override any client-provided userId
        customerName: `${req.user!.firstName} ${req.user!.lastName}` // Use authenticated user's name
      });

      // Validate that product exists
      if (reviewData.productId) {
        const product = await storage.getProduct(reviewData.productId);
        if (!product) {
          return res.status(404).json({ message: "Product not found" });
        }
      }

      const review = await storage.createReview(reviewData);
      res.json(review);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return handleValidationError(res, error);
      }
      return handleDatabaseError(res, error, "creación de reseña");
    }
  });

  // Review voting routes
  app.post("/api/reviews/:reviewId/vote", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      // CSRF Protection
      if (!validateOrigin(req, res)) {
        return;
      }

      const { reviewId } = req.params;
      const { isHelpful } = req.body;
      const userId = req.user!.id;

      // Validate vote data with Zod
      const voteData = z.object({ isHelpful: z.boolean() }).parse({ isHelpful });
      
      // Verify review exists
      const reviewsResult = await storage.getReviews(undefined, {});
      const reviewExists = reviewsResult.data.find((r: any) => r.id === reviewId);
      if (!reviewExists) {
        return res.status(404).json({ 
          message: "Reseña no encontrada",
          details: "La reseña que intentas evaluar no existe."
        });
      }

      await storage.voteOnReview(userId, reviewId, isHelpful);
      res.json({ 
        message: "Voto registrado exitosamente",
        details: "Tu evaluación ha sido guardada correctamente."
      });
    } catch (error: any) {
      console.error("Review voting error:", error);
      
      // Enhanced voting error handling
      if (error?.message && error.message.includes('foreign key')) {
        return res.status(404).json({ 
          message: "Reseña no encontrada",
          details: "La reseña que intentas evaluar no existe."
        });
      }
      
      res.status(500).json({ 
        message: "Error al registrar voto",
        details: "No se pudo procesar tu voto. Inténtalo nuevamente."
      });
    }
  });

  app.get("/api/reviews/:reviewId/vote", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const { reviewId } = req.params;
      const userId = req.user!.id;

      const vote = await storage.getUserVoteOnReview(userId, reviewId);
      res.json(vote);
    } catch (error) {
      console.error("Get user vote error:", error);
      res.status(500).json({ message: "Failed to get vote" });
    }
  });

  // Review stats route
  app.get("/api/products/:productId/review-stats", async (req, res) => {
    try {
      const { productId } = req.params;
      const stats = await storage.getReviewStats(productId);
      res.json(stats);
    } catch (error: any) {
      console.error("Review stats error:", error);
      
      // Enhanced stats error handling
      if (error?.message && error.message.includes('not found')) {
        return res.status(404).json({ 
          message: "Producto no encontrado",
          details: "No se encontraron estadísticas para este producto."
        });
      }
      
      res.status(500).json({ 
        message: "Error al obtener estadísticas",
        details: "No se pudieron cargar las estadísticas de reseñas."
      });
    }
  });

  // Stripe configuration endpoint - provides publishable key to frontend
  app.get("/api/stripe/config", (req, res) => {
    const publishableKey = process.env.STRIPE_PUBLISHABLE_KEY;
    
    if (!publishableKey) {
      return res.status(503).json({ 
        message: "Stripe not configured",
        details: "Payment functionality is currently unavailable."
      });
    }
    
    res.json({ 
      publishableKey: publishableKey,
      available: true
    });
  });

  // Stripe webhook endpoint for secure payment confirmation
  // Note: This needs to be configured with express.raw() middleware for signature verification
  app.post("/api/stripe/webhook", express.raw({ type: 'application/json' }), async (req, res) => {
    try {
      const signature = req.get("stripe-signature");
      const payload = req.body;

      if (!signature) {
        return res.status(400).json({ message: "Missing stripe-signature header" });
      }

      // Webhook secret should be configured in production
      const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
      
      let event;
      if (webhookSecret) {
        try {
          // Verify webhook signature in production
          event = StripeService.validateWebhookSignature(payload.toString(), signature, webhookSecret);
          console.log(`Stripe webhook verified: ${event.type}`);
        } catch (error) {
          console.error("Webhook signature verification failed:", error);
          return res.status(400).json({ message: "Invalid signature" });
        }
      } else {
        // In development without webhook secret, parse the body directly
        console.warn("STRIPE_WEBHOOK_SECRET not configured - webhook signature verification disabled");
        try {
          event = JSON.parse(payload.toString());
          console.log(`Stripe webhook received (unverified): ${event.type}`);
        } catch (parseError) {
          console.error("Failed to parse webhook payload:", parseError);
          return res.status(400).json({ message: "Invalid JSON payload" });
        }
      }
      
      // Handle webhook events
      if (event.type === "payment_intent.succeeded") {
        const paymentIntent = event.data.object;
        const orderId = paymentIntent.metadata?.orderId;
        
        if (orderId) {
          // Get order details for stock deduction
          const order = await storage.getOrder(orderId);
          if (order) {
            // STOCK DEDUCTION: Deduct stock for all items in the order
            try {
              const orderItems = order.items as any[];
              for (const item of orderItems) {
                await storage.updateStock(
                  item.productId,
                  -item.quantity, // Negative quantity for sale
                  'sale',
                  order.id,
                  `Webhook: Order ${order.id} payment confirmed`
                );
              }
            } catch (stockError: any) {
              console.error(`Webhook: Stock deduction failed for order ${order.id}:`, stockError);
            }

            // Update order status to paid
            const updatedOrder = await storage.updateOrder(orderId, {
              paymentStatus: "paid",
              status: "processing",
            });
            
            if (updatedOrder) {
              console.log(`Webhook: Order ${orderId} marked as paid via payment intent ${paymentIntent.id}`);
            } else {
              console.error(`Webhook: Failed to update order ${orderId}`);
            }
          } else {
            console.error(`Webhook: Order ${orderId} not found for stock deduction`);
          }
        } else {
          console.warn("Webhook: payment_intent.succeeded event missing orderId in metadata");
        }
      } else if (event.type === "payment_intent.payment_failed") {
        const paymentIntent = event.data.object;
        const orderId = paymentIntent.metadata?.orderId;
        
        if (orderId) {
          // Update order status to failed
          const updatedOrder = await storage.updateOrder(orderId, {
            paymentStatus: "failed",
          });
          
          if (updatedOrder) {
            console.log(`Webhook: Order ${orderId} marked as payment failed`);
          } else {
            console.error(`Webhook: Failed to update order ${orderId} to failed status`);
          }
        } else {
          console.warn("Webhook: payment_intent.payment_failed event missing orderId in metadata");
        }
      } else {
        console.log(`Webhook: Unhandled event type ${event.type}`);
      }

      res.json({ received: true });
    } catch (error: any) {
      console.error("Webhook error:", error);
      
      // Enhanced webhook error handling
      if (error?.message && error.message.includes('signature')) {
        return res.status(400).json({ 
          message: "Firma de webhook inválida",
          details: "La verificación de seguridad del webhook falló."
        });
      }
      
      res.status(500).json({ 
        message: "Error procesando webhook",
        details: "Ocurrió un error interno procesando la notificación de pago."
      });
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

  // Admin routes - require admin privileges
  app.get("/api/admin/stats", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const [orderStats, userStats] = await Promise.all([
        storage.getOrderStats(),
        storage.getUserStats(),
      ]);

      res.json({
        orders: orderStats,
        users: userStats,
      });
    } catch (error) {
      console.error("Error fetching admin stats:", error);
      res.status(500).json({ message: "Failed to fetch admin stats" });
    }
  });

  app.get("/api/admin/users", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const users = await storage.getAllUsers();
      // Remove password hashes from response
      const safeUsers = users.map(({ passwordHash, ...user }) => user);
      res.json(safeUsers);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.get("/api/admin/orders", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const orders = await storage.getAllOrders();
      res.json(orders);
    } catch (error) {
      console.error("Error fetching orders:", error);
      res.status(500).json({ message: "Failed to fetch orders" });
    }
  });

  app.patch("/api/admin/orders/:orderId", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      // CSRF Protection
      if (!validateOrigin(req, res)) {
        return;
      }

      const { orderId } = req.params;
      const { status, trackingNumber } = req.body;

      // Validate input
      if (!orderId) {
        return res.status(400).json({ message: "Order ID is required" });
      }

      // Update order
      const updateData: Partial<Order> = {};
      if (status) updateData.status = status;
      if (trackingNumber !== undefined) updateData.trackingNumber = trackingNumber;

      const updatedOrder = await storage.updateOrder(orderId, updateData);
      
      if (!updatedOrder) {
        return res.status(404).json({ message: "Order not found" });
      }

      res.json(updatedOrder);
    } catch (error) {
      console.error("Error updating order:", error);
      res.status(500).json({ message: "Failed to update order" });
    }
  });

  // Admin notification routes - require admin privileges
  app.post("/api/admin/notifications/broadcast", adminNotificationRateLimit, async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      // CSRF Protection
      if (!validateOrigin(req, res)) {
        return;
      }

      const bodyResult = bulkNotificationSchema.safeParse(req.body);
      
      if (!bodyResult.success) {
        return handleValidationError(res, bodyResult.error);
      }

      const { type, title, message, data, userFilters } = bodyResult.data;

      // Get target users based on filters
      const targetUsers = await storage.getUsersForNotificationType(type, userFilters);
      
      if (targetUsers.length === 0) {
        return res.status(400).json({ message: "No users found matching the specified criteria" });
      }

      // Create notifications for all target users
      const notifications = targetUsers.map(targetUser => ({
        userId: targetUser.id,
        type,
        title,
        message,
        data: data || {},
        deliveryMethod: 'in_app' as const,
        isDelivered: true,
        deliveredAt: new Date()
      }));

      const createdNotifications = await storage.createBulkNotifications(notifications);

      res.json({ 
        success: true, 
        message: `${createdNotifications.length} notificaciones enviadas`,
        sent: createdNotifications.length,
        targetUsers: targetUsers.length
      });
    } catch (error) {
      console.error('Error broadcasting notifications:', error);
      return handleDatabaseError(res, error, 'enviar notificaciones masivas');
    }
  });

  app.get("/api/admin/notifications/analytics", analyticsRateLimit, async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const queryResult = notificationStatsSchema.safeParse(req.query);
      
      if (!queryResult.success) {
        return handleValidationError(res, queryResult.error);
      }

      const { from, to } = queryResult.data;
      const fromDate = from || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // Default: 30 days ago
      const toDate = to || new Date();

      const stats = await storage.getNotificationStats(fromDate, toDate);
      res.json(stats);
    } catch (error) {
      console.error('Error fetching notification analytics:', error);
      return handleDatabaseError(res, error, 'obtener analíticas de notificaciones');
    }
  });

  app.get("/api/admin/notifications/templates", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { type, isActive } = req.query;
      const filters: any = {};
      
      if (type) filters.type = type as string;
      if (isActive !== undefined) filters.isActive = isActive === 'true';

      const templates = await storage.getNotificationTemplates(filters);
      res.json(templates);
    } catch (error) {
      console.error('Error fetching notification templates:', error);
      return handleDatabaseError(res, error, 'obtener plantillas de notificación');
    }
  });

  app.post("/api/admin/notifications/templates", adminNotificationRateLimit, async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      // CSRF Protection
      if (!validateOrigin(req, res)) {
        return;
      }

      const bodyResult = insertNotificationTemplateSchema.safeParse(req.body);
      
      if (!bodyResult.success) {
        return handleValidationError(res, bodyResult.error);
      }

      const template = await storage.createNotificationTemplate(bodyResult.data);
      res.status(201).json(template);
    } catch (error) {
      console.error('Error creating notification template:', error);
      return handleDatabaseError(res, error, 'crear plantilla de notificación');
    }
  });

  app.put("/api/admin/notifications/templates/:id", adminNotificationRateLimit, async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      // CSRF Protection
      if (!validateOrigin(req, res)) {
        return;
      }

      const { id } = req.params;
      const bodyResult = insertNotificationTemplateSchema.partial().safeParse(req.body);
      
      if (!bodyResult.success) {
        return handleValidationError(res, bodyResult.error);
      }

      const updatedTemplate = await storage.updateNotificationTemplate(id, bodyResult.data);
      
      if (updatedTemplate) {
        res.json(updatedTemplate);
      } else {
        res.status(404).json({ message: "Plantilla no encontrada" });
      }
    } catch (error) {
      console.error('Error updating notification template:', error);
      return handleDatabaseError(res, error, 'actualizar plantilla de notificación');
    }
  });

  app.delete("/api/admin/notifications/templates/:id", adminNotificationRateLimit, async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      // CSRF Protection
      if (!validateOrigin(req, res)) {
        return;
      }

      const { id } = req.params;
      const success = await storage.deleteNotificationTemplate(id);
      
      if (success) {
        res.json({ success: true, message: "Plantilla eliminada" });
      } else {
        res.status(404).json({ message: "Plantilla no encontrada" });
      }
    } catch (error) {
      console.error('Error deleting notification template:', error);
      return handleDatabaseError(res, error, 'eliminar plantilla de notificación');
    }
  });

  app.get("/api/admin/trade-ins", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const tradeIns = await storage.getAllTradeIns();
      res.json(tradeIns);
    } catch (error) {
      console.error("Error fetching trade-ins:", error);
      res.status(500).json({ message: "Failed to fetch trade-ins" });
    }
  });

  // Trade-In Pricing Configuration endpoints
  app.get("/api/admin/pricing-configs", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const configs = await storage.getAllPricingConfigs();
      res.json(configs);
    } catch (error) {
      console.error("Error fetching pricing configs:", error);
      res.status(500).json({ message: "Failed to fetch pricing configurations" });
    }
  });

  app.patch("/api/admin/pricing-configs/:id", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      // CSRF Protection
      if (!validateOrigin(req, res)) {
        return;
      }

      const configId = req.params.id;
      const updates = req.body;

      // Validate that at least one field is being updated
      if (Object.keys(updates).length === 0) {
        return res.status(400).json({ message: "No fields to update" });
      }

      const updatedConfig = await storage.updatePricingConfig(configId, updates);
      if (!updatedConfig) {
        return res.status(404).json({ message: "Pricing configuration not found" });
      }

      console.log(`Admin ${user.id} updated pricing config ${configId}`);
      res.json(updatedConfig);
    } catch (error) {
      console.error("Error updating pricing config:", error);
      res.status(500).json({ message: "Failed to update pricing configuration" });
    }
  });

  // Image Mappings endpoints
  app.get("/api/admin/image-mappings", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const mappings = await storage.getAllImageMappings();
      res.json(mappings);
    } catch (error) {
      console.error("Error fetching image mappings:", error);
      res.status(500).json({ message: "Failed to fetch image mappings" });
    }
  });

  app.post("/api/admin/image-mappings", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      // CSRF Protection
      if (!validateOrigin(req, res)) {
        return;
      }

      const { model, color, images } = req.body;

      if (!model || !color || !Array.isArray(images) || images.length === 0) {
        return res.status(400).json({ message: "Model, color, and images array required" });
      }

      const result = await storage.saveImageMapping(model, color, images);
      console.log(`Admin ${user.id} saved image mapping for ${model} ${color} - ${result.affectedProducts} products updated`);
      res.json(result);
    } catch (error) {
      console.error("Error saving image mapping:", error);
      res.status(500).json({ message: "Failed to save image mapping" });
    }
  });

  app.delete("/api/admin/image-mappings", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      // CSRF Protection
      if (!validateOrigin(req, res)) {
        return;
      }

      const { model, color } = req.body;

      if (!model || !color) {
        return res.status(400).json({ message: "Model and color required" });
      }

      await storage.deleteImageMapping(model, color);
      console.log(`Admin ${user.id} deleted image mapping for ${model} ${color}`);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting image mapping:", error);
      res.status(500).json({ message: "Failed to delete image mapping" });
    }
  });

  app.put("/api/admin/products/:id", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      // CSRF Protection
      if (!validateOrigin(req, res)) {
        return;
      }

      const productId = req.params.id;
      const updates = insertProductSchema.partial().parse(req.body);

      const updatedProduct = await storage.updateProduct(productId, updates);
      if (!updatedProduct) {
        return res.status(404).json({ message: "Product not found" });
      }

      console.log(`Admin ${user.id} updated product ${productId}`);
      res.json(updatedProduct);
    } catch (error) {
      console.error("Error updating product:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid product data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update product" });
    }
  });

  // PATCH endpoint for partial updates (like toggling isFeatured)
  app.patch("/api/admin/products/:id", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      // CSRF Protection
      if (!validateOrigin(req, res)) {
        return;
      }

      const productId = req.params.id;
      const updates = req.body;

      const updatedProduct = await storage.updateProduct(productId, updates);
      if (!updatedProduct) {
        return res.status(404).json({ message: "Product not found" });
      }

      console.log(`Admin ${user.id} patched product ${productId}`, updates);
      res.json(updatedProduct);
    } catch (error) {
      console.error("Error patching product:", error);
      res.status(500).json({ message: "Failed to update product" });
    }
  });

  app.delete("/api/admin/products/:id", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      // CSRF Protection
      if (!validateOrigin(req, res)) {
        return;
      }

      const productId = req.params.id;
      const deleted = await storage.deleteProduct(productId);
      
      if (!deleted) {
        return res.status(404).json({ message: "Product not found" });
      }

      console.log(`Admin ${user.id} deleted product ${productId}`);
      res.json({ message: "Product deleted successfully" });
    } catch (error) {
      console.error("Error deleting product:", error);
      res.status(500).json({ message: "Failed to delete product" });
    }
  });

  app.post("/api/admin/products", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      // CSRF Protection
      if (!validateOrigin(req, res)) {
        return;
      }

      const productData = insertProductSchema.parse(req.body);
      const newProduct = await storage.createProduct(productData);

      console.log(`Admin ${user.id} created product ${newProduct.id}`);
      res.status(201).json(newProduct);
    } catch (error) {
      console.error("Error creating product:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid product data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create product" });
    }
  });

  // Admin: Shipping Methods Management
  app.get("/api/admin/shipping-methods", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const methods = await storage.getAllShippingMethods();
      res.json(methods);
    } catch (error) {
      console.error("Error fetching shipping methods:", error);
      res.status(500).json({ message: "Failed to fetch shipping methods" });
    }
  });

  app.post("/api/admin/shipping-methods", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      if (!validateOrigin(req, res)) {
        return;
      }

      const method = await storage.createShippingMethod(req.body);
      console.log(`Admin ${user.id} created shipping method ${method.id}`);
      res.status(201).json(method);
    } catch (error) {
      console.error("Error creating shipping method:", error);
      res.status(500).json({ message: "Failed to create shipping method" });
    }
  });

  app.put("/api/admin/shipping-methods/:id", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      if (!validateOrigin(req, res)) {
        return;
      }

      const method = await storage.updateShippingMethod(req.params.id, req.body);
      if (!method) {
        return res.status(404).json({ message: "Shipping method not found" });
      }

      console.log(`Admin ${user.id} updated shipping method ${method.id}`);
      res.json(method);
    } catch (error) {
      console.error("Error updating shipping method:", error);
      res.status(500).json({ message: "Failed to update shipping method" });
    }
  });

  app.delete("/api/admin/shipping-methods/:id", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      if (!validateOrigin(req, res)) {
        return;
      }

      const deleted = await storage.deleteShippingMethod(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Shipping method not found" });
      }

      console.log(`Admin ${user.id} deleted shipping method ${req.params.id}`);
      res.json({ message: "Shipping method deleted successfully" });
    } catch (error) {
      console.error("Error deleting shipping method:", error);
      res.status(500).json({ message: "Failed to delete shipping method" });
    }
  });

  // Admin: Payment Methods Management
  app.get("/api/admin/payment-methods", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const methods = await storage.getAllPaymentMethods();
      res.json(methods);
    } catch (error) {
      console.error("Error fetching payment methods:", error);
      res.status(500).json({ message: "Failed to fetch payment methods" });
    }
  });

  app.post("/api/admin/payment-methods", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      if (!validateOrigin(req, res)) {
        return;
      }

      const method = await storage.createPaymentMethod(req.body);
      console.log(`Admin ${user.id} created payment method ${method.id}`);
      res.status(201).json(method);
    } catch (error) {
      console.error("Error creating payment method:", error);
      res.status(500).json({ message: "Failed to create payment method" });
    }
  });

  app.put("/api/admin/payment-methods/:id", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      if (!validateOrigin(req, res)) {
        return;
      }

      const method = await storage.updatePaymentMethod(req.params.id, req.body);
      if (!method) {
        return res.status(404).json({ message: "Payment method not found" });
      }

      console.log(`Admin ${user.id} updated payment method ${method.id}`);
      res.json(method);
    } catch (error) {
      console.error("Error updating payment method:", error);
      res.status(500).json({ message: "Failed to update payment method" });
    }
  });

  app.delete("/api/admin/payment-methods/:id", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      if (!validateOrigin(req, res)) {
        return;
      }

      const deleted = await storage.deletePaymentMethod(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Payment method not found" });
      }

      console.log(`Admin ${user.id} deleted payment method ${req.params.id}`);
      res.json({ message: "Payment method deleted successfully" });
    } catch (error) {
      console.error("Error deleting payment method:", error);
      res.status(500).json({ message: "Failed to delete payment method" });
    }
  });

//   // Product Variants routes
//   app.get("/api/products/:productId/variants", async (req, res) => {
//     try {
//       const variants = await storage.getProductVariants(req.params.productId);
//       res.json(variants);
//     } catch (error) {
//       console.error("Error fetching product variants:", error);
//       res.status(500).json({ message: "Failed to fetch product variants" });
//     }
//   });
// 
//   app.post("/api/admin/products/:productId/variants", async (req, res) => {
//     try {
//       if (!req.isAuthenticated()) {
//         return res.status(401).json({ message: "Authentication required" });
//       }
// 
//       const user = await storage.getUserById(req.user!.id);
//       if (!user || !user.isAdmin) {
//         return res.status(403).json({ message: "Admin access required" });
//       }
// 
//       if (!validateOrigin(req, res)) {
//         return;
//       }
// 
//       const variantData = { ...req.body, productId: req.params.productId };
//       const newVariant = await storage.createProductVariant(variantData);
// 
//       console.log(`Admin ${user.id} created variant ${newVariant.id} for product ${req.params.productId}`);
//       res.status(201).json(newVariant);
//     } catch (error) {
//       console.error("Error creating product variant:", error);
//       res.status(500).json({ message: "Failed to create product variant" });
//     }
//   });
// 
//   app.patch("/api/admin/variants/:id", async (req, res) => {
//     try {
//       if (!req.isAuthenticated()) {
//         return res.status(401).json({ message: "Authentication required" });
//       }
// 
//       const user = await storage.getUserById(req.user!.id);
//       if (!user || !user.isAdmin) {
//         return res.status(403).json({ message: "Admin access required" });
//       }
// 
//       if (!validateOrigin(req, res)) {
//         return;
//       }
// 
//       const updatedVariant = await storage.updateProductVariant(req.params.id, req.body);
//       if (!updatedVariant) {
//         return res.status(404).json({ message: "Variant not found" });
//       }
// 
//       res.json(updatedVariant);
//     } catch (error) {
//       console.error("Error updating product variant:", error);
//       res.status(500).json({ message: "Failed to update product variant" });
//     }
//   });
// 
//   app.delete("/api/admin/variants/:id", async (req, res) => {
//     try {
//       if (!req.isAuthenticated()) {
//         return res.status(401).json({ message: "Authentication required" });
//       }
// 
//       const user = await storage.getUserById(req.user!.id);
//       if (!user || !user.isAdmin) {
//         return res.status(403).json({ message: "Admin access required" });
//       }
// 
//       if (!validateOrigin(req, res)) {
//         return;
//       }
// 
//       const success = await storage.deleteProductVariant(req.params.id);
//       if (!success) {
//         return res.status(404).json({ message: "Variant not found" });
//       }
// 
//       res.json({ message: "Variant deleted successfully" });
//     } catch (error) {
//       console.error("Error deleting product variant:", error);
//       res.status(500).json({ message: "Failed to delete product variant" });
//     }
//   });
// 
//   // Analytics routes - require admin privileges
  app.get("/api/admin/analytics/dashboard", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  app.get("/api/admin/analytics/revenue", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { from, to, interval } = analyticsDateRangeSchema.parse(req.query);
      
      // Default to last 30 days if no dates provided
      const toDate = to || new Date();
      const fromDate = from || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const intervalType = interval || 'day';

      const data = await storage.getRevenueSeries(fromDate, toDate, intervalType);
      res.json(data);
    } catch (error) {
      console.error("Error fetching revenue analytics:", error);
      if (error instanceof z.ZodError) {
        return handleValidationError(res, error);
      }
      res.status(500).json({ message: "Failed to fetch revenue analytics" });
    }
  });

  app.get("/api/admin/analytics/orders/kpi", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { from, to } = analyticsDateRangeSchema.parse(req.query);
      
      // Default to last 30 days if no dates provided
      const toDate = to || new Date();
      const fromDate = from || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

      const data = await storage.getOrdersKpi(fromDate, toDate);
      res.json(data);
    } catch (error) {
      console.error("Error fetching orders KPI:", error);
      if (error instanceof z.ZodError) {
        return handleValidationError(res, error);
      }
      res.status(500).json({ message: "Failed to fetch orders KPI" });
    }
  });

  app.get("/api/admin/analytics/products/top", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { from, to, by, limit } = topProductsSchema.parse(req.query);
      
      // Default to last 30 days if no dates provided
      const toDate = to || new Date();
      const fromDate = from || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const sortBy = by || 'revenue';
      const limitValue = limit || 10;

      const data = await storage.getTopProducts(fromDate, toDate, sortBy, limitValue);
      res.json(data);
    } catch (error) {
      console.error("Error fetching top products:", error);
      if (error instanceof z.ZodError) {
        return handleValidationError(res, error);
      }
      res.status(500).json({ message: "Failed to fetch top products" });
    }
  });

  app.get("/api/admin/analytics/users/registrations", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { from, to, interval } = analyticsDateRangeSchema.parse(req.query);
      
      // Default to last 30 days if no dates provided
      const toDate = to || new Date();
      const fromDate = from || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const intervalType = interval || 'day';

      const data = await storage.getUserRegistrationsSeries(fromDate, toDate, intervalType);
      res.json(data);
    } catch (error) {
      console.error("Error fetching user registrations:", error);
      if (error instanceof z.ZodError) {
        return handleValidationError(res, error);
      }
      res.status(500).json({ message: "Failed to fetch user registrations" });
    }
  });

  app.get("/api/admin/analytics/inventory/low", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { threshold } = lowInventorySchema.parse(req.query);
      const thresholdValue = threshold || 5;

      const data = await storage.getLowInventory(thresholdValue);
      res.json(data);
    } catch (error) {
      console.error("Error fetching low inventory:", error);
      if (error instanceof z.ZodError) {
        return handleValidationError(res, error);
      }
      res.status(500).json({ message: "Failed to fetch low inventory" });
    }
  });

  app.get("/api/admin/analytics/tradeins/series", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { from, to, interval } = analyticsDateRangeSchema.parse(req.query);
      
      // Default to last 30 days if no dates provided
      const toDate = to || new Date();
      const fromDate = from || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const intervalType = interval || 'day';

      const data = await storage.getTradeInSeries(fromDate, toDate, intervalType);
      res.json(data);
    } catch (error) {
      console.error("Error fetching trade-in series:", error);
      if (error instanceof z.ZodError) {
        return handleValidationError(res, error);
      }
      res.status(500).json({ message: "Failed to fetch trade-in series" });
    }
  });

  app.get("/api/admin/analytics/reviews/summary", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { from, to } = analyticsDateRangeSchema.parse(req.query);
      
      // Default to last 30 days if no dates provided
      const toDate = to || new Date();
      const fromDate = from || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

      const data = await storage.getReviewsSummary(fromDate, toDate);
      res.json(data);
    } catch (error) {
      console.error("Error fetching reviews summary:", error);
      if (error instanceof z.ZodError) {
        return handleValidationError(res, error);
      }
      res.status(500).json({ message: "Failed to fetch reviews summary" });
    }
  });

  // Stock Management Routes
  app.get("/api/admin/stock/summary", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const summary = await storage.getStockSummary();
      res.json(summary);
    } catch (error) {
      console.error("Error fetching stock summary:", error);
      res.status(500).json({ message: "Failed to fetch stock summary" });
    }
  });

  app.get("/api/admin/stock/movements", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { productId, movementType, dateFrom, dateTo, page, pageSize } = req.query;
      
      const filters = {
        movementType: movementType as string,
        dateFrom: dateFrom ? new Date(dateFrom as string) : undefined,
        dateTo: dateTo ? new Date(dateTo as string) : undefined,
        page: page ? parseInt(page as string) : 1,
        pageSize: pageSize ? parseInt(pageSize as string) : 20,
      };

      const movements = await storage.getStockMovements(productId as string, filters);
      res.json(movements);
    } catch (error) {
      console.error("Error fetching stock movements:", error);
      res.status(500).json({ message: "Failed to fetch stock movements" });
    }
  });

  app.patch("/api/admin/products/:id/stock", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      // CSRF Protection
      if (!validateOrigin(req, res)) {
        return;
      }

      const { id } = req.params;
      const { stockQuantity, lowStockThreshold, reason } = req.body;

      if (stockQuantity !== undefined) {
        // Get current product to calculate change
        const currentProduct = await storage.getProduct(id);
        if (!currentProduct) {
          return res.status(404).json({ message: "Product not found" });
        }

        const quantityChange = stockQuantity - currentProduct.stockQuantity;
        
        // Update stock with movement tracking
        const updatedProduct = await storage.updateStock(
          id,
          quantityChange,
          'adjustment',
          user.id,
          reason || `Admin adjustment by ${user.firstName} ${user.lastName}`
        );

        if (!updatedProduct) {
          return res.status(404).json({ message: "Product not found" });
        }

        res.json(updatedProduct);
      } else if (lowStockThreshold !== undefined) {
        // Update threshold only
        const updatedProduct = await storage.updateProduct(id, { lowStockThreshold });
        if (!updatedProduct) {
          return res.status(404).json({ message: "Product not found" });
        }
        
        // Update stock status based on new threshold
        await storage.updateStockStatus(id);
        
        res.json(updatedProduct);
      } else {
        return res.status(400).json({ message: "stockQuantity or lowStockThreshold required" });
      }
    } catch (error: any) {
      console.error("Error updating product stock:", error);
      
      if (error.message?.includes('Insufficient stock')) {
        return res.status(400).json({ message: error.message });
      }
      
      res.status(500).json({ message: "Failed to update stock" });
    }
  });

  app.post("/api/admin/stock/bulk-update", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      // CSRF Protection
      if (!validateOrigin(req, res)) {
        return;
      }

      const { updates } = req.body;
      
      if (!Array.isArray(updates) || updates.length === 0) {
        return res.status(400).json({ message: "Updates array is required" });
      }

      // Validate each update
      for (const update of updates) {
        if (!update.productId || update.newQuantity === undefined) {
          return res.status(400).json({ message: "Each update must have productId and newQuantity" });
        }
      }

      await storage.bulkUpdateStock(updates.map(update => ({
        ...update,
        reason: update.reason || `Bulk update by ${user.firstName} ${user.lastName}`
      })));

      res.json({ message: "Bulk stock update completed successfully" });
    } catch (error) {
      console.error("Error in bulk stock update:", error);
      res.status(500).json({ message: "Failed to update stock" });
    }
  });

  // Renting Plans routes
  app.get("/api/renting/plans", async (req, res) => {
    try {
      const isActive = req.query.isActive === 'true' ? true : req.query.isActive === 'false' ? false : undefined;
      const plans = await storage.getRentingPlans({ isActive });
      res.json(plans);
    } catch (error: any) {
      console.error("Error fetching renting plans:", error);
      return handleDatabaseError(res, error, "consulta de planes de renting");
    }
  });

  app.get("/api/renting/plans/:id", async (req, res) => {
    try {
      const plan = await storage.getRentingPlan(req.params.id);
      if (!plan) {
        return sendError(res, 404, "Plan no encontrado", "El plan de renting solicitado no existe.");
      }
      res.json(plan);
    } catch (error: any) {
      console.error("Error fetching renting plan:", error);
      return handleDatabaseError(res, error, "consulta de plan de renting");
    }
  });

  app.patch("/api/admin/renting/plans/:id", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      // CSRF Protection
      if (!validateOrigin(req, res)) {
        return;
      }

      const updated = await storage.updateRentingPlan(req.params.id, req.body);
      if (!updated) {
        return sendError(res, 404, "Plan no encontrado", "El plan de renting solicitado no existe.");
      }
      res.json(updated);
    } catch (error: any) {
      console.error("Error updating renting plan:", error);
      return handleDatabaseError(res, error, "actualización de plan de renting");
    }
  });

  // Subscriptions routes
  app.get("/api/subscriptions", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const subscriptions = await storage.getSubscriptionsByUser(req.user!.id);
      res.json(subscriptions);
    } catch (error: any) {
      console.error("Error fetching subscriptions:", error);
      return handleDatabaseError(res, error, "consulta de suscripciones");
    }
  });

  app.post("/api/subscriptions", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      // CSRF Protection
      if (!validateOrigin(req, res)) {
        return;
      }

      const subscriptionData = {
        ...req.body,
        userId: req.user!.id,
      };

      const subscription = await storage.createSubscription(subscriptionData);
      res.json(subscription);
    } catch (error: any) {
      console.error("Error creating subscription:", error);
      return handleDatabaseError(res, error, "creación de suscripción");
    }
  });

  app.patch("/api/subscriptions/:id/cancel", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      // CSRF Protection
      if (!validateOrigin(req, res)) {
        return;
      }

      const subscription = await storage.getSubscription(req.params.id);
      if (!subscription) {
        return sendError(res, 404, "Suscripción no encontrada", "La suscripción solicitada no existe.");
      }

      // Ensure user owns this subscription
      if (subscription.userId !== req.user!.id) {
        return sendError(res, 403, "Acceso denegado", "No tienes permisos para cancelar esta suscripción.");
      }

      const { cancelAtPeriodEnd } = req.body;
      const updated = await storage.cancelSubscription(req.params.id, cancelAtPeriodEnd);
      res.json(updated);
    } catch (error: any) {
      console.error("Error canceling subscription:", error);
      return handleDatabaseError(res, error, "cancelación de suscripción");
    }
  });

  // Admin: Get all subscriptions
  app.get("/api/admin/subscriptions", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const subscriptions = await storage.getAllSubscriptions();
      res.json(subscriptions);
    } catch (error: any) {
      console.error("Error fetching all subscriptions:", error);
      return handleDatabaseError(res, error, "consulta de suscripciones");
    }
  });

  // Enterprise Requests routes
  app.post("/api/enterprise/requests", async (req, res) => {
    try {
      // CSRF Protection
      if (!validateOrigin(req, res)) {
        return;
      }

      const requestData = {
        companyName: req.body.companyName,
        contactName: req.body.contactName,
        email: req.body.email,
        phone: req.body.phone,
        employeeCount: req.body.employeeCount,
        interestedDevices: req.body.interestedDevices,
        estimatedQuantity: req.body.estimatedQuantity,
        message: req.body.message,
      };

      const enterpriseRequest = await storage.createEnterpriseRequest(requestData);
      
      // TODO: Send notification to admins about new enterprise request
      
      res.json(enterpriseRequest);
    } catch (error: any) {
      console.error("Error creating enterprise request:", error);
      return handleDatabaseError(res, error, "creación de solicitud empresarial");
    }
  });

  // Admin: Trade-ins Management
  app.get("/api/admin/trade-ins", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const allTradeIns = await storage.getAllTradeIns();
      res.json(allTradeIns);
    } catch (error: any) {
      console.error("Error fetching all trade-ins:", error);
      return handleDatabaseError(res, error, "consulta de trade-ins");
    }
  });

  app.patch("/api/admin/trade-ins/:id", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      // CSRF Protection
      if (!validateOrigin(req, res)) {
        return;
      }

      const updated = await storage.updateTradeIn(req.params.id, req.body);
      if (!updated) {
        return sendError(res, 404, "Trade-in no encontrado", "El trade-in solicitado no existe.");
      }

      res.json(updated);
    } catch (error: any) {
      console.error("Error updating trade-in:", error);
      return handleDatabaseError(res, error, "actualización de trade-in");
    }
  });

  // Enterprise Requests routes
  app.post("/api/enterprise/requests", async (req, res) => {
    try {
      // CSRF Protection
      if (!validateOrigin(req, res)) {
        return;
      }

      const requestData = {
        companyName: req.body.companyName,
        contactName: req.body.contactName,
        email: req.body.email,
        phone: req.body.phone,
        employeeCount: req.body.employeeCount,
        interestedDevices: req.body.interestedDevices,
        estimatedQuantity: req.body.estimatedQuantity,
        message: req.body.message,
      };

      const enterpriseRequest = await storage.createEnterpriseRequest(requestData);
      
      // TODO: Send notification to admins about new enterprise request
      
      res.json(enterpriseRequest);
    } catch (error: any) {
      console.error("Error creating enterprise request:", error);
      return handleDatabaseError(res, error, "creación de solicitud empresarial");
    }
  });

  app.get("/api/admin/enterprise/requests", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const status = req.query.status as string | undefined;
      const requests = await storage.getAllEnterpriseRequests({ status });
      res.json(requests);
    } catch (error: any) {
      console.error("Error fetching enterprise requests:", error);
      return handleDatabaseError(res, error, "consulta de solicitudes empresariales");
    }
  });

  app.patch("/api/admin/enterprise/requests/:id", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      // CSRF Protection
      if (!validateOrigin(req, res)) {
        return;
      }

      const updated = await storage.updateEnterpriseRequest(req.params.id, req.body);
      res.json(updated);
    } catch (error: any) {
      console.error("Error updating enterprise request:", error);
      return handleDatabaseError(res, error, "actualización de solicitud empresarial");
    }
  });

  // Enterprise Quotes routes
  app.get("/api/admin/enterprise/quotes", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const status = req.query.status as string | undefined;
      const companyName = req.query.companyName as string | undefined;
      const quotes = await storage.getAllEnterpriseQuotes({ status, companyName });
      res.json(quotes);
    } catch (error: any) {
      console.error("Error fetching enterprise quotes:", error);
      return handleDatabaseError(res, error, "consulta de cotizaciones empresariales");
    }
  });

  app.get("/api/admin/enterprise/quotes/request/:requestId", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const quotes = await storage.getEnterpriseQuotesByRequest(req.params.requestId);
      res.json(quotes);
    } catch (error: any) {
      console.error("Error fetching enterprise quotes by request:", error);
      return handleDatabaseError(res, error, "consulta de cotizaciones empresariales");
    }
  });

  app.post("/api/admin/enterprise/quotes", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      // CSRF Protection
      if (!validateOrigin(req, res)) {
        return;
      }

      // Validate required fields
      const { enterpriseRequestId, items, subtotal, total, validityDays, companyName, contactName, email, phone } = req.body;
      
      if (!enterpriseRequestId || !items || !subtotal || total === undefined || !companyName || !contactName || !email || !phone) {
        return res.status(400).json({ 
          message: "Faltan campos requeridos: enterpriseRequestId, items, subtotal, total, companyName, contactName, email, phone" 
        });
      }

      // Generate quote number
      const quoteNumber = await storage.generateQuoteNumber();

      // Calculate validUntil date (default 30 days from now)
      const daysToAdd = validityDays || 30;
      const validUntil = new Date();
      validUntil.setDate(validUntil.getDate() + daysToAdd);

      const quoteData = {
        enterpriseRequestId,
        quoteNumber,
        companyName,
        contactName,
        email,
        phone,
        items,
        subtotal,
        discount: req.body.discount || "0.00",
        tax: req.body.tax || "0.00",
        total,
        validUntil,
        status: req.body.status || 'draft',
        terms: req.body.terms || null,
        notes: req.body.notes || null,
        createdBy: req.user!.id,
      };

      const quote = await storage.createEnterpriseQuote(quoteData);
      
      // TODO: Send notification email to company with quote details
      
      res.json(quote);
    } catch (error: any) {
      console.error("Error creating enterprise quote:", error);
      return handleDatabaseError(res, error, "creación de cotización empresarial");
    }
  });

  app.patch("/api/admin/enterprise/quotes/:id", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      // CSRF Protection
      if (!validateOrigin(req, res)) {
        return;
      }

      const updated = await storage.updateEnterpriseQuote(req.params.id, req.body);
      
      if (!updated) {
        return res.status(404).json({ message: "Cotización no encontrada" });
      }

      // TODO: Send notification if status changed to 'sent' or 'accepted'
      
      res.json(updated);
    } catch (error: any) {
      console.error("Error updating enterprise quote:", error);
      return handleDatabaseError(res, error, "actualización de cotización empresarial");
    }
  });

  // Object Storage Routes - for product image uploads
  
  // Get presigned URL for uploading product images
  app.post("/api/objects/upload", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const objectStorageService = new ObjectStorageService();
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error getting upload URL:", error);
      res.status(500).json({ error: "Failed to get upload URL" });
    }
  });

  // Confirm product image upload and set ACL to public
  app.put("/api/product-images", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUserById(req.user!.id);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      if (!req.body.imageURL) {
        return res.status(400).json({ error: "imageURL is required" });
      }

      const objectStorageService = new ObjectStorageService();
      const objectPath = await objectStorageService.trySetObjectEntityAclPolicy(
        req.body.imageURL,
        {
          owner: req.user!.id,
          visibility: "public", // Product images should be publicly accessible
        },
      );

      res.status(200).json({
        objectPath: objectPath,
      });
    } catch (error) {
      console.error("Error setting product image:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Serve uploaded objects (product images)
  app.get("/objects/:objectPath(*)", async (req, res) => {
    const objectStorageService = new ObjectStorageService();
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(
        req.path,
      );
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error serving object:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.sendStatus(404);
      }
      return res.sendStatus(500);
    }
  });

  // Image proxy to handle CORS and hotlinking issues
  app.get("/api/proxy-image", async (req, res) => {
    try {
      const imageUrl = req.query.url as string;
      
      if (!imageUrl) {
        return res.status(400).json({ error: "URL parameter is required" });
      }

      // Validate URL
      try {
        new URL(imageUrl);
      } catch {
        return res.status(400).json({ error: "Invalid URL" });
      }

      // Fetch the image
      const response = await fetch(imageUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
          'Referer': new URL(imageUrl).origin,
        }
      });

      if (!response.ok) {
        return res.status(response.status).json({ error: "Failed to fetch image" });
      }

      // Set appropriate headers
      const contentType = response.headers.get('content-type');
      if (contentType) {
        res.setHeader('Content-Type', contentType);
      }
      
      // Cache for 24 hours
      res.setHeader('Cache-Control', 'public, max-age=86400');
      
      // Stream the image
      const buffer = await response.arrayBuffer();
      res.send(Buffer.from(buffer));
    } catch (error) {
      console.error("Error proxying image:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // ===================================
  // FINANCING & INVENTORY ENDPOINTS
  // ===================================
  registerFinancingRoutes(app, storage, requireAdmin);

  // POS - Get inventory units with available stock
  app.get("/api/pos/inventory-units", requireAdmin, async (req, res) => {
    try {
      const { productId, status = 'available' } = req.query;
      
      const inventoryService = new InventoryService(storage);
      const units = await inventoryService.getInventoryUnits({
        productId: productId as string,
        status: status as string,
      });
      
      res.json(units);
    } catch (error) {
      console.error("Error fetching inventory units:", error);
      res.status(500).json({ message: "Failed to fetch inventory units" });
    }
  });

  // POS - Create sale and update inventory
  app.post("/api/pos/sales", requireAdmin, async (req, res) => {
    try {
      if (!validateOrigin(req, res)) {
        return;
      }

      const { 
        unitId, 
        customerName, 
        customerEmail, 
        customerPhone,
        paymentMethod,
        notes,
        repairId // ID de reparación de ElefanteRepair (opcional)
      } = req.body;

      if (!unitId) {
        return res.status(400).json({ message: "Unit ID is required" });
      }

      const inventoryService = new InventoryService(storage);
      
      // Get the unit
      const unit = await inventoryService.getInventoryUnitById(unitId);
      if (!unit) {
        return res.status(404).json({ message: "Inventory unit not found" });
      }

      if (unit.status !== 'available') {
        return res.status(400).json({ message: "Unit is not available for sale" });
      }

      // Generate ticket number (formato: CAP-XXXXXX)
      const ticketNumber = `CAP-${Date.now().toString().slice(-6)}`;

      // Create order
      const order = await storage.createOrder({
        customerEmail: customerEmail || 'pos@refurbswap.com',
        customerName: customerName || 'Cliente POS',
        customerPhone: customerPhone || '',
        shippingAddress: {
          street: 'Venta en tienda',
          city: 'POS',
          postalCode: '00000',
          country: 'ES'
        },
        items: [{
          productId: unit.productId,
          quantity: 1,
          price: unit.sellingPriceWithTax,
          sku: unit.sku,
        }],
        subtotal: unit.sellingPriceWithoutTax,
        tax: (parseFloat(unit.sellingPriceWithTax) - parseFloat(unit.sellingPriceWithoutTax)).toFixed(2),
        total: unit.sellingPriceWithTax,
        paymentMethodId: paymentMethod || 'cash',
      });

      // Update order status to delivered and paid (POS sales are instant)
      await storage.updateOrder(order.id, {
        status: 'delivered',
        paymentStatus: 'paid',
      });

      // Update unit status to sold
      await inventoryService.updateInventoryUnit(unitId, {
        status: 'sold',
        soldDate: new Date(),
        orderId: order.id,
      });

      // Add history entry
      await inventoryService.addInventoryHistory({
        unitId,
        action: 'sold',
        previousStatus: 'available',
        newStatus: 'sold',
        performedBy: req.user!.id,
        orderId: order.id,
        notes: notes || 'Venta POS',
      });

      // Update product stock
      await storage.updateStock(unit.productId, -1, 'sale', order.id, 'Venta POS');

      res.json({
        success: true,
        order,
        unit,
        ticketNumber,
        repairId: repairId || null, // Incluir repairId si está disponible
        customerName: customerName || 'Cliente POS',
        customerEmail: customerEmail || 'pos@refurbswap.com',
        customerPhone: customerPhone || '',
        sellingPriceWithTax: unit.sellingPriceWithTax,
        createdAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error("Error creating POS sale:", error);
      res.status(500).json({ message: "Failed to create sale" });
    }
  });

  // POS - Get inventory unit history
  app.get("/api/pos/inventory-units/:unitId/history", requireAdmin, async (req, res) => {
    try {
      const { unitId } = req.params;
      
      const inventoryService = new InventoryService(storage);
      const history = await inventoryService.getInventoryHistory(unitId);
      
      res.json(history);
    } catch (error) {
      console.error("Error fetching inventory history:", error);
      res.status(500).json({ message: "Failed to fetch inventory history" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
