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
  role: text("role").default("customer").notNull(), // customer, vendor, admin
  isVendorVerified: boolean("is_vendor_verified").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const products = pgTable("products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  model: text("model").notNull(),
  storage: text("storage").notNull(),
  color: text("color").notNull(),
  condition: text("condition").notNull(),
  batteryHealth: integer("battery_health").notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(), // Deprecated: kept for backwards compatibility, use priceEur
  priceEur: decimal("price_eur", { precision: 10, scale: 2 }).notNull().default('0'),
  priceMxn: decimal("price_mxn", { precision: 10, scale: 2 }),
  originalPrice: decimal("original_price", { precision: 10, scale: 2 }),
  originalPriceEur: decimal("original_price_eur", { precision: 10, scale: 2 }),
  originalPriceMxn: decimal("original_price_mxn", { precision: 10, scale: 2 }),
  stockQuantity: integer("stock_quantity").default(0).notNull(),
  lowStockThreshold: integer("low_stock_threshold").default(5).notNull(),
  images: text("images").array().notNull(),
  description: text("description"),
  specs: jsonb("specs"),
  category: text("category"),
  vendorId: varchar("vendor_id"),
  isPlatformOwned: boolean("is_platform_owned").default(true).notNull(),
  commissionRate: decimal("commission_rate", { precision: 5, scale: 2 }).default("15.00"),
  vendorSku: varchar("vendor_sku", { length: 100 }),
  isActive: boolean("is_active").default(true).notNull(),
  isFeatured: boolean("is_featured").default(false).notNull(), // Mark product as featured/favorite
  availableInRegions: text("available_in_regions").array().default(sql`ARRAY['spain', 'mexico']::text[]`).notNull(), // regions where product is available
  
  // Financing options
  financingEnabled: boolean("financing_enabled").default(true).notNull(),
  financingMonths: integer("financing_months").default(6), // Default installments (3, 6, 12, 24)
  financingInterestRate: decimal("financing_interest_rate", { precision: 5, scale: 2 }).default("9.00"), // TAE %
  minFinancingAmount: decimal("min_financing_amount", { precision: 10, scale: 2 }).default("100.00"), // Minimum amount for financing
  
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  vendorSkuUnique: unique().on(table.vendorId, table.vendorSku),
}));

// Individual inventory units - each physical device has its own record with unique SKU
export const inventoryUnits = pgTable("inventory_units", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: varchar("product_id").notNull().references(() => products.id),
  sku: varchar("sku", { length: 50 }).notNull().unique(), // Unique SKU for this specific unit (e.g., "IP14PRO-256-BLK-001")
  imei: varchar("imei", { length: 20 }), // IMEI number for the device
  serialNumber: varchar("serial_number", { length: 50 }), // Serial number
  
  // Pricing with taxes
  costPrice: decimal("cost_price", { precision: 10, scale: 2 }), // What we paid for it
  sellingPriceWithoutTax: decimal("selling_price_without_tax", { precision: 10, scale: 2 }).notNull(), // Base price
  taxRate: decimal("tax_rate", { precision: 5, scale: 2 }).default("21.00"), // IVA% (21% Spain, 16% Mexico)
  sellingPriceWithTax: decimal("selling_price_with_tax", { precision: 10, scale: 2 }).notNull(), // Final price with IVA
  
  // Unit specific details
  condition: text("condition").notNull(), // A, B, C
  batteryHealth: integer("battery_health"), // 0-100
  hasOriginalBox: boolean("has_original_box").default(false),
  hasCharger: boolean("has_charger").default(false),
  hasCable: boolean("has_cable").default(false),
  hasEarphones: boolean("has_earphones").default(false),
  
  // Status
  status: text("status").default("available").notNull(), // available, reserved, sold, returned, defective
  location: text("location"), // Warehouse location
  
  // Tracking
  acquiredFrom: text("acquired_from"), // trade-in, supplier, etc
  acquiredDate: timestamp("acquired_date"),
  soldDate: timestamp("sold_date"),
  orderId: varchar("order_id"), // References orders table when sold
  notes: text("notes"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Inventory unit history - track all changes to a unit
export const inventoryUnitHistory = pgTable("inventory_unit_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  unitId: varchar("unit_id").notNull().references(() => inventoryUnits.id),
  action: text("action").notNull(), // received, status_change, sold, returned, repaired, etc
  previousStatus: text("previous_status"),
  newStatus: text("new_status"),
  performedBy: varchar("performed_by"), // admin user id
  orderId: varchar("order_id"), // if related to an order
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Product Add-ons table - For additional options like new battery, screen protectors, etc.
export const productAddOns = pgTable("product_add_ons", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: varchar("product_id").notNull().references(() => products.id),
  name: text("name").notNull(),
  description: text("description"),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  priceEur: decimal("price_eur", { precision: 10, scale: 2 }).notNull(),
  priceMxn: decimal("price_mxn", { precision: 10, scale: 2 }),
  category: text("category").notNull(), // 'battery', 'protection', 'warranty', 'setup'
  isAvailable: boolean("is_available").default(true).notNull(),
  displayOrder: integer("display_order").default(0),
  icon: text("icon"), // Icon name for UI display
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
  approvedValue: decimal("approved_value", { precision: 10, scale: 2 }),
  status: text("status").default("pending"), // pending, approved, rejected, shipped, received, completed
  notes: text("notes"),
  adminNotes: text("admin_notes"),
  rejectionReason: text("rejection_reason"),
  trackingNumber: varchar("tracking_number", { length: 100 }),
  // New fields for enhanced trade-in
  batteryHealth: text("battery_health"),
  screenCondition: text("screen_condition"),
  hasOriginalBox: boolean("has_original_box").default(false),
  hasCharger: boolean("has_charger").default(false),
  hasCable: boolean("has_cable").default(false),
  hasEarphones: boolean("has_earphones").default(false),
  imei: varchar("imei", { length: 15 }),
  additionalNotes: text("additional_notes"),
  deviceDeliveredAt: timestamp("device_delivered_at"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const tradeInPricingConfig = pgTable("trade_in_pricing_config", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  deviceModel: varchar("device_model", { length: 100 }).notNull().unique(),
  basePriceEur: decimal("base_price_eur", { precision: 10, scale: 2 }).notNull().default("0"),
  basePriceMxn: decimal("base_price_mxn", { precision: 10, scale: 2 }).notNull().default("0"),
  
  // Multiplicadores por condición
  conditionExcellentMultiplier: decimal("condition_excellent_multiplier", { precision: 5, scale: 2 }).default("1.00"),
  conditionGoodMultiplier: decimal("condition_good_multiplier", { precision: 5, scale: 2 }).default("0.80"),
  conditionAcceptableMultiplier: decimal("condition_acceptable_multiplier", { precision: 5, scale: 2 }).default("0.60"),
  
  // Multiplicadores por almacenamiento
  storage64gbMultiplier: decimal("storage_64gb_multiplier", { precision: 5, scale: 2 }).default("0.85"),
  storage128gbMultiplier: decimal("storage_128gb_multiplier", { precision: 5, scale: 2 }).default("1.00"),
  storage256gbMultiplier: decimal("storage_256gb_multiplier", { precision: 5, scale: 2 }).default("1.15"),
  storage512gbMultiplier: decimal("storage_512gb_multiplier", { precision: 5, scale: 2 }).default("1.30"),
  storage1tbMultiplier: decimal("storage_1tb_multiplier", { precision: 5, scale: 2 }).default("1.45"),
  
  // Penalizaciones por defectos
  batteryPoorPenalty: decimal("battery_poor_penalty", { precision: 10, scale: 2 }).default("50.00"),
  batteryFairPenalty: decimal("battery_fair_penalty", { precision: 10, scale: 2 }).default("30.00"),
  batteryGoodPenalty: decimal("battery_good_penalty", { precision: 10, scale: 2 }).default("15.00"),
  
  screenScratchedPenalty: decimal("screen_scratched_penalty", { precision: 10, scale: 2 }).default("40.00"),
  screenCrackedPenalty: decimal("screen_cracked_penalty", { precision: 10, scale: 2 }).default("80.00"),
  
  bodyScratchedPenalty: decimal("body_scratched_penalty", { precision: 10, scale: 2 }).default("20.00"),
  bodyDentedPenalty: decimal("body_dented_penalty", { precision: 10, scale: 2 }).default("35.00"),
  
  cameraDefectPenalty: decimal("camera_defect_penalty", { precision: 10, scale: 2 }).default("60.00"),
  buttonDefectPenalty: decimal("button_defect_penalty", { precision: 10, scale: 2 }).default("30.00"),
  speakerDefectPenalty: decimal("speaker_defect_penalty", { precision: 10, scale: 2 }).default("25.00"),
  microphoneDefectPenalty: decimal("microphone_defect_penalty", { precision: 10, scale: 2 }).default("25.00"),
  faceidDefectPenalty: decimal("faceid_defect_penalty", { precision: 10, scale: 2 }).default("70.00"),
  touchidDefectPenalty: decimal("touchid_defect_penalty", { precision: 10, scale: 2 }).default("40.00"),
  chargingPortDefectPenalty: decimal("charging_port_defect_penalty", { precision: 10, scale: 2 }).default("35.00"),
  wifiDefectPenalty: decimal("wifi_defect_penalty", { precision: 10, scale: 2 }).default("30.00"),
  bluetoothDefectPenalty: decimal("bluetooth_defect_penalty", { precision: 10, scale: 2 }).default("20.00"),
  
  // Bonificaciones
  hasBoxBonus: decimal("has_box_bonus", { precision: 10, scale: 2 }).default("20.00"),
  hasChargerBonus: decimal("has_charger_bonus", { precision: 10, scale: 2 }).default("15.00"),
  hasCableBonus: decimal("has_cable_bonus", { precision: 10, scale: 2 }).default("10.00"),
  hasEarphonesBonus: decimal("has_earphones_bonus", { precision: 10, scale: 2 }).default("25.00"),
  
  // Meta información
  isActive: boolean("is_active").default(true),
  displayName: varchar("display_name", { length: 200 }),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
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
  // Shipping and payment method selections
  shippingMethodId: varchar("shipping_method_id"),
  paymentMethodId: varchar("payment_method_id"),
  shippingCost: decimal("shipping_cost", { precision: 10, scale: 2 }).default("0"),
  financingId: varchar("financing_id"), // Reference to financing application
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

// Vendor Profiles - Company information for certified vendors
export const vendorProfiles = pgTable("vendor_profiles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().unique().references(() => users.id),
  companyName: text("company_name").notNull(),
  taxId: varchar("tax_id", { length: 50 }).notNull(), // CIF/NIF
  companyAddress: jsonb("company_address").notNull(),
  contactEmail: text("contact_email").notNull(),
  contactPhone: text("contact_phone").notNull(),
  businessType: text("business_type"), // "wholesaler", "retailer", "repair_shop", "other"
  website: text("website"),
  logo: text("logo"),
  description: text("description"),
  // Payout settings
  payoutMethod: text("payout_method").default("bank_transfer"), // "bank_transfer", "paypal"
  bankAccountIban: varchar("bank_account_iban", { length: 34 }),
  bankAccountName: text("bank_account_name"),
  paypalEmail: text("paypal_email"),
  // Status and verification
  status: text("status").default("pending_approval").notNull(), // pending_approval, active, suspended, rejected
  verificationNotes: text("verification_notes"),
  approvedBy: varchar("approved_by").references(() => users.id),
  approvedAt: timestamp("approved_at"),
  // Settings
  defaultCommissionRate: decimal("default_commission_rate", { precision: 5, scale: 2 }).default("15.00"),
  autoApproveProducts: boolean("auto_approve_products").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Vendor Applications - Initial application to become a vendor
export const vendorApplications = pgTable("vendor_applications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  companyName: text("company_name").notNull(),
  taxId: varchar("tax_id", { length: 50 }).notNull(),
  companyAddress: jsonb("company_address").notNull(),
  contactEmail: text("contact_email").notNull(),
  contactPhone: text("contact_phone").notNull(),
  businessType: text("business_type").notNull(),
  website: text("website"),
  yearsInBusiness: integer("years_in_business"),
  averageMonthlyVolume: integer("average_monthly_volume"), // Expected units per month
  references: jsonb("references"), // Array of business references
  documents: jsonb("documents"), // Array of document URLs (business license, tax cert, etc)
  message: text("message"), // Why they want to become a vendor
  status: text("status").default("pending").notNull(), // pending, approved, rejected
  reviewedBy: varchar("reviewed_by").references(() => users.id),
  reviewNotes: text("review_notes"),
  reviewedAt: timestamp("reviewed_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Vendor Commissions - Track commissions owed to vendors
export const vendorCommissions = pgTable("vendor_commissions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orderId: varchar("order_id").notNull().references(() => orders.id),
  orderItemId: varchar("order_item_id").notNull(), // Reference to order_items table
  vendorId: varchar("vendor_id").notNull(),
  productId: varchar("product_id").notNull().references(() => products.id),
  // Financial details
  saleAmount: decimal("sale_amount", { precision: 10, scale: 2 }).notNull(), // Product price
  commissionRate: decimal("commission_rate", { precision: 5, scale: 2 }).notNull(), // Platform commission %
  platformFee: decimal("platform_fee", { precision: 10, scale: 2 }).notNull(), // Calculated fee
  vendorPayout: decimal("vendor_payout", { precision: 10, scale: 2 }).notNull(), // Amount vendor receives
  // Payout status
  payoutStatus: text("payout_status").default("pending").notNull(), // pending, processing, paid, failed
  payoutMethod: text("payout_method"), // How vendor was paid
  payoutReference: varchar("payout_reference", { length: 100 }), // Transaction/transfer ID
  payoutDate: timestamp("payout_date"),
  payoutNotes: text("payout_notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Order Items - Individual items in an order (separated from orders table for vendor support)
export const orderItems = pgTable("order_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orderId: varchar("order_id").notNull().references(() => orders.id),
  productId: varchar("product_id").notNull().references(() => products.id),
  vendorId: varchar("vendor_id"), // null = platform-owned product
  productName: text("product_name").notNull(),
  productModel: text("product_model").notNull(),
  productImage: text("product_image"),
  quantity: integer("quantity").notNull().default(1),
  unitPrice: decimal("unit_price", { precision: 10, scale: 2 }).notNull(),
  totalPrice: decimal("total_price", { precision: 10, scale: 2 }).notNull(),
  // Dropshipping/fulfillment fields
  fulfillmentStatus: text("fulfillment_status").default("pending").notNull(), // pending, processing, shipped, delivered
  trackingNumber: varchar("tracking_number", { length: 100 }),
  carrier: varchar("carrier", { length: 50 }),
  shippedAt: timestamp("shipped_at"),
  deliveredAt: timestamp("delivered_at"),
  // Vendor payout
  payoutStatus: text("payout_status").default("pending").notNull(), // pending, processing, paid
  payoutAmount: decimal("payout_amount", { precision: 10, scale: 2 }), // Amount vendor receives after commission
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Shipping Methods - Available shipping carriers/options
export const shippingMethods = pgTable("shipping_methods", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(), // "FedEx Express", "DHL International", "UPS Standard"
  carrier: text("carrier").notNull(), // "fedex", "dhl", "ups", "correos", "estafeta"
  description: text("description"),
  region: text("region").notNull(), // "spain", "mexico", "both"
  estimatedDays: integer("estimated_days").notNull(), // Delivery time in days
  price: decimal("price", { precision: 10, scale: 2 }).notNull().default('0'), // 0 for free shipping
  priceEur: decimal("price_eur", { precision: 10, scale: 2 }).notNull().default('0'),
  priceMxn: decimal("price_mxn", { precision: 10, scale: 2 }),
  trackingAvailable: boolean("tracking_available").default(true),
  isActive: boolean("is_active").default(true),
  displayOrder: integer("display_order").default(0),
  icon: text("icon"), // Icon/logo URL
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Payment Methods - Available payment options
export const paymentMethods = pgTable("payment_methods", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(), // "Tarjeta de Crédito/Débito", "PayPal", "OXXO"
  type: text("type").notNull(), // "card", "paypal", "oxxo", "transfer", "cash"
  provider: text("provider"), // "stripe", "paypal", "conekta", "mercadopago"
  description: text("description"),
  region: text("region").notNull(), // "spain", "mexico", "both"
  processingFee: decimal("processing_fee", { precision: 5, scale: 2 }).default('0'), // % fee
  isActive: boolean("is_active").default(true),
  displayOrder: integer("display_order").default(0),
  icon: text("icon"), // Icon/logo URL
  config: jsonb("config"), // API keys, settings (encrypted in real app)
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertProductSchema = createInsertSchema(products).omit({
  id: true,
  createdAt: true,
});

export const insertProductAddOnSchema = createInsertSchema(productAddOns).omit({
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

export const insertVendorProfileSchema = createInsertSchema(vendorProfiles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  status: true,
  approvedAt: true,
  approvedBy: true,
});

export const insertVendorApplicationSchema = createInsertSchema(vendorApplications).omit({
  id: true,
  createdAt: true,
  status: true,
  reviewedBy: true,
  reviewNotes: true,
  reviewedAt: true,
});

export const insertVendorCommissionSchema = createInsertSchema(vendorCommissions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertOrderItemSchema = createInsertSchema(orderItems).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertShippingMethodSchema = createInsertSchema(shippingMethods).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertPaymentMethodSchema = createInsertSchema(paymentMethods).omit({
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
  addOns: many(productAddOns),
}));

export const productAddOnsRelations = relations(productAddOns, ({ one }) => ({
  product: one(products, {
    fields: [productAddOns.productId],
    references: [products.id],
  }),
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

export type ProductAddOn = typeof productAddOns.$inferSelect;
export type InsertProductAddOn = z.infer<typeof insertProductAddOnSchema>;

export type TradeIn = typeof tradeIns.$inferSelect;
export type InsertTradeIn = z.infer<typeof insertTradeInSchema>;

export type TradeInPricingConfig = typeof tradeInPricingConfig.$inferSelect;
export type InsertTradeInPricingConfig = typeof tradeInPricingConfig.$inferInsert;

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

export type VendorProfile = typeof vendorProfiles.$inferSelect;
export type InsertVendorProfile = z.infer<typeof insertVendorProfileSchema>;

export type VendorApplication = typeof vendorApplications.$inferSelect;
export type InsertVendorApplication = z.infer<typeof insertVendorApplicationSchema>;

export type VendorCommission = typeof vendorCommissions.$inferSelect;
export type InsertVendorCommission = z.infer<typeof insertVendorCommissionSchema>;

export type OrderItem = typeof orderItems.$inferSelect;
export type InsertOrderItem = z.infer<typeof insertOrderItemSchema>;

export type ShippingMethod = typeof shippingMethods.$inferSelect;
export type InsertShippingMethod = z.infer<typeof insertShippingMethodSchema>;

export type PaymentMethod = typeof paymentMethods.$inferSelect;
export type InsertPaymentMethod = z.infer<typeof insertPaymentMethodSchema>;

// Financing (Financiación) tables
export const financingApplications = pgTable("financing_applications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orderId: varchar("order_id").references(() => orders.id),
  userId: varchar("user_id").references(() => users.id),
  customerEmail: text("customer_email").notNull(),
  customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone").notNull(),
  
  // Financial data
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).notNull(),
  downPayment: decimal("down_payment", { precision: 10, scale: 2 }).notNull(),
  financedAmount: decimal("financed_amount", { precision: 10, scale: 2 }).notNull(),
  planId: varchar("plan_id", { length: 50 }).notNull(),
  months: integer("months").notNull(),
  interestRate: decimal("interest_rate", { precision: 5, scale: 2 }).notNull(),
  monthlyPayment: decimal("monthly_payment", { precision: 10, scale: 2 }).notNull(),
  totalWithInterest: decimal("total_with_interest", { precision: 10, scale: 2 }).notNull(),
  
  // Status
  status: text("status").notNull(), // pending, approved, rejected, active, completed, defaulted
  approvedAt: timestamp("approved_at"),
  rejectedAt: timestamp("rejected_at"),
  rejectionReason: text("rejection_reason"),
  completedAt: timestamp("completed_at"),
  
  // Customer credit info
  monthlyIncome: decimal("monthly_income", { precision: 10, scale: 2 }),
  employmentStatus: varchar("employment_status", { length: 50 }),
  employmentYears: integer("employment_years"),
  currentDebts: decimal("current_debts", { precision: 10, scale: 2 }),
  creditScore: integer("credit_score"),
  addressProof: text("address_proof"), // URL to document
  incomeProof: text("income_proof"), // URL to document
  identification: text("identification"), // URL to ID document
  
  // Notes
  notes: text("notes"),
  adminNotes: text("admin_notes"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const financingPayments = pgTable("financing_payments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  financingId: varchar("financing_id").notNull().references(() => financingApplications.id),
  paymentNumber: integer("payment_number").notNull(),
  dueDate: timestamp("due_date").notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  paidAmount: decimal("paid_amount", { precision: 10, scale: 2 }).default("0").notNull(),
  status: text("status").notNull(), // pending, paid, late, defaulted
  paidAt: timestamp("paid_at"),
  lateFee: decimal("late_fee", { precision: 10, scale: 2 }).default("0").notNull(),
  paymentMethod: varchar("payment_method", { length: 50 }),
  transactionId: varchar("transaction_id", { length: 200 }),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Insert schemas for financing
export const insertFinancingApplicationSchema = createInsertSchema(financingApplications);
export const insertFinancingPaymentSchema = createInsertSchema(financingPayments);

// Relations for financing
export const financingApplicationsRelations = relations(financingApplications, ({ one, many }) => ({
  order: one(orders, {
    fields: [financingApplications.orderId],
    references: [orders.id],
  }),
  user: one(users, {
    fields: [financingApplications.userId],
    references: [users.id],
  }),
  payments: many(financingPayments),
}));

export const financingPaymentsRelations = relations(financingPayments, ({ one }) => ({
  financing: one(financingApplications, {
    fields: [financingPayments.financingId],
    references: [financingApplications.id],
  }),
}));

// Export types
export type FinancingApplication = typeof financingApplications.$inferSelect;
export type InsertFinancingApplication = z.infer<typeof insertFinancingApplicationSchema>;

export type FinancingPayment = typeof financingPayments.$inferSelect;
export type InsertFinancingPayment = z.infer<typeof insertFinancingPaymentSchema>;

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
