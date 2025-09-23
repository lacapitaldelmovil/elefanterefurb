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

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  orders: many(orders),
  tradeIns: many(tradeIns),
  reviews: many(reviews),
  wishlist: many(wishlist),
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
