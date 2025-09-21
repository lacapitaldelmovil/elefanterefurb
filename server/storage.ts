import { type Product, type InsertProduct, type TradeIn, type InsertTradeIn, type Order, type InsertOrder, type Review, type InsertReview } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Products
  getProducts(filters?: { model?: string; condition?: string; category?: string; priceRange?: string }): Promise<Product[]>;
  getProduct(id: string): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: string, product: Partial<Product>): Promise<Product | undefined>;

  // Trade-ins
  getTradeIn(id: string): Promise<TradeIn | undefined>;
  createTradeIn(tradeIn: InsertTradeIn): Promise<TradeIn>;
  updateTradeIn(id: string, tradeIn: Partial<TradeIn>): Promise<TradeIn | undefined>;
  getTradeInByEmail(email: string): Promise<TradeIn[]>;

  // Orders
  getOrder(id: string): Promise<Order | undefined>;
  createOrder(order: InsertOrder): Promise<Order>;
  updateOrder(id: string, order: Partial<Order>): Promise<Order | undefined>;
  getOrdersByEmail(email: string): Promise<Order[]>;

  // Reviews
  getReviews(productId?: string): Promise<Review[]>;
  createReview(review: InsertReview): Promise<Review>;
}

export class MemStorage implements IStorage {
  private products: Map<string, Product> = new Map();
  private tradeIns: Map<string, TradeIn> = new Map();
  private orders: Map<string, Order> = new Map();
  private reviews: Map<string, Review> = new Map();

  constructor() {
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
        verified: true,
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      },
      {
        id: "r2",
        customerName: "Carlos Ruiz",
        rating: 5,
        comment: "Vendí mi iPhone viejo y el proceso fue súper transparente. La valoración fue justa y el pago llegó al día siguiente. Muy recomendable.",
        productId: null,
        verified: true,
        createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      },
      {
        id: "r3",
        customerName: "Ana Martínez",
        rating: 5,
        comment: "Perfecta relación calidad-precio. Compré un iPhone 12 Pro en grado A y está impecable. La garantía de 12 meses me da mucha tranquilidad.",
        productId: "3",
        verified: true,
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

  // Reviews
  async getReviews(productId?: string): Promise<Review[]> {
    const reviews = Array.from(this.reviews.values());
    if (productId) {
      return reviews.filter(r => r.productId === productId);
    }
    return reviews.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async createReview(insertReview: InsertReview): Promise<Review> {
    const id = randomUUID();
    const review: Review = {
      ...insertReview,
      id,
      verified: false,
      createdAt: new Date(),
    };
    this.reviews.set(id, review);
    return review;
  }
}

export const storage = new MemStorage();
