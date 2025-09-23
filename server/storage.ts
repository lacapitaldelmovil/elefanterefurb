import { type User, type InsertUser, type Product, type InsertProduct, type TradeIn, type InsertTradeIn, type Order, type InsertOrder, type Review, type InsertReview, type ReviewVote, type InsertReviewVote, type Wishlist, type InsertWishlist } from "@shared/schema";
import { users, products, tradeIns, orders, reviews, reviewVotes, wishlist } from "@shared/schema";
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
  getProducts(filters?: { 
    model?: string; 
    condition?: string; 
    category?: string; 
    priceRange?: string;
    search?: string;
    storage?: string;
    color?: string;
  }): Promise<Product[]>;
  getProduct(id: string): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: string, product: Partial<Product>): Promise<Product | undefined>;

  // Trade-ins
  getTradeIn(id: string): Promise<TradeIn | undefined>;
  createTradeIn(tradeIn: InsertTradeIn): Promise<TradeIn>;
  updateTradeIn(id: string, tradeIn: Partial<TradeIn>): Promise<TradeIn | undefined>;
  getTradeInByEmail(email: string): Promise<TradeIn[]>;
  getTradeInsByUser(userId: string): Promise<TradeIn[]>;

  // Orders
  getOrder(id: string): Promise<Order | undefined>;
  createOrder(order: InsertOrder): Promise<Order>;
  updateOrder(id: string, order: Partial<Order>): Promise<Order | undefined>;
  getOrdersByEmail(email: string): Promise<Order[]>;
  getOrdersByUser(userId: string): Promise<Order[]>;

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
}

const PostgresSessionStore = connectPg(session);

export class DatabaseStorage implements IStorage {
  sessionStore: session.Store;
  private cache = new Map<string, { data: any; timestamp: number; ttl: number }>();
  private readonly MAX_CACHE_SIZE = 1000; // Memory cap to prevent memory issues

  constructor() {
    this.sessionStore = new PostgresSessionStore({ 
      pool, 
      createTableIfMissing: true 
    });
  }

  private getCacheKey(method: string, params: any): string {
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

  private getFromCache<T>(key: string): T | null {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < cached.ttl) {
      return cached.data;
    }
    if (cached) {
      this.cache.delete(key); // Expired
    }
    return null;
  }

  private setCache(key: string, data: any, ttlMs = 30000): void {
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

  private invalidateCache(pattern: string): void {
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
    
    const conditions: any[] = [eq(products.inStock, true)];
    
    if (filters?.model) {
      conditions.push(eq(products.model, filters.model));
    }
    if (filters?.condition) {
      conditions.push(eq(products.condition, filters.condition));
    }
    if (filters?.category) {
      conditions.push(eq(products.category, filters.category));
    }
    if (filters?.storage) {
      conditions.push(eq(products.storage, filters.storage));
    }
    if (filters?.color) {
      conditions.push(eq(products.color, filters.color));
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
    // Handle price filtering - either legacy priceRange or new minPrice/maxPrice
    if (filters?.priceRange) {
      const priceRanges = {
        low: [0, 400],
        mid: [400, 600],
        high: [600, 99999]
      };
      const range = priceRanges[filters.priceRange as keyof typeof priceRanges];
      if (range) {
        conditions.push(gte(products.price, String(range[0])));
        conditions.push(lt(products.price, String(range[1])));
      }
    } else {
      // New dynamic price range filtering
      if (filters?.minPrice !== undefined) {
        conditions.push(gte(products.price, String(filters.minPrice)));
      }
      if (filters?.maxPrice !== undefined) {
        conditions.push(lte(products.price, String(filters.maxPrice)));
      }
    }
    
    // Build orderBy clause based on sorting
    let orderByClause;
    if (filters?.sortBy) {
      switch (filters.sortBy) {
        case 'price-asc':
          orderByClause = asc(products.price);
          break;
        case 'price-desc':
          orderByClause = desc(products.price);
          break;
        case 'name':
          orderByClause = asc(products.name);
          break;
        case 'condition':
          orderByClause = asc(products.condition);
          break;
        case 'battery':
          orderByClause = desc(products.batteryHealth);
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

  // Trade-ins
  async getTradeIn(id: string): Promise<TradeIn | undefined> {
    const [tradeIn] = await db.select().from(tradeIns).where(eq(tradeIns.id, id));
    return tradeIn;
  }

  async getTradeInsByUser(userId: string): Promise<TradeIn[]> {
    return await db.select().from(tradeIns).where(eq(tradeIns.userId, userId)).orderBy(desc(tradeIns.createdAt));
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

  async getAllTradeIns(): Promise<TradeIn[]> {
    const allTradeIns = await db.select().from(tradeIns);
    return allTradeIns;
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
}

export class MemStorage implements IStorage {
  private products: Map<string, Product> = new Map();
  private tradeIns: Map<string, TradeIn> = new Map();
  private orders: Map<string, Order> = new Map();
  private reviews: Map<string, Review> = new Map();
  private reviewVotes: Map<string, ReviewVote> = new Map();
  private wishlist: Map<string, Wishlist> = new Map();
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
    // Seed products
    const sampleProducts: Product[] = [
      {
        id: "1",
        name: "iPhone 14 Pro",
        model: "iphone-14-pro",
        storage: "128GB",
        color: "Space Black",
        condition: "A",
        price: "649.00",
        originalPrice: "999.00",
        batteryHealth: 95,
        images: ["https://images.unsplash.com/photo-1678685888221-cda773a3dcdb?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=400"],
        description: "iPhone 14 Pro reacondicionado en excelente estado con garantía de 12 meses",
        specs: {
          display: "6.1 pulgadas Super Retina XDR",
          chip: "A16 Bionic",
          camera: "Sistema de cámara Pro de 48MP"
        },
        inStock: true,
        category: "cameras",
        createdAt: new Date(),
      },
      {
        id: "2",
        name: "iPhone 13",
        model: "iphone-13",
        storage: "256GB",
        color: "Blue",
        condition: "B",
        price: "449.00",
        originalPrice: "699.00",
        batteryHealth: 88,
        images: ["https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?auto=format&fit=crop&w=400&h=400"],
        description: "iPhone 13 reacondicionado en muy buen estado",
        specs: {
          display: "6.1 pulgadas Super Retina XDR",
          chip: "A15 Bionic",
          camera: "Sistema de cámara dual de 12MP"
        },
        inStock: true,
        category: "budget",
        createdAt: new Date(),
      },
      {
        id: "3",
        name: "iPhone 12",
        model: "iphone-12",
        storage: "128GB",
        color: "White",
        condition: "A",
        price: "379.00",
        originalPrice: "599.00",
        batteryHealth: 92,
        images: ["https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?auto=format&fit=crop&w=400&h=400"],
        description: "iPhone 12 reacondicionado en excelente estado",
        specs: {
          display: "6.1 pulgadas Super Retina XDR",
          chip: "A14 Bionic",
          camera: "Sistema de cámara dual de 12MP"
        },
        inStock: true,
        category: "parents",
        createdAt: new Date(),
      },
      {
        id: "4",
        name: "iPhone SE",
        model: "iphone-se",
        storage: "64GB",
        color: "Black",
        condition: "C",
        price: "249.00",
        originalPrice: "429.00",
        batteryHealth: 82,
        images: ["https://images.unsplash.com/photo-1556656793-08538906a9f8?auto=format&fit=crop&w=400&h=400"],
        description: "iPhone SE reacondicionado en buen estado",
        specs: {
          display: "4.7 pulgadas Retina HD",
          chip: "A15 Bionic",
          camera: "Cámara de 12MP"
        },
        inStock: true,
        category: "budget",
        createdAt: new Date(),
      },
    ];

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

    return products.filter(p => p.inStock);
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
      originalPrice: insertProduct.originalPrice ?? null,
      description: insertProduct.description ?? null,
      specs: insertProduct.specs ?? null,
      inStock: insertProduct.inStock ?? true,
      category: insertProduct.category ?? null,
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
}

// Seed data function for database
export async function seedDatabase() {
  // Check if we already have products
  const existingProducts = await db.select().from(products).limit(1);
  if (existingProducts.length > 0) {
    console.log('Database already seeded');
    return;
  }

  console.log('Seeding database...');

  // Seed products
  const sampleProducts = [
    {
      name: "iPhone 14 Pro",
      model: "iphone-14-pro",
      storage: "128GB",
      color: "Space Black",
      condition: "A",
      price: "649.00",
      originalPrice: "999.00",
      batteryHealth: 95,
      images: ["https://images.unsplash.com/photo-1678685888221-cda773a3dcdb?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=400"],
      description: "iPhone 14 Pro reacondicionado en excelente estado con garantía de 12 meses",
      specs: {
        display: "6.1 pulgadas Super Retina XDR",
        chip: "A16 Bionic",
        camera: "Sistema de cámara Pro de 48MP"
      },
      inStock: true,
      category: "cameras",
    },
    {
      name: "iPhone 13",
      model: "iphone-13",
      storage: "256GB",
      color: "Blue",
      condition: "B",
      price: "449.00",
      originalPrice: "699.00",
      batteryHealth: 88,
      images: ["https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?auto=format&fit=crop&w=400&h=400"],
      description: "iPhone 13 reacondicionado en muy buen estado",
      specs: {
        display: "6.1 pulgadas Super Retina XDR",
        chip: "A15 Bionic",
        camera: "Sistema de cámara dual de 12MP"
      },
      inStock: true,
      category: "budget",
    },
    {
      name: "iPhone 12",
      model: "iphone-12",
      storage: "128GB",
      color: "White",
      condition: "A",
      price: "379.00",
      originalPrice: "599.00",
      batteryHealth: 92,
      images: ["https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?auto=format&fit=crop&w=400&h=400"],
      description: "iPhone 12 reacondicionado en excelente estado",
      specs: {
        display: "6.1 pulgadas Super Retina XDR",
        chip: "A14 Bionic",
        camera: "Sistema de cámara dual de 12MP"
      },
      inStock: true,
      category: "parents",
    },
    {
      name: "iPhone SE",
      model: "iphone-se",
      storage: "64GB",
      color: "Black",
      condition: "C",
      price: "249.00",
      originalPrice: "429.00",
      batteryHealth: 82,
      images: ["https://images.unsplash.com/photo-1556656793-08538906a9f8?auto=format&fit=crop&w=400&h=400"],
      description: "iPhone SE reacondicionado en buen estado",
      specs: {
        display: "4.7 pulgadas Retina HD",
        chip: "A15 Bionic",
        camera: "Cámara de 12MP"
      },
      inStock: true,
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
}

export const storage = new DatabaseStorage();
