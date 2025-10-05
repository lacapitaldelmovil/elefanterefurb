import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, decimal, timestamp, boolean, jsonb, unique } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").unique().notNull(),
  passwordHash: text("password_hash").notNull(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  phone: text("phone"),
  isAdmin: boolean("is_admin").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const products = pgTable("products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  model: text("model").notNull(), // iphone-14-pro, iphone-13, etc
  storage: text("storage").notNull(), // 64GB, 128GB, 256GB, etc
  color: text("color").notNull(),
  condition: text("condition").notNull(), // A, B, C
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  originalPrice: decimal("original_price", { precision: 10, scale: 2 }),
  batteryHealth: integer("battery_health").notNull(),
  images: text("images").array().notNull(),
  description: text("description"),
  specs: jsonb("specs"), // JSON with technical specifications
  inStock: boolean("in_stock").default(true),
  stockQuantity: integer("stock_quantity").default(0).notNull(),
  lowStockThreshold: integer("low_stock_threshold").default(5).notNull(),
  stockStatus: text("stock_status").default("in_stock").notNull(), // 'in_stock', 'low_stock', 'out_of_stock', 'discontinued'
  category: text("category"), // budget, parents, cameras, storage
  createdAt: timestamp("created_at").defaultNow(),
});

export const tradeIns = pgTable("trade_ins", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  customerEmail: text("customer_email"),
  userId: varchar("user_id").references(() => users.id),
  deviceModel: text("device_model").notNull(),
  deviceStorage: text("device_storage").notNull(),
  deviceCondition: text("device_condition").notNull(), // excellent, good, fair
  estimatedValue: decimal("estimated_value", { precision: 10, scale: 2 }).notNull(),
  actualValue: decimal("actual_value", { precision: 10, scale: 2 }),
  status: text("status").default("pending"), // pending, approved, completed, rejected
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const orders = pgTable("orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  customerEmail: text("customer_email"),
  customerName: text("customer_name"),
  customerPhone: text("customer_phone"),
  shippingAddress: jsonb("shipping_address").notNull(),
  items: jsonb("items").notNull(), // Array of order items
  subtotal: decimal("subtotal", { precision: 10, scale: 2 }).notNull(),
  tax: decimal("tax", { precision: 10, scale: 2 }).default("0"),
  total: decimal("total", { precision: 10, scale: 2 }).notNull(),
  status: text("status").default("pending"), // pending, processing, shipped, delivered, cancelled
  paymentStatus: text("payment_status").default("pending"), // pending, paid, failed, refunded
  stripePaymentIntentId: varchar("stripe_payment_intent_id", { length: 100 }),
  tradeInId: varchar("trade_in_id").references(() => tradeIns.id),
  userId: varchar("user_id").references(() => users.id),
  // Enhanced order tracking fields
  trackingNumber: varchar("tracking_number", { length: 100 }),
  carrier: varchar("carrier", { length: 50 }), // "Correos", "MRW", "SEUR", etc.
  estimatedDeliveryDate: timestamp("estimated_delivery_date"),
  actualDeliveryDate: timestamp("actual_delivery_date"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const reviews = pgTable("reviews", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  customerName: text("customer_name").notNull(),
  rating: integer("rating").notNull(),
  comment: text("comment").notNull(),
  productId: varchar("product_id").references(() => products.id),
  userId: varchar("user_id").references(() => users.id),
  verified: boolean("verified").default(false),
  helpfulVotes: integer("helpful_votes").default(0),
  totalVotes: integer("total_votes").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

// New table for review helpful votes
export const reviewVotes = pgTable("review_votes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  reviewId: varchar("review_id").notNull().references(() => reviews.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  isHelpful: boolean("is_helpful").notNull(), // true for helpful, false for not helpful
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  // Prevent duplicate votes: one vote per user per review
  userReviewUnique: unique().on(table.userId, table.reviewId),
}));

export const wishlist = pgTable("wishlist", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  productId: varchar("product_id").notNull().references(() => products.id),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  // Prevent duplicate entries: one product per user in wishlist
  userProductUnique: unique().on(table.userId, table.productId),
}));

export const stockMovements = pgTable("stock_movements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: varchar("product_id").notNull().references(() => products.id),
  movementType: text("movement_type").notNull(), // 'purchase', 'sale', 'adjustment', 'return'
  quantityChange: integer("quantity_change").notNull(),
  newQuantity: integer("new_quantity").notNull(),
  reference: varchar("reference"), // order_id, admin_user_id, etc.
  reason: text("reason"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Order status history table for detailed tracking
export const orderStatusHistory = pgTable("order_status_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orderId: varchar("order_id").notNull().references(() => orders.id),
  status: text("status").notNull(),
  statusMessage: text("status_message"), // "Pedido enviado desde Madrid"
  location: text("location"), // Current package location
  updatedBy: varchar("updated_by"), // admin user or system
  timestamp: timestamp("timestamp").defaultNow(),
  isPublic: boolean("is_public").default(true), // Show to customer
});

// Search Analytics Table for tracking popular searches and autocomplete
export const searchAnalytics = pgTable("search_analytics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  searchTerm: text("search_term").notNull(),
  userId: varchar("user_id").references(() => users.id), // null for anonymous searches
  resultsCount: integer("results_count").notNull().default(0),
  clickedProductId: varchar("clicked_product_id").references(() => products.id), // if user clicked a product
  sessionId: varchar("session_id"), // track session-based searches
  filters: jsonb("filters"), // store applied filters as JSON
  searchType: text("search_type").default("search"), // 'search', 'autocomplete', 'filter'
  responseTime: integer("response_time"), // milliseconds
  createdAt: timestamp("created_at").defaultNow(),
});

// User notification preferences
export const userNotificationPreferences = pgTable("user_notification_preferences", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  emailNotifications: boolean("email_notifications").default(true),
  pushNotifications: boolean("push_notifications").default(true),
  newProductAlerts: boolean("new_product_alerts").default(true),
  priceDropAlerts: boolean("price_drop_alerts").default(true),
  stockAlerts: boolean("stock_alerts").default(true),
  orderUpdates: boolean("order_updates").default(true),
  marketingEmails: boolean("marketing_emails").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  // One preference record per user
  userUnique: unique().on(table.userId),
}));

// Notifications table
export const notifications = pgTable("notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  type: text("type").notNull(), // 'new_product', 'price_drop', 'stock_alert', 'order_update', 'promotion', 'system'
  title: text("title").notNull(),
  message: text("message").notNull(),
  data: jsonb("data"), // Additional notification payload (product_id, order_id, etc.)
  isRead: boolean("is_read").default(false),
  isDelivered: boolean("is_delivered").default(false),
  deliveryMethod: text("delivery_method").notNull(), // 'in_app', 'email', 'push'
  scheduledAt: timestamp("scheduled_at"),
  deliveredAt: timestamp("delivered_at"),
  readAt: timestamp("read_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Notification templates for email and system notifications
export const notificationTemplates = pgTable("notification_templates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  type: text("type").notNull(), // matches notification types
  name: text("name").notNull(),
  subject: text("subject").notNull(),
  htmlContent: text("html_content").notNull(),
  textContent: text("text_content").notNull(),
  variables: jsonb("variables"), // Template variable definitions
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  // One active template per type
  typeNameUnique: unique().on(table.type, table.name),
}));

// Renting Plans table - Available subscription plans
export const rentingPlans = pgTable("renting_plans", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description").notNull(),
  priceMonthly: decimal("price_monthly", { precision: 10, scale: 2 }).notNull(),
  stripePriceId: varchar("stripe_price_id", { length: 100 }),
  stripeProductId: varchar("stripe_product_id", { length: 100 }),
  deviceModel: text("device_model").notNull(), // iphone-15-pro, iphone-14, etc
  storage: text("storage").notNull(),
  color: text("color").notNull(),
  condition: text("condition").notNull(), // A, B, C
  features: jsonb("features"), // Array of plan features
  minimumMonths: integer("minimum_months").default(6).notNull(),
  isActive: boolean("is_active").default(true),
  displayOrder: integer("display_order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

// User Subscriptions table
export const subscriptions = pgTable("subscriptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  planId: varchar("plan_id").notNull().references(() => rentingPlans.id),
  stripeSubscriptionId: varchar("stripe_subscription_id", { length: 100 }),
  stripeCustomerId: varchar("stripe_customer_id", { length: 100 }),
  status: text("status").default("active"), // active, paused, cancelled, expired
  startDate: timestamp("start_date").defaultNow(),
  endDate: timestamp("end_date"),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").default(false),
  monthsActive: integer("months_active").default(0),
  shippingAddress: jsonb("shipping_address"),
  deviceSerialNumber: varchar("device_serial_number", { length: 100 }),
  deviceDeliveredAt: timestamp("device_delivered_at"),
  deviceReturnedAt: timestamp("device_returned_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Enterprise Requests table - For B2B inquiries
export const enterpriseRequests = pgTable("enterprise_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  companyName: text("company_name").notNull(),
  contactName: text("contact_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  employeeCount: text("employee_count"), // "1-10", "11-50", "51-200", etc
  interestedDevices: jsonb("interested_devices"), // Array of device models
  estimatedQuantity: integer("estimated_quantity"),
  message: text("message"),
  status: text("status").default("pending"), // pending, contacted, in_negotiation, closed, rejected
  assignedTo: varchar("assigned_to").references(() => users.id),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Enterprise Quotes table - Formal quotes sent to businesses
export const enterpriseQuotes = pgTable("enterprise_quotes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  enterpriseRequestId: varchar("enterprise_request_id").notNull().references(() => enterpriseRequests.id),
  quoteNumber: varchar("quote_number", { length: 50 }).notNull().unique(),
  companyName: text("company_name").notNull(),
  contactName: text("contact_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  items: jsonb("items").notNull(), // Array of quote items with product details and pricing
  subtotal: decimal("subtotal", { precision: 10, scale: 2 }).notNull(),
  discount: decimal("discount", { precision: 10, scale: 2 }).default("0"),
  tax: decimal("tax", { precision: 10, scale: 2 }).default("0"),
  total: decimal("total", { precision: 10, scale: 2 }).notNull(),
  validUntil: timestamp("valid_until").notNull(),
  status: text("status").default("draft"), // draft, sent, accepted, rejected, expired
  terms: text("terms"), // Payment terms and conditions
  notes: text("notes"),
  createdBy: varchar("created_by").notNull().references(() => users.id),
  acceptedAt: timestamp("accepted_at"),
  rejectedAt: timestamp("rejected_at"),
  sentAt: timestamp("sent_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertProductSchema = createInsertSchema(products).omit({
  id: true,
  createdAt: true,
});

export const insertTradeInSchema = createInsertSchema(tradeIns).omit({
  id: true,
  createdAt: true,
  actualValue: true,
  status: true,
});

export const insertOrderSchema = createInsertSchema(orders).omit({
  id: true,
  createdAt: true,
  status: true,
  paymentStatus: true,
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  isAdmin: true,
});

export const insertReviewSchema = createInsertSchema(reviews).omit({
  id: true,
  createdAt: true,
  verified: true,
  helpfulVotes: true,
  totalVotes: true,
});

export const insertReviewVoteSchema = createInsertSchema(reviewVotes).omit({
  id: true,
  createdAt: true,
});

export const insertWishlistSchema = createInsertSchema(wishlist).omit({
  id: true,
  createdAt: true,
});

export const insertStockMovementSchema = createInsertSchema(stockMovements).omit({
  id: true,
  createdAt: true,
});

export const insertOrderStatusHistorySchema = createInsertSchema(orderStatusHistory).omit({
  id: true,
  timestamp: true,
});

export const insertSearchAnalyticsSchema = createInsertSchema(searchAnalytics).omit({
  id: true,
  createdAt: true,
});

export const insertUserNotificationPreferencesSchema = createInsertSchema(userNotificationPreferences).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertNotificationSchema = createInsertSchema(notifications)
  .omit({
    id: true,
    createdAt: true,
    deliveredAt: true,
    readAt: true,
  })
  .extend({
    title: z.string().min(1, "El título es requerido").max(200, "El título no puede exceder 200 caracteres"),
    message: z.string().min(1, "El mensaje es requerido").max(1000, "El mensaje no puede exceder 1000 caracteres"),
    type: z.enum(['new_product', 'price_drop', 'stock_alert', 'order_update', 'promotion', 'system'], {
      errorMap: () => ({ message: "Tipo de notificación inválido" })
    }),
  });

export const insertNotificationTemplateSchema = createInsertSchema(notificationTemplates)
  .omit({
    id: true,
    createdAt: true,
    updatedAt: true,
  })
  .extend({
    name: z.string().min(1, "El nombre es requerido").max(100, "El nombre no puede exceder 100 caracteres"),
    subject: z.string().min(1, "El asunto es requerido").max(200, "El asunto no puede exceder 200 caracteres"),
    htmlContent: z.string().min(1, "El contenido HTML es requerido").max(10000, "El contenido HTML no puede exceder 10000 caracteres"),
    textContent: z.string().min(1, "El contenido de texto es requerido").max(5000, "El contenido de texto no puede exceder 5000 caracteres"),
    type: z.enum(['new_product', 'price_drop', 'stock_alert', 'order_update', 'promotion', 'system'], {
      errorMap: () => ({ message: "Tipo de plantilla inválido" })
    }),
  });

export const insertRentingPlanSchema = createInsertSchema(rentingPlans).omit({
  id: true,
  createdAt: true,
});

export const insertSubscriptionSchema = createInsertSchema(subscriptions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertEnterpriseRequestSchema = createInsertSchema(enterpriseRequests).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  status: true,
});

export const insertEnterpriseQuoteSchema = createInsertSchema(enterpriseQuotes).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  orders: many(orders),
  tradeIns: many(tradeIns),
  reviews: many(reviews),
  wishlist: many(wishlist),
  notifications: many(notifications),
  notificationPreferences: one(userNotificationPreferences),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  user: one(users, {
    fields: [orders.userId],
    references: [users.id],
  }),
  tradeIn: one(tradeIns, {
    fields: [orders.tradeInId],
    references: [tradeIns.id],
  }),
  statusHistory: many(orderStatusHistory),
}));

export const tradeInsRelations = relations(tradeIns, ({ one, many }) => ({
  user: one(users, {
    fields: [tradeIns.userId],
    references: [users.id],
  }),
  orders: many(orders),
}));

export const reviewsRelations = relations(reviews, ({ one }) => ({
  product: one(products, {
    fields: [reviews.productId],
    references: [products.id],
  }),
  user: one(users, {
    fields: [reviews.userId],
    references: [users.id],
  }),
}));

export const productsRelations = relations(products, ({ many }) => ({
  reviews: many(reviews),
  wishlist: many(wishlist),
  stockMovements: many(stockMovements),
}));

export const wishlistRelations = relations(wishlist, ({ one }) => ({
  user: one(users, {
    fields: [wishlist.userId],
    references: [users.id],
  }),
  product: one(products, {
    fields: [wishlist.productId],
    references: [products.id],
  }),
}));

export const stockMovementsRelations = relations(stockMovements, ({ one }) => ({
  product: one(products, {
    fields: [stockMovements.productId],
    references: [products.id],
  }),
}));

export const orderStatusHistoryRelations = relations(orderStatusHistory, ({ one }) => ({
  order: one(orders, {
    fields: [orderStatusHistory.orderId],
    references: [orders.id],
  }),
}));

export const userNotificationPreferencesRelations = relations(userNotificationPreferences, ({ one }) => ({
  user: one(users, {
    fields: [userNotificationPreferences.userId],
    references: [users.id],
  }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
}));

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Product = typeof products.$inferSelect;
export type InsertProduct = z.infer<typeof insertProductSchema>;

export type TradeIn = typeof tradeIns.$inferSelect;
export type InsertTradeIn = z.infer<typeof insertTradeInSchema>;

export type Order = typeof orders.$inferSelect;
export type InsertOrder = z.infer<typeof insertOrderSchema>;

export type Review = typeof reviews.$inferSelect;
export type InsertReview = z.infer<typeof insertReviewSchema>;

export type ReviewVote = typeof reviewVotes.$inferSelect;
export type InsertReviewVote = z.infer<typeof insertReviewVoteSchema>;

export type Wishlist = typeof wishlist.$inferSelect;
export type InsertWishlist = z.infer<typeof insertWishlistSchema>;

export type StockMovement = typeof stockMovements.$inferSelect;
export type InsertStockMovement = z.infer<typeof insertStockMovementSchema>;

export type OrderStatusHistory = typeof orderStatusHistory.$inferSelect;
export type InsertOrderStatusHistory = z.infer<typeof insertOrderStatusHistorySchema>;

export type SearchAnalytics = typeof searchAnalytics.$inferSelect;
export type InsertSearchAnalytics = z.infer<typeof insertSearchAnalyticsSchema>;

export type UserNotificationPreferences = typeof userNotificationPreferences.$inferSelect;
export type InsertUserNotificationPreferences = z.infer<typeof insertUserNotificationPreferencesSchema>;

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = z.infer<typeof insertNotificationSchema>;

export type NotificationTemplate = typeof notificationTemplates.$inferSelect;
export type InsertNotificationTemplate = z.infer<typeof insertNotificationTemplateSchema>;

export type RentingPlan = typeof rentingPlans.$inferSelect;
export type InsertRentingPlan = z.infer<typeof insertRentingPlanSchema>;

export type Subscription = typeof subscriptions.$inferSelect;
export type InsertSubscription = z.infer<typeof insertSubscriptionSchema>;

export type EnterpriseRequest = typeof enterpriseRequests.$inferSelect;
export type InsertEnterpriseRequest = z.infer<typeof insertEnterpriseRequestSchema>;

export type EnterpriseQuote = typeof enterpriseQuotes.$inferSelect;
export type InsertEnterpriseQuote = z.infer<typeof insertEnterpriseQuoteSchema>;

// Search suggestion types for autocomplete
export interface SearchSuggestion {
  value: string;
  type: 'model' | 'storage' | 'color' | 'condition' | 'product' | 'category';
  count?: number;
  category?: string;
}

export interface SearchFilters {
  model?: string;
  condition?: string;
  category?: string;
  priceRange?: string;
  search?: string;
  storage?: string;
  color?: string;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: string;
  sortOrder?: string;
}

export interface SearchResult {
  products: Product[];
  totalCount: number;
  facets?: {
    models: Array<{ value: string; count: number }>;
    storage: Array<{ value: string; count: number }>;
    colors: Array<{ value: string; count: number }>;
    conditions: Array<{ value: string; count: number }>;
    priceRanges: Array<{ min: number; max: number; count: number }>;
  };
  searchTime?: number;
  suggestions?: SearchSuggestion[];
}

// Notification filtering interface
export interface NotificationFilters {
  type?: string;
  isRead?: boolean;
}

// API Response Types for proper typing (eliminating type assertions)
export interface NotificationListResponse {
  notifications: Notification[];
  totalCount: number;
  hasMore: boolean;
  unreadCount: number;
}

export interface NotificationCountResponse {
  count: number;
}

export interface NotificationActionResponse {
  success: boolean;
  message: string;
  markedCount?: number;
}
