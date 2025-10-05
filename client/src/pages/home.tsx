import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Star, Shield, Check, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import ProductCard from "@/components/product/product-card";
import ReviewCard from "@/components/reviews/review-card";
import { Product, Review } from "@shared/schema";
import { useSEO, SEOTemplates } from "@/hooks/use-seo";

export default function Home() {
  // SEO optimization for homepage
  useSEO(SEOTemplates.home());

  const { data: products = [], isLoading: productsLoading } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const { data: reviews = [], isLoading: reviewsLoading } = useQuery<Review[]>({
    queryKey: ["/api/reviews"],
  });

  const popularModels = [
    { id: "iphone-14", name: "iPhone 14", price: "Desde €549", image: "https://images.unsplash.com/photo-1663499482523-1c0d6245a8f9?auto=format&fit=crop&w=300&h=300" },
    { id: "iphone-13", name: "iPhone 13", price: "Desde €449", image: "https://images.unsplash.com/photo-1632633728024-e1fd4bef561a?auto=format&fit=crop&w=300&h=300" },
    { id: "iphone-12", name: "iPhone 12", price: "Desde €349", image: "https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?auto=format&fit=crop&w=300&h=300" },
    { id: "iphone-se", name: "iPhone SE", price: "Desde €249", image: "https://images.unsplash.com/photo-1592286927505-b0c100fef2ee?auto=format&fit=crop&w=300&h=300" },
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
      <section className="gradient-hero border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-16">
          <div className="grid lg:grid-cols-2 gap-8 sm:gap-12 items-center">
            <div className="space-y-4 sm:space-y-6">
              <div className="space-y-2 sm:space-y-3">
                <span className="inline-block text-xs font-semibold tracking-wide uppercase text-muted-foreground">
                  iPhone Reacondicionados
                </span>
                <h1 className="text-2xl sm:text-3xl lg:text-5xl font-bold leading-tight text-foreground" data-testid="text-hero-title">
                  iPhones <span className="text-gradient">Reacondicionados</span> con 12 Meses de Garantía
                </h1>
              </div>
              <p className="text-base sm:text-lg text-muted-foreground max-w-xl leading-relaxed" data-testid="text-hero-description">
                iPhones reacondicionados con baterías de larga duración y garantía de 12 meses. Envío gratis en 24h.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 pt-2">
                <Link href="/catalog">
                  <Button 
                    size="lg"
                    className="bg-secondary hover:bg-secondary/90 text-secondary-foreground px-8 py-3 text-base font-semibold"
                    data-testid="button-shop-now"
                  >
                    Ver Catálogo
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </Link>
                <Link href="/trade-in">
                  <Button 
                    variant="outline"
                    size="lg"
                    className="border-2 px-8 py-3 text-base font-semibold"
                    data-testid="button-trade-in"
                  >
                    Intercambia tu iPhone
                  </Button>
                </Link>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-border mt-8">
                <div className="flex items-center space-x-2">
                  <Shield className="w-5 h-5 text-secondary flex-shrink-0" />
                  <span className="text-sm font-medium text-foreground">Garantía 12 meses</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Check className="w-5 h-5 text-secondary flex-shrink-0" />
                  <span className="text-sm font-medium text-foreground">Como nuevo</span>
                </div>
                <div className="flex items-center space-x-2">
                  <svg className="w-5 h-5 text-secondary flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z"></path>
                  </svg>
                  <span className="text-sm font-medium text-foreground">Envío gratis</span>
                </div>
              </div>
            </div>

            <div className="relative">
              <img
                src="https://images.unsplash.com/photo-1611472173362-3f53dbd65d80?auto=format&fit=crop&w=1200&h=800"
                alt="iPhone lineup showcasing refurbished quality"
                className="rounded-lg shadow-md w-full h-auto"
                data-testid="img-hero"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Popular Models */}
      <section className="py-12 sm:py-16 lg:py-20 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8 sm:mb-12 lg:mb-16">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl xl:text-5xl font-bold text-foreground mb-3 sm:mb-4">Modelos Populares</h2>
            <p className="text-base sm:text-lg lg:text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
              Encuentra el iPhone perfecto para ti con nuestros modelos más demandados
            </p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 lg:gap-8">
            {popularModels.map((model) => (
              <Link key={model.id} href={`/catalog?model=${model.id}`}>
                <Card className="card-elevated text-center cursor-pointer group border-0 overflow-hidden" data-testid={`card-model-${model.id}`}>
                  <div className="relative overflow-hidden bg-gradient-to-br from-background to-muted/50 p-4 sm:p-6 lg:p-8">
                    <img
                      src={model.image}
                      alt={model.name}
                      className="w-16 h-16 sm:w-20 sm:h-20 lg:w-24 lg:h-24 mx-auto mb-3 sm:mb-4 lg:mb-6 object-contain transition-transform duration-300 group-hover:scale-110 filter drop-shadow-xl"
                      data-testid={`img-model-${model.id}`}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  </div>
                  <CardContent className="p-3 sm:p-4 lg:p-6 bg-card">
                    <h3 className="font-bold text-sm sm:text-base lg:text-lg text-foreground mb-1 sm:mb-2 group-hover:text-accent transition-colors duration-200" data-testid={`text-model-name-${model.id}`}>
                      {model.name}
                    </h3>
                    <p className="text-sm sm:text-base text-accent font-semibold" data-testid={`text-model-price-${model.id}`}>
                      {model.price}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-12 sm:py-16 lg:py-20 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8 sm:mb-12 lg:mb-16">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl xl:text-5xl font-bold text-foreground mb-3 sm:mb-4 lg:mb-6">Descubre nuestras categorías</h2>
            <p className="text-base sm:text-lg lg:text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
              Encuentre el iPhone perfecto según sus necesidades específicas y presupuesto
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
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {products.slice(0, 4).map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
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

      {/* CTA Section */}
      <section className="py-12 sm:py-16 bg-muted">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-3 sm:mb-4" data-testid="text-cta-title">
            ¿Listo para tu próximo iPhone?
          </h2>
          <p className="text-base sm:text-lg text-muted-foreground mb-6 sm:mb-8" data-testid="text-cta-description">
            Únete a miles de clientes satisfechos que ya han encontrado su iPhone perfecto con ElefanteRefurb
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
    </div>
  );
}
