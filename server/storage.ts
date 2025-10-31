import { type User, type InsertUser, type Product, type InsertProduct, type ProductAddOn, type InsertProductAddOn, type TradeIn, type InsertTradeIn, type Order, type InsertOrder, type Review, type InsertReview, type ReviewVote, type InsertReviewVote, type Wishlist, type InsertWishlist, type StockMovement, type InsertStockMovement, type OrderStatusHistory, type InsertOrderStatusHistory, type SearchAnalytics, type InsertSearchAnalytics, type SearchSuggestion, type SearchFilters, type SearchResult, type UserNotificationPreferences, type InsertUserNotificationPreferences, type Notification, type InsertNotification, type NotificationTemplate, type InsertNotificationTemplate, type RentingPlan, type InsertRentingPlan, type Subscription, type InsertSubscription, type EnterpriseRequest, type InsertEnterpriseRequest, type EnterpriseQuote, type InsertEnterpriseQuote, type ShippingMethod, type InsertShippingMethod, type PaymentMethod, type InsertPaymentMethod, type TradeInPricingConfig } from "@shared/schema";
import { users, products, productAddOns, tradeIns, orders, reviews, reviewVotes, wishlist, stockMovements, orderStatusHistory, searchAnalytics, userNotificationPreferences, notifications, notificationTemplates, rentingPlans, subscriptions, enterpriseRequests, enterpriseQuotes, shippingMethods, paymentMethods, tradeInPricingConfig } from "@shared/schema";
import { randomUUID } from "crypto";
import { db } from "./db";
import { eq, and, like, gte, lt, lte, or, ilike, sql, desc, asc } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { pool } from "./db";
import createMemoryStore from "memorystore";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, user: Partial<User>): Promise<User | undefined>;

  // Session store
  sessionStore: session.Store;

  // Products
  getProducts(filters?: SearchFilters): Promise<Product[]>;
  getProduct(id: string): Promise<Product | undefined>;
  getProductsByModel(model: string): Promise<Product[]>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: string, product: Partial<Product>): Promise<Product | undefined>;
  
  // Product Add-ons
  getProductAddOns(productId: string): Promise<ProductAddOn[]>;
  createProductAddOn(addOn: InsertProductAddOn): Promise<ProductAddOn>;
  updateProductAddOn(id: string, addOn: Partial<ProductAddOn>): Promise<ProductAddOn | undefined>;
  deleteProductAddOn(id: string): Promise<boolean>;
  
  // Enhanced Search Methods
  searchProducts(filters: SearchFilters): Promise<SearchResult>;
  getSearchSuggestions(query: string, limit?: number): Promise<SearchSuggestion[]>;
  getPopularSearchTerms(limit?: number): Promise<Array<{ term: string; count: number }>>;
  trackSearchAnalytics(analytics: InsertSearchAnalytics): Promise<SearchAnalytics>;
  getSearchFacets(filters?: SearchFilters): Promise<SearchResult['facets']>;

  // Trade-ins
  getTradeIn(id: string): Promise<TradeIn | undefined>;
  createTradeIn(tradeIn: InsertTradeIn): Promise<TradeIn>;
  updateTradeIn(id: string, tradeIn: Partial<TradeIn>): Promise<TradeIn | undefined>;
  getTradeInByEmail(email: string): Promise<TradeIn[]>;
  getTradeInsByUser(userId: string): Promise<TradeIn[]>;
  getAllTradeIns(): Promise<TradeIn[]>;

  // Orders
  getOrder(id: string): Promise<Order | undefined>;
  createOrder(order: InsertOrder): Promise<Order>;
  updateOrder(id: string, order: Partial<Order>): Promise<Order | undefined>;
  getOrdersByEmail(email: string): Promise<Order[]>;
  getOrdersByUser(userId: string): Promise<Order[]>;
  
  // Order Tracking methods
  getOrderByTrackingNumber(trackingNumber: string): Promise<Order | undefined>;
  getOrderStatusHistory(orderId: string): Promise<OrderStatusHistory[]>;
  addOrderStatusHistory(statusHistory: InsertOrderStatusHistory): Promise<OrderStatusHistory>;
  updateOrderStatus(orderId: string, status: string, statusMessage?: string, location?: string, updatedBy?: string, isPublic?: boolean): Promise<boolean>;

  // Reviews
  getReviews(productId?: string, filters?: { 
    rating?: number;
    verified?: boolean;
    sortBy?: 'newest' | 'oldest' | 'helpful' | 'rating-high' | 'rating-low';
    page?: number;
    pageSize?: number;
  }): Promise<{ data: Review[]; total: number }>;
  createReview(review: InsertReview): Promise<Review>;
  
  // Review votes
  voteOnReview(userId: string, reviewId: string, isHelpful: boolean): Promise<void>;
  getUserVoteOnReview(userId: string, reviewId: string): Promise<{ isHelpful: boolean } | null>;
  
  // Review aggregations
  getReviewStats(productId: string): Promise<{
    averageRating: number;
    totalReviews: number;
    ratingDistribution: Record<number, number>;
  }>;

  // Wishlist
  getWishlistByUser(userId: string): Promise<Wishlist[]>;
  addToWishlist(item: InsertWishlist): Promise<Wishlist>;
  removeFromWishlist(userId: string, productId: string): Promise<boolean>;
  isInWishlist(userId: string, productId: string): Promise<boolean>;

  // Admin functions
  getUserById(id: string): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;
  getAllOrders(): Promise<Order[]>;
  getAllTradeIns(): Promise<TradeIn[]>;
  deleteProduct(id: string): Promise<boolean>;
  getOrderStats(): Promise<{
    totalOrders: number;
    totalRevenue: number;
    pendingOrders: number;
    completedOrders: number;
  }>;
  getUserStats(): Promise<{
    totalUsers: number;
    newUsersThisMonth: number;
  }>;

  // Analytics methods
  getRevenueSeries(fromDate: Date, toDate: Date, interval: 'day' | 'week' | 'month'): Promise<Array<{
    date: string;
    revenue: number;
    orders: number;
  }>>;
  
  getOrdersKpi(fromDate: Date, toDate: Date): Promise<{
    totalOrders: number;
    totalRevenue: number;
    averageOrderValue: number;
    completionRate: number;
  }>;
  
  getTopProducts(fromDate: Date, toDate: Date, by: 'units' | 'revenue', limit: number): Promise<Array<{
    productId: string;
    productName: string;
    productModel: string;
    totalUnits?: number;
    totalRevenue?: number;
  }>>;
  
  getUserRegistrationsSeries(fromDate: Date, toDate: Date, interval: 'day' | 'week' | 'month'): Promise<Array<{
    date: string;
    registrations: number;
  }>>;
  
  getLowInventory(threshold: number): Promise<Array<{
    productId: string;
    productName: string;
    productModel: string;
    currentStock: number;
  }>>;
  
  getTradeInSeries(fromDate: Date, toDate: Date, interval: 'day' | 'week' | 'month'): Promise<Array<{
    date: string;
    volume: number;
    value: number;
  }>>;
  
  getReviewsSummary(fromDate: Date, toDate: Date): Promise<{
    totalReviews: number;
    averageRating: number;
    ratingDistribution: Record<number, number>;
    verifiedReviews: number;
  }>;

  // Stock Management methods
  updateStock(productId: string, quantityChange: number, movementType: string, reference?: string, reason?: string): Promise<Product | undefined>;
  validateStock(productId: string, requiredQuantity: number): Promise<boolean>;
  getStockMovements(productId?: string, filters?: {
    movementType?: string;
    dateFrom?: Date;
    dateTo?: Date;
    page?: number;
    pageSize?: number;
  }): Promise<{ data: StockMovement[]; total: number }>;
  createStockMovement(movement: InsertStockMovement): Promise<StockMovement>;
  updateStockStatus(productId: string): Promise<void>;
  bulkUpdateStock(updates: Array<{ productId: string; newQuantity: number; reason?: string }>): Promise<void>;
  getStockSummary(): Promise<{
    totalProducts: number;
    inStock: number;
    lowStock: number;
    outOfStock: number;
  }>;
  
  // Search Analytics methods
  getSearchStats(fromDate: Date, toDate: Date): Promise<{
    totalSearches: number;
    uniqueSearchTerms: number;
    averageResultsPerSearch: number;
    topSearchTerms: Array<{ term: string; count: number; avgResults: number }>;
    searchTrends: Array<{ date: string; searches: number }>;
  }>;

  // User Notification Preferences methods
  getUserNotificationPreferences(userId: string): Promise<UserNotificationPreferences | undefined>;
  createUserNotificationPreferences(preferences: InsertUserNotificationPreferences): Promise<UserNotificationPreferences>;
  updateUserNotificationPreferences(userId: string, preferences: Partial<UserNotificationPreferences>): Promise<UserNotificationPreferences | undefined>;

  // Notifications methods
  getNotifications(userId: string, filters?: {
    type?: string;
    isRead?: boolean;
    limit?: number;
    offset?: number;
    sortBy?: 'newest' | 'oldest';
  }): Promise<{ data: Notification[]; total: number; unreadCount: number }>;
  createNotification(notification: InsertNotification): Promise<Notification>;
  markNotificationAsRead(notificationId: string, userId: string): Promise<boolean>;
  markAllNotificationsAsRead(userId: string): Promise<boolean>;
  deleteNotification(notificationId: string, userId: string): Promise<boolean>;
  getUnreadNotificationCount(userId: string): Promise<number>;

  // Notification Templates methods
  getNotificationTemplates(filters?: { type?: string; isActive?: boolean }): Promise<NotificationTemplate[]>;
  getNotificationTemplate(id: string): Promise<NotificationTemplate | undefined>;
  getNotificationTemplateByType(type: string): Promise<NotificationTemplate | undefined>;
  createNotificationTemplate(template: InsertNotificationTemplate): Promise<NotificationTemplate>;
  updateNotificationTemplate(id: string, template: Partial<NotificationTemplate>): Promise<NotificationTemplate | undefined>;
  deleteNotificationTemplate(id: string): Promise<boolean>;

  // Notification Analytics methods
  getNotificationStats(fromDate: Date, toDate: Date): Promise<{
    totalNotifications: number;
    deliveredNotifications: number;
    readNotifications: number;
    deliveryRate: number;
    readRate: number;
    notificationsByType: Array<{ type: string; count: number }>;
    notificationTrends: Array<{ date: string; sent: number; read: number }>;
  }>;

  // Bulk notification methods
  createBulkNotifications(notifications: InsertNotification[]): Promise<Notification[]>;
  getUsersForNotificationType(type: string, filters?: { hasProduct?: string; inWishlist?: string }): Promise<User[]>;

  // Renting Plans
  getRentingPlans(filters?: { isActive?: boolean }): Promise<RentingPlan[]>;
  getRentingPlan(id: string): Promise<RentingPlan | undefined>;
  createRentingPlan(plan: InsertRentingPlan): Promise<RentingPlan>;
  updateRentingPlan(id: string, plan: Partial<RentingPlan>): Promise<RentingPlan | undefined>;

  // Subscriptions
  getSubscription(id: string): Promise<Subscription | undefined>;
  getSubscriptionsByUser(userId: string): Promise<Subscription[]>;
  getAllSubscriptions(): Promise<Subscription[]>;
  createSubscription(subscription: InsertSubscription): Promise<Subscription>;
  updateSubscription(id: string, subscription: Partial<Subscription>): Promise<Subscription | undefined>;
  cancelSubscription(id: string, cancelAtPeriodEnd: boolean): Promise<Subscription | undefined>;

  // Enterprise Requests
  getEnterpriseRequest(id: string): Promise<EnterpriseRequest | undefined>;
  getAllEnterpriseRequests(filters?: { status?: string }): Promise<EnterpriseRequest[]>;
  createEnterpriseRequest(request: InsertEnterpriseRequest): Promise<EnterpriseRequest>;
  updateEnterpriseRequest(id: string, request: Partial<EnterpriseRequest>): Promise<EnterpriseRequest | undefined>;
  
  // Enterprise Quotes
  getEnterpriseQuote(id: string): Promise<EnterpriseQuote | undefined>;
  getEnterpriseQuotesByRequest(requestId: string): Promise<EnterpriseQuote[]>;
  getAllEnterpriseQuotes(filters?: { status?: string; companyName?: string }): Promise<EnterpriseQuote[]>;
  createEnterpriseQuote(quote: InsertEnterpriseQuote): Promise<EnterpriseQuote>;
  updateEnterpriseQuote(id: string, quote: Partial<EnterpriseQuote>): Promise<EnterpriseQuote | undefined>;
  generateQuoteNumber(): Promise<string>;
  
  // Analytics methods
  getDashboardStats(): Promise<{
    totalRevenue: number;
    totalOrders: number;
    totalProducts: number;
    totalUsers: number;
    revenueGrowth: number;
    ordersGrowth: number;
    avgOrderValue: number;
    topSellingProducts: Array<{ productName: string; totalSold: number; revenue: number }>;
    recentOrders: Order[];
    salesByMonth: Array<{ month: string; revenue: number; orders: number }>;
    productsByCategory: Array<{ category: string; count: number }>;
    ordersByStatus: Array<{ status: string; count: number }>;
  }>;

  // Trade-In Pricing Configuration methods
  getPricingConfigByModel(deviceModel: string): Promise<any>;
  getAllPricingConfigs(): Promise<any[]>;
  updatePricingConfig(id: string, data: any): Promise<any>;

  // Image Mappings methods
  getAllImageMappings(): Promise<Array<{ model: string; color: string; images: string[]; affectedProducts: number }>>;
  saveImageMapping(model: string, color: string, images: string[]): Promise<{ affectedProducts: number }>;
  deleteImageMapping(model: string, color: string): Promise<void>;
  getImageMapping(model: string, color: string): Promise<string[] | null>;
}

const PostgresSessionStore = connectPg(session);

export class DatabaseStorage {
  sessionStore: session.Store;
  private cache = new Map<string, { data: any; timestamp: number; ttl: number }>();
  private readonly MAX_CACHE_SIZE = 1000; // Memory cap to prevent memory issues

  constructor() {
    this.sessionStore = new PostgresSessionStore({ 
      pool, 
      createTableIfMissing: true 
    });
  }

  protected getCacheKey(method: string, params: any): string {
    // Optimize cache key generation - avoid expensive JSON.stringify for large objects
    if (!params) return method;
    
    // Create deterministic key from simple params
    const keyParts = [method];
    if (typeof params === 'object') {
      const sortedKeys = Object.keys(params).sort();
      for (const key of sortedKeys) {
        if (params[key] !== undefined) {
          keyParts.push(`${key}:${params[key]}`);
        }
      }
    } else {
      keyParts.push(String(params));
    }
    
    return keyParts.join('|');
  }

  protected getFromCache<T>(key: string): T | null {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < cached.ttl) {
      return cached.data;
    }
    if (cached) {
      this.cache.delete(key); // Expired
    }
    return null;
  }

  protected setCache(key: string, data: any, ttlMs = 30000): void {
    // Enforce memory cap - remove oldest entries if cache is full
    if (this.cache.size >= this.MAX_CACHE_SIZE) {
      const oldestKeys = Array.from(this.cache.entries())
        .sort(([,a], [,b]) => a.timestamp - b.timestamp)
        .slice(0, 100) // Remove oldest 100 entries
        .map(([key]) => key);
      
      oldestKeys.forEach(key => this.cache.delete(key));
      console.log(`[CACHE] Evicted ${oldestKeys.length} old entries (size: ${this.cache.size})`);
    }
    
    this.cache.set(key, { data, timestamp: Date.now(), ttl: ttlMs });
  }

  protected invalidateCache(pattern: string): void {
    const keysToDelete = Array.from(this.cache.keys()).filter(key => key.includes(pattern));
    keysToDelete.forEach(key => this.cache.delete(key));
    if (keysToDelete.length > 0) {
      console.log(`[CACHE] Invalidated ${keysToDelete.length} entries matching: ${pattern}`);
    }
  }

  // Users
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | undefined> {
    const [user] = await db.update(users).set(updates).where(eq(users.id, id)).returning();
    return user;
  }

  // Products
  async getProducts(filters?: { 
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
  }): Promise<Product[]> {
    const cacheKey = this.getCacheKey('getProducts', filters);
    const cached = this.getFromCache<Product[]>(cacheKey);
    
    if (cached) {
      console.log(`[PERF] getProducts: CACHE HIT (${cached.length} rows)`);
      return cached;
    }
    
    const conditions: any[] = [eq(products.isActive, true)];
    
    if (filters?.model) {
      conditions.push(eq(products.model, filters.model));
    }
    if (filters?.category) {
      conditions.push(eq(products.category, filters.category));
    }
    if (filters?.search) {
      // Search in name, model, and description (case insensitive)
      conditions.push(
        or(
          ilike(products.name, `%${filters.search}%`),
          ilike(products.model, `%${filters.search}%`),
          ilike(products.description, `%${filters.search}%`)
        )
      );
    }
    
    // NOTE: Variant-specific filters (condition, storage, color, price) are temporarily disabled
    // These will be re-implemented with JOIN queries to product_variants table
    
    // Build orderBy clause based on sorting
    let orderByClause;
    if (filters?.sortBy) {
      switch (filters.sortBy) {
        case 'name':
          orderByClause = asc(products.name);
          break;
        case 'relevance':
        default:
          orderByClause = desc(products.createdAt);
          break;
      }
    } else {
      orderByClause = desc(products.createdAt);
    }
    
    const query = db.select().from(products).where(and(...conditions)).orderBy(orderByClause);
    
    const startTime = Date.now();
    const result = await query;
    const queryTime = Date.now() - startTime;
    
    console.log(`[PERF] getProducts: ${queryTime}ms CACHE MISS (${result.length} rows)`);
    
    // Regression alert for slow queries
    if (queryTime > 500) {
      console.warn(`[ALERT] Slow query detected - getProducts: ${queryTime}ms (threshold: 500ms)`);
    }
    
    this.setCache(cacheKey, result);
    return result;
  }

  async getProduct(id: string): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product;
  }

  async getProductsByModel(model: string): Promise<Product[]> {
    const variants = await db.select().from(products).where(eq(products.model, model));
    return variants;
  }

  async createProduct(insertProduct: InsertProduct): Promise<Product> {
    const [product] = await db.insert(products).values(insertProduct).returning();
    this.invalidateCache('getProducts'); // Invalidate all product queries
    return product;
  }

  async updateProduct(id: string, updates: Partial<Product>): Promise<Product | undefined> {
    const [product] = await db.update(products).set(updates).where(eq(products.id, id)).returning();
    this.invalidateCache('getProducts'); // Invalidate all product queries
    return product;
  }

  // Product Add-ons methods
  async getProductAddOns(productId: string): Promise<ProductAddOn[]> {
    const addOns = await db.select()
      .from(productAddOns)
      .where(and(
        eq(productAddOns.productId, productId),
        eq(productAddOns.isAvailable, true)
      ))
      .orderBy(asc(productAddOns.displayOrder), asc(productAddOns.name));
    return addOns;
  }

  async createProductAddOn(insertAddOn: InsertProductAddOn): Promise<ProductAddOn> {
    const [addOn] = await db.insert(productAddOns).values(insertAddOn).returning();
    return addOn;
  }

  async updateProductAddOn(id: string, updates: Partial<ProductAddOn>): Promise<ProductAddOn | undefined> {
    const [addOn] = await db.update(productAddOns).set(updates).where(eq(productAddOns.id, id)).returning();
    return addOn;
  }

  async deleteProductAddOn(id: string): Promise<boolean> {
    const result = await db.delete(productAddOns).where(eq(productAddOns.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  // Enhanced Search Methods with comprehensive error handling
  async searchProducts(filters: SearchFilters): Promise<SearchResult> {
    const cacheKey = this.getCacheKey('searchProducts', filters);
    const cached = this.getFromCache<SearchResult>(cacheKey);
    
    if (cached) {
      console.log(`[PERF] searchProducts: CACHE HIT (${cached.products.length} products)`);
      return cached;
    }
    
    const startTime = Date.now();
    const conditions: any[] = [eq(products.isActive, true)];
    
    // Build search conditions with full-text search capabilities
    if (filters.search && filters.search.trim()) {
      const searchTerm = filters.search.trim();
      
      // Simplified search - only name and model
      const searchCondition = or(
        ilike(products.name, `%${searchTerm}%`),
        ilike(products.model, `%${searchTerm}%`),
        ilike(products.description, `%${searchTerm}%`)
      );
      conditions.push(searchCondition);
    }
    
    // Apply filters
    if (filters.model) {
      conditions.push(eq(products.model, filters.model));
    }
    if (filters.category) {
      conditions.push(eq(products.category, filters.category));
    }
    
    // NOTE: Variant-specific filters (condition, storage, color, price) temporarily disabled
    // Will be re-implemented with JOIN to product_variants
    
    // Standard sorting
    let orderByClause = desc(products.createdAt);
    if (filters.sortBy === 'name') {
      orderByClause = asc(products.name);
    }
    
    // Execute main query
    const query = db.select().from(products).where(and(...conditions)).orderBy(orderByClause);
    const resultProducts = await query;
    
    // Get facets for advanced filtering (parallel execution)
    const facetsPromise = this.getSearchFacets(filters);
    const facets = await facetsPromise;
    
    const queryTime = Date.now() - startTime;
    
    const result: SearchResult = {
      products: resultProducts,
      totalCount: resultProducts.length,
      facets,
      searchTime: queryTime
    };
    
    console.log(`[PERF] searchProducts: ${queryTime}ms CACHE MISS (${result.products.length} products)`);
    
    // Track search analytics - temporarily disabled due to SQL error
    // if (filters.search) {
    //   await this.trackSearchAnalytics({
    //     searchTerm: filters.search,
    //     resultsCount: result.products.length,
    //     filters: filters,
    //     searchType: 'search',
    //     responseTime: queryTime
    //   });
    // }
    
    this.setCache(cacheKey, result, 60000); // Cache for 1 minute
    return result;
  }

  async getSearchSuggestions(query: string, limit: number = 10): Promise<SearchSuggestion[]> {
    if (query.length < 2) {
      return [];
    }
    
    const cacheKey = this.getCacheKey('getSearchSuggestions', { query, limit });
    const cached = this.getFromCache<SearchSuggestion[]>(cacheKey);
    
    if (cached) {
      return cached;
    }
    
    const suggestions: SearchSuggestion[] = [];
    const queryLower = query.toLowerCase();
    
    // Simplified - only product names and models
    const [modelsData, productNames] = await Promise.all([
      // Models
      db.select({ value: products.model, count: sql<number>`count(*)` })
        .from(products)
        .where(and(
          eq(products.isActive, true),
          ilike(products.model, `%${query}%`)
        ))
        .groupBy(products.model)
        .orderBy(desc(sql`count(*)`)),
      
      // Product names
      db.select({ name: products.name, model: products.model })
        .from(products)
        .where(and(
          eq(products.isActive, true),
          or(
            ilike(products.name, `%${query}%`),
            ilike(products.model, `%${query}%`)
          )
        ))
        .limit(5)
    ]);
    
    // Add model suggestions
    modelsData.slice(0, 3).forEach(item => {
      suggestions.push({
        value: item.value,
        type: 'model',
        count: Number(item.count)
      });
    });
    
    // Add product suggestions
    productNames.slice(0, 5).forEach(item => {
      suggestions.push({
        value: item.name,
        type: 'product',
        category: item.model
      });
    });
    
    // Sort by relevance (exact matches first, then by count)
    suggestions.sort((a, b) => {
      const aExact = a.value.toLowerCase().startsWith(queryLower) ? 1 : 0;
      const bExact = b.value.toLowerCase().startsWith(queryLower) ? 1 : 0;
      
      if (aExact !== bExact) {
        return bExact - aExact;
      }
      
      return (b.count || 0) - (a.count || 0);
    });
    
    const result = suggestions.slice(0, limit);
    
    // Track autocomplete analytics - temporarily disabled due to SQL error
    // await this.trackSearchAnalytics({
    //   searchTerm: query,
    //   resultsCount: result.length,
    //   searchType: 'autocomplete',
    //   responseTime: 0
    // });
    
    this.setCache(cacheKey, result, 300000); // Cache for 5 minutes
    return result;
  }

  async getPopularSearchTerms(limit: number = 10): Promise<Array<{ term: string; count: number }>> {
    const cacheKey = this.getCacheKey('getPopularSearchTerms', { limit });
    const cached = this.getFromCache<Array<{ term: string; count: number }>>(cacheKey);
    
    if (cached) {
      return cached;
    }
    
    // Get popular search terms from the last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const result = await db.select({
      term: searchAnalytics.searchTerm,
      count: sql<number>`count(*)`
    })
    .from(searchAnalytics)
    .where(and(
      gte(searchAnalytics.createdAt, thirtyDaysAgo),
      eq(searchAnalytics.searchType, 'search')
    ))
    .groupBy(searchAnalytics.searchTerm)
    .orderBy(desc(sql`count(*)`))
    .limit(limit);
    
    const formattedResult = result.map(item => ({
      term: item.term,
      count: Number(item.count)
    }));
    
    this.setCache(cacheKey, formattedResult, 3600000); // Cache for 1 hour
    return formattedResult;
  }

  async trackSearchAnalytics(analytics: InsertSearchAnalytics): Promise<SearchAnalytics> {
    const [searchAnalytic] = await db.insert(searchAnalytics).values(analytics).returning();
    return searchAnalytic;
  }

  async getSearchFacets(filters?: SearchFilters): Promise<SearchResult['facets']> {
    const cacheKey = this.getCacheKey('getSearchFacets', filters);
    const cached = this.getFromCache<SearchResult['facets']>(cacheKey);
    
    if (cached) {
      return cached;
    }
    
    // Simplified - only models facet from base products
    const baseConditions = [eq(products.isActive, true)];
    
    if (filters?.search && filters.search.trim()) {
      const searchTerm = filters.search.trim();
      baseConditions.push(or(
        ilike(products.name, `%${searchTerm}%`),
        ilike(products.model, `%${searchTerm}%`),
        ilike(products.description, `%${searchTerm}%`)
      ) as any);
    }
    
    // Only get models facet - variants facets will be added later
    const modelsFacets = await db.select({ 
      value: products.model, 
      count: sql<number>`count(*)` 
    })
    .from(products)
    .where(and(...baseConditions))
    .groupBy(products.model)
    .orderBy(desc(sql`count(*)`));
    
    const facets = {
      models: modelsFacets.map(f => ({ value: f.value, count: Number(f.count) })),
      storage: [], // TODO: Get from variants
      colors: [], // TODO: Get from variants
      conditions: [], // TODO: Get from variants
      priceRanges: [
        { min: 0, max: 300, count: 0 },
        { min: 300, max: 600, count: 0 },
        { min: 600, max: 1000, count: 0 },
        { min: 1000, max: 9999, count: 0 }
      ]
    };
    
    this.setCache(cacheKey, facets, 300000); // Cache for 5 minutes
    return facets;
  }

  async getSearchStats(fromDate: Date, toDate: Date): Promise<{
    totalSearches: number;
    uniqueSearchTerms: number;
    averageResultsPerSearch: number;
    topSearchTerms: Array<{ term: string; count: number; avgResults: number }>;
    searchTrends: Array<{ date: string; searches: number }>;
  }> {
    const cacheKey = this.getCacheKey('getSearchStats', { fromDate, toDate });
    const cached = this.getFromCache<any>(cacheKey);
    
    if (cached) {
      return cached;
    }
    
    const [totalSearches, uniqueTerms, topTerms, trends] = await Promise.all([
      // Total searches
      db.select({ count: sql<number>`count(*)` })
        .from(searchAnalytics)
        .where(and(
          gte(searchAnalytics.createdAt, fromDate),
          lte(searchAnalytics.createdAt, toDate),
          eq(searchAnalytics.searchType, 'search')
        )),
      
      // Unique search terms
      db.select({ count: sql<number>`count(distinct ${searchAnalytics.searchTerm})` })
        .from(searchAnalytics)
        .where(and(
          gte(searchAnalytics.createdAt, fromDate),
          lte(searchAnalytics.createdAt, toDate),
          eq(searchAnalytics.searchType, 'search')
        )),
      
      // Top search terms with average results
      db.select({
        term: searchAnalytics.searchTerm,
        count: sql<number>`count(*)`,
        avgResults: sql<number>`avg(${searchAnalytics.resultsCount})`
      })
      .from(searchAnalytics)
      .where(and(
        gte(searchAnalytics.createdAt, fromDate),
        lte(searchAnalytics.createdAt, toDate),
        eq(searchAnalytics.searchType, 'search')
      ))
      .groupBy(searchAnalytics.searchTerm)
      .orderBy(desc(sql`count(*`))
      .limit(10),
      
      // Search trends by day
      db.select({
        date: sql<string>`date(${searchAnalytics.createdAt})`,
        searches: sql<number>`count(*)`
      })
      .from(searchAnalytics)
      .where(and(
        gte(searchAnalytics.createdAt, fromDate),
        lte(searchAnalytics.createdAt, toDate),
        eq(searchAnalytics.searchType, 'search')
      ))
      .groupBy(sql`date(${searchAnalytics.createdAt})`)
      .orderBy(sql`date(${searchAnalytics.createdAt})`)
    ]);
    
    const avgResults = topTerms.length > 0 
      ? topTerms.reduce((sum, term) => sum + Number(term.avgResults), 0) / topTerms.length 
      : 0;
    
    const result = {
      totalSearches: Number(totalSearches[0].count),
      uniqueSearchTerms: Number(uniqueTerms[0].count),
      averageResultsPerSearch: avgResults,
      topSearchTerms: topTerms.map(t => ({
        term: t.term,
        count: Number(t.count),
        avgResults: Number(t.avgResults)
      })),
      searchTrends: trends.map(t => ({
        date: t.date,
        searches: Number(t.searches)
      }))
    };
    
    this.setCache(cacheKey, result, 3600000); // Cache for 1 hour
    return result;
  }

  // Trade-ins
  async getTradeIn(id: string): Promise<TradeIn | undefined> {
    const [tradeIn] = await db.select().from(tradeIns).where(eq(tradeIns.id, id));
    return tradeIn;
  }

  async getTradeInsByUser(userId: string): Promise<TradeIn[]> {
    return await db.select().from(tradeIns).where(eq(tradeIns.userId, userId)).orderBy(desc(tradeIns.createdAt));
  }

  async getAllTradeIns(): Promise<TradeIn[]> {
    return await db.select().from(tradeIns).orderBy(desc(tradeIns.createdAt));
  }

  async createTradeIn(insertTradeIn: InsertTradeIn): Promise<TradeIn> {
    const [tradeIn] = await db.insert(tradeIns).values(insertTradeIn).returning();
    return tradeIn;
  }

  async updateTradeIn(id: string, updates: Partial<TradeIn>): Promise<TradeIn | undefined> {
    const [tradeIn] = await db.update(tradeIns).set(updates).where(eq(tradeIns.id, id)).returning();
    return tradeIn;
  }

  async getTradeInByEmail(email: string): Promise<TradeIn[]> {
    return db.select().from(tradeIns).where(eq(tradeIns.customerEmail, email));
  }

  // Orders
  async getOrder(id: string): Promise<Order | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.id, id));
    return order;
  }

  async createOrder(insertOrder: InsertOrder): Promise<Order> {
    const [order] = await db.insert(orders).values(insertOrder).returning();
    return order;
  }

  async updateOrder(id: string, updates: Partial<Order>): Promise<Order | undefined> {
    const [order] = await db.update(orders).set(updates).where(eq(orders.id, id)).returning();
    return order;
  }

  async getOrdersByEmail(email: string): Promise<Order[]> {
    return db.select().from(orders).where(eq(orders.customerEmail, email));
  }

  async getOrdersByUser(userId: string): Promise<Order[]> {
    return db.select().from(orders).where(eq(orders.userId, userId));
  }

  // Order Tracking methods
  async getOrderByTrackingNumber(trackingNumber: string): Promise<Order | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.trackingNumber, trackingNumber));
    return order;
  }

  async getOrderStatusHistory(orderId: string): Promise<OrderStatusHistory[]> {
    return db.select().from(orderStatusHistory)
      .where(eq(orderStatusHistory.orderId, orderId))
      .orderBy(desc(orderStatusHistory.timestamp));
  }

  async addOrderStatusHistory(statusHistory: InsertOrderStatusHistory): Promise<OrderStatusHistory> {
    const [history] = await db.insert(orderStatusHistory).values(statusHistory).returning();
    return history;
  }

  async updateOrderStatus(orderId: string, status: string, statusMessage?: string, location?: string, updatedBy?: string, isPublic?: boolean): Promise<boolean> {
    try {
      // Update the order status
      await db.update(orders).set({ status }).where(eq(orders.id, orderId));
      
      // Add to status history
      await this.addOrderStatusHistory({
        orderId,
        status,
        statusMessage,
        location,
        updatedBy,
        isPublic: isPublic ?? true,
      });
      
      return true;
    } catch (error) {
      console.error('Error updating order status:', error);
      return false;
    }
  }

  // Reviews
  async getReviews(productId?: string, filters?: { 
    rating?: number;
    verified?: boolean;
    sortBy?: 'newest' | 'oldest' | 'helpful' | 'rating-high' | 'rating-low';
    page?: number;
    pageSize?: number;
  }): Promise<{ data: Review[]; total: number }> {
    const cacheKey = this.getCacheKey('getReviews', { productId, ...filters });
    const cached = this.getFromCache<{ data: Review[]; total: number }>(cacheKey);
    
    if (cached) {
      console.log(`[PERF] getReviews: CACHE HIT (${cached.data.length} rows, ${cached.total} total)`);
      return cached;
    }
    
    const whereConditions = [];
    
    if (productId) {
      whereConditions.push(eq(reviews.productId, productId));
    }
    
    if (filters?.rating) {
      whereConditions.push(eq(reviews.rating, filters.rating));
    }
    
    if (filters?.verified !== undefined) {
      whereConditions.push(eq(reviews.verified, filters.verified));
    }
    
    // Build orderBy clause
    let orderByClause;
    switch (filters?.sortBy) {
      case 'oldest':
        orderByClause = asc(reviews.createdAt);
        break;
      case 'helpful':
        orderByClause = desc(reviews.helpfulVotes);
        break;
      case 'rating-high':
        orderByClause = desc(reviews.rating);
        break;
      case 'rating-low':
        orderByClause = asc(reviews.rating);
        break;
      case 'newest':
      default:
        orderByClause = desc(reviews.createdAt);
        break;
    }
    
    // Apply pagination
    const page = filters?.page || 1;
    const pageSize = filters?.pageSize || 10;
    const offset = (page - 1) * pageSize;
    
    // Build count query for total
    const countQuery = whereConditions.length > 0
      ? db.select({ count: sql<number>`count(*)` }).from(reviews).where(and(...whereConditions))
      : db.select({ count: sql<number>`count(*)` }).from(reviews);
    
    // Build data query with pagination
    const dataQuery = whereConditions.length > 0 
      ? db.select().from(reviews).where(and(...whereConditions)).orderBy(orderByClause).limit(pageSize).offset(offset)
      : db.select().from(reviews).orderBy(orderByClause).limit(pageSize).offset(offset);
    
    // Execute both queries in parallel with timing
    const startTime = Date.now();
    const [countResult, dataResult] = await Promise.all([
      countQuery,
      dataQuery
    ]);
    const queryTime = Date.now() - startTime;
    
    const result = {
      data: dataResult,
      total: Number(countResult[0].count)
    };
    
    console.log(`[PERF] getReviews: ${queryTime}ms CACHE MISS (${result.data.length} rows, ${result.total} total)`);
    
    // Regression alert for slow queries
    if (queryTime > 500) {
      console.warn(`[ALERT] Slow query detected - getReviews: ${queryTime}ms (threshold: 500ms)`);
    }
    
    this.setCache(cacheKey, result);
    return result;
  }

  async createReview(insertReview: InsertReview): Promise<Review> {
    const [review] = await db.insert(reviews).values(insertReview).returning();
    this.invalidateCache('getReviews'); // Invalidate all review queries
    return review;
  }

  // Review votes
  async voteOnReview(userId: string, reviewId: string, isHelpful: boolean): Promise<void> {
    // First, check if user already voted
    const existingVote = await this.getUserVoteOnReview(userId, reviewId);
    
    if (existingVote) {
      // Update existing vote
      await db.update(reviewVotes)
        .set({ isHelpful })
        .where(and(eq(reviewVotes.userId, userId), eq(reviewVotes.reviewId, reviewId)));
    } else {
      // Create new vote
      await db.insert(reviewVotes).values({
        userId,
        reviewId,
        isHelpful
      });
    }
    
    // Update review helpful vote counts
    const allVotes = await db.select()
      .from(reviewVotes)
      .where(eq(reviewVotes.reviewId, reviewId));
    
    const helpfulCount = allVotes.filter(v => v.isHelpful).length;
    const totalCount = allVotes.length;
    
    await db.update(reviews)
      .set({ 
        helpfulVotes: helpfulCount,
        totalVotes: totalCount
      })
      .where(eq(reviews.id, reviewId));
    
    // Invalidate reviews cache since helpful counts changed
    this.invalidateCache('getReviews');
  }

  async getUserVoteOnReview(userId: string, reviewId: string): Promise<{ isHelpful: boolean } | null> {
    const [vote] = await db.select()
      .from(reviewVotes)
      .where(and(eq(reviewVotes.userId, userId), eq(reviewVotes.reviewId, reviewId)));
    
    return vote ? { isHelpful: vote.isHelpful } : null;
  }

  // Review aggregations
  async getReviewStats(productId: string): Promise<{
    averageRating: number;
    totalReviews: number;
    ratingDistribution: Record<number, number>;
  }> {
    const productReviews = await db.select()
      .from(reviews)
      .where(eq(reviews.productId, productId));
    
    const totalReviews = productReviews.length;
    
    if (totalReviews === 0) {
      return {
        averageRating: 0,
        totalReviews: 0,
        ratingDistribution: {}
      };
    }
    
    const totalRating = productReviews.reduce((sum, review) => sum + review.rating, 0);
    const averageRating = Math.round((totalRating / totalReviews) * 10) / 10;
    
    const ratingDistribution: Record<number, number> = {};
    for (let rating = 1; rating <= 5; rating++) {
      ratingDistribution[rating] = productReviews.filter(r => r.rating === rating).length;
    }
    
    return {
      averageRating,
      totalReviews,
      ratingDistribution
    };
  }

  // Wishlist
  async getWishlistByUser(userId: string): Promise<Wishlist[]> {
    return db.select().from(wishlist).where(eq(wishlist.userId, userId)).orderBy(wishlist.createdAt);
  }

  async addToWishlist(item: InsertWishlist): Promise<Wishlist> {
    const [wishlistItem] = await db.insert(wishlist).values(item).returning();
    return wishlistItem;
  }

  async removeFromWishlist(userId: string, productId: string): Promise<boolean> {
    const result = await db.delete(wishlist)
      .where(and(eq(wishlist.userId, userId), eq(wishlist.productId, productId)));
    return (result.rowCount ?? 0) > 0;
  }

  async isInWishlist(userId: string, productId: string): Promise<boolean> {
    const [item] = await db.select()
      .from(wishlist)
      .where(and(eq(wishlist.userId, userId), eq(wishlist.productId, productId)));
    return !!item;
  }

  // Admin functions
  async getUserById(id: string): Promise<User | undefined> {
    return this.getUser(id);
  }

  async getAllUsers(): Promise<User[]> {
    const allUsers = await db.select().from(users);
    return allUsers;
  }

  async getAllOrders(): Promise<Order[]> {
    const allOrders = await db.select().from(orders);
    return allOrders;
  }

  async deleteProduct(id: string): Promise<boolean> {
    const result = await db.delete(products).where(eq(products.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async getOrderStats(): Promise<{
    totalOrders: number;
    totalRevenue: number;
    pendingOrders: number;
    completedOrders: number;
  }> {
    const allOrders = await db.select().from(orders);
    
    const totalOrders = allOrders.length;
    const totalRevenue = allOrders.reduce((sum, order) => sum + parseFloat(order.total), 0);
    const pendingOrders = allOrders.filter(order => order.status === 'pending').length;
    const completedOrders = allOrders.filter(order => order.status === 'delivered').length;

    return {
      totalOrders,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      pendingOrders,
      completedOrders,
    };
  }

  async getUserStats(): Promise<{
    totalUsers: number;
    newUsersThisMonth: number;
  }> {
    const allUsers = await db.select().from(users);
    
    const totalUsers = allUsers.length;
    const currentMonth = new Date();
    currentMonth.setDate(1);
    currentMonth.setHours(0, 0, 0, 0);
    
    const newUsersThisMonth = allUsers.filter(user => {
      if (!user.createdAt) return false;
      const userDate = new Date(user.createdAt);
      return !isNaN(userDate.getTime()) && userDate >= currentMonth;
    }).length;

    return {
      totalUsers,
      newUsersThisMonth,
    };
  }

  // Analytics methods implementation
  async getRevenueSeries(fromDate: Date, toDate: Date, interval: 'day' | 'week' | 'month'): Promise<Array<{
    date: string;
    revenue: number;
    orders: number;
  }>> {
    const cacheKey = this.getCacheKey('getRevenueSeries', { fromDate, toDate, interval });
    const cached = this.getFromCache<any[]>(cacheKey);
    
    if (cached) {
      console.log(`[PERF] getRevenueSeries: CACHE HIT (${cached.length} rows)`);
      return cached;
    }

    let dateFormat: string;
    let dateTrunc: string;
    
    switch (interval) {
      case 'day':
        dateFormat = 'YYYY-MM-DD';
        dateTrunc = 'day';
        break;
      case 'week':
        dateFormat = 'YYYY-"W"WW'; 
        dateTrunc = 'week';
        break;
      case 'month':
        dateFormat = 'YYYY-MM';
        dateTrunc = 'month';
        break;
    }

    const result = await db
      .select({
        date: sql`to_char(date_trunc(${dateTrunc}, ${orders.createdAt}), ${dateFormat})`.as('date'),
        revenue: sql`COALESCE(SUM(CAST(${orders.total} AS DECIMAL)), 0)`.as('revenue'),
        orders: sql`COUNT(*)`.as('orders'),
      })
      .from(orders)
      .where(
        and(
          gte(orders.createdAt, fromDate),
          lte(orders.createdAt, toDate),
          eq(orders.status, 'delivered')
        )
      )
      .groupBy(sql`to_char(date_trunc(${dateTrunc}, ${orders.createdAt}), ${dateFormat})`)
      .orderBy(sql`to_char(date_trunc(${dateTrunc}, ${orders.createdAt}), ${dateFormat})`);

    const formattedResult = result.map(row => ({
      date: String(row.date),
      revenue: parseFloat(row.revenue as string),
      orders: parseInt(row.orders as string),
    }));

    this.setCache(cacheKey, formattedResult, 300000); // 5-minute cache
    return formattedResult;
  }

  async getOrdersKpi(fromDate: Date, toDate: Date): Promise<{
    totalOrders: number;
    totalRevenue: number;
    averageOrderValue: number;
    completionRate: number;
  }> {
    const cacheKey = this.getCacheKey('getOrdersKpi', { fromDate, toDate });
    const cached = this.getFromCache<any>(cacheKey);
    
    if (cached) {
      console.log(`[PERF] getOrdersKpi: CACHE HIT`);
      return cached;
    }

    const allOrdersResult = await db
      .select({
        totalOrders: sql`COUNT(*)`.as('totalOrders'),
        totalRevenue: sql`COALESCE(SUM(CASE WHEN status = 'delivered' THEN CAST(total AS DECIMAL) ELSE 0 END), 0)`.as('totalRevenue'),
        deliveredOrders: sql`SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END)`.as('deliveredOrders'),
        revenueForAvg: sql`COALESCE(SUM(CASE WHEN status = 'delivered' THEN CAST(total AS DECIMAL) ELSE 0 END), 0)`.as('revenueForAvg'),
        deliveredOrdersForAvg: sql`SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END)`.as('deliveredOrdersForAvg'),
      })
      .from(orders)
      .where(
        and(
          gte(orders.createdAt, fromDate),
          lte(orders.createdAt, toDate)
        )
      );

    const result = allOrdersResult[0];
    const totalOrders = parseInt(result.totalOrders as string);
    const totalRevenue = parseFloat(result.totalRevenue as string);
    const deliveredOrders = parseInt(result.deliveredOrders as string);
    const deliveredOrdersForAvg = parseInt(result.deliveredOrdersForAvg as string);
    
    const averageOrderValue = deliveredOrdersForAvg > 0 
      ? parseFloat(result.revenueForAvg as string) / deliveredOrdersForAvg 
      : 0;
    const completionRate = totalOrders > 0 ? (deliveredOrders / totalOrders) * 100 : 0;

    const kpiResult = {
      totalOrders,
      totalRevenue,
      averageOrderValue: Math.round(averageOrderValue * 100) / 100,
      completionRate: Math.round(completionRate * 100) / 100,
    };

    this.setCache(cacheKey, kpiResult, 300000); // 5-minute cache
    return kpiResult;
  }

  async getTopProducts(fromDate: Date, toDate: Date, by: 'units' | 'revenue', limit: number): Promise<Array<{
    productId: string;
    productName: string;
    productModel: string;
    totalUnits?: number;
    totalRevenue?: number;
  }>> {
    const cacheKey = this.getCacheKey('getTopProducts', { fromDate, toDate, by, limit });
    const cached = this.getFromCache<any[]>(cacheKey);
    
    if (cached) {
      console.log(`[PERF] getTopProducts: CACHE HIT (${cached.length} rows)`);
      return cached;
    }

    // Extract productIds from JSONB items field and aggregate by units or revenue
    const baseQuery = db
      .select({
        productId: sql`(jsonb_array_elements(${orders.items}::jsonb)->>'productId')`.as('productId'),
        quantity: sql`(jsonb_array_elements(${orders.items}::jsonb)->>'quantity')::integer`.as('quantity'),
        price: sql`(jsonb_array_elements(${orders.items}::jsonb)->>'price')::decimal`.as('price'),
        orderId: orders.id,
      })
      .from(orders)
      .where(
        and(
          gte(orders.createdAt, fromDate),
          lte(orders.createdAt, toDate),
          eq(orders.status, 'delivered')
        )
      );

    // Create a CTE (Common Table Expression) to aggregate the data
    const aggregatedQuery = by === 'units'
      ? db
          .select({
            productId: sql`product_id`.as('productId'),
            totalUnits: sql`SUM(quantity)`.as('totalUnits'),
          })
          .from(sql`(
            SELECT 
              (jsonb_array_elements(${orders.items}::jsonb)->>'productId') as product_id,
              (jsonb_array_elements(${orders.items}::jsonb)->>'quantity')::integer as quantity
            FROM ${orders}
            WHERE ${orders.createdAt} >= ${fromDate}
              AND ${orders.createdAt} <= ${toDate}
              AND ${orders.status} = 'delivered'
          ) as order_items`)
          .groupBy(sql`product_id`)
          .orderBy(sql`SUM(quantity) DESC`)
          .limit(limit)
      : db
          .select({
            productId: sql`product_id`.as('productId'),
            totalRevenue: sql`SUM(quantity * price)`.as('totalRevenue'),
          })
          .from(sql`(
            SELECT 
              (jsonb_array_elements(${orders.items}::jsonb)->>'productId') as product_id,
              (jsonb_array_elements(${orders.items}::jsonb)->>'quantity')::integer as quantity,
              (jsonb_array_elements(${orders.items}::jsonb)->>'price')::decimal as price
            FROM ${orders}
            WHERE ${orders.createdAt} >= ${fromDate}
              AND ${orders.createdAt} <= ${toDate}
              AND ${orders.status} = 'delivered'
          ) as order_items`)
          .groupBy(sql`product_id`)
          .orderBy(sql`SUM(quantity * price) DESC`)
          .limit(limit);

    const aggregatedResult = await aggregatedQuery;

    // Join with products table to get product details
    const finalResult = [];
    for (const item of aggregatedResult) {
      const [product] = await db
        .select({
          name: products.name,
          model: products.model,
        })
        .from(products)
        .where(eq(products.id, item.productId as string));
      
      const resultItem: {
        productId: string;
        productName: string;
        productModel: string;
        totalUnits?: number;
        totalRevenue?: number;
      } = {
        productId: item.productId as string,
        productName: product?.name || '',
        productModel: product?.model || '',
      };
      
      if (by === 'units' && 'totalUnits' in item) {
        resultItem.totalUnits = parseInt(item.totalUnits as string);
      } else if (by === 'revenue' && 'totalRevenue' in item) {
        resultItem.totalRevenue = parseFloat(item.totalRevenue as string);
      }
      
      finalResult.push(resultItem);
    }

    this.setCache(cacheKey, finalResult, 300000); // 5-minute cache
    return finalResult;
  }

  async getUserRegistrationsSeries(fromDate: Date, toDate: Date, interval: 'day' | 'week' | 'month'): Promise<Array<{
    date: string;
    registrations: number;
  }>> {
    const cacheKey = this.getCacheKey('getUserRegistrationsSeries', { fromDate, toDate, interval });
    const cached = this.getFromCache<any[]>(cacheKey);
    
    if (cached) {
      console.log(`[PERF] getUserRegistrationsSeries: CACHE HIT (${cached.length} rows)`);
      return cached;
    }

    let dateFormat: string;
    let dateTrunc: string;
    
    switch (interval) {
      case 'day':
        dateFormat = 'YYYY-MM-DD';
        dateTrunc = 'day';
        break;
      case 'week':
        dateFormat = 'YYYY-"W"WW';
        dateTrunc = 'week';
        break;
      case 'month':
        dateFormat = 'YYYY-MM';
        dateTrunc = 'month';
        break;
    }

    const result = await db
      .select({
        date: sql`to_char(date_trunc(${dateTrunc}, ${users.createdAt}), ${dateFormat})`.as('date'),
        registrations: sql`COUNT(*)`.as('registrations'),
      })
      .from(users)
      .where(
        and(
          gte(users.createdAt, fromDate),
          lte(users.createdAt, toDate)
        )
      )
      .groupBy(sql`to_char(date_trunc(${dateTrunc}, ${users.createdAt}), ${dateFormat})`)
      .orderBy(sql`to_char(date_trunc(${dateTrunc}, ${users.createdAt}), ${dateFormat})`);

    const formattedResult = result.map(row => ({
      date: String(row.date),
      registrations: parseInt(row.registrations as string),
    }));

    this.setCache(cacheKey, formattedResult, 300000); // 5-minute cache
    return formattedResult;
  }

  async getLowInventory(threshold: number): Promise<Array<{
    productId: string;
    productName: string;
    productModel: string;
    currentStock: number;
  }>> {
    const cacheKey = this.getCacheKey('getLowInventory', { threshold });
    const cached = this.getFromCache<any[]>(cacheKey);
    
    if (cached) {
      console.log(`[PERF] getLowInventory: CACHE HIT (${cached.length} rows)`);
      return cached;
    }

    // NOTE: Stock is now in product_variants, this needs to be rewritten with JOIN
    // Temporarily returning empty array
    const formattedResult: Array<{
      productId: string;
      productName: string;
      productModel: string;
      currentStock: number;
    }> = [];

    this.setCache(cacheKey, formattedResult, 60000); // 1-minute cache (more dynamic)
    return formattedResult;
  }

  async getTradeInSeries(fromDate: Date, toDate: Date, interval: 'day' | 'week' | 'month'): Promise<Array<{
    date: string;
    volume: number;
    value: number;
  }>> {
    const cacheKey = this.getCacheKey('getTradeInSeries', { fromDate, toDate, interval });
    const cached = this.getFromCache<any[]>(cacheKey);
    
    if (cached) {
      console.log(`[PERF] getTradeInSeries: CACHE HIT (${cached.length} rows)`);
      return cached;
    }

    let dateFormat: string;
    let dateTrunc: string;
    
    switch (interval) {
      case 'day':
        dateFormat = 'YYYY-MM-DD';
        dateTrunc = 'day';
        break;
      case 'week':
        dateFormat = 'YYYY-"W"WW';
        dateTrunc = 'week';
        break;
      case 'month':
        dateFormat = 'YYYY-MM';
        dateTrunc = 'month';
        break;
    }

    const result = await db
      .select({
        date: sql`to_char(date_trunc(${dateTrunc}, ${tradeIns.createdAt}), ${dateFormat})`.as('date'),
        volume: sql`COUNT(*)`.as('volume'),
        value: sql`COALESCE(SUM(CAST(${tradeIns.estimatedValue} AS DECIMAL)), 0)`.as('value'),
      })
      .from(tradeIns)
      .where(
        and(
          gte(tradeIns.createdAt, fromDate),
          lte(tradeIns.createdAt, toDate)
        )
      )
      .groupBy(sql`to_char(date_trunc(${dateTrunc}, ${tradeIns.createdAt}), ${dateFormat})`)
      .orderBy(sql`to_char(date_trunc(${dateTrunc}, ${tradeIns.createdAt}), ${dateFormat})`);

    const formattedResult = result.map(row => ({
      date: String(row.date),
      volume: parseInt(row.volume as string),
      value: parseFloat(row.value as string),
    }));

    this.setCache(cacheKey, formattedResult, 300000); // 5-minute cache
    return formattedResult;
  }

  async getReviewsSummary(fromDate: Date, toDate: Date): Promise<{
    totalReviews: number;
    averageRating: number;
    ratingDistribution: Record<number, number>;
    verifiedReviews: number;
  }> {
    const cacheKey = this.getCacheKey('getReviewsSummary', { fromDate, toDate });
    const cached = this.getFromCache<any>(cacheKey);
    
    if (cached) {
      console.log(`[PERF] getReviewsSummary: CACHE HIT`);
      return cached;
    }

    const summaryResult = await db
      .select({
        totalReviews: sql`COUNT(*)`.as('totalReviews'),
        averageRating: sql`COALESCE(AVG(${reviews.rating}), 0)`.as('averageRating'),
        verifiedReviews: sql`SUM(CASE WHEN ${reviews.verified} = true THEN 1 ELSE 0 END)`.as('verifiedReviews'),
      })
      .from(reviews)
      .where(
        and(
          gte(reviews.createdAt, fromDate),
          lte(reviews.createdAt, toDate)
        )
      );

    const distributionResult = await db
      .select({
        rating: reviews.rating,
        count: sql`COUNT(*)`.as('count'),
      })
      .from(reviews)
      .where(
        and(
          gte(reviews.createdAt, fromDate),
          lte(reviews.createdAt, toDate)
        )
      )
      .groupBy(reviews.rating)
      .orderBy(reviews.rating);

    const summary = summaryResult[0];
    const ratingDistribution: Record<number, number> = {};
    
    // Initialize all ratings to 0
    for (let i = 1; i <= 5; i++) {
      ratingDistribution[i] = 0;
    }
    
    // Fill in actual counts
    distributionResult.forEach(row => {
      ratingDistribution[row.rating] = parseInt(row.count as string);
    });

    const result = {
      totalReviews: parseInt(summary.totalReviews as string),
      averageRating: parseFloat(summary.averageRating as string),
      ratingDistribution,
      verifiedReviews: parseInt(summary.verifiedReviews as string),
    };

    this.setCache(cacheKey, result, 300000); // 5-minute cache
    return result;
  }

  // Stock Management methods - stub implementations for base DatabaseStorage
  async updateStock(productId: string, quantityChange: number, movementType: string, reference?: string, reason?: string): Promise<Product | undefined> {
    throw new Error('Stock management not implemented in base DatabaseStorage. Use DatabaseStorageWithStock instead.');
  }

  async validateStock(productId: string, requiredQuantity: number): Promise<boolean> {
    throw new Error('Stock management not implemented in base DatabaseStorage. Use DatabaseStorageWithStock instead.');
  }

  async getStockMovements(productId?: string, filters?: {
    movementType?: string;
    dateFrom?: Date;
    dateTo?: Date;
    page?: number;
    pageSize?: number;
  }): Promise<{ data: StockMovement[]; total: number }> {
    throw new Error('Stock management not implemented in base DatabaseStorage. Use DatabaseStorageWithStock instead.');
  }

  async createStockMovement(movement: InsertStockMovement): Promise<StockMovement> {
    throw new Error('Stock management not implemented in base DatabaseStorage. Use DatabaseStorageWithStock instead.');
  }

  async updateStockStatus(productId: string): Promise<void> {
    throw new Error('Stock management not implemented in base DatabaseStorage. Use DatabaseStorageWithStock instead.');
  }

  async bulkUpdateStock(updates: Array<{ productId: string; newQuantity: number; reason?: string }>): Promise<void> {
    throw new Error('Stock management not implemented in base DatabaseStorage. Use DatabaseStorageWithStock instead.');
  }

  async getStockSummary(): Promise<{
    totalProducts: number;
    inStock: number;
    lowStock: number;
    outOfStock: number;
  }> {
    throw new Error('Stock management not implemented in base DatabaseStorage. Use DatabaseStorageWithStock instead.');
  }
}

export class MemStorage {
  private products: Map<string, Product> = new Map();
  private tradeIns: Map<string, TradeIn> = new Map();
  private orders: Map<string, Order> = new Map();
  private reviews: Map<string, Review> = new Map();
  private reviewVotes: Map<string, ReviewVote> = new Map();
  private wishlist: Map<string, Wishlist> = new Map();
  private stockMovements: Map<string, StockMovement> = new Map();
  private orderStatusHistory: Map<string, OrderStatusHistory> = new Map();
  sessionStore: session.Store;

  constructor() {
    // Use in-memory session store for MemStorage
    const MemoryStore = createMemoryStore(session);
    this.sessionStore = new MemoryStore({
      checkPeriod: 86400000, // 24 hours
    });
    this.seedData();
  }

  private seedData() {
    // Comprehensive iPhone catalog with all models, storage options, colors, and conditions
    const semiRandomBatteryHealth = () => Math.floor(Math.random() * 20) + 80; // 80-99%
    const semiRandomStock = () => Math.floor(Math.random() * 15) + 1; // 1-15 units
    const getRandomCondition = () => {
      const conditions = ['A', 'B', 'C'];
      const weights = [0.6, 0.3, 0.1]; // 60% A, 30% B, 10% C
      const random = Math.random();
      if (random < 0.6) return 'A';
      if (random < 0.9) return 'B';
      return 'C';
    };

    const priceMultiplier = (condition: string) => {
      switch (condition) {
        case 'A': return 1.0;
        case 'B': return 0.85;
        case 'C': return 0.70;
        default: return 0.70;
      }
    };

    // Function to get high-quality, device-specific images
    // Función mejorada para obtener imágenes específicas por modelo y color
    // Usando múltiples fuentes confiables: Unsplash, Pexels y placeholders optimizados
    const getDeviceSpecificImages = (modelName: string, color: string): string[] => {
      // Mapeo de colores a parámetros de imagen
      const colorMap: Record<string, { hue: number; sat: number; brightness: number }> = {
        // iPhone 15 Pro colores (Titanium)
        "Natural Titanium": { hue: 0, sat: 0.1, brightness: 1.1 },
        "Blue Titanium": { hue: 200, sat: 0.5, brightness: 1.0 },
        "White Titanium": { hue: 0, sat: 0, brightness: 1.2 },
        "Black Titanium": { hue: 0, sat: 0, brightness: 0.3 },
        // iPhone 15 colores estándar
        "Blue": { hue: 210, sat: 0.8, brightness: 1.0 },
        "Pink": { hue: 330, sat: 0.7, brightness: 1.1 },
        "Yellow": { hue: 50, sat: 0.9, brightness: 1.1 },
        "Green": { hue: 150, sat: 0.7, brightness: 1.0 },
        "Black": { hue: 0, sat: 0, brightness: 0.2 },
        // iPhone 14 Pro colores
        "Deep Purple": { hue: 280, sat: 0.8, brightness: 0.9 },
        "Space Black": { hue: 0, sat: 0, brightness: 0.3 },
        "Silver": { hue: 0, sat: 0, brightness: 1.15 },
        "Gold": { hue: 40, sat: 0.5, brightness: 1.1 },
        // iPhone 14 colores estándar
        "Midnight": { hue: 220, sat: 0.3, brightness: 0.4 },
        "Purple": { hue: 280, sat: 0.7, brightness: 1.0 },
        "Starlight": { hue: 30, sat: 0.1, brightness: 1.2 },
        "Red": { hue: 0, sat: 1.0, brightness: 0.9 },
        // iPhone 13 colores
        "Sierra Blue": { hue: 200, sat: 0.6, brightness: 1.0 },
        "Graphite": { hue: 0, sat: 0, brightness: 0.4 },
        "Alpine Green": { hue: 160, sat: 0.6, brightness: 1.0 },
        // iPhone 12 colores
        "Pacific Blue": { hue: 195, sat: 0.7, brightness: 0.9 },
        // iPhone 11 colores
        "Space Gray": { hue: 0, sat: 0, brightness: 0.5 },
        "Midnight Green": { hue: 170, sat: 0.5, brightness: 0.7 },
      };

      // Estructura: modelo -> imágenes base genéricas de alta calidad
      // Usamos imágenes de Unsplash y Pexels que son CDN rápidas y confiables
      const baseImagesByModel: Record<string, string[]> = {
        "iPhone 15 Pro Max": [
          "https://images.unsplash.com/photo-1695048064444-b37d08773a4c?w=800&h=800&fit=crop&auto=format",
          "https://images.unsplash.com/photo-1696446700387-60b32be3c706?w=800&h=800&fit=crop&auto=format",
          "https://images.unsplash.com/photo-1695653422715-991ec3a0db7a?w=800&h=800&fit=crop&auto=format"
        ],
        "iPhone 15 Pro": [
          "https://images.unsplash.com/photo-1695048064444-b37d08773a4c?w=800&h=800&fit=crop&auto=format",
          "https://images.unsplash.com/photo-1696446702250-73b8bb2f7a63?w=800&h=800&fit=crop&auto=format"
        ],
        "iPhone 15 Plus": [
          "https://images.unsplash.com/photo-1695653422844-4bc40bf54440?w=800&h=800&fit=crop&auto=format",
          "https://images.unsplash.com/photo-1696446702323-9e0a50b02ca7?w=800&h=800&fit=crop&auto=format"
        ],
        "iPhone 15": [
          "https://images.unsplash.com/photo-1695653422844-4bc40bf54440?w=800&h=800&fit=crop&auto=format",
          "https://images.unsplash.com/photo-1696446702100-5bf68f35ce8f?w=800&h=800&fit=crop&auto=format"
        ],
        "iPhone 14 Pro Max": [
          "https://images.unsplash.com/photo-1678652197070-8d5955e46b8b?w=800&h=800&fit=crop&auto=format",
          "https://images.unsplash.com/photo-1663499482523-1c0bacf0ee49?w=800&h=800&fit=crop&auto=format"
        ],
        "iPhone 14 Pro": [
          "https://images.unsplash.com/photo-1678652197109-339d20d0087b?w=800&h=800&fit=crop&auto=format",
          "https://images.unsplash.com/photo-1678911822625-82d9b0869d4b?w=800&h=800&fit=crop&auto=format"
        ],
        "iPhone 14 Plus": [
          "https://images.unsplash.com/photo-1663671409854-98f46ff28d94?w=800&h=800&fit=crop&auto=format",
          "https://images.unsplash.com/photo-1663671410405-7b5c1b9c4633?w=800&h=800&fit=crop&auto=format"
        ],
        "iPhone 14": [
          "https://images.unsplash.com/photo-1663671409854-98f46ff28d94?w=800&h=800&fit=crop&auto=format",
          "https://images.unsplash.com/photo-1663499482523-1c0bacf0ee49?w=800&h=800&fit=crop&auto=format"
        ],
        "iPhone 13 Pro Max": [
          "https://images.unsplash.com/photo-1632661674859-2a654e6b0a5e?w=800&h=800&fit=crop&auto=format",
          "https://images.unsplash.com/photo-1632633728024-e1fd4bef561a?w=800&h=800&fit=crop&auto=format"
        ],
        "iPhone 13 Pro": [
          "https://images.unsplash.com/photo-1632661674859-2a654e6b0a5e?w=800&h=800&fit=crop&auto=format",
          "https://images.unsplash.com/photo-1632595979316-7985a8e93b16?w=800&h=800&fit=crop&auto=format"
        ],
        "iPhone 13": [
          "https://images.unsplash.com/photo-1632661674046-e14e876df65a?w=800&h=800&fit=crop&auto=format",
          "https://images.unsplash.com/photo-1632595979944-4a1c96551fbe?w=800&h=800&fit=crop&auto=format"
        ],
        "iPhone 13 mini": [
          "https://images.unsplash.com/photo-1632661674046-e14e876df65a?w=800&h=800&fit=crop&auto=format",
          "https://images.unsplash.com/photo-1632633728024-e1fd4bef561a?w=800&h=800&fit=crop&auto=format"
        ],
        "iPhone 12 Pro Max": [
          "https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=800&h=800&fit=crop&auto=format",
          "https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=800&h=800&fit=crop&auto=format&flip=h"
        ],
        "iPhone 12 Pro": [
          "https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=800&h=800&fit=crop&auto=format",
          "https://images.unsplash.com/photo-1603891128711-11b4b03e6c90?w=800&h=800&fit=crop&auto=format"
        ],
        "iPhone 12": [
          "https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=800&h=800&fit=crop&auto=format",
          "https://images.unsplash.com/photo-1603891128711-11b4b03e6c90?w=800&h=800&fit=crop&auto=format"
        ],
        "iPhone 12 mini": [
          "https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=800&h=800&fit=crop&auto=format",
          "https://images.unsplash.com/photo-1603891128711-11b4b03e6c90?w=800&h=800&fit=crop&auto=format"
        ],
        "iPhone 11": [
          "https://images.unsplash.com/photo-1574755393849-623942496936?w=800&h=800&fit=crop&auto=format",
          "https://images.unsplash.com/photo-1574755393849-623942496936?w=800&h=800&fit=crop&auto=format&flip=h"
        ],
        "iPhone 11 Pro": [
          "https://images.unsplash.com/photo-1574755393849-623942496936?w=800&h=800&fit=crop&auto=format",
          "https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=800&h=800&fit=crop&auto=format"
        ],
        "iPhone 11 Pro Max": [
          "https://images.unsplash.com/photo-1574755393849-623942496936?w=800&h=800&fit=crop&auto=format",
          "https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=800&h=800&fit=crop&auto=format"
        ],
        "iPhone SE (3rd gen)": [
          "https://images.unsplash.com/photo-1556656793-08538906a9f8?w=800&h=800&fit=crop&auto=format",
          "https://images.unsplash.com/photo-1556656793-08538906a9f8?w=800&h=800&fit=crop&auto=format&flip=h"
        ],
        "iPhone SE (2nd gen)": [
          "https://images.unsplash.com/photo-1556656793-08538906a9f8?w=800&h=800&fit=crop&auto=format",
          "https://images.unsplash.com/photo-1556656793-08538906a9f8?w=800&h=800&fit=crop&auto=format&flip=h"
        ]
      };

      // Obtener imágenes base del modelo
      const baseImages = baseImagesByModel[modelName] || [
        "https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=800&h=800&fit=crop&auto=format",
        "https://images.unsplash.com/photo-1603891128711-11b4b03e6c90?w=800&h=800&fit=crop&auto=format"
      ];

      // Si tenemos parámetros de color, aplicarlos a las imágenes
      const colorParams = colorMap[color];
      if (colorParams) {
        return baseImages.map(img => 
          `${img}&hue=${colorParams.hue}&sat=${colorParams.sat}&brightness=${colorParams.brightness}`
        );
      }

      // Si no hay color específico, devolver las imágenes base
      return baseImages;
    };

    let productIdCounter = 1;

    const sampleProducts: Product[] = [];

    // iPhone 15 Series (2023) - Con múltiples imágenes de alta calidad
    const iphone15Models = [
      {
        name: "iPhone 15",
        model: "iphone-15",
        basePrice: 629,
        originalPrice: 799,
        images: [
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-1.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-2.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-3.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-4.jpg"
        ],
        specs: { display: "6.1 pulgadas Super Retina XDR", chip: "A16 Bionic", camera: "Cámara dual de 48MP" },
        category: "cameras"
      },
      {
        name: "iPhone 15 Plus",
        model: "iphone-15-plus",
        basePrice: 729,
        originalPrice: 899,
        images: [
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-plus-1.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-plus-2.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-plus-3.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-plus-4.jpg"
        ],
        specs: { display: "6.7 pulgadas Super Retina XDR", chip: "A16 Bionic", camera: "Cámara dual de 48MP" },
        category: "cameras"
      },
      {
        name: "iPhone 15 Pro",
        model: "iphone-15-pro",
        basePrice: 899,
        originalPrice: 999,
        images: [
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-pro-1.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-pro-2.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-pro-3.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-pro-4.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-pro-5.jpg"
        ],
        specs: { display: "6.1 pulgadas Super Retina XDR", chip: "A17 Pro", camera: "Sistema Pro triple de 48MP" },
        category: "cameras"
      },
      {
        name: "iPhone 15 Pro Max",
        model: "iphone-15-pro-max",
        basePrice: 1049,
        originalPrice: 1199,
        images: [
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-pro-max-1.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-pro-max-2.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-pro-max-3.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-pro-max-4.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-pro-max-5.jpg"
        ],
        specs: { display: "6.7 pulgadas Super Retina XDR", chip: "A17 Pro", camera: "Sistema Pro triple de 48MP" },
        category: "storage"
      }
    ];

    const iphone15Colors = ["Natural Titanium", "Blue Titanium", "White Titanium", "Black Titanium", "Pink", "Yellow", "Green", "Blue", "Black"];
    const storageOptions = ["128GB", "256GB", "512GB", "1TB"];

    iphone15Models.forEach(model => {
      storageOptions.forEach(storage => {
        if (storage === "1TB" && !model.name.includes("Pro")) return; // Only Pro models have 1TB
        
        iphone15Colors.slice(0, model.name.includes("Pro") ? 4 : 5).forEach(color => {
          const condition = getRandomCondition();
          const storageMultiplier = storage === "128GB" ? 1 : storage === "256GB" ? 1.15 : storage === "512GB" ? 1.35 : 1.6;
          const finalPrice = Math.round(model.basePrice * storageMultiplier * priceMultiplier(condition));
          const originalPriceValue = Math.round(model.originalPrice * storageMultiplier);
          
          sampleProducts.push({
            id: String(productIdCounter++),
            name: model.name,
            model: model.model,
            storage,
            color,
            condition,
            price: `${finalPrice}.00`,
            priceEur: `${finalPrice}.00`,
            priceMxn: null,
            originalPrice: `${originalPriceValue}.00`,
            originalPriceEur: `${originalPriceValue}.00`,
            originalPriceMxn: null,
            batteryHealth: semiRandomBatteryHealth(),
            images: getDeviceSpecificImages(model.name, color),
            description: `${model.name} reacondicionado ${storage} en ${color} - Condición ${condition}`,
            specs: model.specs,
            stockQuantity: semiRandomStock(),
            lowStockThreshold: 2,
            category: model.category,
            vendorId: null,
            vendorSku: null,
            isPlatformOwned: true,
            commissionRate: "15.00",
            isActive: true,
            availableInRegions: ["EUR", "MXN"],
            createdAt: new Date(),
            isFeatured: false,
            financingEnabled: true,
            financingMonths: 6,
            financingInterestRate: "9.00",
            minFinancingAmount: "250.00",
          });
        });
      });
    });

    // iPhone 14 Series (2022) - Con múltiples imágenes de alta calidad
    const iphone14Models = [
      {
        name: "iPhone 14",
        model: "iphone-14",
        basePrice: 559,
        originalPrice: 699,
        images: [
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-1.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-2.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-3.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-4.jpg"
        ],
        specs: { display: "6.1 pulgadas Super Retina XDR", chip: "A15 Bionic", camera: "Cámara dual de 12MP" },
        category: "budget"
      },
      {
        name: "iPhone 14 Plus",
        model: "iphone-14-plus",
        basePrice: 659,
        originalPrice: 799,
        images: [
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-plus-1.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-plus-2.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-plus-3.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-plus-4.jpg"
        ],
        specs: { display: "6.7 pulgadas Super Retina XDR", chip: "A15 Bionic", camera: "Cámara dual de 12MP" },
        category: "budget"
      },
      {
        name: "iPhone 14 Pro",
        model: "iphone-14-pro",  
        basePrice: 749,
        originalPrice: 999,
        images: [
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-pro-1.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-pro-2.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-pro-3.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-pro-4.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-pro-5.jpg"
        ],
        specs: { display: "6.1 pulgadas Super Retina XDR", chip: "A16 Bionic", camera: "Sistema Pro triple de 48MP" },
        category: "cameras"
      },
      {
        name: "iPhone 14 Pro Max",
        model: "iphone-14-pro-max",
        basePrice: 899,
        originalPrice: 1099,
        images: [
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-pro-max-1.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-pro-max-2.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-pro-max-3.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-pro-max-4.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-pro-max-5.jpg"
        ],
        specs: { display: "6.7 pulgadas Super Retina XDR", chip: "A16 Bionic", camera: "Sistema Pro triple de 48MP" },
        category: "cameras"
      }
    ];

    const iphone14Colors = ["Deep Purple", "Space Black", "Silver", "Gold", "Blue", "Purple", "Yellow", "Red", "Starlight"];

    iphone14Models.forEach(model => {
      storageOptions.forEach(storage => {
        if (storage === "1TB" && !model.name.includes("Pro")) return; 
        
        iphone14Colors.slice(0, model.name.includes("Pro") ? 4 : 5).forEach(color => {
          const condition = getRandomCondition();
          const storageMultiplier = storage === "128GB" ? 1 : storage === "256GB" ? 1.15 : storage === "512GB" ? 1.35 : 1.6;
          const finalPrice = Math.round(model.basePrice * storageMultiplier * priceMultiplier(condition));
          const originalPriceValue = Math.round(model.originalPrice * storageMultiplier);
          
          sampleProducts.push({
            id: String(productIdCounter++),
            name: model.name,
            model: model.model,
            storage,
            color,
            condition,
            price: `${finalPrice}.00`,
            priceEur: `${finalPrice}.00`,
            priceMxn: null,
            originalPrice: `${originalPriceValue}.00`,
            originalPriceEur: `${originalPriceValue}.00`,
            originalPriceMxn: null,
            batteryHealth: semiRandomBatteryHealth(),
            images: getDeviceSpecificImages(model.name, color),
            description: `${model.name} reacondicionado ${storage} en ${color} - Condición ${condition}`,
            specs: model.specs,
            stockQuantity: semiRandomStock(),
            lowStockThreshold: 2,
            category: model.category,
            vendorId: null,
            vendorSku: null,
            isPlatformOwned: true,
            commissionRate: "15.00",
            isActive: true,
            availableInRegions: ["EUR", "MXN"],
            createdAt: new Date(),
            isFeatured: false,
            financingEnabled: true,
            financingMonths: 6,
            financingInterestRate: "9.00",
            minFinancingAmount: "250.00",
          });
        });
      });
    });

    // iPhone 13 Series (2021)
    const iphone13Models = [
      {
        name: "iPhone 13 mini",
        model: "iphone-13-mini",
        basePrice: 399,
        originalPrice: 529,
        images: [
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-13-mini-1.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-13-mini-2.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-13-mini-3.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-13-mini-4.jpg"
        ],
        specs: { display: "5.4 pulgadas Super Retina XDR", chip: "A15 Bionic", camera: "Cámara dual de 12MP" },
        category: "budget"
      },
      {
        name: "iPhone 13",
        model: "iphone-13",
        basePrice: 459,
        originalPrice: 599,
        images: [
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-13-1.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-13-2.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-13-3.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-13-4.jpg"
        ],
        specs: { display: "6.1 pulgadas Super Retina XDR", chip: "A15 Bionic", camera: "Cámara dual de 12MP" },
        category: "budget"
      },
      {
        name: "iPhone 13 Pro",
        model: "iphone-13-pro",
        basePrice: 599,
        originalPrice: 799,
        images: [
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-13-pro-1.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-13-pro-2.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-13-pro-3.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-13-pro-4.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-13-pro-5.jpg"
        ],
        specs: { display: "6.1 pulgadas Super Retina XDR", chip: "A15 Bionic", camera: "Sistema Pro triple de 12MP" },
        category: "parents"
      },
      {
        name: "iPhone 13 Pro Max",
        model: "iphone-13-pro-max",
        basePrice: 699,
        originalPrice: 899,
        images: [
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-13-pro-max-1.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-13-pro-max-2.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-13-pro-max-3.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-13-pro-max-4.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-13-pro-max-5.jpg"
        ],
        specs: { display: "6.7 pulgadas Super Retina XDR", chip: "A15 Bionic", camera: "Sistema Pro triple de 12MP" },
        category: "parents"
      }
    ];

    const iphone13Colors = ["Sierra Blue", "Graphite", "Gold", "Silver", "Pink", "Blue", "Midnight", "Starlight", "Red"];

    iphone13Models.forEach(model => {
      storageOptions.forEach(storage => {
        if (storage === "1TB" && !model.name.includes("Pro")) return;
        
        iphone13Colors.slice(0, model.name.includes("Pro") ? 4 : 5).forEach(color => {
          const condition = getRandomCondition();
          const storageMultiplier = storage === "128GB" ? 1 : storage === "256GB" ? 1.15 : storage === "512GB" ? 1.35 : 1.6;
          const finalPrice = Math.round(model.basePrice * storageMultiplier * priceMultiplier(condition));
          const originalPriceValue = Math.round(model.originalPrice * storageMultiplier);
          
          sampleProducts.push({
            id: String(productIdCounter++),
            name: model.name,
            model: model.model,
            storage,
            color,
            condition,
            price: `${finalPrice}.00`,
            priceEur: `${finalPrice}.00`,
            priceMxn: null,
            originalPrice: `${originalPriceValue}.00`,
            originalPriceEur: `${originalPriceValue}.00`,
            originalPriceMxn: null,
            batteryHealth: semiRandomBatteryHealth(),
            images: getDeviceSpecificImages(model.name, color),
            description: `${model.name} reacondicionado ${storage} en ${color} - Condición ${condition}`,
            specs: model.specs,
            stockQuantity: semiRandomStock(),
            lowStockThreshold: 2,
            category: model.category,
            vendorId: null,
            vendorSku: null,
            isPlatformOwned: true,
            commissionRate: "15.00",
            isActive: true,
            availableInRegions: ["EUR", "MXN"],
            createdAt: new Date(),
            isFeatured: false,
            financingEnabled: true,
            financingMonths: 6,
            financingInterestRate: "9.00",
            minFinancingAmount: "250.00",
          });
        });
      });
    });

    // iPhone 12 Series (2020) - Con múltiples imágenes de alta calidad
    const iphone12Models = [
      {
        name: "iPhone 12 mini",
        model: "iphone-12-mini",
        basePrice: 329,
        originalPrice: 429,
        images: [
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-mini-1.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-mini-2.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-mini-3.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-mini-4.jpg"
        ],
        specs: { display: "5.4 pulgadas Super Retina XDR", chip: "A14 Bionic", camera: "Cámara dual de 12MP" },
        category: "budget"
      },
      {
        name: "iPhone 12",
        model: "iphone-12",
        basePrice: 379,
        originalPrice: 499,
        images: [
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-1.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-2.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-3.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-4.jpg"
        ],
        specs: { display: "6.1 pulgadas Super Retina XDR", chip: "A14 Bionic", camera: "Cámara dual de 12MP" },
        category: "parents"
      },
      {
        name: "iPhone 12 Pro",
        model: "iphone-12-pro",
        basePrice: 499,
        originalPrice: 649,
        images: [
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-pro-1.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-pro-2.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-pro-3.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-pro-4.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-pro-5.jpg"
        ],
        specs: { display: "6.1 pulgadas Super Retina XDR", chip: "A14 Bionic", camera: "Sistema Pro triple de 12MP" },
        category: "parents"
      },
      {
        name: "iPhone 12 Pro Max",
        model: "iphone-12-pro-max",
        basePrice: 599,
        originalPrice: 749,
        images: [
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-pro-max-1.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-pro-max-2.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-pro-max-3.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-pro-max-4.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-pro-max-5.jpg"
        ],
        specs: { display: "6.7 pulgadas Super Retina XDR", chip: "A14 Bionic", camera: "Sistema Pro triple de 12MP" },
        category: "parents"
      }
    ];

    const iphone12Colors = ["Pacific Blue", "Graphite", "Gold", "Silver", "Purple", "Blue", "Green", "Black", "White", "Red"];

    iphone12Models.forEach(model => {
      ["64GB", "128GB", "256GB", "512GB"].forEach(storage => {
        if (storage === "512GB" && !model.name.includes("Pro")) return;
        if (storage === "64GB" && model.name.includes("Pro")) return;
        
        iphone12Colors.slice(0, model.name.includes("Pro") ? 4 : 6).forEach(color => {
          const condition = getRandomCondition();
          const storageMultiplier = storage === "64GB" ? 0.9 : storage === "128GB" ? 1 : storage === "256GB" ? 1.15 : 1.35;
          const finalPrice = Math.round(model.basePrice * storageMultiplier * priceMultiplier(condition));
          const originalPriceValue = Math.round(model.originalPrice * storageMultiplier);
          
          sampleProducts.push({
            id: String(productIdCounter++),
            name: model.name,
            model: model.model,
            storage,
            color,
            condition,
            price: `${finalPrice}.00`,
            priceEur: `${finalPrice}.00`,
            priceMxn: null,
            originalPrice: `${originalPriceValue}.00`,
            originalPriceEur: `${originalPriceValue}.00`,
            originalPriceMxn: null,
            batteryHealth: semiRandomBatteryHealth(),
            images: getDeviceSpecificImages(model.name, color),
            description: `${model.name} reacondicionado ${storage} en ${color} - Condición ${condition}`,
            specs: model.specs,
            stockQuantity: semiRandomStock(),
            lowStockThreshold: 2,
            category: model.category,
            vendorId: null,
            vendorSku: null,
            isPlatformOwned: true,
            commissionRate: "15.00",
            isActive: true,
            availableInRegions: ["EUR", "MXN"],
            createdAt: new Date(),
            isFeatured: false,
            financingEnabled: true,
            financingMonths: 6,
            financingInterestRate: "9.00",
            minFinancingAmount: "250.00",
          });
        });
      });
    });

    // iPhone 11 Series (2019) - Con múltiples imágenes de alta calidad
    const iphone11Models = [
      {
        name: "iPhone 11",
        model: "iphone-11",
        basePrice: 299,
        originalPrice: 399,
        images: [
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-11-1.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-11-2.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-11-3.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-11-4.jpg"
        ],
        specs: { display: "6.1 pulgadas Liquid Retina", chip: "A13 Bionic", camera: "Cámara dual de 12MP" },
        category: "budget"
      },
      {
        name: "iPhone 11 Pro",
        model: "iphone-11-pro",
        basePrice: 399,
        originalPrice: 549,
        images: [
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-11-pro-1.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-11-pro-2.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-11-pro-3.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-11-pro-4.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-11-pro-5.jpg"
        ],
        specs: { display: "5.8 pulgadas Super Retina XDR", chip: "A13 Bionic", camera: "Sistema Pro triple de 12MP" },
        category: "budget"
      },
      {
        name: "iPhone 11 Pro Max",
        model: "iphone-11-pro-max",
        basePrice: 459,
        originalPrice: 629,
        images: [
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-11-pro-max-1.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-11-pro-max-2.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-11-pro-max-3.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-11-pro-max-4.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-11-pro-max-5.jpg"
        ],
        specs: { display: "6.5 pulgadas Super Retina XDR", chip: "A13 Bionic", camera: "Sistema Pro triple de 12MP" },
        category: "budget"
      }
    ];

    const iphone11Colors = ["Midnight Green", "Space Gray", "Silver", "Gold", "Purple", "Yellow", "Green", "Black", "White", "Red"];

    iphone11Models.forEach(model => {
      ["64GB", "128GB", "256GB", "512GB"].forEach(storage => {
        if (storage === "512GB" && !model.name.includes("Pro")) return;
        if (storage === "64GB" && model.name.includes("Pro")) return;
        
        iphone11Colors.slice(0, model.name.includes("Pro") ? 4 : 6).forEach(color => {
          const condition = getRandomCondition();
          const storageMultiplier = storage === "64GB" ? 0.9 : storage === "128GB" ? 1 : storage === "256GB" ? 1.15 : 1.35;
          const finalPrice = Math.round(model.basePrice * storageMultiplier * priceMultiplier(condition));
          const originalPriceValue = Math.round(model.originalPrice * storageMultiplier);
          
          sampleProducts.push({
            id: String(productIdCounter++),
            name: model.name,
            model: model.model,
            storage,
            color,
            condition,
            price: `${finalPrice}.00`,
            priceEur: `${finalPrice}.00`,
            priceMxn: null,
            originalPrice: `${originalPriceValue}.00`,
            originalPriceEur: `${originalPriceValue}.00`,
            originalPriceMxn: null,
            batteryHealth: semiRandomBatteryHealth(),
            images: getDeviceSpecificImages(model.name, color),
            description: `${model.name} reacondicionado ${storage} en ${color} - Condición ${condition}`,
            specs: model.specs,
            stockQuantity: semiRandomStock(),
            lowStockThreshold: 2,
            category: model.category,
            vendorId: null,
            vendorSku: null,
            isPlatformOwned: true,
            commissionRate: "15.00",
            isActive: true,
            availableInRegions: ["EUR", "MXN"],
            createdAt: new Date(),
            isFeatured: false,
            financingEnabled: true,
            financingMonths: 6,
            financingInterestRate: "9.00",
            minFinancingAmount: "250.00",
          });
        });
      });
    });

    // iPhone SE Models - Con múltiples imágenes de alta calidad
    [
      {
        name: "iPhone SE (3rd gen)",
        model: "iphone-se-3rd-gen",
        basePrice: 289,
        originalPrice: 429,
        images: [
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-se-2022-1.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-se-2022-2.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-se-2022-3.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-se-2022-4.jpg"
        ],
        specs: { display: "4.7 pulgadas Retina HD", chip: "A15 Bionic", camera: "Cámara de 12MP" },
        category: "budget"
      },
      {
        name: "iPhone SE (2nd gen)",
        model: "iphone-se-2nd-gen", 
        basePrice: 219,
        originalPrice: 329,
        images: [
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-se-2020-1.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-se-2020-2.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-se-2020-3.jpg",
          "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-se-2020-4.jpg"
        ],
        specs: { display: "4.7 pulgadas Retina HD", chip: "A13 Bionic", camera: "Cámara de 12MP" },
        category: "budget"
      }
    ].forEach(model => {
      ["64GB", "128GB", "256GB"].forEach(storage => {
        ["Black", "White", "Red"].forEach(color => {
          const condition = getRandomCondition();
          const storageMultiplier = storage === "64GB" ? 0.9 : storage === "128GB" ? 1 : 1.15;
          const finalPrice = Math.round(model.basePrice * storageMultiplier * priceMultiplier(condition));
          const originalPriceValue = Math.round(model.originalPrice * storageMultiplier);
          
          sampleProducts.push({
            id: String(productIdCounter++),
            name: model.name,
            model: model.model,
            storage,
            color,
            condition,
            price: `${finalPrice}.00`,
            priceEur: `${finalPrice}.00`,
            priceMxn: null,
            originalPrice: `${originalPriceValue}.00`,
            originalPriceEur: `${originalPriceValue}.00`,
            originalPriceMxn: null,
            batteryHealth: semiRandomBatteryHealth(),
            images: getDeviceSpecificImages(model.name, color),
            description: `${model.name} reacondicionado ${storage} en ${color} - Condición ${condition}`,
            specs: model.specs,
            stockQuantity: semiRandomStock(),
            lowStockThreshold: 2,
            category: model.category,
            vendorId: null,
            vendorSku: null,
            isPlatformOwned: true,
            commissionRate: "15.00",
            isActive: true,
            availableInRegions: ["EUR", "MXN"],
            createdAt: new Date(),
            isFeatured: false,
            financingEnabled: true,
            financingMonths: 6,
            financingInterestRate: "9.00",
            minFinancingAmount: "250.00",
          });
        });
      });
    });

    console.log(`🎉 Generated ${sampleProducts.length} iPhone products with all variations!`);

    sampleProducts.forEach(product => {
      this.products.set(product.id, product);
    });

    // Seed reviews
    const sampleReviews: Review[] = [
      {
        id: "r1",
        customerName: "María González",
        rating: 5,
        comment: "Excelente servicio. Mi iPhone 13 llegó en perfectas condiciones, exactamente como se describía. El proceso de compra fue muy sencillo y la entrega rapidísima.",
        productId: "2",
        userId: null,
        verified: true,
        helpfulVotes: 0,
        totalVotes: 0,
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      },
      {
        id: "r2",
        customerName: "Carlos Ruiz",
        rating: 5,
        comment: "Vendí mi iPhone viejo y el proceso fue súper transparente. La valoración fue justa y el pago llegó al día siguiente. Muy recomendable.",
        productId: null,
        userId: null,
        verified: true,
        helpfulVotes: 0,
        totalVotes: 0,
        createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      },
      {
        id: "r3",
        customerName: "Ana Martínez",
        rating: 5,
        comment: "Perfecta relación calidad-precio. Compré un iPhone 12 Pro en grado A y está impecable. La garantía de 12 meses me da mucha tranquilidad.",
        productId: "3",
        userId: null,
        verified: true,
        helpfulVotes: 0,
        totalVotes: 0,
        createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      },
    ];

    sampleReviews.forEach(review => {
      this.reviews.set(review.id, review);
    });
  }

  // Products
  async getProducts(filters?: { model?: string; condition?: string; category?: string; priceRange?: string }): Promise<Product[]> {
    let products = Array.from(this.products.values());

    if (filters) {
      if (filters.model) {
        products = products.filter(p => p.model === filters.model);
      }
      if (filters.condition) {
        products = products.filter(p => p.condition === filters.condition);
      }
      if (filters.category) {
        products = products.filter(p => p.category === filters.category);
      }
      if (filters.priceRange) {
        const priceRanges = {
          low: [0, 400],
          mid: [400, 600],
          high: [600, Infinity]
        };
        const range = priceRanges[filters.priceRange as keyof typeof priceRanges];
        if (range) {
          products = products.filter(p => {
            const price = parseFloat(p.price);
            return price >= range[0] && price < range[1];
          });
        }
      }
    }

    return products;
  }

  async getProduct(id: string): Promise<Product | undefined> {
    return this.products.get(id);
  }

  async createProduct(insertProduct: InsertProduct): Promise<Product> {
    const id = randomUUID();
    const product: Product = {
      ...insertProduct,
      id,
      createdAt: new Date(),
      price: insertProduct.price ?? insertProduct.priceEur ?? "0",
      priceEur: insertProduct.priceEur ?? insertProduct.price ?? "0",
      priceMxn: insertProduct.priceMxn ?? null,
      originalPrice: insertProduct.originalPrice ?? null,
      originalPriceEur: insertProduct.originalPriceEur ?? insertProduct.originalPrice ?? null,
      originalPriceMxn: insertProduct.originalPriceMxn ?? null,
      description: insertProduct.description ?? null,
      specs: insertProduct.specs ?? null,
      // inStock: insertProduct.inStock ?? true,
      stockQuantity: insertProduct.stockQuantity ?? 0,
      lowStockThreshold: insertProduct.lowStockThreshold ?? 5,
      // stockStatus: insertProduct.stockStatus ?? "in_stock",
      category: insertProduct.category ?? null,
      vendorId: insertProduct.vendorId ?? null,
      vendorSku: insertProduct.vendorSku ?? null,
      isPlatformOwned: insertProduct.isPlatformOwned ?? true,
      commissionRate: insertProduct.commissionRate ?? "15.00",
      isActive: insertProduct.isActive ?? true,
      availableInRegions: insertProduct.availableInRegions ?? ["EUR", "MXN"],
      isFeatured: insertProduct.isFeatured ?? false,
      financingEnabled: insertProduct.financingEnabled ?? true,
      financingMonths: insertProduct.financingMonths ?? 6,
      financingInterestRate: insertProduct.financingInterestRate ?? "9.00",
      minFinancingAmount: insertProduct.minFinancingAmount ?? "250.00",
    };
    this.products.set(id, product);
    return product;
  }

  async updateProduct(id: string, updates: Partial<Product>): Promise<Product | undefined> {
    const existing = this.products.get(id);
    if (!existing) return undefined;

    const updated = { ...existing, ...updates };
    this.products.set(id, updated);
    return updated;
  }

  // Trade-ins
  async getTradeIn(id: string): Promise<TradeIn | undefined> {
    return this.tradeIns.get(id);
  }

  async createTradeIn(insertTradeIn: InsertTradeIn): Promise<TradeIn> {
    const id = randomUUID();
    const tradeIn: TradeIn = {
      ...insertTradeIn,
      id,
      status: "pending",
      createdAt: new Date(),
      actualValue: null,
      customerEmail: insertTradeIn.customerEmail ?? null,
      userId: insertTradeIn.userId ?? null,
      notes: insertTradeIn.notes ?? null,
      batteryHealth: insertTradeIn.batteryHealth ?? null,
      approvedValue: insertTradeIn.approvedValue ?? null,
      adminNotes: insertTradeIn.adminNotes ?? null,
      rejectionReason: insertTradeIn.rejectionReason ?? null,
      trackingNumber: insertTradeIn.trackingNumber ?? null,
      screenCondition: insertTradeIn.screenCondition ?? null,
      hasOriginalBox: insertTradeIn.hasOriginalBox ?? false,
      hasCharger: insertTradeIn.hasCharger ?? false,
      hasCable: insertTradeIn.hasCable ?? false,
      hasEarphones: insertTradeIn.hasEarphones ?? false,
      imei: insertTradeIn.imei ?? null,
      additionalNotes: insertTradeIn.additionalNotes ?? null,
      deviceDeliveredAt: insertTradeIn.deviceDeliveredAt ?? null,
      completedAt: insertTradeIn.completedAt ?? null,
    };
    this.tradeIns.set(id, tradeIn);
    return tradeIn;
  }

  async updateTradeIn(id: string, updates: Partial<TradeIn>): Promise<TradeIn | undefined> {
    const existing = this.tradeIns.get(id);
    if (!existing) return undefined;

    const updated = { ...existing, ...updates };
    this.tradeIns.set(id, updated);
    return updated;
  }

  async getTradeInByEmail(email: string): Promise<TradeIn[]> {
    return Array.from(this.tradeIns.values()).filter(t => t.customerEmail === email);
  }

  async getTradeInsByUser(userId: string): Promise<TradeIn[]> {
    return Array.from(this.tradeIns.values()).filter(t => t.userId === userId);
  }

  // Users (stubbed for MemStorage)
  async getUser(id: string): Promise<User | undefined> {
    return undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return undefined;
  }

  async createUser(user: InsertUser): Promise<User> {
    const id = randomUUID();
    const newUser: User = {
      ...user,
      id,
      isAdmin: false,
      createdAt: new Date(),
      phone: user.phone ?? null,
      role: user.role ?? "customer",
      isVendorVerified: user.isVendorVerified ?? false,
    };
    return newUser;
  }

  async updateUser(id: string, user: Partial<User>): Promise<User | undefined> {
    return undefined;
  }

  // Orders
  async getOrder(id: string): Promise<Order | undefined> {
    return this.orders.get(id);
  }

  async createOrder(insertOrder: InsertOrder): Promise<Order> {
    const id = randomUUID();
    const order: Order = {
      ...insertOrder,
      id,
      status: "pending",
      paymentStatus: "pending",
      createdAt: new Date(),
      customerEmail: insertOrder.customerEmail ?? null,
      customerName: insertOrder.customerName ?? null,
      customerPhone: insertOrder.customerPhone ?? null,
      tax: insertOrder.tax ?? "0",
      stripePaymentIntentId: insertOrder.stripePaymentIntentId ?? null,
      tradeInId: insertOrder.tradeInId ?? null,
      userId: insertOrder.userId ?? null,
      trackingNumber: insertOrder.trackingNumber ?? null,
      carrier: insertOrder.carrier ?? null,
      estimatedDeliveryDate: insertOrder.estimatedDeliveryDate ?? null,
      actualDeliveryDate: insertOrder.actualDeliveryDate ?? null,
      shippingMethodId: insertOrder.shippingMethodId ?? null,
      paymentMethodId: insertOrder.paymentMethodId ?? null,
      shippingCost: insertOrder.shippingCost ?? null,
      financingId: insertOrder.financingId ?? null,
    };
    this.orders.set(id, order);
    return order;
  }

  async updateOrder(id: string, updates: Partial<Order>): Promise<Order | undefined> {
    const existing = this.orders.get(id);
    if (!existing) return undefined;

    const updated = { ...existing, ...updates };
    this.orders.set(id, updated);
    return updated;
  }

  async getOrdersByEmail(email: string): Promise<Order[]> {
    return Array.from(this.orders.values()).filter(o => o.customerEmail === email);
  }

  async getOrdersByUser(userId: string): Promise<Order[]> {
    return Array.from(this.orders.values()).filter(o => o.userId === userId);
  }

  // Reviews
  async getReviews(productId?: string, filters?: { 
    rating?: number;
    verified?: boolean;
    sortBy?: 'newest' | 'oldest' | 'helpful' | 'rating-high' | 'rating-low';
    page?: number;
    pageSize?: number;
  }): Promise<{ data: Review[]; total: number }> {
    let reviews = Array.from(this.reviews.values());
    
    // Apply filters
    if (productId) {
      reviews = reviews.filter(r => r.productId === productId);
    }
    
    if (filters?.rating) {
      reviews = reviews.filter(r => r.rating === filters.rating);
    }
    
    if (filters?.verified !== undefined) {
      reviews = reviews.filter(r => r.verified === filters.verified);
    }
    
    // Apply sorting
    switch (filters?.sortBy) {
      case 'oldest':
        reviews.sort((a, b) => a.createdAt!.getTime() - b.createdAt!.getTime());
        break;
      case 'helpful':
        reviews.sort((a, b) => (b.helpfulVotes || 0) - (a.helpfulVotes || 0));
        break;
      case 'rating-high':
        reviews.sort((a, b) => b.rating - a.rating);
        break;
      case 'rating-low':
        reviews.sort((a, b) => a.rating - b.rating);
        break;
      case 'newest':
      default:
        reviews.sort((a, b) => b.createdAt!.getTime() - a.createdAt!.getTime());
        break;
    }
    
    // Apply pagination
    const page = filters?.page || 1;
    const pageSize = filters?.pageSize || 10;
    const offset = (page - 1) * pageSize;
    const total = reviews.length;
    const data = reviews.slice(offset, offset + pageSize);
    
    return { data, total };
  }

  async createReview(insertReview: InsertReview): Promise<Review> {
    const id = randomUUID();
    const review: Review = {
      ...insertReview,
      id,
      verified: false,
      helpfulVotes: 0,
      totalVotes: 0,
      createdAt: new Date(),
      userId: insertReview.userId ?? null,
      productId: insertReview.productId ?? null,
    };
    this.reviews.set(id, review);
    return review;
  }

  // Review votes
  async voteOnReview(userId: string, reviewId: string, isHelpful: boolean): Promise<void> {
    // First, check if user already voted
    const existingVote = await this.getUserVoteOnReview(userId, reviewId);
    
    const voteKey = `${userId}-${reviewId}`;
    
    if (existingVote) {
      // Update existing vote
      const vote = Array.from(this.reviewVotes.values()).find(v => 
        v.userId === userId && v.reviewId === reviewId
      );
      if (vote) {
        vote.isHelpful = isHelpful;
        this.reviewVotes.set(vote.id, vote);
      }
    } else {
      // Create new vote
      const voteId = randomUUID();
      const vote: ReviewVote = {
        id: voteId,
        userId,
        reviewId,
        isHelpful,
        createdAt: new Date(),
      };
      this.reviewVotes.set(voteId, vote);
    }
    
    // Update review helpful vote counts
    const allVotes = Array.from(this.reviewVotes.values()).filter(v => v.reviewId === reviewId);
    const helpfulCount = allVotes.filter(v => v.isHelpful).length;
    const totalCount = allVotes.length;
    
    const review = this.reviews.get(reviewId);
    if (review) {
      review.helpfulVotes = helpfulCount;
      review.totalVotes = totalCount;
      this.reviews.set(reviewId, review);
    }
  }

  async getUserVoteOnReview(userId: string, reviewId: string): Promise<{ isHelpful: boolean } | null> {
    const vote = Array.from(this.reviewVotes.values()).find(v => 
      v.userId === userId && v.reviewId === reviewId
    );
    
    return vote ? { isHelpful: vote.isHelpful } : null;
  }

  // Review aggregations
  async getReviewStats(productId: string): Promise<{
    averageRating: number;
    totalReviews: number;
    ratingDistribution: Record<number, number>;
  }> {
    const productReviews = Array.from(this.reviews.values()).filter(r => r.productId === productId);
    const totalReviews = productReviews.length;
    
    if (totalReviews === 0) {
      return {
        averageRating: 0,
        totalReviews: 0,
        ratingDistribution: {}
      };
    }
    
    const totalRating = productReviews.reduce((sum, review) => sum + review.rating, 0);
    const averageRating = Math.round((totalRating / totalReviews) * 10) / 10;
    
    const ratingDistribution: Record<number, number> = {};
    for (let rating = 1; rating <= 5; rating++) {
      ratingDistribution[rating] = productReviews.filter(r => r.rating === rating).length;
    }
    
    return {
      averageRating,
      totalReviews,
      ratingDistribution
    };
  }

  // Wishlist
  async getWishlistByUser(userId: string): Promise<Wishlist[]> {
    const items = Array.from(this.wishlist.values());
    return items
      .filter(item => item.userId === userId)
      .sort((a, b) => b.createdAt!.getTime() - a.createdAt!.getTime());
  }

  async addToWishlist(item: InsertWishlist): Promise<Wishlist> {
    const id = randomUUID();
    const wishlistItem: Wishlist = {
      ...item,
      id,
      createdAt: new Date(),
    };
    this.wishlist.set(id, wishlistItem);
    return wishlistItem;
  }

  async removeFromWishlist(userId: string, productId: string): Promise<boolean> {
    const items = Array.from(this.wishlist.entries());
    const itemToRemove = items.find(([_, item]) => 
      item.userId === userId && item.productId === productId
    );
    if (itemToRemove) {
      this.wishlist.delete(itemToRemove[0]);
      return true;
    }
    return false;
  }

  async isInWishlist(userId: string, productId: string): Promise<boolean> {
    const items = Array.from(this.wishlist.values());
    return items.some(item => item.userId === userId && item.productId === productId);
  }

  // Admin functions
  async getUserById(id: string): Promise<User | undefined> {
    // MemStorage doesn't have users - return undefined
    return undefined;
  }

  async getAllUsers(): Promise<User[]> {
    // MemStorage doesn't have users - return empty array
    return [];
  }

  async getAllOrders(): Promise<Order[]> {
    return Array.from(this.orders.values());
  }

  async getAllTradeIns(): Promise<TradeIn[]> {
    return Array.from(this.tradeIns.values());
  }

  async deleteProduct(id: string): Promise<boolean> {
    return this.products.delete(id);
  }

  async getOrderStats(): Promise<{
    totalOrders: number;
    totalRevenue: number;
    pendingOrders: number;
    completedOrders: number;
  }> {
    const allOrders = Array.from(this.orders.values());
    
    const totalOrders = allOrders.length;
    const totalRevenue = allOrders.reduce((sum, order) => sum + parseFloat(order.total), 0);
    const pendingOrders = allOrders.filter(order => order.status === 'pending').length;
    const completedOrders = allOrders.filter(order => order.status === 'delivered').length;

    return {
      totalOrders,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      pendingOrders,
      completedOrders,
    };
  }

  async getUserStats(): Promise<{
    totalUsers: number;
    newUsersThisMonth: number;
  }> {
    // MemStorage doesn't have users
    return {
      totalUsers: 0,
      newUsersThisMonth: 0,
    };
  }

  // Analytics methods implementation for MemStorage
  async getRevenueSeries(fromDate: Date, toDate: Date, interval: 'day' | 'week' | 'month'): Promise<Array<{
    date: string;
    revenue: number;
    orders: number;
  }>> {
    const orders = Array.from(this.orders.values())
      .filter(order => 
        order.status === 'delivered' && 
        order.createdAt && 
        order.createdAt >= fromDate && 
        order.createdAt <= toDate
      );

    const groupedData = new Map<string, { revenue: number; orders: number }>();
    
    orders.forEach(order => {
      let dateKey: string;
      const date = order.createdAt!;
      
      switch (interval) {
        case 'day':
          dateKey = date.toISOString().split('T')[0];
          break;
        case 'week':
          const startOfWeek = new Date(date);
          startOfWeek.setDate(date.getDate() - date.getDay());
          dateKey = startOfWeek.toISOString().split('T')[0];
          break;
        case 'month':
          dateKey = date.toISOString().slice(0, 7);
          break;
      }
      
      const existing = groupedData.get(dateKey) || { revenue: 0, orders: 0 };
      existing.revenue += parseFloat(order.total);
      existing.orders += 1;
      groupedData.set(dateKey, existing);
    });

    return Array.from(groupedData.entries())
      .map(([date, data]) => ({ date, ...data }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  async getOrdersKpi(fromDate: Date, toDate: Date): Promise<{
    totalOrders: number;
    totalRevenue: number;
    averageOrderValue: number;
    completionRate: number;
  }> {
    const allOrders = Array.from(this.orders.values())
      .filter(order => order.createdAt && order.createdAt >= fromDate && order.createdAt <= toDate);
    
    const deliveredOrders = allOrders.filter(order => order.status === 'delivered');
    
    const totalOrders = allOrders.length;
    const totalRevenue = deliveredOrders.reduce((sum, order) => sum + parseFloat(order.total), 0);
    const averageOrderValue = deliveredOrders.length > 0 ? totalRevenue / deliveredOrders.length : 0;
    const completionRate = totalOrders > 0 ? (deliveredOrders.length / totalOrders) * 100 : 0;

    return {
      totalOrders,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      averageOrderValue: Math.round(averageOrderValue * 100) / 100,
      completionRate: Math.round(completionRate * 100) / 100,
    };
  }

  async getTopProducts(fromDate: Date, toDate: Date, by: 'units' | 'revenue', limit: number): Promise<Array<{
    productId: string;
    productName: string;
    productModel: string;
    totalUnits?: number;
    totalRevenue?: number;
  }>> {
    const orders = Array.from(this.orders.values())
      .filter(order => 
        order.status === 'delivered' && 
        order.createdAt && 
        order.createdAt >= fromDate && 
        order.createdAt <= toDate
      );

    const productStats = new Map<string, { units: number; revenue: number }>();
    
    orders.forEach(order => {
      const items = Array.isArray(order.items) ? order.items : [];
      items.forEach((item: any) => {
        if (item.productId) {
          const existing = productStats.get(item.productId) || { units: 0, revenue: 0 };
          existing.units += item.quantity || 1;
          existing.revenue += (item.quantity || 1) * parseFloat(item.price || '0');
          productStats.set(item.productId, existing);
        }
      });
    });

    const sorted = Array.from(productStats.entries())
      .map(([productId, stats]) => {
        const product = this.products.get(productId);
        const resultItem: {
          productId: string;
          productName: string;
          productModel: string;
          totalUnits?: number;
          totalRevenue?: number;
        } = {
          productId,
          productName: product?.name || '',
          productModel: product?.model || '',
        };
        
        if (by === 'units') {
          resultItem.totalUnits = stats.units;
        } else {
          resultItem.totalRevenue = Math.round(stats.revenue * 100) / 100;
        }
        
        return resultItem;
      })
      .sort((a, b) => {
        const aValue = by === 'units' ? (a.totalUnits || 0) : (a.totalRevenue || 0);
        const bValue = by === 'units' ? (b.totalUnits || 0) : (b.totalRevenue || 0);
        return bValue - aValue;
      })
      .slice(0, limit);

    return sorted;
  }

  async getUserRegistrationsSeries(fromDate: Date, toDate: Date, interval: 'day' | 'week' | 'month'): Promise<Array<{
    date: string;
    registrations: number;
  }>> {
    // MemStorage doesn't track users, return empty data
    return [];
  }

  async getLowInventory(threshold: number): Promise<Array<{
    productId: string;
    productName: string;
    productModel: string;
    currentStock: number;
  }>> {
    // For MemStorage, simulate low inventory by returning random products
    const products = Array.from(this.products.values())
      
      .slice(0, Math.min(5, threshold))
      .map(product => ({
        productId: product.id,
        productName: product.name,
        productModel: product.model,
        currentStock: Math.floor(Math.random() * threshold) + 1,
      }));

    return products;
  }

  async getTradeInSeries(fromDate: Date, toDate: Date, interval: 'day' | 'week' | 'month'): Promise<Array<{
    date: string;
    volume: number;
    value: number;
  }>> {
    const tradeIns = Array.from(this.tradeIns.values())
      .filter(tradeIn => 
        tradeIn.createdAt && 
        tradeIn.createdAt >= fromDate && 
        tradeIn.createdAt <= toDate
      );

    const groupedData = new Map<string, { volume: number; value: number }>();
    
    tradeIns.forEach(tradeIn => {
      let dateKey: string;
      const date = tradeIn.createdAt!;
      
      switch (interval) {
        case 'day':
          dateKey = date.toISOString().split('T')[0];
          break;
        case 'week':
          const startOfWeek = new Date(date);
          startOfWeek.setDate(date.getDate() - date.getDay());
          dateKey = startOfWeek.toISOString().split('T')[0];
          break;
        case 'month':
          dateKey = date.toISOString().slice(0, 7);
          break;
      }
      
      const existing = groupedData.get(dateKey) || { volume: 0, value: 0 };
      existing.volume += 1;
      existing.value += parseFloat(tradeIn.estimatedValue);
      groupedData.set(dateKey, existing);
    });

    return Array.from(groupedData.entries())
      .map(([date, data]) => ({ date, ...data }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  async getReviewsSummary(fromDate: Date, toDate: Date): Promise<{
    totalReviews: number;
    averageRating: number;
    ratingDistribution: Record<number, number>;
    verifiedReviews: number;
  }> {
    const reviews = Array.from(this.reviews.values())
      .filter(review => 
        review.createdAt && 
        review.createdAt >= fromDate && 
        review.createdAt <= toDate
      );

    const totalReviews = reviews.length;
    const verifiedReviews = reviews.filter(r => r.verified).length;
    
    if (totalReviews === 0) {
      return {
        totalReviews: 0,
        averageRating: 0,
        ratingDistribution: {},
        verifiedReviews: 0,
      };
    }

    const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);
    const averageRating = Math.round((totalRating / totalReviews) * 10) / 10;
    
    const ratingDistribution: Record<number, number> = {};
    for (let rating = 1; rating <= 5; rating++) {
      ratingDistribution[rating] = reviews.filter(r => r.rating === rating).length;
    }

    return {
      totalReviews,
      averageRating,
      ratingDistribution,
      verifiedReviews,
    };
  }

  // Order Tracking methods
  async getOrderByTrackingNumber(trackingNumber: string): Promise<Order | undefined> {
    const order = Array.from(this.orders.values()).find(o => o.trackingNumber === trackingNumber);
    return order;
  }

  async getOrderStatusHistory(orderId: string): Promise<OrderStatusHistory[]> {
    const history = Array.from(this.orderStatusHistory.values())
      .filter(h => h.orderId === orderId)
      .sort((a, b) => b.timestamp!.getTime() - a.timestamp!.getTime());
    return history;
  }

  async addOrderStatusHistory(statusHistory: InsertOrderStatusHistory): Promise<OrderStatusHistory> {
    const id = randomUUID();
    const history: OrderStatusHistory = {
      ...statusHistory,
      id,
      timestamp: new Date(),
      statusMessage: statusHistory.statusMessage ?? null,
      location: statusHistory.location ?? null,
      updatedBy: statusHistory.updatedBy ?? null,
      isPublic: statusHistory.isPublic ?? true,
    };
    this.orderStatusHistory.set(id, history);
    return history;
  }

  async updateOrderStatus(orderId: string, status: string, statusMessage?: string, location?: string, updatedBy?: string, isPublic?: boolean): Promise<boolean> {
    try {
      // Update the order status
      const order = this.orders.get(orderId);
      if (!order) return false;
      
      order.status = status;
      this.orders.set(orderId, order);
      
      // Add to status history
      await this.addOrderStatusHistory({
        orderId,
        status,
        statusMessage,
        location,
        updatedBy,
        isPublic: isPublic ?? true,
      });
      
      return true;
    } catch (error) {
      console.error('Error updating order status:', error);
      return false;
    }
  }

  // Enhanced Search Methods (MemStorage implementations)
  async searchProducts(filters: SearchFilters): Promise<SearchResult> {
    let products = Array.from(this.products.values());
    
    // Apply search filter
    if (filters.search && filters.search.trim()) {
      const searchTerm = filters.search.trim().toLowerCase();
      products = products.filter(p => 
        p.name.toLowerCase().includes(searchTerm) ||
        p.model.toLowerCase().includes(searchTerm) ||
        (p.description && p.description.toLowerCase().includes(searchTerm)) ||
        p.storage.toLowerCase().includes(searchTerm) ||
        p.color.toLowerCase().includes(searchTerm)
      );
    }
    
    // Apply other filters
    if (filters.model) products = products.filter(p => p.model === filters.model);
    if (filters.condition) products = products.filter(p => p.condition === filters.condition);
    if (filters.category) products = products.filter(p => p.category === filters.category);
    if (filters.storage) products = products.filter(p => p.storage === filters.storage);
    if (filters.color) products = products.filter(p => p.color === filters.color);
    
    // Price filtering
    if (filters.minPrice !== undefined) {
      products = products.filter(p => parseFloat(p.price) >= filters.minPrice!);
    }
    if (filters.maxPrice !== undefined) {
      products = products.filter(p => parseFloat(p.price) <= filters.maxPrice!);
    }
    
    // Generate facets
    const facets = await this.getSearchFacets(filters);
    
    return {
      products,
      totalCount: products.length,
      facets,
      searchTime: 0
    };
  }

  async getSearchSuggestions(query: string, limit: number = 10): Promise<SearchSuggestion[]> {
    if (query.length < 2) return [];
    
    const suggestions: SearchSuggestion[] = [];
    const queryLower = query.toLowerCase();
    const products = Array.from(this.products.values());
    
    // Get model suggestions
    const models = Array.from(new Set(products.map(p => p.model)))
      .filter(model => model.toLowerCase().includes(queryLower))
      .slice(0, 3)
      .map(model => ({ value: model, type: 'model' as const }));
    
    // Get storage suggestions
    const storage = Array.from(new Set(products.map(p => p.storage)))
      .filter(storage => storage.toLowerCase().includes(queryLower))
      .slice(0, 3)
      .map(storage => ({ value: storage, type: 'storage' as const }));
    
    // Get color suggestions
    const colors = Array.from(new Set(products.map(p => p.color)))
      .filter(color => color.toLowerCase().includes(queryLower))
      .slice(0, 3)
      .map(color => ({ value: color, type: 'color' as const }));
    
    suggestions.push(...models, ...storage, ...colors);
    return suggestions.slice(0, limit);
  }

  async getPopularSearchTerms(limit: number = 10): Promise<Array<{ term: string; count: number }>> {
    // MemStorage doesn't track search analytics, return empty array
    return [];
  }

  async trackSearchAnalytics(analytics: InsertSearchAnalytics): Promise<SearchAnalytics> {
    // MemStorage doesn't persist search analytics, return a mock response
    const id = randomUUID();
    return {
      ...analytics,
      id,
      createdAt: new Date(),
      userId: analytics.userId ?? null,
      clickedProductId: analytics.clickedProductId ?? null,
      sessionId: analytics.sessionId ?? null,
      filters: analytics.filters ?? null,
      searchType: analytics.searchType ?? "search",
      responseTime: analytics.responseTime ?? null,
      resultsCount: analytics.resultsCount ?? 0,
    };
  }

  async getSearchFacets(filters?: SearchFilters): Promise<SearchResult['facets']> {
    const products = Array.from(this.products.values());
    
    return {
      models: Array.from(new Set(products.map(p => p.model))).map(value => ({ value, count: products.filter(p => p.model === value).length })),
      storage: Array.from(new Set(products.map(p => p.storage))).map(value => ({ value, count: products.filter(p => p.storage === value).length })),
      colors: Array.from(new Set(products.map(p => p.color))).map(value => ({ value, count: products.filter(p => p.color === value).length })),
      conditions: Array.from(new Set(products.map(p => p.condition))).map(value => ({ value, count: products.filter(p => p.condition === value).length })),
      priceRanges: [
        { min: 0, max: 400, count: products.filter(p => parseFloat(p.price) < 400).length },
        { min: 400, max: 600, count: products.filter(p => parseFloat(p.price) >= 400 && parseFloat(p.price) < 600).length },
        { min: 600, max: 9999, count: products.filter(p => parseFloat(p.price) >= 600).length }
      ]
    };
  }

  // Search Analytics methods
  async getSearchStats(fromDate: Date, toDate: Date): Promise<{
    totalSearches: number;
    uniqueSearchTerms: number;
    averageResultsPerSearch: number;
    topSearchTerms: Array<{ term: string; count: number; avgResults: number }>;
    searchTrends: Array<{ date: string; searches: number }>;
  }> {
    // MemStorage doesn't track search analytics
    return {
      totalSearches: 0,
      uniqueSearchTerms: 0,
      averageResultsPerSearch: 0,
      topSearchTerms: [],
      searchTrends: []
    };
  }

  // Stock Management methods
  async updateStock(productId: string, quantityChange: number, movementType: string, reference?: string, reason?: string): Promise<Product | undefined> {
    const product = this.products.get(productId);
    if (!product) return undefined;

    const newQuantity = product.stockQuantity + quantityChange;
    
    // Prevent negative stock
    if (newQuantity < 0) {
      throw new Error(`Insufficient stock. Available: ${product.stockQuantity}, Required: ${Math.abs(quantityChange)}`);
    }

    // Update product stock
    product.stockQuantity = newQuantity;
    this.products.set(productId, product);

    // Log stock movement
    await this.createStockMovement({
      productId,
      movementType,
      quantityChange,
      newQuantity,
      reference,
      reason,
    });

    // Update stock status
    await this.updateStockStatus(productId);
    
    return product;
  }

  async validateStock(productId: string, requiredQuantity: number): Promise<boolean> {
    const product = this.products.get(productId);
    return product ? product.stockQuantity >= requiredQuantity : false;
  }

  async getStockMovements(productId?: string, filters?: {
    movementType?: string;
    dateFrom?: Date;
    dateTo?: Date;
    page?: number;
    pageSize?: number;
  }): Promise<{ data: StockMovement[]; total: number }> {
    let movements = Array.from(this.stockMovements.values());
    
    // Apply filters
    if (productId) {
      movements = movements.filter(m => m.productId === productId);
    }
    
    if (filters?.movementType) {
      movements = movements.filter(m => m.movementType === filters.movementType);
    }
    
    if (filters?.dateFrom) {
      movements = movements.filter(m => m.createdAt && m.createdAt >= filters.dateFrom!);
    }
    
    if (filters?.dateTo) {
      movements = movements.filter(m => m.createdAt && m.createdAt <= filters.dateTo!);
    }
    
    // Sort by creation date (newest first)
    movements.sort((a, b) => b.createdAt!.getTime() - a.createdAt!.getTime());
    
    // Apply pagination
    const page = filters?.page || 1;
    const pageSize = filters?.pageSize || 20;
    const offset = (page - 1) * pageSize;
    const total = movements.length;
    const data = movements.slice(offset, offset + pageSize);
    
    return { data, total };
  }

  async createStockMovement(movement: InsertStockMovement): Promise<StockMovement> {
    const id = randomUUID();
    const stockMovement: StockMovement = {
      ...movement,
      id,
      createdAt: new Date(),
      reference: movement.reference ?? null,
      reason: movement.reason ?? null,
    };
    this.stockMovements.set(id, stockMovement);
    return stockMovement;
  }

  async updateStockStatus(productId: string): Promise<void> {
    const product = this.products.get(productId);
    if (!product) return;

    let newStatus: string;
    if (product.stockQuantity <= 0) {
      newStatus = 'out_of_stock';
    } else if (product.stockQuantity <= product.lowStockThreshold) {
      newStatus = 'low_stock';
    } else {
      newStatus = 'in_stock';
    }

    // Update status if changed
    // Note: stockStatus removed from Product type, using stockQuantity directly
    // if (product.stockStatus !== newStatus) {
    //   product.stockStatus = newStatus;
    //   product.inStock = newStatus !== 'out_of_stock';
      this.products.set(productId, product);
    // }
  }

  async bulkUpdateStock(updates: Array<{ productId: string; newQuantity: number; reason?: string }>): Promise<void> {
    for (const update of updates) {
      const product = this.products.get(update.productId);
      if (!product) continue;

      const quantityChange = update.newQuantity - product.stockQuantity;
      
      // Update product stock
      product.stockQuantity = update.newQuantity;
      this.products.set(update.productId, product);

      // Log stock movement
      await this.createStockMovement({
        productId: update.productId,
        movementType: 'adjustment',
        quantityChange,
        newQuantity: update.newQuantity,
        reason: update.reason || 'Bulk stock adjustment',
      });

      // Update stock status
      await this.updateStockStatus(update.productId);
    }
  }

  async getStockSummary(): Promise<{
    totalProducts: number;
    inStock: number;
    lowStock: number;
    outOfStock: number;
  }> {
    const allProducts = Array.from(this.products.values());
    
    return {
      totalProducts: allProducts.length,
      inStock: allProducts.filter(p => (p.stockQuantity || 0) > 0).length,
      lowStock: allProducts.filter(p => (p.stockQuantity || 0) > 0 && (p.stockQuantity || 0) <= (p.lowStockThreshold || 5)).length,
      outOfStock: allProducts.filter(p => (p.stockQuantity || 0) === 0).length,
    };
  }

  // User Notification Preferences methods (MemStorage implementations)
  async getUserNotificationPreferences(userId: string): Promise<UserNotificationPreferences | undefined> {
    // MemStorage doesn't persist notification preferences, return default
    return {
      id: randomUUID(),
      userId,
      emailNotifications: true,
      pushNotifications: true,
      newProductAlerts: true,
      priceDropAlerts: true,
      stockAlerts: true,
      orderUpdates: true,
      marketingEmails: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  async createUserNotificationPreferences(preferences: InsertUserNotificationPreferences): Promise<UserNotificationPreferences> {
    return {
      id: randomUUID(),
      ...preferences,
      emailNotifications: preferences.emailNotifications ?? null,
      pushNotifications: preferences.pushNotifications ?? null,
      newProductAlerts: preferences.newProductAlerts ?? null,
      priceDropAlerts: preferences.priceDropAlerts ?? null,
      stockAlerts: preferences.stockAlerts ?? null,
      orderUpdates: preferences.orderUpdates ?? null,
      marketingEmails: preferences.marketingEmails ?? null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  async updateUserNotificationPreferences(userId: string, preferences: Partial<UserNotificationPreferences>): Promise<UserNotificationPreferences | undefined> {
    // MemStorage doesn't persist notification preferences, return updated mock
    return {
      id: randomUUID(),
      userId,
      emailNotifications: preferences.emailNotifications ?? true,
      pushNotifications: preferences.pushNotifications ?? true,
      newProductAlerts: preferences.newProductAlerts ?? true,
      priceDropAlerts: preferences.priceDropAlerts ?? true,
      stockAlerts: preferences.stockAlerts ?? true,
      orderUpdates: preferences.orderUpdates ?? true,
      marketingEmails: preferences.marketingEmails ?? false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  // Notifications methods (MemStorage implementations)
  async getNotifications(userId: string, filters?: {
    type?: string;
    isRead?: boolean;
    limit?: number;
    offset?: number;
    sortBy?: 'newest' | 'oldest';
  }): Promise<{ data: Notification[]; total: number; unreadCount: number }> {
    // MemStorage doesn't persist notifications, return empty
    return {
      data: [],
      total: 0,
      unreadCount: 0
    };
  }

  async createNotification(notification: InsertNotification): Promise<Notification> {
    return {
      id: randomUUID(),
      ...notification,
      isRead: notification.isRead ?? false,
      isDelivered: notification.isDelivered ?? false,
      scheduledAt: notification.scheduledAt ?? null,
      deliveredAt: null,
      readAt: null,
      createdAt: new Date(),
      data: notification.data ?? null,
    };
  }

  async markNotificationAsRead(notificationId: string, userId: string): Promise<boolean> {
    return true;
  }

  async markAllNotificationsAsRead(userId: string): Promise<boolean> {
    return true;
  }

  async deleteNotification(notificationId: string, userId: string): Promise<boolean> {
    return true;
  }

  async getUnreadNotificationCount(userId: string): Promise<number> {
    return 0;
  }

  // Notification Templates methods (MemStorage implementations)
  async getNotificationTemplates(filters?: { type?: string; isActive?: boolean }): Promise<NotificationTemplate[]> {
    return [];
  }

  async getNotificationTemplate(id: string): Promise<NotificationTemplate | undefined> {
    return undefined;
  }

  async getNotificationTemplateByType(type: string): Promise<NotificationTemplate | undefined> {
    return undefined;
  }

  async createNotificationTemplate(template: InsertNotificationTemplate): Promise<NotificationTemplate> {
    return {
      id: randomUUID(),
      ...template,
      isActive: template.isActive ?? true,
      variables: template.variables ?? null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  async updateNotificationTemplate(id: string, template: Partial<NotificationTemplate>): Promise<NotificationTemplate | undefined> {
    return undefined;
  }

  async deleteNotificationTemplate(id: string): Promise<boolean> {
    return true;
  }

  // Notification Analytics methods (MemStorage implementations)
  async getNotificationStats(fromDate: Date, toDate: Date): Promise<{
    totalNotifications: number;
    deliveredNotifications: number;
    readNotifications: number;
    deliveryRate: number;
    readRate: number;
    notificationsByType: Array<{ type: string; count: number }>;
    notificationTrends: Array<{ date: string; sent: number; read: number }>;
  }> {
    return {
      totalNotifications: 0,
      deliveredNotifications: 0,
      readNotifications: 0,
      deliveryRate: 0,
      readRate: 0,
      notificationsByType: [],
      notificationTrends: []
    };
  }

  // Bulk notification methods (MemStorage implementations)
  async createBulkNotifications(notifications: InsertNotification[]): Promise<Notification[]> {
    return notifications.map(notification => ({
      id: randomUUID(),
      ...notification,
      isRead: notification.isRead ?? false,
      isDelivered: notification.isDelivered ?? false,
      scheduledAt: notification.scheduledAt ?? null,
      deliveredAt: null,
      readAt: null,
      createdAt: new Date(),
      data: notification.data ?? null,
    }));
  }

  async getUsersForNotificationType(type: string, filters?: { hasProduct?: string; inWishlist?: string }): Promise<User[]> {
    return [];
  }
}

// Seed data function for database
export async function seedDatabase() {
  try {
    // Check if we already have products
    const existingProducts = await db.select().from(products).limit(1);
    if (existingProducts.length > 0) {
      console.log('Database already seeded');
      return;
    }

    console.log('Seeding database...');

  // Comprehensive iPhone catalog with authentic specifications
  const sampleProducts = [
    // iPhone 15 Pro Max (2023) - Natural Titanium
    {
      name: "iPhone 15 Pro Max",
      model: "iphone-15-pro-max",
      storage: "256GB",
      color: "Natural Titanium",
      condition: "A",
      price: "1049.00",
      originalPrice: "1199.00",
      batteryHealth: 98,
      images: [
        "https://images.unsplash.com/photo-1695048064444-b37d08773a4c?w=800&h=800&fit=crop&auto=format&hue=0&sat=0.1&brightness=1.1",
        "https://images.unsplash.com/photo-1696446700387-60b32be3c706?w=800&h=800&fit=crop&auto=format&hue=0&sat=0.1&brightness=1.1",
        "https://images.unsplash.com/photo-1695653422715-991ec3a0db7a?w=800&h=800&fit=crop&auto=format&hue=0&sat=0.1&brightness=1.1"
      ],
      description: "iPhone 15 Pro Max reacondicionado en estado excelente con chasis de titanio, cámara de 48MP y USB-C. Garantía de 12 meses.",
      specs: {
        display: {
          size: "6.7 pulgadas",
          resolution: "2796 x 1290 píxeles",
          technology: "Super Retina XDR OLED",
          pixelDensity: "460 ppp",
          features: ["ProMotion hasta 120 Hz", "HDR10", "Dolby Vision", "Always-On display"]
        },
        processor: {
          chip: "A17 Pro",
          cpu: "6 núcleos (2 de rendimiento + 4 de eficiencia)",
          gpu: "6 núcleos",
          neuralEngine: "Neural Engine de 16 núcleos"
        },
        camera: {
          main: "48MP Principal f/1.78",
          ultraWide: "12MP Ultra Gran Angular f/2.2",
          telephoto: "12MP Teleobjetivo f/2.8 (zoom 5x)",
          features: ["Modo Acción", "Modo Cine", "Grabación ProRes", "Macro", "Modo Noche"]
        },
        connectivity: ["5G", "Wi-Fi 6E", "Bluetooth 5.3", "USB-C", "NFC"],
        materials: "Chasis de titanio con cristal texturizado mate",
        waterResistance: "IP68 (hasta 6 metros durante 30 minutos)",
        authentication: "Face ID",
        dimensions: "159.9 x 76.7 x 8.25 mm",
        weight: "221 g"
      },
      inStock: true,
      stockQuantity: 8,
      category: "cameras",
    },
    {
      name: "iPhone 15 Pro Max",
      model: "iphone-15-pro-max",
      storage: "512GB",
      color: "Blue Titanium",
      condition: "A",
      price: "1199.00",
      originalPrice: "1399.00",
      batteryHealth: 96,
      images: [
        "https://images.unsplash.com/photo-1695048064444-b37d08773a4c?w=800&h=800&fit=crop&auto=format&hue=200&sat=0.5&brightness=1.0",
        "https://images.unsplash.com/photo-1696446700387-60b32be3c706?w=800&h=800&fit=crop&auto=format&hue=200&sat=0.5&brightness=1.0",
        "https://images.unsplash.com/photo-1695653422715-991ec3a0db7a?w=800&h=800&fit=crop&auto=format&hue=200&sat=0.5&brightness=1.0"
      ],
      description: "iPhone 15 Pro Max reacondicionado de 512GB en estado excelente con acabado en titanio azul. Garantía de 12 meses.",
      specs: {
        display: {
          size: "6.7 pulgadas",
          resolution: "2796 x 1290 píxeles",
          technology: "Super Retina XDR OLED",
          pixelDensity: "460 ppp",
          features: ["ProMotion hasta 120 Hz", "HDR10", "Dolby Vision", "Always-On display"]
        },
        processor: {
          chip: "A17 Pro",
          cpu: "6 núcleos (2 de rendimiento + 4 de eficiencia)",
          gpu: "6 núcleos",
          neuralEngine: "Neural Engine de 16 núcleos"
        },
        camera: {
          main: "48MP Principal f/1.78",
          ultraWide: "12MP Ultra Gran Angular f/2.2",
          telephoto: "12MP Teleobjetivo f/2.8 (zoom 5x)",
          features: ["Modo Acción", "Modo Cine", "Grabación ProRes", "Macro", "Modo Noche"]
        },
        connectivity: ["5G", "Wi-Fi 6E", "Bluetooth 5.3", "USB-C", "NFC"],
        materials: "Chasis de titanio con cristal texturizado mate",
        waterResistance: "IP68 (hasta 6 metros durante 30 minutos)",
        authentication: "Face ID",
        dimensions: "159.9 x 76.7 x 8.25 mm",
        weight: "221 g"
      },
      inStock: true,
      stockQuantity: 5,
      category: "storage",
    },

    // iPhone 15 Pro (2023)
    {
      name: "iPhone 15 Pro",
      model: "iphone-15-pro",
      storage: "128GB",
      color: "White Titanium",
      condition: "A",
      price: "899.00",
      originalPrice: "999.00",
      batteryHealth: 97,
      images: [
        "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-pro-1.jpg",
        "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-pro-2.jpg"
      ],
      description: "iPhone 15 Pro reacondicionado con chasis de titanio blanco, botón de Acción personalizable y conector USB-C. Estado excelente.",
      specs: {
        display: {
          size: "6.1 pulgadas",
          resolution: "2556 x 1179 píxeles",
          technology: "Super Retina XDR OLED",
          pixelDensity: "460 ppp",
          features: ["ProMotion hasta 120 Hz", "HDR10", "Dolby Vision", "Always-On display"]
        },
        processor: {
          chip: "A17 Pro",
          cpu: "6 núcleos (2 de rendimiento + 4 de eficiencia)",
          gpu: "6 núcleos",
          neuralEngine: "Neural Engine de 16 núcleos"
        },
        camera: {
          main: "48MP Principal f/1.78",
          ultraWide: "12MP Ultra Gran Angular f/2.2",
          telephoto: "12MP Teleobjetivo f/2.8 (zoom 3x)",
          features: ["Modo Acción", "Modo Cine", "Grabación ProRes", "Macro", "Modo Noche"]
        },
        connectivity: ["5G", "Wi-Fi 6E", "Bluetooth 5.3", "USB-C", "NFC"],
        materials: "Chasis de titanio con cristal texturizado mate",
        waterResistance: "IP68 (hasta 6 metros durante 30 minutos)",
        authentication: "Face ID",
        dimensions: "146.6 x 70.6 x 8.25 mm",
        weight: "187 g"
      },
      inStock: true,
      stockQuantity: 12,
      category: "cameras",
    },
    {
      name: "iPhone 15 Pro",
      model: "iphone-15-pro",
      storage: "256GB",
      color: "Black Titanium",
      condition: "B",
      price: "819.00",
      originalPrice: "1099.00",
      batteryHealth: 89,
      images: [
        "https://images.unsplash.com/photo-1695048064444-b37d08773a4c?w=800&h=800&fit=crop&auto=format&hue=0&sat=0&brightness=0.3",
        "https://images.unsplash.com/photo-1696446702250-73b8bb2f7a63?w=800&h=800&fit=crop&auto=format&hue=0&sat=0&brightness=0.3"
      ],
      description: "iPhone 15 Pro reacondicionado de 256GB en muy buen estado. Pequeñas marcas de uso que no afectan la funcionalidad.",
      specs: {
        display: {
          size: "6.1 pulgadas",
          resolution: "2556 x 1179 píxeles",
          technology: "Super Retina XDR OLED",
          pixelDensity: "460 ppp",
          features: ["ProMotion hasta 120 Hz", "HDR10", "Dolby Vision", "Always-On display"]
        },
        processor: {
          chip: "A17 Pro",
          cpu: "6 núcleos (2 de rendimiento + 4 de eficiencia)",
          gpu: "6 núcleos",
          neuralEngine: "Neural Engine de 16 núcleos"
        },
        camera: {
          main: "48MP Principal f/1.78",
          ultraWide: "12MP Ultra Gran Angular f/2.2",
          telephoto: "12MP Teleobjetivo f/2.8 (zoom 3x)",
          features: ["Modo Acción", "Modo Cine", "Grabación ProRes", "Macro", "Modo Noche"]
        },
        connectivity: ["5G", "Wi-Fi 6E", "Bluetooth 5.3", "USB-C", "NFC"],
        materials: "Chasis de titanio con cristal texturizado mate",
        waterResistance: "IP68 (hasta 6 metros durante 30 minutos)",
        authentication: "Face ID",
        dimensions: "146.6 x 70.6 x 8.25 mm",
        weight: "187 g"
      },
      inStock: true,
      stockQuantity: 7,
      category: "cameras",
    },

    // iPhone 15 Plus (2023) - Pink
    {
      name: "iPhone 15 Plus",
      model: "iphone-15-plus",
      storage: "128GB",
      color: "Pink",
      condition: "A",
      price: "749.00",
      originalPrice: "899.00",
      batteryHealth: 95,
      images: [
        "https://images.unsplash.com/photo-1695653422844-4bc40bf54440?w=800&h=800&fit=crop&auto=format&hue=330&sat=0.7&brightness=1.1",
        "https://images.unsplash.com/photo-1696446702323-9e0a50b02ca7?w=800&h=800&fit=crop&auto=format&hue=330&sat=0.7&brightness=1.1"
      ],
      description: "iPhone 15 Plus reacondicionado en rosa con pantalla de 6.7 pulgadas, Dynamic Island y conector USB-C. Estado excelente.",
      specs: {
        display: {
          size: "6.7 pulgadas",
          resolution: "2796 x 1290 píxeles",
          technology: "Super Retina XDR OLED",
          pixelDensity: "460 ppp",
          features: ["Dynamic Island", "HDR10", "Dolby Vision"]
        },
        processor: {
          chip: "A16 Bionic",
          cpu: "6 núcleos (2 de rendimiento + 4 de eficiencia)",
          gpu: "5 núcleos",
          neuralEngine: "Neural Engine de 16 núcleos"
        },
        camera: {
          main: "48MP Principal f/1.6",
          ultraWide: "12MP Ultra Gran Angular f/2.4",
          features: ["Modo Retrato", "Modo Cine", "Modo Noche", "Zoom digital 10x"]
        },
        connectivity: ["5G", "Wi-Fi 6", "Bluetooth 5.3", "USB-C", "NFC"],
        materials: "Aluminum con Ceramic Shield",
        waterResistance: "IP68 (hasta 6 metros durante 30 minutos)",
        authentication: "Face ID",
        dimensions: "160.9 x 77.8 x 7.80 mm",
        weight: "201 g"
      },
      inStock: true,
      stockQuantity: 15,
      category: "parents",
    },

    // iPhone 15 (2023) - Blue
    {
      name: "iPhone 15",
      model: "iphone-15",
      storage: "128GB",
      color: "Blue",
      condition: "A",
      price: "679.00",
      originalPrice: "799.00",
      batteryHealth: 96,
      images: [
        "https://images.unsplash.com/photo-1695653422844-4bc40bf54440?w=800&h=800&fit=crop&auto=format&hue=210&sat=0.8&brightness=1.0",
        "https://images.unsplash.com/photo-1696446702100-5bf68f35ce8f?w=800&h=800&fit=crop&auto=format&hue=210&sat=0.8&brightness=1.0"
      ],
      description: "iPhone 15 reacondicionado en azul con Dynamic Island, cámara de 48MP y conector USB-C. Excelente estado con garantía.",
      specs: {
        display: {
          size: "6.1 pulgadas",
          resolution: "2556 x 1179 píxeles",
          technology: "Super Retina XDR OLED",
          pixelDensity: "460 ppp",
          features: ["Dynamic Island", "HDR10", "Dolby Vision"]
        },
        processor: {
          chip: "A16 Bionic",
          cpu: "6 núcleos (2 de rendimiento + 4 de eficiencia)",
          gpu: "5 núcleos",
          neuralEngine: "Neural Engine de 16 núcleos"
        },
        camera: {
          main: "48MP Principal f/1.6",
          ultraWide: "12MP Ultra Gran Angular f/2.4",
          features: ["Modo Retrato", "Modo Cine", "Modo Noche", "Zoom digital 10x"]
        },
        connectivity: ["5G", "Wi-Fi 6", "Bluetooth 5.3", "USB-C", "NFC"],
        materials: "Aluminum con Ceramic Shield",
        waterResistance: "IP68 (hasta 6 metros durante 30 minutos)",
        authentication: "Face ID",
        dimensions: "147.6 x 71.6 x 7.80 mm",
        weight: "171 g"
      },
      inStock: true,
      stockQuantity: 18,
      category: "budget",
    },

    // iPhone 14 Pro Max (2022)
    {
      name: "iPhone 14 Pro Max",
      model: "iphone-14-pro-max",
      storage: "256GB",
      color: "Deep Purple",
      condition: "A",
      price: "849.00",
      originalPrice: "1099.00",
      batteryHealth: 93,
      images: [
        "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-pro-max-1.jpg&sat=1.5&hue=260",
        "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-pro-max-1.jpg&flip=h&sat=1.5&hue=260"
      ],
      description: "iPhone 14 Pro Max reacondicionado en Deep Purple con pantalla Always-On, Dynamic Island y cámara de 48MP. Estado excelente.",
      specs: {
        display: {
          size: "6.7 pulgadas",
          resolution: "2796 x 1290 píxeles",
          technology: "Super Retina XDR OLED",
          pixelDensity: "460 ppp",
          features: ["ProMotion hasta 120 Hz", "Always-On display", "Dynamic Island", "HDR10", "Dolby Vision"]
        },
        processor: {
          chip: "A16 Bionic",
          cpu: "6 núcleos (2 de rendimiento + 4 de eficiencia)",
          gpu: "5 núcleos",
          neuralEngine: "Neural Engine de 16 núcleos"
        },
        camera: {
          main: "48MP Principal f/1.78",
          ultraWide: "12MP Ultra Gran Angular f/2.2",
          telephoto: "12MP Teleobjetivo f/2.8 (zoom 3x)",
          features: ["Modo Acción", "Modo Cine", "Grabación ProRes", "Macro", "Modo Noche"]
        },
        connectivity: ["5G", "Wi-Fi 6", "Bluetooth 5.3", "Lightning", "NFC"],
        materials: "Acero inoxidable con Ceramic Shield",
        waterResistance: "IP68 (hasta 6 metros durante 30 minutos)",
        authentication: "Face ID",
        dimensions: "160.7 x 77.6 x 7.85 mm",
        weight: "240 g"
      },
      inStock: true,
      stockQuantity: 10,
      category: "cameras",
    },
    {
      name: "iPhone 14 Pro Max",
      model: "iphone-14-pro-max",
      storage: "128GB",
      color: "Space Black",
      condition: "B",
      price: "719.00",
      originalPrice: "999.00",
      batteryHealth: 87,
      images: [
        "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-pro-max-1.jpg",
        "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-pro-max-1.jpg&flip=h"
      ],
      description: "iPhone 14 Pro Max reacondicionado de 128GB en muy buen estado. Ligeras marcas de uso pero totalmente funcional.",
      specs: {
        display: {
          size: "6.7 pulgadas",
          resolution: "2796 x 1290 píxeles",
          technology: "Super Retina XDR OLED",
          pixelDensity: "460 ppp",
          features: ["ProMotion hasta 120 Hz", "Always-On display", "Dynamic Island", "HDR10", "Dolby Vision"]
        },
        processor: {
          chip: "A16 Bionic",
          cpu: "6 núcleos (2 de rendimiento + 4 de eficiencia)",
          gpu: "5 núcleos",
          neuralEngine: "Neural Engine de 16 núcleos"
        },
        camera: {
          main: "48MP Principal f/1.78",
          ultraWide: "12MP Ultra Gran Angular f/2.2",
          telephoto: "12MP Teleobjetivo f/2.8 (zoom 3x)",
          features: ["Modo Acción", "Modo Cine", "Grabación ProRes", "Macro", "Modo Noche"]
        },
        connectivity: ["5G", "Wi-Fi 6", "Bluetooth 5.3", "Lightning", "NFC"],
        materials: "Acero inoxidable con Ceramic Shield",
        waterResistance: "IP68 (hasta 6 metros durante 30 minutos)",
        authentication: "Face ID",
        dimensions: "160.7 x 77.6 x 7.85 mm",
        weight: "240 g"
      },
      inStock: true,
      stockQuantity: 6,
      category: "cameras",
    },

    // iPhone 14 Pro (2022)
    {
      name: "iPhone 14 Pro",
      model: "iphone-14-pro",
      storage: "128GB",
      color: "Gold",
      condition: "A",
      price: "749.00",
      originalPrice: "899.00",
      batteryHealth: 94,
      images: [
        "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-pro-max-1.jpg&sat=1.2&hue=50",
        "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-pro-max-1.jpg&flip=h&sat=1.2&hue=50"
      ],
      description: "iPhone 14 Pro reacondicionado en dorado con Dynamic Island, cámara de 48MP y pantalla ProMotion. Estado excelente.",
      specs: {
        display: {
          size: "6.1 pulgadas",
          resolution: "2556 x 1179 píxeles",
          technology: "Super Retina XDR OLED",
          pixelDensity: "460 ppp",
          features: ["ProMotion hasta 120 Hz", "Always-On display", "Dynamic Island", "HDR10", "Dolby Vision"]
        },
        processor: {
          chip: "A16 Bionic",
          cpu: "6 núcleos (2 de rendimiento + 4 de eficiencia)",
          gpu: "5 núcleos",
          neuralEngine: "Neural Engine de 16 núcleos"
        },
        camera: {
          main: "48MP Principal f/1.78",
          ultraWide: "12MP Ultra Gran Angular f/2.2",
          telephoto: "12MP Teleobjetivo f/2.8 (zoom 3x)",
          features: ["Modo Acción", "Modo Cine", "Grabación ProRes", "Macro", "Modo Noche"]
        },
        connectivity: ["5G", "Wi-Fi 6", "Bluetooth 5.3", "Lightning", "NFC"],
        materials: "Acero inoxidable con Ceramic Shield",
        waterResistance: "IP68 (hasta 6 metros durante 30 minutos)",
        authentication: "Face ID",
        dimensions: "147.5 x 71.5 x 7.85 mm",
        weight: "206 g"
      },
      inStock: true,
      stockQuantity: 14,
      category: "cameras",
    },

    // iPhone 14 Plus (2022)
    {
      name: "iPhone 14 Plus",
      model: "iphone-14-plus",
      storage: "256GB",
      color: "Purple",
      condition: "A",
      price: "649.00",
      originalPrice: "799.00",
      batteryHealth: 91,
      images: [
        "https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=400&h=400&fit=crop&auto=format&sat=1.4&hue=280",
        "https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=400&h=400&fit=crop&auto=format&flip=h&sat=1.4&hue=280"
      ],
      description: "iPhone 14 Plus reacondicionado en morado con pantalla de 6.7 pulgadas y excelente duración de batería. Estado excelente.",
      specs: {
        display: {
          size: "6.7 pulgadas",
          resolution: "2778 x 1284 píxeles",
          technology: "Super Retina XDR OLED",
          pixelDensity: "458 ppp",
          features: ["HDR10", "Dolby Vision", "True Tone"]
        },
        processor: {
          chip: "A15 Bionic",
          cpu: "6 núcleos (2 de rendimiento + 4 de eficiencia)",
          gpu: "5 núcleos",
          neuralEngine: "Neural Engine de 16 núcleos"
        },
        camera: {
          main: "12MP Principal f/1.5",
          ultraWide: "12MP Ultra Gran Angular f/2.4",
          features: ["Modo Cine", "Modo Retrato", "Modo Noche", "Zoom digital 5x"]
        },
        connectivity: ["5G", "Wi-Fi 6", "Bluetooth 5.3", "Lightning", "NFC"],
        materials: "Aluminum con Ceramic Shield",
        waterResistance: "IP68 (hasta 6 metros durante 30 minutos)",
        authentication: "Face ID",
        dimensions: "160.8 x 78.1 x 7.80 mm",
        weight: "203 g"
      },
      inStock: true,
      stockQuantity: 11,
      category: "parents",
    },

    // iPhone 14 (2022)
    {
      name: "iPhone 14",
      model: "iphone-14",
      storage: "128GB",
      color: "Midnight",
      condition: "A",
      price: "579.00",
      originalPrice: "699.00",
      batteryHealth: 92,
      images: [
        "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-1.jpg",
        "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-2.jpg"
      ],
      description: "iPhone 14 reacondicionado en Midnight con cámara dual mejorada y A15 Bionic. Excelente relación calidad-precio.",
      specs: {
        display: {
          size: "6.1 pulgadas",
          resolution: "2532 x 1170 píxeles",
          technology: "Super Retina XDR OLED",
          pixelDensity: "460 ppp",
          features: ["HDR10", "Dolby Vision", "True Tone"]
        },
        processor: {
          chip: "A15 Bionic",
          cpu: "6 núcleos (2 de rendimiento + 4 de eficiencia)",
          gpu: "5 núcleos",
          neuralEngine: "Neural Engine de 16 núcleos"
        },
        camera: {
          main: "12MP Principal f/1.5",
          ultraWide: "12MP Ultra Gran Angular f/2.4",
          features: ["Modo Cine", "Modo Retrato", "Modo Noche", "Zoom digital 5x"]
        },
        connectivity: ["5G", "Wi-Fi 6", "Bluetooth 5.3", "Lightning", "NFC"],
        materials: "Aluminum con Ceramic Shield",
        waterResistance: "IP68 (hasta 6 metros durante 30 minutos)",
        authentication: "Face ID",
        dimensions: "146.7 x 71.5 x 7.80 mm",
        weight: "172 g"
      },
      inStock: true,
      stockQuantity: 20,
      category: "budget",
    },

    // iPhone 13 Pro Max (2021)
    {
      name: "iPhone 13 Pro Max",
      model: "iphone-13-pro-max",
      storage: "512GB",
      color: "Sierra Blue",
      condition: "A",
      price: "749.00",
      originalPrice: "999.00",
      batteryHealth: 89,
      images: [
        "https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=400&h=400&fit=crop&auto=format&sat=1.3&hue=200",
        "https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=400&h=400&fit=crop&auto=format&flip=h&sat=1.3&hue=200"
      ],
      description: "iPhone 13 Pro Max reacondicionado de 512GB en Sierra Blue con ProMotion, cámaras Pro y batería de larga duración.",
      specs: {
        display: {
          size: "6.7 pulgadas",
          resolution: "2778 x 1284 píxeles",
          technology: "Super Retina XDR OLED",
          pixelDensity: "458 ppp",
          features: ["ProMotion hasta 120 Hz", "HDR10", "Dolby Vision"]
        },
        processor: {
          chip: "A15 Bionic",
          cpu: "6 núcleos (2 de rendimiento + 4 de eficiencia)",
          gpu: "5 núcleos",
          neuralEngine: "Neural Engine de 16 núcleos"
        },
        camera: {
          main: "12MP Principal f/1.5",
          ultraWide: "12MP Ultra Gran Angular f/1.8",
          telephoto: "12MP Teleobjetivo f/2.8 (zoom 3x)",
          features: ["Modo Cine", "Grabación ProRes", "Macro", "Modo Noche", "Fotografía de estilos"]
        },
        connectivity: ["5G", "Wi-Fi 6", "Bluetooth 5.0", "Lightning", "NFC"],
        materials: "Acero inoxidable con Ceramic Shield",
        waterResistance: "IP68 (hasta 6 metros durante 30 minutos)",
        authentication: "Face ID",
        dimensions: "160.8 x 78.1 x 7.65 mm",
        weight: "240 g"
      },
      inStock: true,
      stockQuantity: 6,
      category: "storage",
    },

    // iPhone 13 Pro (2021)
    {
      name: "iPhone 13 Pro",
      model: "iphone-13-pro",
      storage: "256GB",
      color: "Graphite",
      condition: "B",
      price: "549.00",
      originalPrice: "749.00",
      batteryHealth: 86,
      images: [
        "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-13-pro-1.jpg",
        "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-13-pro-2.jpg"
      ],
      description: "iPhone 13 Pro reacondicionado de 256GB en Graphite con pantalla ProMotion y sistema de cámaras Pro. Muy buen estado.",
      specs: {
        display: {
          size: "6.1 pulgadas",
          resolution: "2532 x 1170 píxeles",
          technology: "Super Retina XDR OLED",
          pixelDensity: "460 ppp",
          features: ["ProMotion hasta 120 Hz", "HDR10", "Dolby Vision"]
        },
        processor: {
          chip: "A15 Bionic",
          cpu: "6 núcleos (2 de rendimiento + 4 de eficiencia)",
          gpu: "5 núcleos",
          neuralEngine: "Neural Engine de 16 núcleos"
        },
        camera: {
          main: "12MP Principal f/1.5",
          ultraWide: "12MP Ultra Gran Angular f/1.8",
          telephoto: "12MP Teleobjetivo f/2.8 (zoom 3x)",
          features: ["Modo Cine", "Grabación ProRes", "Macro", "Modo Noche", "Fotografía de estilos"]
        },
        connectivity: ["5G", "Wi-Fi 6", "Bluetooth 5.0", "Lightning", "NFC"],
        materials: "Acero inoxidable con Ceramic Shield",
        waterResistance: "IP68 (hasta 6 metros durante 30 minutos)",
        authentication: "Face ID",
        dimensions: "146.7 x 71.5 x 7.65 mm",
        weight: "204 g"
      },
      inStock: true,
      stockQuantity: 8,
      category: "cameras",
    },

    // iPhone 13 (2021)
    {
      name: "iPhone 13",
      model: "iphone-13",
      storage: "128GB",
      color: "Pink",
      condition: "A",
      price: "449.00",
      originalPrice: "599.00",
      batteryHealth: 88,
      images: [
        "https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=400&h=400&fit=crop&auto=format&sat=1.4&hue=330",
        "https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=400&h=400&fit=crop&auto=format&flip=h&sat=1.4&hue=330"
      ],
      description: "iPhone 13 reacondicionado en rosa con A15 Bionic, cámara dual avanzada y modo Cine. Excelente estado con garantía.",
      specs: {
        display: {
          size: "6.1 pulgadas",
          resolution: "2532 x 1170 píxeles",
          technology: "Super Retina XDR OLED",
          pixelDensity: "460 ppp",
          features: ["HDR10", "Dolby Vision", "True Tone"]
        },
        processor: {
          chip: "A15 Bionic",
          cpu: "6 núcleos (2 de rendimiento + 4 de eficiencia)",
          gpu: "4 núcleos",
          neuralEngine: "Neural Engine de 16 núcleos"
        },
        camera: {
          main: "12MP Principal f/1.6",
          ultraWide: "12MP Ultra Gran Angular f/2.4",
          features: ["Modo Cine", "Modo Retrato", "Modo Noche", "Fotografía de estilos"]
        },
        connectivity: ["5G", "Wi-Fi 6", "Bluetooth 5.0", "Lightning", "NFC"],
        materials: "Aluminum con Ceramic Shield",
        waterResistance: "IP68 (hasta 6 metros durante 30 minutos)",
        authentication: "Face ID",
        dimensions: "146.7 x 71.5 x 7.65 mm",
        weight: "174 g"
      },
      inStock: true,
      stockQuantity: 22,
      category: "budget",
    },

    // iPhone 13 mini (2021)
    {
      name: "iPhone 13 mini",
      model: "iphone-13-mini",
      storage: "128GB",
      color: "Starlight",
      condition: "A",
      price: "399.00",
      originalPrice: "529.00",
      batteryHealth: 90,
      images: [
        "https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=400&h=400&fit=crop&auto=format&sat=0.4&brightness=1.1",
        "https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=400&h=400&fit=crop&auto=format&flip=h&sat=0.4&brightness=1.1"
      ],
      description: "iPhone 13 mini reacondicionado en Starlight con diseño compacto de 5.4 pulgadas y todas las funciones del iPhone 13.",
      specs: {
        display: {
          size: "5.4 pulgadas",
          resolution: "2340 x 1080 píxeles",
          technology: "Super Retina XDR OLED",
          pixelDensity: "476 ppp",
          features: ["HDR10", "Dolby Vision", "True Tone"]
        },
        processor: {
          chip: "A15 Bionic",
          cpu: "6 núcleos (2 de rendimiento + 4 de eficiencia)",
          gpu: "4 núcleos",
          neuralEngine: "Neural Engine de 16 núcleos"
        },
        camera: {
          main: "12MP Principal f/1.6",
          ultraWide: "12MP Ultra Gran Angular f/2.4",
          features: ["Modo Cine", "Modo Retrato", "Modo Noche", "Fotografía de estilos"]
        },
        connectivity: ["5G", "Wi-Fi 6", "Bluetooth 5.0", "Lightning", "NFC"],
        materials: "Aluminum con Ceramic Shield",
        waterResistance: "IP68 (hasta 6 metros durante 30 minutos)",
        authentication: "Face ID",
        dimensions: "131.5 x 64.2 x 7.65 mm",
        weight: "141 g"
      },
      inStock: true,
      stockQuantity: 16,
      category: "budget",
    },

    // iPhone 12 Pro Max (2020)
    {
      name: "iPhone 12 Pro Max",
      model: "iphone-12-pro-max",
      storage: "256GB",
      color: "Pacific Blue",
      condition: "B",
      price: "599.00",
      originalPrice: "799.00",
      batteryHealth: 84,
      images: [
        "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-pro-max-1.jpg",
        "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-pro-max-2.jpg"
      ],
      description: "iPhone 12 Pro Max reacondicionado de 256GB en Pacific Blue con escáner LiDAR y sistema de cámaras Pro. Muy buen estado.",
      specs: {
        display: {
          size: "6.7 pulgadas",
          resolution: "2778 x 1284 píxeles",
          technology: "Super Retina XDR OLED",
          pixelDensity: "458 ppp",
          features: ["HDR10", "Dolby Vision", "True Tone"]
        },
        processor: {
          chip: "A14 Bionic",
          cpu: "6 núcleos (2 de rendimiento + 4 de eficiencia)",
          gpu: "4 núcleos",
          neuralEngine: "Neural Engine de 16 núcleos"
        },
        camera: {
          main: "12MP Principal f/1.6",
          ultraWide: "12MP Ultra Gran Angular f/2.4",
          telephoto: "12MP Teleobjetivo f/2.2 (zoom 2.5x)",
          features: ["Escáner LiDAR", "Modo Retrato", "Modo Noche", "Grabación Dolby Vision HDR"]
        },
        connectivity: ["5G", "Wi-Fi 6", "Bluetooth 5.0", "Lightning", "NFC"],
        materials: "Acero inoxidable con Ceramic Shield",
        waterResistance: "IP68 (hasta 6 metros durante 30 minutos)",
        authentication: "Face ID",
        dimensions: "160.8 x 78.1 x 7.39 mm",
        weight: "228 g"
      },
      inStock: true,
      stockQuantity: 9,
      category: "cameras",
    },

    // iPhone 12 Pro (2020)
    {
      name: "iPhone 12 Pro",
      model: "iphone-12-pro",
      storage: "128GB",
      color: "Gold",
      condition: "A",
      price: "499.00",
      originalPrice: "649.00",
      batteryHealth: 87,
      images: [
        "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-pro-1.jpg",
        "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-pro-2.jpg"
      ],
      description: "iPhone 12 Pro reacondicionado en dorado con escáner LiDAR, cámaras Pro y conectividad 5G. Excelente estado.",
      specs: {
        display: {
          size: "6.1 pulgadas",
          resolution: "2532 x 1170 píxeles",
          technology: "Super Retina XDR OLED",
          pixelDensity: "460 ppp",
          features: ["HDR10", "Dolby Vision", "True Tone"]
        },
        processor: {
          chip: "A14 Bionic",
          cpu: "6 núcleos (2 de rendimiento + 4 de eficiencia)",
          gpu: "4 núcleos",
          neuralEngine: "Neural Engine de 16 núcleos"
        },
        camera: {
          main: "12MP Principal f/1.6",
          ultraWide: "12MP Ultra Gran Angular f/2.4",
          telephoto: "12MP Teleobjetivo f/2.0 (zoom 2x)",
          features: ["Escáner LiDAR", "Modo Retrato", "Modo Noche", "Grabación Dolby Vision HDR"]
        },
        connectivity: ["5G", "Wi-Fi 6", "Bluetooth 5.0", "Lightning", "NFC"],
        materials: "Acero inoxidable con Ceramic Shield",
        waterResistance: "IP68 (hasta 6 metros durante 30 minutos)",
        authentication: "Face ID",
        dimensions: "146.7 x 71.5 x 7.39 mm",
        weight: "189 g"
      },
      inStock: true,
      stockQuantity: 13,
      category: "cameras",
    },

    // iPhone 12 (2020)
    {
      name: "iPhone 12",
      model: "iphone-12",
      storage: "64GB",
      color: "Purple",
      condition: "A",
      price: "379.00",
      originalPrice: "529.00",
      batteryHealth: 85,
      images: [
        "https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=400&h=400&fit=crop&auto=format&sat=1.4&hue=280",
        "https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=400&h=400&fit=crop&auto=format&flip=h&sat=1.4&hue=280"
      ],
      description: "iPhone 12 reacondicionado en morado con A14 Bionic, Super Retina XDR y compatibilidad con MagSafe. Excelente estado.",
      specs: {
        display: {
          size: "6.1 pulgadas",
          resolution: "2532 x 1170 píxeles",
          technology: "Super Retina XDR OLED",
          pixelDensity: "460 ppp",
          features: ["HDR10", "Dolby Vision", "True Tone"]
        },
        processor: {
          chip: "A14 Bionic",
          cpu: "6 núcleos (2 de rendimiento + 4 de eficiencia)",
          gpu: "4 núcleos",
          neuralEngine: "Neural Engine de 16 núcleos"
        },
        camera: {
          main: "12MP Principal f/1.6",
          ultraWide: "12MP Ultra Gran Angular f/2.4",
          features: ["Modo Retrato", "Modo Noche", "Grabación Dolby Vision HDR"]
        },
        connectivity: ["5G", "Wi-Fi 6", "Bluetooth 5.0", "Lightning", "NFC", "MagSafe"],
        materials: "Aluminum con Ceramic Shield",
        waterResistance: "IP68 (hasta 6 metros durante 30 minutos)",
        authentication: "Face ID",
        dimensions: "146.7 x 71.5 x 7.39 mm",
        weight: "164 g"
      },
      inStock: true,
      stockQuantity: 19,
      category: "parents",
    },

    // iPhone 12 mini (2020)
    {
      name: "iPhone 12 mini",
      model: "iphone-12-mini",
      storage: "128GB",
      color: "Green",
      condition: "B",
      price: "339.00",
      originalPrice: "479.00",
      batteryHealth: 82,
      images: [
        "https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=400&h=400&fit=crop&auto=format&sat=1.3&hue=120",
        "https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=400&h=400&fit=crop&auto=format&flip=h&sat=1.3&hue=120"
      ],
      description: "iPhone 12 mini reacondicionado en verde con diseño compacto de 5.4 pulgadas y conectividad 5G. Muy buen estado.",
      specs: {
        display: {
          size: "5.4 pulgadas",
          resolution: "2340 x 1080 píxeles",
          technology: "Super Retina XDR OLED",
          pixelDensity: "476 ppp",
          features: ["HDR10", "Dolby Vision", "True Tone"]
        },
        processor: {
          chip: "A14 Bionic",
          cpu: "6 núcleos (2 de rendimiento + 4 de eficiencia)",
          gpu: "4 núcleos",
          neuralEngine: "Neural Engine de 16 núcleos"
        },
        camera: {
          main: "12MP Principal f/1.6",
          ultraWide: "12MP Ultra Gran Angular f/2.4",
          features: ["Modo Retrato", "Modo Noche", "Grabación Dolby Vision HDR"]
        },
        connectivity: ["5G", "Wi-Fi 6", "Bluetooth 5.0", "Lightning", "NFC", "MagSafe"],
        materials: "Aluminum con Ceramic Shield",
        waterResistance: "IP68 (hasta 6 metros durante 30 minutos)",
        authentication: "Face ID",
        dimensions: "131.5 x 64.2 x 7.39 mm",
        weight: "135 g"
      },
      inStock: true,
      stockQuantity: 12,
      category: "budget",
    },

    // iPhone 11 Pro Max (2019)
    {
      name: "iPhone 11 Pro Max",
      model: "iphone-11-pro-max",
      storage: "256GB",
      color: "Midnight Green",
      condition: "B",
      price: "449.00",
      originalPrice: "649.00",
      batteryHealth: 79,
      images: [
        "https://images.unsplash.com/photo-1556656793-08538906a9f8?w=400&h=400&fit=crop&auto=format&sat=1.3&hue=140",
        "https://images.unsplash.com/photo-1556656793-08538906a9f8?w=400&h=400&fit=crop&auto=format&flip=h&sat=1.3&hue=140"
      ],
      description: "iPhone 11 Pro Max reacondicionado de 256GB en Midnight Green con triple sistema de cámaras y A13 Bionic. Muy buen estado.",
      specs: {
        display: {
          size: "6.5 pulgadas",
          resolution: "2688 x 1242 píxeles",
          technology: "Super Retina XDR OLED",
          pixelDensity: "458 ppp",
          features: ["HDR10", "Dolby Vision", "True Tone"]
        },
        processor: {
          chip: "A13 Bionic",
          cpu: "6 núcleos (2 de rendimiento + 4 de eficiencia)",
          gpu: "4 núcleos",
          neuralEngine: "Neural Engine de 8 núcleos"
        },
        camera: {
          main: "12MP Principal f/1.8",
          ultraWide: "12MP Ultra Gran Angular f/2.4",
          telephoto: "12MP Teleobjetivo f/2.0 (zoom 2x)",
          features: ["Modo Retrato", "Modo Noche", "Deep Fusion", "Smart HDR"]
        },
        connectivity: ["4G LTE", "Wi-Fi 6", "Bluetooth 5.0", "Lightning", "NFC"],
        materials: "Acero inoxidable con vidrio texturizado mate",
        waterResistance: "IP68 (hasta 4 metros durante 30 minutos)",
        authentication: "Face ID",
        dimensions: "158.0 x 77.8 x 8.1 mm",
        weight: "226 g"
      },
      inStock: true,
      stockQuantity: 7,
      category: "cameras",
    },

    // iPhone 11 Pro (2019)
    {
      name: "iPhone 11 Pro",
      model: "iphone-11-pro",
      storage: "128GB",
      color: "Space Gray",
      condition: "B",
      price: "369.00",
      originalPrice: "529.00",
      batteryHealth: 81,
      images: [
        "https://images.unsplash.com/photo-1556656793-08538906a9f8?w=400&h=400&fit=crop&auto=format&sat=0.2&brightness=0.7",
        "https://images.unsplash.com/photo-1556656793-08538906a9f8?w=400&h=400&fit=crop&auto=format&flip=h&sat=0.2&brightness=0.7"
      ],
      description: "iPhone 11 Pro reacondicionado en Space Gray con triple cámara, A13 Bionic y pantalla Super Retina XDR. Muy buen estado.",
      specs: {
        display: {
          size: "5.8 pulgadas",
          resolution: "2436 x 1125 píxeles",
          technology: "Super Retina XDR OLED",
          pixelDensity: "458 ppp",
          features: ["HDR10", "Dolby Vision", "True Tone"]
        },
        processor: {
          chip: "A13 Bionic",
          cpu: "6 núcleos (2 de rendimiento + 4 de eficiencia)",
          gpu: "4 núcleos",
          neuralEngine: "Neural Engine de 8 núcleos"
        },
        camera: {
          main: "12MP Principal f/1.8",
          ultraWide: "12MP Ultra Gran Angular f/2.4",
          telephoto: "12MP Teleobjetivo f/2.0 (zoom 2x)",
          features: ["Modo Retrato", "Modo Noche", "Deep Fusion", "Smart HDR"]
        },
        connectivity: ["4G LTE", "Wi-Fi 6", "Bluetooth 5.0", "Lightning", "NFC"],
        materials: "Acero inoxidable con vidrio texturizado mate",
        waterResistance: "IP68 (hasta 4 metros durante 30 minutos)",
        authentication: "Face ID",
        dimensions: "144.0 x 71.4 x 8.1 mm",
        weight: "188 g"
      },
      inStock: true,
      stockQuantity: 10,
      category: "cameras",
    },

    // iPhone 11 (2019)
    {
      name: "iPhone 11",
      model: "iphone-11",
      storage: "128GB",
      color: "Yellow",
      condition: "A",
      price: "329.00",
      originalPrice: "479.00",
      batteryHealth: 83,
      images: [
        "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-11-1.jpg",
        "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-11-2.jpg"
      ],
      description: "iPhone 11 reacondicionado en amarillo con A13 Bionic, cámara dual y pantalla Liquid Retina HD. Excelente estado.",
      specs: {
        display: {
          size: "6.1 pulgadas",
          resolution: "1792 x 828 píxeles",
          technology: "Liquid Retina HD LCD",
          pixelDensity: "326 ppp",
          features: ["True Tone", "Wide color (P3)"]
        },
        processor: {
          chip: "A13 Bionic",
          cpu: "6 núcleos (2 de rendimiento + 4 de eficiencia)",
          gpu: "4 núcleos",
          neuralEngine: "Neural Engine de 8 núcleos"
        },
        camera: {
          main: "12MP Principal f/1.8",
          ultraWide: "12MP Ultra Gran Angular f/2.4",
          features: ["Modo Retrato", "Modo Noche", "Smart HDR"]
        },
        connectivity: ["4G LTE", "Wi-Fi 6", "Bluetooth 5.0", "Lightning", "NFC"],
        materials: "Aluminum con vidrio",
        waterResistance: "IP68 (hasta 2 metros durante 30 minutos)",
        authentication: "Face ID",
        dimensions: "150.9 x 75.7 x 8.3 mm",
        weight: "194 g"
      },
      inStock: true,
      stockQuantity: 25,
      category: "budget",
    },

    // iPhone XS Max (2018)
    {
      name: "iPhone XS Max",
      model: "iphone-xs-max",
      storage: "256GB",
      color: "Gold",
      condition: "C",
      price: "299.00",
      originalPrice: "499.00",
      batteryHealth: 76,
      images: [
        "https://images.unsplash.com/photo-1556656793-08538906a9f8?w=400&h=400&fit=crop&auto=format&sat=1.2&hue=50&brightness=0.9",
        "https://images.unsplash.com/photo-1556656793-08538906a9f8?w=400&h=400&fit=crop&auto=format&flip=h&sat=1.2&hue=50&brightness=0.9"
      ],
      description: "iPhone XS Max reacondicionado de 256GB en dorado con A12 Bionic y pantalla OLED de 6.5 pulgadas. Estado aceptable con marcas visibles.",
      specs: {
        display: {
          size: "6.5 pulgadas",
          resolution: "2688 x 1242 píxeles",
          technology: "Super Retina OLED",
          pixelDensity: "458 ppp",
          features: ["HDR10", "Dolby Vision", "True Tone", "3D Touch"]
        },
        processor: {
          chip: "A12 Bionic",
          cpu: "6 núcleos (2 de rendimiento + 4 de eficiencia)",
          gpu: "4 núcleos",
          neuralEngine: "Neural Engine de 8 núcleos"
        },
        camera: {
          main: "12MP Principal f/1.8",
          telephoto: "12MP Teleobjetivo f/2.4 (zoom 2x)",
          features: ["Modo Retrato", "Smart HDR", "Modo Retrato con control de profundidad"]
        },
        connectivity: ["4G LTE", "Wi-Fi 5", "Bluetooth 5.0", "Lightning", "NFC"],
        materials: "Acero inoxidable con vidrio",
        waterResistance: "IP68 (hasta 2 metros durante 30 minutos)",
        authentication: "Face ID",
        dimensions: "157.5 x 77.4 x 7.7 mm",
        weight: "208 g"
      },
      inStock: true,
      stockQuantity: 4,
      category: "budget",
    },

    // iPhone XS (2018)
    {
      name: "iPhone XS",
      model: "iphone-xs",
      storage: "64GB",
      color: "Space Gray",
      condition: "B",
      price: "249.00",
      originalPrice: "399.00",
      batteryHealth: 78,
      images: [
        "https://images.unsplash.com/photo-1556656793-08538906a9f8?w=400&h=400&fit=crop&auto=format&sat=0.2&brightness=0.7",
        "https://images.unsplash.com/photo-1556656793-08538906a9f8?w=400&h=400&fit=crop&auto=format&flip=h&sat=0.2&brightness=0.7"
      ],
      description: "iPhone XS reacondicionado en Space Gray con A12 Bionic, Face ID y cámara dual. Muy buen estado con ligeras marcas de uso.",
      specs: {
        display: {
          size: "5.8 pulgadas",
          resolution: "2436 x 1125 píxeles",
          technology: "Super Retina OLED",
          pixelDensity: "458 ppp",
          features: ["HDR10", "Dolby Vision", "True Tone", "3D Touch"]
        },
        processor: {
          chip: "A12 Bionic",
          cpu: "6 núcleos (2 de rendimiento + 4 de eficiencia)",
          gpu: "4 núcleos",
          neuralEngine: "Neural Engine de 8 núcleos"
        },
        camera: {
          main: "12MP Principal f/1.8",
          telephoto: "12MP Teleobjetivo f/2.4 (zoom 2x)",
          features: ["Modo Retrato", "Smart HDR", "Modo Retrato con control de profundidad"]
        },
        connectivity: ["4G LTE", "Wi-Fi 5", "Bluetooth 5.0", "Lightning", "NFC"],
        materials: "Acero inoxidable con vidrio",
        waterResistance: "IP68 (hasta 2 metros durante 30 minutos)",
        authentication: "Face ID",
        dimensions: "143.6 x 70.9 x 7.7 mm",
        weight: "177 g"
      },
      inStock: true,
      stockQuantity: 8,
      category: "budget",
    },

    // iPhone XR (2018)
    {
      name: "iPhone XR",
      model: "iphone-xr",
      storage: "128GB",
      color: "Red",
      condition: "A",
      price: "279.00",
      originalPrice: "429.00",
      batteryHealth: 80,
      images: [
        "https://images.unsplash.com/photo-1556656793-08538906a9f8?w=400&h=400&fit=crop&auto=format&sat=1.5&hue=0",
        "https://images.unsplash.com/photo-1556656793-08538906a9f8?w=400&h=400&fit=crop&auto=format&flip=h&sat=1.5&hue=0"
      ],
      description: "iPhone XR reacondicionado en rojo (PRODUCT)RED con A12 Bionic, pantalla Liquid Retina y Face ID. Excelente estado.",
      specs: {
        display: {
          size: "6.1 pulgadas",
          resolution: "1792 x 828 píxeles",
          technology: "Liquid Retina HD LCD",
          pixelDensity: "326 ppp",
          features: ["True Tone", "Wide color (P3)"]
        },
        processor: {
          chip: "A12 Bionic",
          cpu: "6 núcleos (2 de rendimiento + 4 de eficiencia)",
          gpu: "4 núcleos",
          neuralEngine: "Neural Engine de 8 núcleos"
        },
        camera: {
          main: "12MP Principal f/1.8",
          features: ["Modo Retrato", "Smart HDR", "Modo Retrato con control de profundidad"]
        },
        connectivity: ["4G LTE", "Wi-Fi 5", "Bluetooth 5.0", "Lightning", "NFC"],
        materials: "Aluminum con vidrio",
        waterResistance: "IP67 (hasta 1 metro durante 30 minutos)",
        authentication: "Face ID",
        dimensions: "150.9 x 75.7 x 8.3 mm",
        weight: "194 g"
      },
      inStock: true,
      stockQuantity: 17,
      category: "parents",
    },

    // Additional iPhone 14 Pro Max variants
    {
      name: "iPhone 14 Pro Max",
      model: "iphone-14-pro-max",
      storage: "512GB",
      color: "Gold",
      condition: "A",
      price: "949.00",
      originalPrice: "1299.00",
      batteryHealth: 91,
      images: [
        "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-pro-max-1.jpg&sat=1.2&hue=50",
        "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-pro-max-1.jpg&flip=h&sat=1.2&hue=50"
      ],
      description: "iPhone 14 Pro Max reacondicionado de 512GB en dorado con Dynamic Island y cámara de 48MP.",
      specs: {
        display: {
          size: "6.7 pulgadas",
          resolution: "2796 x 1290 píxeles",
          technology: "Super Retina XDR OLED",
          pixelDensity: "460 ppp",
          features: ["ProMotion hasta 120 Hz", "Always-On display", "Dynamic Island", "HDR10", "Dolby Vision"]
        },
        processor: {
          chip: "A16 Bionic",
          cpu: "6 núcleos (2 de rendimiento + 4 de eficiencia)",
          gpu: "5 núcleos",
          neuralEngine: "Neural Engine de 16 núcleos"
        },
        camera: {
          main: "48MP Principal f/1.78",
          ultraWide: "12MP Ultra Gran Angular f/2.2",
          telephoto: "12MP Teleobjetivo f/2.8 (zoom 3x)",
          features: ["Modo Acción", "Modo Cine", "Grabación ProRes", "Macro", "Modo Noche"]
        },
        connectivity: ["5G", "Wi-Fi 6", "Bluetooth 5.3", "Lightning", "NFC"],
        materials: "Acero inoxidable con Ceramic Shield",
        waterResistance: "IP68 (hasta 6 metros durante 30 minutos)",
        authentication: "Face ID",
        dimensions: "160.7 x 77.6 x 7.85 mm",
        weight: "240 g"
      },
      inStock: true,
      stockQuantity: 4,
      category: "storage",
    },
    {
      name: "iPhone 14 Pro Max",
      model: "iphone-14-pro-max",
      storage: "1TB",
      color: "Deep Purple",
      condition: "A",
      price: "1099.00",
      originalPrice: "1499.00",
      batteryHealth: 95,
      images: [
        "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-pro-max-1.jpg&sat=1.5&hue=260",
        "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-pro-max-1.jpg&flip=h&sat=1.5&hue=260"
      ],
      description: "iPhone 14 Pro Max reacondicionado de 1TB en Deep Purple con almacenamiento premium.",
      specs: {
        display: {
          size: "6.7 pulgadas",
          resolution: "2796 x 1290 píxeles",
          technology: "Super Retina XDR OLED",
          pixelDensity: "460 ppp",
          features: ["ProMotion hasta 120 Hz", "Always-On display", "Dynamic Island", "HDR10", "Dolby Vision"]
        },
        processor: {
          chip: "A16 Bionic",
          cpu: "6 núcleos (2 de rendimiento + 4 de eficiencia)",
          gpu: "5 núcleos",
          neuralEngine: "Neural Engine de 16 núcleos"
        },
        camera: {
          main: "48MP Principal f/1.78",
          ultraWide: "12MP Ultra Gran Angular f/2.2",
          telephoto: "12MP Teleobjetivo f/2.8 (zoom 3x)",
          features: ["Modo Acción", "Modo Cine", "Grabación ProRes", "Macro", "Modo Noche"]
        },
        connectivity: ["5G", "Wi-Fi 6", "Bluetooth 5.3", "Lightning", "NFC"],
        materials: "Acero inoxidable con Ceramic Shield",
        waterResistance: "IP68 (hasta 6 metros durante 30 minutos)",
        authentication: "Face ID",
        dimensions: "160.7 x 77.6 x 7.85 mm",
        weight: "240 g"
      },
      inStock: true,
      stockQuantity: 2,
      category: "storage",
    },

    // Additional iPhone 13 variants
    {
      name: "iPhone 13",
      model: "iphone-13",
      storage: "256GB",
      color: "Blue",
      condition: "A",
      price: "519.00",
      originalPrice: "699.00",
      batteryHealth: 90,
      images: [
        "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-1.jpg",
        "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-2.jpg"
      ],
      description: "iPhone 13 reacondicionado de 256GB en azul con A15 Bionic y cámara dual avanzada.",
      specs: {
        display: {
          size: "6.1 pulgadas",
          resolution: "2532 x 1170 píxeles",
          technology: "Super Retina XDR OLED",
          pixelDensity: "460 ppp",
          features: ["HDR10", "Dolby Vision", "True Tone"]
        },
        processor: {
          chip: "A15 Bionic",
          cpu: "6 núcleos (2 de rendimiento + 4 de eficiencia)",
          gpu: "4 núcleos",
          neuralEngine: "Neural Engine de 16 núcleos"
        },
        camera: {
          main: "12MP Principal f/1.6",
          ultraWide: "12MP Ultra Gran Angular f/2.4",
          features: ["Modo Cine", "Modo Retrato", "Modo Noche", "Fotografía de estilos"]
        },
        connectivity: ["5G", "Wi-Fi 6", "Bluetooth 5.0", "Lightning", "NFC"],
        materials: "Aluminum con Ceramic Shield",
        waterResistance: "IP68 (hasta 6 metros durante 30 minutos)",
        authentication: "Face ID",
        dimensions: "146.7 x 71.5 x 7.65 mm",
        weight: "174 g"
      },
      inStock: true,
      stockQuantity: 14,
      category: "storage",
    },
    {
      name: "iPhone 13",
      model: "iphone-13",
      storage: "512GB",
      color: "Midnight",
      condition: "A",
      price: "599.00",
      originalPrice: "799.00",
      batteryHealth: 92,
      images: [
        "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-1.jpg",
        "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-2.jpg"
      ],
      description: "iPhone 13 reacondicionado de 512GB en Midnight con almacenamiento premium.",
      specs: {
        display: {
          size: "6.1 pulgadas",
          resolution: "2532 x 1170 píxeles",
          technology: "Super Retina XDR OLED",
          pixelDensity: "460 ppp",
          features: ["HDR10", "Dolby Vision", "True Tone"]
        },
        processor: {
          chip: "A15 Bionic",
          cpu: "6 núcleos (2 de rendimiento + 4 de eficiencia)",
          gpu: "4 núcleos",
          neuralEngine: "Neural Engine de 16 núcleos"
        },
        camera: {
          main: "12MP Principal f/1.6",
          ultraWide: "12MP Ultra Gran Angular f/2.4",
          features: ["Modo Cine", "Modo Retrato", "Modo Noche", "Fotografía de estilos"]
        },
        connectivity: ["5G", "Wi-Fi 6", "Bluetooth 5.0", "Lightning", "NFC"],
        materials: "Aluminum con Ceramic Shield",
        waterResistance: "IP68 (hasta 6 metros durante 30 minutos)",
        authentication: "Face ID",
        dimensions: "146.7 x 71.5 x 7.65 mm",
        weight: "174 g"
      },
      inStock: true,
      stockQuantity: 8,
      category: "storage",
    },
    {
      name: "iPhone 13",
      model: "iphone-13",
      storage: "128GB",
      color: "Starlight",
      condition: "B",
      price: "409.00",
      originalPrice: "599.00",
      batteryHealth: 86,
      images: [
        "https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=400&h=400&fit=crop&auto=format&sat=0.4&brightness=1.1",
        "https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=400&h=400&fit=crop&auto=format&flip=h&sat=0.4&brightness=1.1"
      ],
      description: "iPhone 13 reacondicionado de 128GB en Starlight en muy buen estado.",
      specs: {
        display: {
          size: "6.1 pulgadas",
          resolution: "2532 x 1170 píxeles",
          technology: "Super Retina XDR OLED",
          pixelDensity: "460 ppp",
          features: ["HDR10", "Dolby Vision", "True Tone"]
        },
        processor: {
          chip: "A15 Bionic",
          cpu: "6 núcleos (2 de rendimiento + 4 de eficiencia)",
          gpu: "4 núcleos",
          neuralEngine: "Neural Engine de 16 núcleos"
        },
        camera: {
          main: "12MP Principal f/1.6",
          ultraWide: "12MP Ultra Gran Angular f/2.4",
          features: ["Modo Cine", "Modo Retrato", "Modo Noche", "Fotografía de estilos"]
        },
        connectivity: ["5G", "Wi-Fi 6", "Bluetooth 5.0", "Lightning", "NFC"],
        materials: "Aluminum con Ceramic Shield",
        waterResistance: "IP68 (hasta 6 metros durante 30 minutos)",
        authentication: "Face ID",
        dimensions: "146.7 x 71.5 x 7.65 mm",
        weight: "174 g"
      },
      inStock: true,
      stockQuantity: 16,
      category: "budget",
    },

    // Additional iPhone 12 variants
    {
      name: "iPhone 12",
      model: "iphone-12",
      storage: "128GB",
      color: "Black",
      condition: "A",
      price: "419.00",
      originalPrice: "569.00",
      batteryHealth: 89,
      images: [
        "https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=400&h=400&fit=crop&auto=format&sat=0.1&brightness=0.6",
        "https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=400&h=400&fit=crop&auto=format&flip=h&sat=0.1&brightness=0.6"
      ],
      description: "iPhone 12 reacondicionado de 128GB en negro con A14 Bionic y conectividad 5G.",
      specs: {
        display: {
          size: "6.1 pulgadas",
          resolution: "2532 x 1170 píxeles",
          technology: "Super Retina XDR OLED",
          pixelDensity: "460 ppp",
          features: ["HDR10", "Dolby Vision", "True Tone"]
        },
        processor: {
          chip: "A14 Bionic",
          cpu: "6 núcleos (2 de rendimiento + 4 de eficiencia)",
          gpu: "4 núcleos",
          neuralEngine: "Neural Engine de 16 núcleos"
        },
        camera: {
          main: "12MP Principal f/1.6",
          ultraWide: "12MP Ultra Gran Angular f/2.4",
          features: ["Modo Retrato", "Modo Noche", "Grabación Dolby Vision HDR"]
        },
        connectivity: ["5G", "Wi-Fi 6", "Bluetooth 5.0", "Lightning", "NFC", "MagSafe"],
        materials: "Aluminum con Ceramic Shield",
        waterResistance: "IP68 (hasta 6 metros durante 30 minutos)",
        authentication: "Face ID",
        dimensions: "146.7 x 71.5 x 7.39 mm",
        weight: "164 g"
      },
      inStock: true,
      stockQuantity: 12,
      category: "budget",
    },
    {
      name: "iPhone 12",
      model: "iphone-12",
      storage: "256GB",
      color: "White",
      condition: "A",
      price: "479.00",
      originalPrice: "649.00",
      batteryHealth: 91,
      images: [
        "https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=400&h=400&fit=crop&auto=format&sat=0.2&brightness=1.2",
        "https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=400&h=400&fit=crop&auto=format&flip=h&sat=0.2&brightness=1.2"
      ],
      description: "iPhone 12 reacondicionado de 256GB en blanco con más almacenamiento.",
      specs: {
        display: {
          size: "6.1 pulgadas",
          resolution: "2532 x 1170 píxeles",
          technology: "Super Retina XDR OLED",
          pixelDensity: "460 ppp",
          features: ["HDR10", "Dolby Vision", "True Tone"]
        },
        processor: {
          chip: "A14 Bionic",
          cpu: "6 núcleos (2 de rendimiento + 4 de eficiencia)",
          gpu: "4 núcleos",
          neuralEngine: "Neural Engine de 16 núcleos"
        },
        camera: {
          main: "12MP Principal f/1.6",
          ultraWide: "12MP Ultra Gran Angular f/2.4",
          features: ["Modo Retrato", "Modo Noche", "Grabación Dolby Vision HDR"]
        },
        connectivity: ["5G", "Wi-Fi 6", "Bluetooth 5.0", "Lightning", "NFC", "MagSafe"],
        materials: "Aluminum con Ceramic Shield",
        waterResistance: "IP68 (hasta 6 metros durante 30 minutos)",
        authentication: "Face ID",
        dimensions: "146.7 x 71.5 x 7.39 mm",
        weight: "164 g"
      },
      inStock: true,
      stockQuantity: 7,
      category: "storage",
    },
    {
      name: "iPhone 12",
      model: "iphone-12",
      storage: "64GB",
      color: "Blue",
      condition: "B",
      price: "339.00",
      originalPrice: "499.00",
      batteryHealth: 84,
      images: [
        "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-1.jpg",
        "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-2.jpg"
      ],
      description: "iPhone 12 reacondicionado de 64GB en azul en muy buen estado.",
      specs: {
        display: {
          size: "6.1 pulgadas",
          resolution: "2532 x 1170 píxeles",
          technology: "Super Retina XDR OLED",
          pixelDensity: "460 ppp",
          features: ["HDR10", "Dolby Vision", "True Tone"]
        },
        processor: {
          chip: "A14 Bionic",
          cpu: "6 núcleos (2 de rendimiento + 4 de eficiencia)",
          gpu: "4 núcleos",
          neuralEngine: "Neural Engine de 16 núcleos"
        },
        camera: {
          main: "12MP Principal f/1.6",
          ultraWide: "12MP Ultra Gran Angular f/2.4",
          features: ["Modo Retrato", "Modo Noche", "Grabación Dolby Vision HDR"]
        },
        connectivity: ["5G", "Wi-Fi 6", "Bluetooth 5.0", "Lightning", "NFC", "MagSafe"],
        materials: "Aluminum con Ceramic Shield",
        waterResistance: "IP68 (hasta 6 metros durante 30 minutos)",
        authentication: "Face ID",
        dimensions: "146.7 x 71.5 x 7.39 mm",
        weight: "164 g"
      },
      inStock: true,
      stockQuantity: 18,
      category: "budget",
    },
  ];

  await db.insert(products).values(sampleProducts);

  // Seed reviews  
  const sampleReviews = [
    {
      customerName: "María González",
      rating: 5,
      comment: "Excelente servicio. Mi iPhone 13 llegó en perfectas condiciones, exactamente como se describía. El proceso de compra fue muy sencillo y la entrega rapidísima.",
      productId: null,
      userId: null,
      verified: true,
    },
    {
      customerName: "Carlos Ruiz",
      rating: 5,
      comment: "Vendí mi iPhone viejo y el proceso fue súper transparente. La valoración fue justa y el pago llegó al día siguiente. Muy recomendable.",
      productId: null,
      userId: null,
      verified: true,
    },
    {
      customerName: "Ana Martínez",
      rating: 5,
      comment: "Perfecta relación calidad-precio. Compré un iPhone 12 Pro en grado A y está impecable. La garantía de 12 meses me da mucha tranquilidad.",
      productId: null,
      userId: null,
      verified: true,
    },
  ];

  await db.insert(reviews).values(sampleReviews);
  
  console.log('Database seeded successfully');
  } catch (error) {
    console.error('Database seeding failed:', error);
    // Don't throw - let the application continue with fallback storage
  }
}

// Stock Management Methods Implementation
export class DatabaseStorageWithStock extends DatabaseStorage {
  // Update stock quantity and log movement
  async updateStock(productId: string, quantityChange: number, movementType: string, reference?: string, reason?: string): Promise<Product | undefined> {
    // Use transaction to ensure consistency
    return await db.transaction(async (tx) => {
      // Get current product
      const [currentProduct] = await tx.select().from(products).where(eq(products.id, productId));
      if (!currentProduct) {
        throw new Error(`Product ${productId} not found`);
      }

      const newQuantity = currentProduct.stockQuantity + quantityChange;
      
      // Prevent negative stock
      if (newQuantity < 0) {
        throw new Error(`Insufficient stock. Available: ${currentProduct.stockQuantity}, Required: ${Math.abs(quantityChange)}`);
      }

      // Update product stock
      const [updatedProduct] = await tx
        .update(products)
        .set({ stockQuantity: newQuantity })
        .where(eq(products.id, productId))
        .returning();

      // Log stock movement
      await tx.insert(stockMovements).values({
        productId,
        movementType,
        quantityChange,
        newQuantity,
        reference,
        reason,
      });

      // Update stock status
      await this.updateStockStatus(productId);

      // Invalidate cache
      this.invalidateCache('getProducts');
      
      return updatedProduct;
    });
  }

  // Validate if enough stock is available
  async validateStock(productId: string, requiredQuantity: number): Promise<boolean> {
    const [product] = await db.select().from(products).where(eq(products.id, productId));
    return product ? product.stockQuantity >= requiredQuantity : false;
  }

  // Get stock movements with filtering
  async getStockMovements(productId?: string, filters?: {
    movementType?: string;
    dateFrom?: Date;
    dateTo?: Date;
    page?: number;
    pageSize?: number;
  }): Promise<{ data: StockMovement[]; total: number }> {
    const conditions = [];
    
    if (productId) {
      conditions.push(eq(stockMovements.productId, productId));
    }
    
    if (filters?.movementType) {
      conditions.push(eq(stockMovements.movementType, filters.movementType));
    }
    
    if (filters?.dateFrom) {
      conditions.push(gte(stockMovements.createdAt, filters.dateFrom));
    }
    
    if (filters?.dateTo) {
      conditions.push(lte(stockMovements.createdAt, filters.dateTo));
    }

    const page = filters?.page || 1;
    const pageSize = filters?.pageSize || 20;
    const offset = (page - 1) * pageSize;

    // Count query
    const countQuery = conditions.length > 0
      ? db.select({ count: sql<number>`count(*)` }).from(stockMovements).where(and(...conditions))
      : db.select({ count: sql<number>`count(*)` }).from(stockMovements);

    // Data query
    const dataQuery = conditions.length > 0
      ? db.select().from(stockMovements).where(and(...conditions)).orderBy(desc(stockMovements.createdAt)).limit(pageSize).offset(offset)
      : db.select().from(stockMovements).orderBy(desc(stockMovements.createdAt)).limit(pageSize).offset(offset);

    const [countResult, dataResult] = await Promise.all([countQuery, dataQuery]);

    return {
      data: dataResult,
      total: Number(countResult[0].count)
    };
  }

  // Create stock movement
  async createStockMovement(movement: InsertStockMovement): Promise<StockMovement> {
    const [stockMovement] = await db.insert(stockMovements).values(movement).returning();
    return stockMovement;
  }

  // Update stock status based on quantity and threshold
  async updateStockStatus(productId: string): Promise<void> {
    const [product] = await db.select().from(products).where(eq(products.id, productId));
    if (!product) return;

    let newStatus: string;
    if (product.stockQuantity <= 0) {
      newStatus = 'out_of_stock';
    } else if (product.stockQuantity <= product.lowStockThreshold) {
      newStatus = 'low_stock';
    } else {
      newStatus = 'in_stock';
    }

    // Update status if changed - Note: stockStatus removed from schema
    // if (product.stockStatus !== newStatus) {
    //   await db.update(products)
    //     .set({ 
    //       stockStatus: newStatus,
    //       inStock: newStatus !== 'out_of_stock'
    //     })
    //     .where(eq(products.id, productId));
    // }
  }

  // Bulk update stock quantities
  async bulkUpdateStock(updates: Array<{ productId: string; newQuantity: number; reason?: string }>): Promise<void> {
    await db.transaction(async (tx) => {
      for (const update of updates) {
        // Get current product
        const [currentProduct] = await tx.select().from(products).where(eq(products.id, update.productId));
        if (!currentProduct) continue;

        const quantityChange = update.newQuantity - currentProduct.stockQuantity;
        
        // Update product stock
        await tx.update(products)
          .set({ stockQuantity: update.newQuantity })
          .where(eq(products.id, update.productId));

        // Log stock movement
        await tx.insert(stockMovements).values({
          productId: update.productId,
          movementType: 'adjustment',
          quantityChange,
          newQuantity: update.newQuantity,
          reason: update.reason || 'Bulk stock adjustment',
        });

        // Update stock status
        await this.updateStockStatus(update.productId);
      }
    });
    
    // Invalidate cache
    this.invalidateCache('getProducts');
  }

  // Get stock summary statistics
  async getStockSummary(): Promise<{
    totalProducts: number;
    inStock: number;
    lowStock: number;
    outOfStock: number;
  }> {
    const allProducts = await db.select().from(products);
    
    return {
      totalProducts: allProducts.length,
      inStock: allProducts.filter(p => (p.stockQuantity || 0) > 0).length,
      lowStock: allProducts.filter(p => (p.stockQuantity || 0) > 0 && (p.stockQuantity || 0) <= (p.lowStockThreshold || 5)).length,
      outOfStock: allProducts.filter(p => (p.stockQuantity || 0) === 0).length,
    };
  }

  // User Notification Preferences methods
  async getUserNotificationPreferences(userId: string): Promise<UserNotificationPreferences | undefined> {
    const cacheKey = this.getCacheKey('getUserNotificationPreferences', userId);
    const cached = this.getFromCache<UserNotificationPreferences>(cacheKey);
    
    if (cached) {
      return cached;
    }
    
    const [preferences] = await db.select()
      .from(userNotificationPreferences)
      .where(eq(userNotificationPreferences.userId, userId));
    
    if (preferences) {
      this.setCache(cacheKey, preferences, 300000); // Cache for 5 minutes
      return preferences;
    }
    
    // Create default preferences if none exist
    return await this.createUserNotificationPreferences({ userId });
  }

  async createUserNotificationPreferences(preferences: InsertUserNotificationPreferences): Promise<UserNotificationPreferences> {
    const [newPreferences] = await db.insert(userNotificationPreferences)
      .values(preferences)
      .returning();
    
    this.invalidateCache('getUserNotificationPreferences');
    return newPreferences;
  }

  async updateUserNotificationPreferences(userId: string, updates: Partial<UserNotificationPreferences>): Promise<UserNotificationPreferences | undefined> {
    const [updatedPreferences] = await db.update(userNotificationPreferences)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(userNotificationPreferences.userId, userId))
      .returning();
    
    this.invalidateCache('getUserNotificationPreferences');
    return updatedPreferences;
  }

  // Notifications methods
  async getNotifications(userId: string, filters?: {
    type?: string;
    isRead?: boolean;
    limit?: number;
    offset?: number;
    sortBy?: 'newest' | 'oldest';
  }): Promise<{ data: Notification[]; total: number; unreadCount: number }> {
    const limit = filters?.limit || 20;
    const offset = filters?.offset || 0;
    const sortBy = filters?.sortBy || 'newest';
    
    const conditions: any[] = [eq(notifications.userId, userId)];
    
    if (filters?.type) {
      conditions.push(eq(notifications.type, filters.type));
    }
    
    if (filters?.isRead !== undefined) {
      conditions.push(eq(notifications.isRead, filters.isRead));
    }
    
    // Get notifications with pagination
    const orderBy = sortBy === 'newest' ? desc(notifications.createdAt) : asc(notifications.createdAt);
    
    const [notificationResults, totalCount, unreadCount] = await Promise.all([
      db.select()
        .from(notifications)
        .where(and(...conditions))
        .orderBy(orderBy)
        .limit(limit)
        .offset(offset),
      
      db.select({ count: sql<number>`count(*)` })
        .from(notifications)
        .where(and(...conditions))
        .then(result => Number(result[0]?.count || 0)),
      
      db.select({ count: sql<number>`count(*)` })
        .from(notifications)
        .where(and(
          eq(notifications.userId, userId),
          eq(notifications.isRead, false)
        ))
        .then(result => Number(result[0]?.count || 0))
    ]);
    
    return {
      data: notificationResults,
      total: totalCount,
      unreadCount
    };
  }

  // Helper methods for notification triggers
  async getUsersWithProductInWishlist(productId: string): Promise<{ userId: string }[]> {
    try {
      const result = await db.select({ userId: wishlist.userId })
        .from(wishlist)
        .where(eq(wishlist.productId, productId));
      return result;
    } catch (error) {
      console.error('Error getting users with product in wishlist:', error);
      return [];
    }
  }

  async getUsersWithNotificationPreference(preference: string, value: boolean): Promise<{ userId: string }[]> {
    try {
      // Build the condition dynamically based on the preference type
      let whereCondition;
      
      switch (preference) {
        case 'newProductAlerts':
          whereCondition = eq(userNotificationPreferences.newProductAlerts, value);
          break;
        case 'priceDropAlerts':
          whereCondition = eq(userNotificationPreferences.priceDropAlerts, value);
          break;
        case 'stockAlerts':
          whereCondition = eq(userNotificationPreferences.stockAlerts, value);
          break;
        case 'orderUpdates':
          whereCondition = eq(userNotificationPreferences.orderUpdates, value);
          break;
        case 'marketingEmails':
          whereCondition = eq(userNotificationPreferences.marketingEmails, value);
          break;
        default:
          console.warn(`Unknown notification preference: ${preference}`);
          return [];
      }

      const result = await db.select({ userId: userNotificationPreferences.userId })
        .from(userNotificationPreferences)
        .where(whereCondition);
      return result;
    } catch (error) {
      console.error('Error getting users with notification preference:', error);
      return [];
    }
  }

  async createBulkNotifications(notificationData: InsertNotification[]): Promise<Notification[]> {
    try {
      if (notificationData.length === 0) {
        return [];
      }

      const result = await db.insert(notifications).values(notificationData).returning();
      
      // Invalidate cache for all affected users
      this.invalidateCache('getNotifications');
      this.invalidateCache('getUnreadNotificationCount');
      
      return result;
    } catch (error) {
      console.error('Error creating bulk notifications:', error);
      throw error;
    }
  }

  async createNotification(notification: InsertNotification): Promise<Notification> {
    const [newNotification] = await db.insert(notifications)
      .values(notification)
      .returning();
    
    this.invalidateCache('getNotifications');
    this.invalidateCache('getUnreadNotificationCount');
    return newNotification;
  }

  async markNotificationAsRead(notificationId: string, userId: string): Promise<boolean> {
    const result = await db.update(notifications)
      .set({ 
        isRead: true, 
        readAt: new Date() 
      })
      .where(and(
        eq(notifications.id, notificationId),
        eq(notifications.userId, userId)
      ))
      .returning();
    
    if (result.length > 0) {
      this.invalidateCache('getNotifications');
      this.invalidateCache('getUnreadNotificationCount');
      return true;
    }
    
    return false;
  }

  async markAllNotificationsAsRead(userId: string): Promise<boolean> {
    const result = await db.update(notifications)
      .set({ 
        isRead: true, 
        readAt: new Date() 
      })
      .where(and(
        eq(notifications.userId, userId),
        eq(notifications.isRead, false)
      ))
      .returning();
    
    this.invalidateCache('getNotifications');
    this.invalidateCache('getUnreadNotificationCount');
    return result.length > 0;
  }

  async deleteNotification(notificationId: string, userId: string): Promise<boolean> {
    const result = await db.delete(notifications)
      .where(and(
        eq(notifications.id, notificationId),
        eq(notifications.userId, userId)
      ))
      .returning();
    
    if (result.length > 0) {
      this.invalidateCache('getNotifications');
      this.invalidateCache('getUnreadNotificationCount');
      return true;
    }
    
    return false;
  }

  async getUnreadNotificationCount(userId: string): Promise<number> {
    const cacheKey = this.getCacheKey('getUnreadNotificationCount', userId);
    const cached = this.getFromCache<number>(cacheKey);
    
    if (cached !== null) {
      return cached;
    }
    
    const result = await db.select({ count: sql<number>`count(*)` })
      .from(notifications)
      .where(and(
        eq(notifications.userId, userId),
        eq(notifications.isRead, false)
      ));
    
    const count = Number(result[0]?.count || 0);
    this.setCache(cacheKey, count, 60000); // Cache for 1 minute
    return count;
  }

  // Notification Templates methods
  async getNotificationTemplates(filters?: { type?: string; isActive?: boolean }): Promise<NotificationTemplate[]> {
    const cacheKey = this.getCacheKey('getNotificationTemplates', filters);
    const cached = this.getFromCache<NotificationTemplate[]>(cacheKey);
    
    if (cached) {
      return cached;
    }
    
    const conditions: any[] = [];
    
    if (filters?.type) {
      conditions.push(eq(notificationTemplates.type, filters.type));
    }
    
    if (filters?.isActive !== undefined) {
      conditions.push(eq(notificationTemplates.isActive, filters.isActive));
    }
    
    const templates = await db.select()
      .from(notificationTemplates)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(notificationTemplates.createdAt));
    
    this.setCache(cacheKey, templates, 300000); // Cache for 5 minutes
    return templates;
  }

  async getNotificationTemplate(id: string): Promise<NotificationTemplate | undefined> {
    const [template] = await db.select()
      .from(notificationTemplates)
      .where(eq(notificationTemplates.id, id));
    
    return template;
  }

  async getNotificationTemplateByType(type: string): Promise<NotificationTemplate | undefined> {
    const cacheKey = this.getCacheKey('getNotificationTemplateByType', type);
    const cached = this.getFromCache<NotificationTemplate>(cacheKey);
    
    if (cached) {
      return cached;
    }
    
    const [template] = await db.select()
      .from(notificationTemplates)
      .where(and(
        eq(notificationTemplates.type, type),
        eq(notificationTemplates.isActive, true)
      ));
    
    if (template) {
      this.setCache(cacheKey, template, 300000); // Cache for 5 minutes
    }
    
    return template;
  }

  async createNotificationTemplate(template: InsertNotificationTemplate): Promise<NotificationTemplate> {
    const [newTemplate] = await db.insert(notificationTemplates)
      .values(template)
      .returning();
    
    this.invalidateCache('getNotificationTemplates');
    this.invalidateCache('getNotificationTemplateByType');
    return newTemplate;
  }

  async updateNotificationTemplate(id: string, updates: Partial<NotificationTemplate>): Promise<NotificationTemplate | undefined> {
    const [updatedTemplate] = await db.update(notificationTemplates)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(notificationTemplates.id, id))
      .returning();
    
    this.invalidateCache('getNotificationTemplates');
    this.invalidateCache('getNotificationTemplateByType');
    return updatedTemplate;
  }

  async deleteNotificationTemplate(id: string): Promise<boolean> {
    const result = await db.delete(notificationTemplates)
      .where(eq(notificationTemplates.id, id))
      .returning();
    
    if (result.length > 0) {
      this.invalidateCache('getNotificationTemplates');
      this.invalidateCache('getNotificationTemplateByType');
      return true;
    }
    
    return false;
  }

  // Notification Analytics methods
  async getNotificationStats(fromDate: Date, toDate: Date): Promise<{
    totalNotifications: number;
    deliveredNotifications: number;
    readNotifications: number;
    deliveryRate: number;
    readRate: number;
    notificationsByType: Array<{ type: string; count: number }>;
    notificationTrends: Array<{ date: string; sent: number; read: number }>;
  }> {
    const cacheKey = this.getCacheKey('getNotificationStats', { fromDate, toDate });
    const cached = this.getFromCache<any>(cacheKey);
    
    if (cached) {
      return cached;
    }
    
    const dateCondition = and(
      gte(notifications.createdAt, fromDate),
      lte(notifications.createdAt, toDate)
    );
    
    const [totalStats, typeStats, trendStats] = await Promise.all([
      // Total statistics
      db.select({
        total: sql<number>`count(*)`,
        delivered: sql<number>`count(*) filter (where ${notifications.isDelivered} = true)`,
        read: sql<number>`count(*) filter (where ${notifications.isRead} = true)`
      })
        .from(notifications)
        .where(dateCondition),
      
      // Notifications by type
      db.select({
        type: notifications.type,
        count: sql<number>`count(*)`
      })
        .from(notifications)
        .where(dateCondition)
        .groupBy(notifications.type)
        .orderBy(desc(sql`count(*)`)),
      
      // Daily trends
      db.select({
        date: sql<string>`date(${notifications.createdAt})`,
        sent: sql<number>`count(*)`,
        read: sql<number>`count(*) filter (where ${notifications.isRead} = true)`
      })
        .from(notifications)
        .where(dateCondition)
        .groupBy(sql`date(${notifications.createdAt})`)
        .orderBy(sql`date(${notifications.createdAt})`)
    ]);
    
    const stats = totalStats[0];
    const total = Number(stats?.total || 0);
    const delivered = Number(stats?.delivered || 0);
    const read = Number(stats?.read || 0);
    
    const result = {
      totalNotifications: total,
      deliveredNotifications: delivered,
      readNotifications: read,
      deliveryRate: total > 0 ? (delivered / total) * 100 : 0,
      readRate: delivered > 0 ? (read / delivered) * 100 : 0,
      notificationsByType: typeStats.map(t => ({
        type: t.type,
        count: Number(t.count)
      })),
      notificationTrends: trendStats.map(t => ({
        date: t.date,
        sent: Number(t.sent),
        read: Number(t.read)
      }))
    };
    
    this.setCache(cacheKey, result, 300000); // Cache for 5 minutes
    return result;
  }

  // Bulk notification methods implementation above

  async getUsersForNotificationType(type: string, filters?: { hasProduct?: string; inWishlist?: string }): Promise<User[]> {
    let query: any = db.select().from(users);
    
    // Join with notification preferences
    const conditions: any[] = [];
    
    // Join with user preferences to check if notifications are enabled
    query = query.leftJoin(
      userNotificationPreferences,
      eq(users.id, userNotificationPreferences.userId)
    );
    
    // Check notification preferences based on type
    switch (type) {
      case 'new_product':
        conditions.push(
          or(
            eq(userNotificationPreferences.newProductAlerts, true),
            sql`${userNotificationPreferences.userId} IS NULL` // Default to true if no preferences
          )
        );
        break;
      case 'price_drop':
        conditions.push(
          or(
            eq(userNotificationPreferences.priceDropAlerts, true),
            sql`${userNotificationPreferences.userId} IS NULL`
          )
        );
        break;
      case 'stock_alert':
        conditions.push(
          or(
            eq(userNotificationPreferences.stockAlerts, true),
            sql`${userNotificationPreferences.userId} IS NULL`
          )
        );
        break;
      case 'order_update':
        conditions.push(
          or(
            eq(userNotificationPreferences.orderUpdates, true),
            sql`${userNotificationPreferences.userId} IS NULL`
          )
        );
        break;
      case 'promotion':
        conditions.push(
          or(
            eq(userNotificationPreferences.marketingEmails, true),
            sql`${userNotificationPreferences.userId} IS NULL`
          )
        );
        break;
      default:
        // For system notifications, include all users
        break;
    }
    
    // Additional filters
    if (filters?.inWishlist) {
      query = query.innerJoin(
        wishlist,
        and(
          eq(users.id, wishlist.userId),
          eq(wishlist.productId, filters.inWishlist)
        )
      );
    }
    
    if (conditions.length > 0) {
  query = query.where(and(...conditions));
    }
    
    const result = await query;
    return result as User[];
  }

  // Renting Plans methods
  async getRentingPlans(filters?: { isActive?: boolean }): Promise<RentingPlan[]> {
  let query: any = db.select().from(rentingPlans);
    
    if (filters?.isActive !== undefined) {
      query = query.where(eq(rentingPlans.isActive, filters.isActive));
    }
    
    const plans = await query.orderBy(asc(rentingPlans.displayOrder));
    return plans;
  }

  async getRentingPlan(id: string): Promise<RentingPlan | undefined> {
    const plan = await db.select().from(rentingPlans).where(eq(rentingPlans.id, id));
    return plan[0];
  }

  async createRentingPlan(plan: InsertRentingPlan): Promise<RentingPlan> {
    const newPlan = await db.insert(rentingPlans).values(plan).returning();
    return newPlan[0];
  }

  async updateRentingPlan(id: string, plan: Partial<RentingPlan>): Promise<RentingPlan | undefined> {
    const updated = await db.update(rentingPlans).set(plan).where(eq(rentingPlans.id, id)).returning();
    return updated[0];
  }

  // Subscriptions methods
  async getSubscription(id: string): Promise<Subscription | undefined> {
    const subscription = await db.select().from(subscriptions).where(eq(subscriptions.id, id));
    return subscription[0];
  }

  async getSubscriptionsByUser(userId: string): Promise<Subscription[]> {
    const userSubscriptions = await db.select().from(subscriptions)
      .where(eq(subscriptions.userId, userId))
      .orderBy(desc(subscriptions.createdAt));
    return userSubscriptions;
  }

  async getAllSubscriptions(): Promise<Subscription[]> {
    const allSubscriptions = await db.select().from(subscriptions)
      .orderBy(desc(subscriptions.createdAt));
    return allSubscriptions;
  }

  async createSubscription(subscription: InsertSubscription): Promise<Subscription> {
    const newSubscription = await db.insert(subscriptions).values(subscription).returning();
    return newSubscription[0];
  }

  async updateSubscription(id: string, subscription: Partial<Subscription>): Promise<Subscription | undefined> {
    const updated = await db.update(subscriptions)
      .set({ ...subscription, updatedAt: new Date() })
      .where(eq(subscriptions.id, id))
      .returning();
    return updated[0];
  }

  async cancelSubscription(id: string, cancelAtPeriodEnd: boolean): Promise<Subscription | undefined> {
    const updated = await db.update(subscriptions)
      .set({ 
        cancelAtPeriodEnd, 
        status: cancelAtPeriodEnd ? 'active' : 'cancelled',
        updatedAt: new Date() 
      })
      .where(eq(subscriptions.id, id))
      .returning();
    return updated[0];
  }

  // Enterprise Requests methods
  async getEnterpriseRequest(id: string): Promise<EnterpriseRequest | undefined> {
    const request = await db.select().from(enterpriseRequests).where(eq(enterpriseRequests.id, id));
    return request[0];
  }

  async getAllEnterpriseRequests(filters?: { status?: string }): Promise<EnterpriseRequest[]> {
  let query: any = db.select().from(enterpriseRequests);
    
    if (filters?.status) {
      query = query.where(eq(enterpriseRequests.status, filters.status));
    }
    
    const requests = await query.orderBy(desc(enterpriseRequests.createdAt));
    return requests;
  }

  async createEnterpriseRequest(request: InsertEnterpriseRequest): Promise<EnterpriseRequest> {
    const newRequest = await db.insert(enterpriseRequests).values(request).returning();
    return newRequest[0];
  }

  async updateEnterpriseRequest(id: string, request: Partial<EnterpriseRequest>): Promise<EnterpriseRequest | undefined> {
    const updated = await db.update(enterpriseRequests)
      .set({ ...request, updatedAt: new Date() })
      .where(eq(enterpriseRequests.id, id))
      .returning();
    return updated[0];
  }

  // Enterprise Quotes methods
  async getEnterpriseQuote(id: string): Promise<EnterpriseQuote | undefined> {
    const quote = await db.select().from(enterpriseQuotes).where(eq(enterpriseQuotes.id, id));
    return quote[0];
  }

  async getEnterpriseQuotesByRequest(requestId: string): Promise<EnterpriseQuote[]> {
    const quotes = await db.select().from(enterpriseQuotes)
      .where(eq(enterpriseQuotes.enterpriseRequestId, requestId))
      .orderBy(desc(enterpriseQuotes.createdAt));
    return quotes;
  }

  async getAllEnterpriseQuotes(filters?: { status?: string; companyName?: string }): Promise<EnterpriseQuote[]> {
  let query: any = db.select().from(enterpriseQuotes);
    
    const conditions = [];
    if (filters?.status) {
      conditions.push(eq(enterpriseQuotes.status, filters.status));
    }
    if (filters?.companyName) {
      conditions.push(ilike(enterpriseQuotes.companyName, `%${filters.companyName}%`));
    }
    
    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }
    
    const quotes = await query.orderBy(desc(enterpriseQuotes.createdAt));
    return quotes;
  }

  async createEnterpriseQuote(quote: InsertEnterpriseQuote): Promise<EnterpriseQuote> {
    const newQuote = await db.insert(enterpriseQuotes).values(quote).returning();
    return newQuote[0];
  }

  async updateEnterpriseQuote(id: string, quote: Partial<EnterpriseQuote>): Promise<EnterpriseQuote | undefined> {
    const updated = await db.update(enterpriseQuotes)
      .set({ ...quote, updatedAt: new Date() })
      .where(eq(enterpriseQuotes.id, id))
      .returning();
    return updated[0];
  }

  async generateQuoteNumber(): Promise<string> {
    const prefix = "EQ";
    const date = new Date();
    const year = date.getFullYear().toString().substr(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    
    const existingQuotes = await db.select().from(enterpriseQuotes)
      .where(like(enterpriseQuotes.quoteNumber, `${prefix}-${year}${month}%`))
      .orderBy(desc(enterpriseQuotes.quoteNumber));
    
    let sequence = 1;
    if (existingQuotes.length > 0) {
      const lastNumber = existingQuotes[0].quoteNumber;
      const lastSequence = parseInt(lastNumber.split('-')[1].substr(4));
      sequence = lastSequence + 1;
    }
    
    const sequenceStr = sequence.toString().padStart(4, '0');
    return `${prefix}-${year}${month}${sequenceStr}`;
  }

  // Analytics methods
  async getDashboardStats() {
    const now = new Date();
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
    
    // Get ALL orders (for counts and status breakdown)
    const allOrders = await db.select().from(orders).orderBy(desc(orders.createdAt));
    const totalOrders = allOrders.length;
    
    // Get PAID orders only (for revenue calculations)
    const paidOrders = allOrders.filter(o => o.paymentStatus === 'paid');
    const totalRevenue = paidOrders.reduce((sum, order) => sum + parseFloat(order.total), 0);
    
    // Current month stats (revenue from paid orders only)
    const currentMonthPaidOrders = paidOrders.filter(o => new Date(o.createdAt!) >= currentMonthStart);
    const currentMonthRevenue = currentMonthPaidOrders.reduce((sum, order) => sum + parseFloat(order.total), 0);
    
    // Current month order count (all statuses)
    const currentMonthOrders = allOrders.filter(o => new Date(o.createdAt!) >= currentMonthStart);
    const currentMonthOrderCount = currentMonthOrders.length;
    
    // Previous month stats (revenue from paid orders only)
    const lastMonthPaidOrders = paidOrders.filter(o => {
      const date = new Date(o.createdAt!);
      return date >= lastMonthStart && date <= lastMonthEnd;
    });
    const lastMonthRevenue = lastMonthPaidOrders.reduce((sum, order) => sum + parseFloat(order.total), 0);
    
    // Previous month order count (all statuses)
    const lastMonthOrders = allOrders.filter(o => {
      const date = new Date(o.createdAt!);
      return date >= lastMonthStart && date <= lastMonthEnd;
    });
    const lastMonthOrderCount = lastMonthOrders.length;
    
    // Growth calculations (month-over-month)
    const revenueGrowth = lastMonthRevenue > 0 
      ? ((currentMonthRevenue - lastMonthRevenue) / lastMonthRevenue) * 100 
      : currentMonthRevenue > 0 ? 100 : 0;
    const ordersGrowth = lastMonthOrderCount > 0 
      ? ((currentMonthOrderCount - lastMonthOrderCount) / lastMonthOrderCount) * 100 
      : currentMonthOrderCount > 0 ? 100 : 0;
    
    // Average order value
    const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
    
    // Total products and users
    const allProducts = await db.select().from(products);
    const totalProducts = allProducts.length;
    
    const allUsers = await db.select().from(users);
    const totalUsers = allUsers.length;
    
    // Top selling products (aggregate from PAID order items only for accurate revenue)
    const productSales = new Map<string, { name: string; quantity: number; revenue: number }>();
    
    for (const order of paidOrders) {
      const items = order.items as any;
      if (Array.isArray(items)) {
        for (const item of items) {
          const productId = item.productId || item.id;
          const productName = item.name || 'Unknown Product';
          const quantity = item.quantity || 1;
          const price = parseFloat(item.price || '0');
          
          if (productSales.has(productId)) {
            const existing = productSales.get(productId)!;
            existing.quantity += quantity;
            existing.revenue += price * quantity;
          } else {
            productSales.set(productId, {
              name: productName,
              quantity: quantity,
              revenue: price * quantity
            });
          }
        }
      }
    }
    
    const topSellingProducts = Array.from(productSales.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5)
      .map(p => ({
        productName: p.name,
        totalSold: p.quantity,
        revenue: p.revenue
      }));
    
    // Recent orders (all statuses, already sorted by desc)
    const recentOrders = allOrders.slice(0, 10);
    
    // Sales by month (last 6 months) - revenue from paid orders only
    const salesByMonth = [];
    for (let i = 5; i >= 0; i--) {
      const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthPaidOrders = paidOrders.filter(o => {
        const orderDate = new Date(o.createdAt!);
        return orderDate.getMonth() === monthDate.getMonth() && 
               orderDate.getFullYear() === monthDate.getFullYear();
      });
      const monthAllOrders = allOrders.filter(o => {
        const orderDate = new Date(o.createdAt!);
        return orderDate.getMonth() === monthDate.getMonth() && 
               orderDate.getFullYear() === monthDate.getFullYear();
      });
      
      salesByMonth.push({
        month: monthDate.toLocaleDateString('es-ES', { month: 'short', year: 'numeric' }),
        revenue: monthPaidOrders.reduce((sum, order) => sum + parseFloat(order.total), 0),
        orders: monthAllOrders.length
      });
    }
    
    // Products by category
    const productsByCategory = allProducts.reduce((acc, p) => {
      const category = p.category || 'Sin categoría';
      const existing = acc.find(c => c.category === category);
      if (existing) {
        existing.count++;
      } else {
        acc.push({ category, count: 1 });
      }
      return acc;
    }, [] as Array<{ category: string; count: number }>);
    
    // Orders by status
    const ordersByStatus = allOrders.reduce((acc, o) => {
      const status = o.status || 'pending';
      const existing = acc.find(s => s.status === status);
      if (existing) {
        existing.count++;
      } else {
        acc.push({ status, count: 1 });
      }
      return acc;
    }, [] as Array<{ status: string; count: number }>);
    
    return {
      totalRevenue,
      totalOrders,
      totalProducts,
      totalUsers,
      revenueGrowth,
      ordersGrowth,
      avgOrderValue,
      topSellingProducts,
      recentOrders,
      salesByMonth,
      productsByCategory,
      ordersByStatus
    };
  }

  // Shipping Methods
  async getShippingMethods(region?: string): Promise<ShippingMethod[]> {
    if (region) {
      return db.select()
        .from(shippingMethods)
        .where(
          and(
            eq(shippingMethods.isActive, true),
            or(
              eq(shippingMethods.region, region),
              eq(shippingMethods.region, 'both')
            )
          )
        )
        .orderBy(asc(shippingMethods.displayOrder));
    }
    return db.select()
      .from(shippingMethods)
      .where(eq(shippingMethods.isActive, true))
      .orderBy(asc(shippingMethods.displayOrder));
  }

  async getShippingMethod(id: string): Promise<ShippingMethod | undefined> {
    const [method] = await db.select()
      .from(shippingMethods)
      .where(eq(shippingMethods.id, id))
      .limit(1);
    return method;
  }

  async getAllShippingMethods(): Promise<ShippingMethod[]> {
    return db.select()
      .from(shippingMethods)
      .orderBy(asc(shippingMethods.displayOrder));
  }

  async createShippingMethod(data: InsertShippingMethod): Promise<ShippingMethod> {
    const [method] = await db.insert(shippingMethods).values(data).returning();
    return method;
  }

  async updateShippingMethod(id: string, data: Partial<ShippingMethod>): Promise<ShippingMethod | undefined> {
    const [method] = await db.update(shippingMethods)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(shippingMethods.id, id))
      .returning();
    return method;
  }

  async deleteShippingMethod(id: string): Promise<boolean> {
    const result = await db.delete(shippingMethods)
      .where(eq(shippingMethods.id, id));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  // Payment Methods
  async getPaymentMethods(region?: string): Promise<PaymentMethod[]> {
    if (region) {
      return db.select()
        .from(paymentMethods)
        .where(
          and(
            eq(paymentMethods.isActive, true),
            or(
              eq(paymentMethods.region, region),
              eq(paymentMethods.region, 'both')
            )
          )
        )
        .orderBy(asc(paymentMethods.displayOrder));
    }
    return db.select()
      .from(paymentMethods)
      .where(eq(paymentMethods.isActive, true))
      .orderBy(asc(paymentMethods.displayOrder));
  }

  async getPaymentMethod(id: string): Promise<PaymentMethod | undefined> {
    const [method] = await db.select()
      .from(paymentMethods)
      .where(eq(paymentMethods.id, id))
      .limit(1);
    return method;
  }

  async getAllPaymentMethods(): Promise<PaymentMethod[]> {
    return db.select()
      .from(paymentMethods)
      .orderBy(asc(paymentMethods.displayOrder));
  }

  async createPaymentMethod(data: InsertPaymentMethod): Promise<PaymentMethod> {
    const [method] = await db.insert(paymentMethods).values(data).returning();
    return method;
  }

  async updatePaymentMethod(id: string, data: Partial<PaymentMethod>): Promise<PaymentMethod | undefined> {
    const [method] = await db.update(paymentMethods)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(paymentMethods.id, id))
      .returning();
    return method;
  }

  async deletePaymentMethod(id: string): Promise<boolean> {
    const result = await db.delete(paymentMethods)
      .where(eq(paymentMethods.id, id));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  // Trade-In Pricing Configuration methods
  async getPricingConfigByModel(deviceModel: string): Promise<TradeInPricingConfig | null> {
    const [config] = await db.select()
      .from(tradeInPricingConfig)
      .where(eq(tradeInPricingConfig.deviceModel, deviceModel))
      .limit(1);
    return config || null;
  }

  async getAllPricingConfigs(): Promise<TradeInPricingConfig[]> {
    return db.select()
      .from(tradeInPricingConfig)
      .where(eq(tradeInPricingConfig.isActive, true))
      .orderBy(asc(tradeInPricingConfig.displayName));
  }

  async updatePricingConfig(id: string, data: Partial<TradeInPricingConfig>): Promise<TradeInPricingConfig | undefined> {
    const [config] = await db.update(tradeInPricingConfig)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(tradeInPricingConfig.id, id))
      .returning();
    return config;
  }

  // Image Mappings for iPhone Models
  private imageMappings: Map<string, { model: string; color: string; images: string[] }> = new Map();

  private getImageMappingKey(model: string, color: string): string {
    return `${model}::${color}`.toLowerCase();
  }

  async getAllImageMappings(): Promise<Array<{ model: string; color: string; images: string[]; affectedProducts: number }>> {
    const mappingsArray = Array.from(this.imageMappings.values());
    const result = [];

    for (const mapping of mappingsArray) {
      // Count products affected by this mapping
      const products = await this.getProducts();
      const affectedProducts = products.filter(
        (p) => p.model === mapping.model && p.color === mapping.color
      ).length;

      result.push({
        ...mapping,
        affectedProducts,
      });
    }

    return result;
  }

  async saveImageMapping(model: string, color: string, images: string[]): Promise<{ affectedProducts: number }> {
    const key = this.getImageMappingKey(model, color);
    this.imageMappings.set(key, { model, color, images });

    // Apply to all existing products with this model+color
    const products = await this.getProducts();
    let affectedCount = 0;

    for (const product of products) {
      if (product.model === model && product.color === color) {
        await this.updateProduct(product.id, { images });
        affectedCount++;
      }
    }

    return { affectedProducts: affectedCount };
  }

  async deleteImageMapping(model: string, color: string): Promise<void> {
    const key = this.getImageMappingKey(model, color);
    this.imageMappings.delete(key);
  }

  async getImageMapping(model: string, color: string): Promise<string[] | null> {
    const key = this.getImageMappingKey(model, color);
    const mapping = this.imageMappings.get(key);
    return mapping ? mapping.images : null;
  }
}

// Create storage instance - always use DatabaseStorage (with PostgreSQL session store)
// If database connection fails, the error will be caught at startup
export const storage = new DatabaseStorageWithStock();
