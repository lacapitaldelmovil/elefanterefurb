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
import "@/styles/home.css";

export default function Home() {
  // SEO optimization for homepage
  useSEO(SEOTemplates.home());
  const { format: formatPrice } = usePrice();
  const { region } = useRegion();

  const { data: products = [], isLoading: productsLoading } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const { data: reviews = [], isLoading: reviewsLoading } = useQuery<Review[]>({
    queryKey: ["/api/reviews"],
  });

  const popularModels = [
    { 
      id: "iphone-14", 
      name: "iPhone 14", 
      priceEur: 549,
      priceMxn: 11999,
      image: "https://store.storeimages.cdn-apple.com/4668/as-images.apple.com/is/iphone-14-model-unselect-gallery-2-202303?wid=500&hei=500&fmt=jpeg&qlt=95&.v=1676930655577"
    },
    { 
      id: "iphone-13", 
      name: "iPhone 13", 
      priceEur: 449,
      priceMxn: 9999,
      image: "https://store.storeimages.cdn-apple.com/4668/as-images.apple.com/is/iphone-13-model-unselect-gallery-1-202207?wid=500&hei=500&fmt=jpeg&qlt=95&.v=1654893619853"
    },
    { 
      id: "iphone-12", 
      name: "iPhone 12", 
      priceEur: 349,
      priceMxn: 7999,
      image: "https://store.storeimages.cdn-apple.com/4668/as-images.apple.com/is/iphone-12-purple-select-2021?wid=500&hei=500&fmt=jpeg&qlt=95&.v=1617130317000"
    },
    { 
      id: "iphone-se", 
      name: "iPhone SE", 
      priceEur: 249,
      priceMxn: 5999,
      image: "https://store.storeimages.cdn-apple.com/4668/as-images.apple.com/is/iphone-se-midnight-select-202207?wid=500&hei=500&fmt=jpeg&qlt=95&.v=1655326193763"
    },
  ];

  const categories = [
    {
      id: "budget",
      name: "Opciones económicas",
      description: "iPhones de calidad a precios accesibles",
      image: "https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?auto=format&fit=crop&w=800&h=600",
    },
    {
      id: "parents",
      name: "Para padres",
      description: "Perfectos para adolescentes y uso familiar",
      image: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=800&h=600",
    },
    {
      id: "cameras",
      name: "Mejores cámaras",
      description: "Para los amantes de la fotografía",
      image: "https://images.unsplash.com/photo-1591337676887-a217a6970a8a?auto=format&fit=crop&w=800&h=600",
    },
    {
      id: "storage",
      name: "Alto almacenamiento",
      description: "Máximo espacio para tus archivos",
      image: "https://images.unsplash.com/photo-1616348436168-de43ad0db179?auto=format&fit=crop&w=800&h=600",
    },
  ];

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-background via-background to-muted/30">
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
                <Link href="/catalog" className="flex-1">
                  <Button 
                    size="lg"
                    className="w-full bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary text-primary-foreground px-8 py-6 text-lg font-bold shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105 group"
                    data-testid="button-shop-now"
                  >
                    Ver Catálogo
                    <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </Link>
                <Link href="/trade-in" className="flex-1">
                  <Button 
                    variant="outline"
                    size="lg"
                    className="w-full border-2 border-border hover:border-primary bg-card/50 backdrop-blur-sm px-8 py-6 text-lg font-bold hover:bg-primary/10 transition-all duration-300 hover:scale-105 shadow-lg"
                    data-testid="button-trade-in"
                  >
                    Intercambia tu iPhone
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
                  src="https://images.unsplash.com/photo-1611472173362-3f53dbd65d80?auto=format&fit=crop&w=1200&h=800"
                  alt="iPhone lineup showcasing refurbished quality"
                  className="rounded-2xl shadow-2xl w-full h-auto transform group-hover:scale-[1.02] transition-transform duration-500 border-4 border-background"
                  data-testid="img-hero"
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
                        className="w-full h-full object-contain transition-all duration-700 group-hover:scale-110 group-hover:rotate-3 drop-shadow-2xl"
                        data-testid={`img-model-${model.id}`}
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
                      className="w-full h-52 object-cover transition-transform duration-500 group-hover:scale-110"
                      data-testid={`img-category-${category.id}`}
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
                  <div className="w-full h-64 bg-muted-foreground/20"></div>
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
      <section className="py-12 sm:py-16 bg-gradient-to-br from-green-50 via-background to-background dark:from-green-950/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left Column - Impact Stats */}
            <div className="space-y-8">
              <div className="space-y-4">
                <h2 className="text-3xl sm:text-4xl font-bold text-foreground">
                  Tecnología sostenible para un futuro mejor
                </h2>
                <p className="text-lg text-muted-foreground leading-relaxed">
                  En Elefante Repairs, somos expertos en tecnología reacondicionada. 
                  Cada dispositivo que reacondicionamos contribuye a un planeta más sostenible.
                </p>
              </div>

              <div className="grid gap-6">
                <div className="bg-card/50 p-6 rounded-xl border border-border/50">
                  <div className="flex items-start space-x-4">
                    <div className="p-2 bg-green-500/10 rounded-lg">
                      <svg className="w-6 h-6 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="font-semibold mb-1">77.000 litros de agua ahorrados</h3>
                      <p className="text-sm text-muted-foreground">Por cada móvil reacondicionado que compras</p>
                    </div>
                  </div>
                </div>

                <div className="bg-card/50 p-6 rounded-xl border border-border/50">
                  <div className="flex items-start space-x-4">
                    <div className="p-2 bg-blue-500/10 rounded-lg">
                      <svg className="w-6 h-6 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="font-semibold mb-1">66% de los jóvenes</h3>
                      <p className="text-sm text-muted-foreground">Prefieren productos reacondicionados para sus regalos</p>
                    </div>
                  </div>
                </div>

                <div className="bg-card/50 p-6 rounded-xl border border-border/50">
                  <div className="flex items-start space-x-4">
                    <div className="p-2 bg-purple-500/10 rounded-lg">
                      <svg className="w-6 h-6 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="font-semibold mb-1">Líderes en Europa</h3>
                      <p className="text-sm text-muted-foreground">En la industria del reacondicionado tecnológico</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column - Trade-in CTA */}
            <div className="bg-card p-8 rounded-2xl border border-border/50 shadow-lg">
              <div className="space-y-6">
                <h3 className="text-2xl font-bold">¿Tienes dispositivos que no usas?</h3>
                <p className="text-muted-foreground">
                  No los dejes en un cajón. Véndelos y obtén dinero por ellos mientras ayudas al planeta.
                  Evaluación gratuita en minutos y envío gratis.
                </p>
                
                <div className="space-y-4">
                  <div className="flex items-center space-x-3">
                    <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Tasación instantánea</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Envío gratuito</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Pago seguro y rápido</span>
                  </div>
                </div>

                <Link href="/trade-in">
                  <Button 
                    className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                    size="lg"
                  >
                    Vender mi dispositivo
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </Link>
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
                  <Star key={i} className="w-5 h-5 text-yellow-400 fill-current" />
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
          <div className="inline-flex items-center space-x-2 bg-primary/10 px-3 py-1 rounded-full mb-6">
            <Star className="w-4 h-4 text-yellow-500 fill-current" />
            <span className="text-xs font-semibold">4.9/5 en más de 10,000 reseñas</span>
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
