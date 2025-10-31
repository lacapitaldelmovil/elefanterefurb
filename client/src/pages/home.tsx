import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Star, Shield, Check, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import ProductCard from "@/components/product/product-card";
import ReviewCard from "@/components/reviews/review-card";
import { Product, Review } from "@shared/schema";
import { useSEO, SEOTemplates } from "@/hooks/use-seo";
import { usePrice } from "@/hooks/use-price";
import { useRegion } from "@/hooks/use-region";
import { getPriceForRegion } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useMemo } from "react";
import "@/styles/home.css";
import { generateOrganizationSchema, generateProductListSchema } from "@/lib/schema-org";
import { SchemaOrg } from "@/components/seo/schema-org";

export default function Home() {
  // SEO optimization for homepage
  useSEO(SEOTemplates.home());
  const { format: formatPrice } = usePrice();
  const { region } = useRegion();

  // Schema.org para la organización
  const organizationSchema = useMemo(() => generateOrganizationSchema(), []);

  // Productos de muestra como fallback
  const sampleProducts: Product[] = [
    {
      id: "1",
      name: "iPhone 15 Pro Max",
      model: "iphone-15-pro-max",
      storage: "256GB",
      color: "Natural Titanium",
      condition: "A",
      price: "1049.00",
      priceEur: "1049.00",
      priceMxn: "18999.00",
      originalPrice: "1199.00",
      originalPriceEur: "1199.00",
      originalPriceMxn: "20999.00",
      batteryHealth: 98,
      images: [
        "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-pro-max-1.jpg",
        "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-pro-max-2.jpg"
      ],
      description: "iPhone 15 Pro Max reacondicionado en estado excelente.",
      stockQuantity: 5,
      lowStockThreshold: 2,
      category: "cameras",
      specs: {},
      vendorId: null,
      isPlatformOwned: true,
      commissionRate: "15.00",
      vendorSku: null,
      isActive: true,
      availableInRegions: ['spain', 'mexico'],
      createdAt: new Date(),
      isFeatured: true,
      financingEnabled: true,
      financingMonths: 6,
      financingInterestRate: "9.00",
      minFinancingAmount: "250.00",
    },
    {
      id: "2", 
      name: "iPhone 14 Pro",
      model: "iphone-14-pro",
      storage: "128GB",
      color: "Space Black",
      condition: "A",
      price: "749.00",
      priceEur: "749.00",
      priceMxn: "13999.00",
      originalPrice: "899.00",
      originalPriceEur: "899.00",
      originalPriceMxn: "16999.00",
      batteryHealth: 94,
      images: [
        "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-pro-1.jpg",
        "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-pro-2.jpg"
      ],
      description: "iPhone 14 Pro reacondicionado en excelente estado.",
      stockQuantity: 8,
      lowStockThreshold: 3,
      category: "cameras",
      specs: {},
      vendorId: null,
      isPlatformOwned: true,
      commissionRate: "15.00",
      vendorSku: null,
      isActive: true,
      availableInRegions: ['spain', 'mexico'],
      createdAt: new Date(),
      isFeatured: true,
      financingEnabled: true,
      financingMonths: 6,
      financingInterestRate: "9.00",
      minFinancingAmount: "250.00",
    },
    {
      id: "3",
      name: "iPhone 13",
      model: "iphone-13", 
      storage: "128GB",
      color: "Blue",
      condition: "B",
      price: "449.00",
      priceEur: "449.00", 
      priceMxn: "8999.00",
      originalPrice: "599.00",
      originalPriceEur: "599.00",
      originalPriceMxn: "10999.00",
      batteryHealth: 86,
      images: [
        "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-13-1.jpg",
        "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-13-2.jpg"
      ],
      description: "iPhone 13 reacondicionado en muy buen estado.",
      stockQuantity: 12,
      category: "budget",
      lowStockThreshold: 4,
      specs: {},
      vendorId: null,
      isPlatformOwned: true,
      commissionRate: "15.00",
      vendorSku: null,
      isActive: true,
      availableInRegions: ['spain', 'mexico'],
      createdAt: new Date(),
      isFeatured: false,
      financingEnabled: true,
      financingMonths: 6,
      financingInterestRate: "9.00",
      minFinancingAmount: "250.00",
    },
    {
      id: "4",
      name: "iPhone 12",
      model: "iphone-12",
      storage: "64GB", 
      color: "Purple",
      condition: "B",
      price: "349.00",
      priceEur: "349.00",
      priceMxn: "7499.00",
      originalPrice: "499.00", 
      originalPriceEur: "499.00",
      originalPriceMxn: "9499.00",
      batteryHealth: 82,
      images: [
        "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-r1.jpg",
        "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-r2.jpg"
      ],
      description: "iPhone 12 reacondicionado con 5G.",
      stockQuantity: 15,
      category: "budget", 
      lowStockThreshold: 5,
      specs: {},
      vendorId: null,
      isPlatformOwned: true,
      commissionRate: "15.00",
      vendorSku: null,
      isActive: true,
      availableInRegions: ['spain', 'mexico'],
      createdAt: new Date(),
      isFeatured: false,
      financingEnabled: true,
      financingMonths: 6,
      financingInterestRate: "9.00",
      minFinancingAmount: "250.00",
    }
  ];

  const { data: apiProducts = [], isLoading: productsLoading, error: productsError } = useQuery<Product[]>({
    queryKey: ["/api/products"],
    retry: 1,
    retryDelay: 1000,
    staleTime: 5 * 60 * 1000, // Cache por 5 minutos
    refetchOnWindowFocus: false, // Evitar refetch síncrono al hacer focus
    refetchOnMount: false, // Usar cache si está disponible
    select: (data) => data.slice(0, 8), // SOLO mostrar 8 productos en home
  });

  // Use sample products as fallback if API fails
  const products = productsError || apiProducts.length === 0 ? sampleProducts.slice(0, 4) : apiProducts;

  const { data: reviews = [], isLoading: reviewsLoading } = useQuery<Review[]>({
    queryKey: ["/api/reviews"],
    staleTime: 10 * 60 * 1000, // Cache por 10 minutos
    refetchOnWindowFocus: false, // Evitar refetch síncrono al hacer focus
    refetchOnMount: false, // Usar cache si está disponible
    select: (data) => data.slice(0, 6), // SOLO mostrar 6 reviews en home
  });

  // Schema.org para lista de productos
  const productListSchema = useMemo(() => {
    const productsToShow = apiProducts.length > 0 ? apiProducts : sampleProducts;
    return generateProductListSchema(productsToShow, 'iPhone Reacondicionados', window.location.origin);
  }, [apiProducts]);

  // Memoizar datos estáticos para evitar recrear en cada render
  const popularModels = useMemo(() => [
    { 
      id: "iphone-14", 
      name: "iPhone 14", 
      priceEur: 549,
      priceMxn: 11999,
      image: "https://cdn.dxomark.com/wp-content/uploads/medias/post-125428/iPhone-14-featured-image-packshot-review.jpg"
    },
    { 
      id: "iphone-13", 
      name: "iPhone 13", 
      priceEur: 449,
      priceMxn: 9999,
      image: "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-13-1.jpg"
    },
    { 
      id: "iphone-12", 
      name: "iPhone 12", 
      priceEur: 349,
      priceMxn: 7999,
      image: "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-r1.jpg"
    },
    { 
      id: "iphone-se", 
      name: "iPhone SE", 
      priceEur: 229,
      priceMxn: 4999,
      image: "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-se-2022-1.jpg"
    }
  ], []);

  const categories = useMemo(() => [
    {
      id: "budget",
      name: "Mejores precios",
      description: "Los más económicos del mercado",
      image: "https://images.pexels.com/photos/3483098/pexels-photo-3483098.jpeg?auto=compress&cs=tinysrgb&w=800&h=600&fit=crop",
    },
    {
      id: "cameras",
      name: "Mejores cámaras",
      description: "Para los amantes de la fotografía",  
      image: "https://images.pexels.com/photos/3785104/pexels-photo-3785104.jpeg?auto=compress&cs=tinysrgb&w=800&h=600&fit=crop",
    },
    {
      id: "storage",
      name: "Alto almacenamiento",
      description: "Máximo espacio para tus archivos",
      image: "https://images.pexels.com/photos/159304/network-cable-ethernet-computer-159304.jpeg?auto=compress&cs=tinysrgb&w=800&h=600&fit=crop",
    },
  ], []);  return (
    <div className="bg-background">
      {/* Schema.org JSON-LD */}
      <SchemaOrg schema={organizationSchema} />
      <SchemaOrg schema={productListSchema} />
      
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-background via-muted/20 to-background">
        {/* Animated background elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-1/2 -right-1/2 w-[1000px] h-[1000px] rounded-full bg-primary/5 blur-3xl animate-pulse"></div>
          <div className="absolute -bottom-1/2 -left-1/2 w-[800px] h-[800px] rounded-full bg-secondary/5 blur-3xl animate-pulse" style={{animationDelay: '1s'}}></div>
        </div>
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 lg:py-28">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8 animate-fade-in">
              <div className="space-y-6">
                {/* Badge mejorado */}
                <div className="inline-flex items-center space-x-2 bg-gradient-to-r from-primary/10 to-secondary/10 backdrop-blur-sm px-4 py-2 rounded-full border border-primary/20 shadow-lg">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-primary"></span>
                  </span>
                  <span className="text-sm font-semibold tracking-wide bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                    iPhone Reacondicionados Premium
                  </span>
                </div>
                
                {/* Título con gradiente mejorado */}
                <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black tracking-tight" data-testid="text-hero-title">
                  <span className="text-foreground">iPhones </span>
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-accent to-secondary animate-gradient">
                    Reacondicionados
                  </span>
                  <br />
                  <span className="text-foreground">con Garantía</span>
                </h1>
                
                <p className="text-xl sm:text-2xl text-muted-foreground max-w-xl leading-relaxed" data-testid="text-hero-description">
                  Dispositivos <span className="font-semibold text-foreground">certificados</span> con <span className="font-semibold text-foreground">12 meses de garantía</span> y envío gratuito en 24 horas.
                </p>
              </div>
              
              {/* Stats Cards mejorados */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div className="bg-gradient-to-br from-card via-card to-muted/30 backdrop-blur-sm rounded-2xl p-4 border border-border/50 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 rounded-lg bg-primary/10">
                      <Check className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-2xl font-black text-foreground">10K+</p>
                      <p className="text-xs text-muted-foreground font-medium">Clientes Felices</p>
                    </div>
                  </div>
                </div>
                
                <div className="bg-gradient-to-br from-card via-card to-muted/30 backdrop-blur-sm rounded-2xl p-4 border border-border/50 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 rounded-lg bg-accent/10">
                      <Star className="w-5 h-5 text-accent fill-accent" />
                    </div>
                    <div>
                      <p className="text-2xl font-black text-foreground">4.9</p>
                      <p className="text-xs text-muted-foreground font-medium">Valoración</p>
                    </div>
                  </div>
                </div>
                
                <div className="bg-gradient-to-br from-card via-card to-muted/30 backdrop-blur-sm rounded-2xl p-4 border border-border/50 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105 col-span-2 sm:col-span-1">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 rounded-lg bg-secondary/10">
                      <svg className="w-5 h-5 text-secondary" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M3 1a1 1 0 000 2h1.22l.305 1.222a.997.997 0 00.01.042l1.358 5.43-.893.892C3.74 11.846 4.632 14 6.414 14H15a1 1 0 000-2H6.414l1-1H14a1 1 0 00.894-.553l3-6A1 1 0 0017 3H6.28l-.31-1.243A1 1 0 005 1H3zM16 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM6.5 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3z"></path>
                      </svg>
                    </div>
                    <div>
                      <p className="text-2xl font-black text-foreground">24h</p>
                      <p className="text-xs text-muted-foreground font-medium">Envío Gratis</p>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* CTAs mejorados */}
              <div className="flex flex-col sm:flex-row gap-4">
                <Link href="/configurator" className="flex-1">
                  <Button 
                    size="lg"
                    className="w-full bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary text-primary-foreground px-8 py-6 text-lg font-bold shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105 group"
                    data-testid="button-configurator"
                  >
                    Configura tu iPhone
                    <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </Link>
                <Link href="/catalog" className="flex-1">
                  <Button 
                    variant="outline"
                    size="lg"
                    className="w-full border-2 border-border hover:border-primary bg-card/50 backdrop-blur-sm px-8 py-6 text-lg font-bold hover:bg-primary/10 transition-all duration-300 hover:scale-105 shadow-lg"
                    data-testid="button-shop-now"
                  >
                    Ver Catálogo
                  </Button>
                </Link>
              </div>
              
              {/* Trust badges mejorados */}
              <div className="flex flex-wrap items-center gap-6 pt-6 border-t border-border/50">
                <div className="flex items-center space-x-3 group">
                  <div className="p-2 rounded-full bg-gradient-to-br from-primary/10 to-primary/5 group-hover:scale-110 transition-transform">
                    <Shield className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-foreground">Garantía 12 meses</p>
                    <p className="text-xs text-muted-foreground">Protección completa</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3 group">
                  <div className="p-2 rounded-full bg-gradient-to-br from-accent/10 to-accent/5 group-hover:scale-110 transition-transform">
                    <Check className="w-6 h-6 text-accent" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-foreground">Como nuevo</p>
                    <p className="text-xs text-muted-foreground">Calidad certificada</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3 group">
                  <div className="p-2 rounded-full bg-gradient-to-br from-secondary/10 to-secondary/5 group-hover:scale-110 transition-transform">
                    <svg className="w-6 h-6 text-secondary" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z"></path>
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-foreground">Envío gratis</p>
                    <p className="text-xs text-muted-foreground">24h península</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Hero image mejorada */}
            <div className="relative group">
              <div className="absolute -inset-4 bg-gradient-to-r from-primary/20 via-accent/20 to-secondary/20 rounded-3xl blur-2xl opacity-50 group-hover:opacity-75 transition-opacity duration-500"></div>
              <div className="relative">
                <img
                  src="https://images.pexels.com/photos/1092644/pexels-photo-1092644.jpeg?auto=compress&cs=tinysrgb&w=1200&h=800&fit=crop"
                  alt="iPhone lineup showcasing refurbished quality"
                  loading="eager"
                  className="rounded-2xl shadow-2xl w-full h-auto transform group-hover:scale-[1.02] transition-transform duration-500 border-4 border-background"
                  data-testid="img-hero"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.src = 'https://images.pexels.com/photos/887751/pexels-photo-887751.jpeg?auto=compress&cs=tinysrgb&w=1200&h=800&fit=crop';
                  }}
                />
                {/* Overlay gradiente */}
                <div className="absolute inset-0 rounded-2xl bg-gradient-to-t from-background/20 via-transparent to-transparent"></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Models */}
      <section className="py-16 sm:py-20 lg:py-24 relative overflow-hidden">
        {/* Background decorativo */}
        <div className="absolute inset-0 bg-gradient-to-b from-muted/30 via-background to-background"></div>
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-secondary/5 rounded-full blur-3xl"></div>
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12 sm:mb-16 space-y-4 animate-fade-in">
            <div className="inline-flex items-center justify-center space-x-2 bg-primary/10 backdrop-blur-sm px-4 py-2 rounded-full border border-primary/20">
              <Star className="w-4 h-4 text-primary fill-primary" />
              <span className="text-sm font-semibold text-primary">Más Vendidos</span>
            </div>
            <h2 className="text-4xl sm:text-5xl lg:text-6xl font-black text-foreground">
              Modelos <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">Populares</span>
            </h2>
            <p className="text-lg sm:text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
              Encuentra el iPhone perfecto para ti con nuestros modelos más demandados
            </p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 lg:gap-8">
            {popularModels.map((model, index) => (
              <Link key={model.id} href={`/catalog?model=${model.id}`}>
                <Card 
                  className="group relative overflow-hidden border-2 border-border/50 hover:border-primary/50 transition-all duration-500 hover:shadow-2xl hover:scale-105 bg-gradient-to-br from-card via-card to-muted/20" 
                  data-testid={`card-model-${model.id}`}
                  style={{animationDelay: `${index * 100}ms`}}
                >
                  {/* Glow effect on hover */}
                  <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-secondary/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                  
                  <div className="relative bg-gradient-to-br from-muted/30 to-muted/10 p-8">
                    <div className="relative aspect-square mb-4">
                      <img
                        src={model.image}
                        alt={model.name}
                        loading="lazy"
                        className="w-full h-full object-contain transition-all duration-700 group-hover:scale-110 group-hover:rotate-3 drop-shadow-2xl"
                        data-testid={`img-model-${model.id}`}
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.src = 'https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-1.jpg';
                        }}
                      />
                    </div>
                    {/* Shine effect */}
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
                  </div>
                  
                  <CardContent className="p-4 sm:p-6 bg-card relative">
                    <h3 className="font-bold text-base sm:text-lg text-foreground mb-2 group-hover:text-primary transition-colors duration-300" data-testid={`text-model-name-${model.id}`}>
                      {model.name}
                    </h3>
                    <p className="text-lg sm:text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary" data-testid={`text-model-price-${model.id}`}>
                      Desde {formatPrice(getPriceForRegion(model.priceEur, model.priceMxn, region))}
                    </p>
                    {/* Hover arrow */}
                    <div className="absolute bottom-4 right-4 opacity-0 group-hover:opacity-100 transform translate-x-2 group-hover:translate-x-0 transition-all duration-300">
                      <ArrowRight className="w-5 h-5 text-primary" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Trust Badges Section - Temporarily removed */}



      {/* Categories */}
      <section className="py-12 sm:py-16 lg:py-20 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8 sm:mb-12 lg:mb-16">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl xl:text-5xl font-bold text-foreground mb-3 sm:mb-4 lg:mb-6">Descubre nuestras categorías</h2>
            <p className="text-base sm:text-lg lg:text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
              Encuentra el iPhone perfecto según tus necesidades específicas y presupuesto
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8">
            {categories.map((category) => (
              <Link key={category.id} href={`/catalog?category=${category.id}`}>
                <Card className="card-elevated overflow-hidden cursor-pointer group border-0" data-testid={`card-category-${category.id}`}>
                  <div className="relative overflow-hidden">
                    <img
                      src={category.image}
                      alt={category.name}
                      loading="lazy"
                      className="w-full h-52 object-cover transition-transform duration-500 group-hover:scale-110"
                      data-testid={`img-category-${category.id}`}
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = 'https://images.pexels.com/photos/4386370/pexels-photo-4386370.jpeg?auto=compress&cs=tinysrgb&w=800&h=600&fit=crop';
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent group-hover:from-black/70 transition-all duration-300"></div>
                    <div className="absolute bottom-4 left-4 right-4">
                      <h3 className="text-xl font-bold text-white mb-1 drop-shadow-lg" data-testid={`text-category-name-${category.id}`}>
                        {category.name}
                      </h3>
                      <p className="text-white/90 text-sm drop-shadow-lg line-clamp-2" data-testid={`text-category-desc-${category.id}`}>
                        {category.description}
                      </p>
                    </div>
                    <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      <div className="bg-white/90 backdrop-blur-sm rounded-full p-2 shadow-lg">
                        <ArrowRight className="w-5 h-5 text-primary" />
                      </div>
                    </div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="py-12 sm:py-16 lg:py-20 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-8 sm:mb-12 lg:mb-16">
            <div>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl xl:text-5xl font-bold text-foreground mb-2 sm:mb-3 lg:mb-4">Productos destacados</h2>
              <p className="text-base sm:text-lg lg:text-xl text-muted-foreground leading-relaxed">Los mejores iPhones reacondicionados del momento con garantía y calidad certificada</p>
            </div>
            <Link href="/catalog">
              <Button size="lg" className="mt-6 sm:mt-8 lg:mt-0 shadow-lg w-full sm:w-auto" data-testid="button-view-all">
                Ver todo el catálogo
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
          </div>

          {productsLoading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {Array.from({ length: 4 }, (_, i) => (
                <Card key={i} className="animate-pulse">
                  <div className="w-full h-48 sm:h-64 bg-muted-foreground/20"></div>
                  <CardContent className="p-6 space-y-4">
                    <div className="h-4 bg-muted-foreground/20 rounded"></div>
                    <div className="h-4 bg-muted-foreground/20 rounded w-3/4"></div>
                    <div className="h-10 bg-muted-foreground/20 rounded"></div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No hay productos disponibles en este momento.</p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {products.slice(0, 4).map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Environmental Impact Section */}
      <section className="py-16 sm:py-20 lg:py-24 relative overflow-hidden">
        {/* Background decorativo */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-background to-secondary/10"></div>
        <div className="absolute top-1/4 left-0 w-72 h-72 bg-primary/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-1/4 right-0 w-96 h-96 bg-secondary/5 rounded-full blur-3xl"></div>
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="text-center mb-12 sm:mb-16 space-y-4">
            <div className="inline-flex items-center space-x-2 bg-gradient-to-r from-green-500/10 via-emerald-500/10 to-teal-500/10 backdrop-blur-sm px-5 py-2.5 rounded-full border border-green-500/30 shadow-lg">
              <div className="relative">
                <div className="w-2.5 h-2.5 bg-green-500 rounded-full animate-pulse"></div>
                <div className="absolute inset-0 w-2.5 h-2.5 bg-green-400 rounded-full animate-ping"></div>
              </div>
              <span className="text-sm font-bold text-green-600 dark:text-green-400">🌍 Impacto Sostenible</span>
            </div>
            <h2 className="text-4xl sm:text-5xl lg:text-6xl font-black text-foreground leading-tight">
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-green-600 via-emerald-500 to-teal-500 animate-gradient">
                Tecnología sostenible
              </span>
              <br />
              <span className="text-foreground">para un futuro mejor</span>
            </h2>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
              En <span className="font-semibold text-foreground">RefurbSwap</span>, cada dispositivo reacondicionado contribuye a un planeta más sostenible. 
              <span className="text-green-600 dark:text-green-400 font-semibold"> Juntos hacemos la diferencia.</span>
            </p>
          </div>

          <div className="grid lg:grid-cols-2 gap-12 xl:gap-16 items-center">
            {/* Left Column - Impact Stats */}
            <div className="space-y-6">
              <div className="grid gap-5">
                {/* Stat 1: Water Saved */}
                <div className="group relative overflow-hidden bg-gradient-to-br from-blue-50 via-cyan-50 to-blue-100 dark:from-blue-950/30 dark:via-cyan-950/30 dark:to-blue-900/30 p-6 rounded-2xl border-2 border-blue-200/50 dark:border-blue-800/50 shadow-lg hover:shadow-2xl transition-all duration-500 hover:scale-[1.03] hover:-translate-y-1">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-blue-400/20 to-cyan-400/20 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-700"></div>
                  <div className="relative flex items-start space-x-4">
                    <div className="relative p-4 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-2xl shadow-lg group-hover:scale-110 group-hover:rotate-6 transition-all duration-500">
                      <div className="absolute inset-0 bg-white/20 rounded-2xl group-hover:animate-pulse"></div>
                      <svg className="relative w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
                      </svg>
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-baseline gap-2">
                        <h3 className="text-3xl font-black text-blue-700 dark:text-blue-300 group-hover:scale-105 transition-transform">77.000</h3>
                        <span className="text-xl font-bold text-blue-600 dark:text-blue-400">litros</span>
                      </div>
                      <p className="text-lg font-bold text-blue-600 dark:text-blue-400">💧 de agua ahorrados</p>
                      <p className="text-sm text-blue-700/80 dark:text-blue-300/80 font-medium">Por cada móvil reacondicionado que compras</p>
                      <div className="pt-2 flex items-center gap-1.5 text-xs text-blue-600 dark:text-blue-400 font-semibold">
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        <span>Impacto verificado</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Stat 2: Young Preference */}
                <div className="group relative overflow-hidden bg-gradient-to-br from-purple-50 via-pink-50 to-purple-100 dark:from-purple-950/30 dark:via-pink-950/30 dark:to-purple-900/30 p-6 rounded-2xl border-2 border-purple-200/50 dark:border-purple-800/50 shadow-lg hover:shadow-2xl transition-all duration-500 hover:scale-[1.03] hover:-translate-y-1">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-purple-400/20 to-pink-400/20 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-700"></div>
                  <div className="relative flex items-start space-x-4">
                    <div className="relative p-4 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl shadow-lg group-hover:scale-110 group-hover:rotate-6 transition-all duration-500">
                      <div className="absolute inset-0 bg-white/20 rounded-2xl group-hover:animate-pulse"></div>
                      <svg className="relative w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-baseline gap-2">
                        <h3 className="text-3xl font-black text-purple-700 dark:text-purple-300 group-hover:scale-105 transition-transform">66%</h3>
                      </div>
                      <p className="text-lg font-bold text-purple-600 dark:text-purple-400">👥 de los jóvenes</p>
                      <p className="text-sm text-purple-700/80 dark:text-purple-300/80 font-medium">Prefieren productos reacondicionados para sus regalos</p>
                      <div className="pt-2 flex items-center gap-1.5 text-xs text-purple-600 dark:text-purple-400 font-semibold">
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" />
                        </svg>
                        <span>Tendencia creciente</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Stat 3: Leadership */}
                <div className="group relative overflow-hidden bg-gradient-to-br from-amber-50 via-yellow-50 to-amber-100 dark:from-amber-950/30 dark:via-yellow-950/30 dark:to-amber-900/30 p-6 rounded-2xl border-2 border-amber-200/50 dark:border-amber-800/50 shadow-lg hover:shadow-2xl transition-all duration-500 hover:scale-[1.03] hover:-translate-y-1">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-amber-400/20 to-yellow-400/20 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-700"></div>
                  <div className="relative flex items-start space-x-4">
                    <div className="relative p-4 bg-gradient-to-br from-amber-500 to-yellow-500 rounded-2xl shadow-lg group-hover:scale-110 group-hover:rotate-6 transition-all duration-500">
                      <div className="absolute inset-0 bg-white/20 rounded-2xl group-hover:animate-pulse"></div>
                      <svg className="relative w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                      </svg>
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-baseline gap-2">
                        <h3 className="text-3xl font-black text-amber-700 dark:text-amber-300 group-hover:scale-105 transition-transform">#1</h3>
                      </div>
                      <p className="text-lg font-bold text-amber-600 dark:text-amber-400">🏆 Líderes en Europa</p>
                      <p className="text-sm text-amber-700/80 dark:text-amber-300/80 font-medium">En la industria del reacondicionado tecnológico</p>
                      <div className="pt-2 flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400 font-semibold">
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        <span>Certificado oficial</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column - Trade-in CTA */}
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-green-600 via-emerald-500 to-teal-500 rounded-3xl blur-2xl opacity-20 group-hover:opacity-30 transition-opacity duration-500"></div>
              <div className="relative bg-gradient-to-br from-card via-white/95 to-green-50/50 dark:from-card dark:via-card dark:to-green-950/20 p-8 rounded-3xl border-2 border-green-200/50 dark:border-green-800/30 shadow-2xl backdrop-blur-sm">
                <div className="space-y-6">
                  {/* Header */}
                  <div className="text-center space-y-4">
                    <div className="relative inline-flex">
                      <div className="absolute inset-0 bg-gradient-to-r from-green-500 to-emerald-500 rounded-2xl blur-xl opacity-50 animate-pulse"></div>
                      <div className="relative p-4 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl shadow-lg">
                        <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-2xl font-black text-foreground">¿Tienes dispositivos que no usas?</h3>
                      <p className="text-base text-muted-foreground leading-relaxed">
                        <span className="font-semibold text-foreground">No los dejes en un cajón.</span> Véndelos y obtén dinero por ellos mientras <span className="text-green-600 dark:text-green-400 font-semibold">ayudas al planeta 🌍</span>
                      </p>
                    </div>
                  </div>
                  
                  {/* Benefits List */}
                  <div className="space-y-3 py-4">
                    <div className="group/item flex items-center space-x-4 p-4 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30 rounded-xl border-2 border-green-200/50 dark:border-green-800/30 hover:border-green-300 dark:hover:border-green-700 hover:shadow-lg transition-all duration-300 hover:scale-[1.02]">
                      <div className="flex-shrink-0 p-3 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl shadow-md group-hover/item:scale-110 group-hover/item:rotate-6 transition-all duration-300">
                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
                        </svg>
                      </div>
                      <div className="flex-1">
                        <span className="font-bold text-foreground">⚡ Tasación instantánea</span>
                        <p className="text-xs text-muted-foreground mt-0.5">Conoce el valor en segundos</p>
                      </div>
                    </div>
                    
                    <div className="group/item flex items-center space-x-4 p-4 bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-blue-950/30 dark:to-cyan-950/30 rounded-xl border-2 border-blue-200/50 dark:border-blue-800/30 hover:border-blue-300 dark:hover:border-blue-700 hover:shadow-lg transition-all duration-300 hover:scale-[1.02]">
                      <div className="flex-shrink-0 p-3 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl shadow-md group-hover/item:scale-110 group-hover/item:rotate-6 transition-all duration-300">
                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
                        </svg>
                      </div>
                      <div className="flex-1">
                        <span className="font-bold text-foreground">📦 Envío gratuito</span>
                        <p className="text-xs text-muted-foreground mt-0.5">Te enviamos el kit de envío</p>
                      </div>
                    </div>
                    
                    <div className="group/item flex items-center space-x-4 p-4 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950/30 dark:to-pink-950/30 rounded-xl border-2 border-purple-200/50 dark:border-purple-800/30 hover:border-purple-300 dark:hover:border-purple-700 hover:shadow-lg transition-all duration-300 hover:scale-[1.02]">
                      <div className="flex-shrink-0 p-3 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl shadow-md group-hover/item:scale-110 group-hover/item:rotate-6 transition-all duration-300">
                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                        </svg>
                      </div>
                      <div className="flex-1">
                        <span className="font-bold text-foreground">💳 Pago seguro y rápido</span>
                        <p className="text-xs text-muted-foreground mt-0.5">Recibe tu dinero al instante</p>
                      </div>
                    </div>
                  </div>

                  <Link href="/trade-in">
                    <Button 
                      className="w-full bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary text-primary-foreground px-8 py-4 text-lg font-bold shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105 group"
                      size="lg"
                    >
                      Vender mi dispositivo
                      <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Reviews Section */}
      <section id="reviews" className="py-12 sm:py-16 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8 sm:mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-3 sm:mb-4">Lo que dicen nuestros clientes</h2>
            <p className="text-base sm:text-lg text-muted-foreground mb-4 sm:mb-6">Más de 10,000 clientes satisfechos confían en ElefanteRefurb</p>
            
            <div className="flex items-center justify-center space-x-4 mb-8">
              <div className="flex items-center space-x-1">
                {Array.from({ length: 5 }, (_, i) => (
                  <Star key={i} className="w-5 h-5 text-secondary fill-current" />
                ))}
              </div>
              <span className="text-xl font-semibold text-foreground" data-testid="text-rating">4.8/5</span>
              <span className="text-muted-foreground">basado en 2,847 reseñas</span>
            </div>
          </div>

          {reviewsLoading ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 3 }, (_, i) => (
                <Card key={i} className="animate-pulse">
                  <CardContent className="p-6 space-y-4">
                    <div className="h-4 bg-muted-foreground/20 rounded w-1/2"></div>
                    <div className="h-16 bg-muted-foreground/20 rounded"></div>
                    <div className="h-4 bg-muted-foreground/20 rounded w-1/3"></div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {reviews.slice(0, 3).map((review) => (
                <ReviewCard key={review.id} review={review} />
              ))}
            </div>
          )}

          <div className="text-center mt-12">
            <Button variant="outline" data-testid="button-view-all-reviews">
              Ver todas las reseñas
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </div>
      </section>

      {/* Savings Calculator Section - Temporarily removed */}

      {/* FAQ Section - Temporarily removed */}



      {/* CTA Section */}
      <section className="py-12 sm:py-16 bg-muted relative overflow-hidden">
        <div className="absolute inset-0 bg-grid-white/5 bg-[size:20px_20px]"></div>
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center space-x-2 bg-primary/10 backdrop-blur-sm px-4 py-2 rounded-full mb-6 border border-primary/20">
            <Star className="w-4 h-4 text-secondary fill-current" />
            <span className="text-sm font-semibold text-primary">4.9/5 en más de 10,000 reseñas</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-3 sm:mb-4" data-testid="text-cta-title">
            ¿Listo para tu próximo iPhone?
          </h2>
          <p className="text-base sm:text-lg text-muted-foreground mb-6 sm:mb-8" data-testid="text-cta-description">
            Únete a miles de clientes satisfechos que ya han encontrado su iPhone perfecto con RefurbSwap
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/catalog">
              <Button 
                className="bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-4 rounded-lg font-semibold transition-colors"
                data-testid="button-explore-catalog"
              >
                Explorar catálogo
              </Button>
            </Link>
            <Link href="/trade-in">
              <Button 
                variant="outline"
                className="border-border hover:bg-muted text-foreground px-8 py-4 rounded-lg font-semibold transition-colors"
                data-testid="button-trade-iphone"
              >
                Intercambiar mi iPhone
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Chat Widget - Temporarily removed */}
    </div>
  );
}
