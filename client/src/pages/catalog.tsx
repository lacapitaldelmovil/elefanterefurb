import { useState, useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Grid, List, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import ProductCard from "@/components/product/product-card";
import ProductListItem from "@/components/product/product-list-item";
import AdvancedFilters from "@/components/catalog/advanced-filters";
import { PullToRefresh } from "@/components/mobile/pull-to-refresh";
import { Product } from "@shared/schema";
import { useAdvancedFilters } from "@/hooks/use-advanced-filters";
import { useSEO, SEOTemplates } from "@/hooks/use-seo";
import { useScrollToTop } from "@/hooks/use-scroll-to-top";
import { queryClient } from "@/lib/queryClient";
import { cn } from "@/lib/utils";
import { generateProductListSchema, generateBreadcrumbSchema } from "@/lib/schema-org";
import { SchemaOrg } from "@/components/seo/schema-org";

export default function Catalog() {
  const [location] = useLocation();
  const searchParams = new URLSearchParams(location.split('?')[1] || '');
  
  // State for view mode
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  
  // Scroll to top when catalog loads
  useScrollToTop();
  
  // SEO optimization for catalog page
  useSEO(SEOTemplates.catalog({ 
    search: searchParams.get('search') || undefined,
    model: searchParams.get('model') || undefined 
  }));

  // Fetch all products
  const { data: products = [], isLoading, error } = useQuery<Product[]>({
    queryKey: ["/api/products"],
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Use advanced filters hook with initial filters from URL
  const {
    filteredProducts,
    availableModels,
    availableColors,
    availableStorage,
    filters,
    updateFilters,
    resultsCount,
    isFiltering
  } = useAdvancedFilters({ products });

  // Schema.org for product list
  const productListSchema = useMemo(() => {
    return generateProductListSchema(filteredProducts, 'Catálogo de iPhones Reacondicionados', window.location.origin);
  }, [filteredProducts]);

  // Schema.org breadcrumbs
  const breadcrumbSchema = useMemo(() => {
    return generateBreadcrumbSchema([
      { name: 'Inicio', url: window.location.origin },
      { name: 'Catálogo', url: `${window.location.origin}/catalog` }
    ]);
  }, []);

  // Handle pull to refresh
  const handleRefresh = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ["/api/products"] });
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse space-y-6">
            {/* Filters skeleton */}
            <div className="h-32 bg-muted rounded-lg"></div>
            {/* Products grid skeleton */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {Array.from({ length: 8 }, (_, i) => (
                <div key={i} className="h-96 bg-muted rounded-lg"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center space-y-4">
            <div className="text-destructive text-lg font-semibold">
              Error al cargar productos
            </div>
            <p className="text-muted-foreground">
              No se pudieron cargar los productos. Por favor, inténtalo de nuevo.
            </p>
            <Button onClick={() => handleRefresh()} className="w-full">
              <RefreshCw className="w-4 h-4 mr-2" />
              Reintentar
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <PullToRefresh onRefresh={handleRefresh}>
      <div className="min-h-screen bg-background">
        {/* Schema.org JSON-LD */}
        <SchemaOrg schema={productListSchema} />
        <SchemaOrg schema={breadcrumbSchema} />
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Page header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-foreground mb-2">
              Catálogo de iPhones Reacondicionados
            </h1>
            <p className="text-muted-foreground">
              Encuentra el iPhone perfecto para ti con nuestra selección de dispositivos reacondicionados de alta calidad.
            </p>
            
            {/* Configurator context banner */}
            {(searchParams.get('model') || searchParams.get('storage') || searchParams.get('color')) && (
              <Card className="mt-4 border-primary/20 bg-primary/5">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-medium text-primary mb-1">
                        Navegando desde el Configurador
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        Estos productos coinciden con tu configuración seleccionada.
                        {searchParams.get('model') && ` Modelo: ${searchParams.get('model')}`}
                        {searchParams.get('storage') && ` • ${searchParams.get('storage')}`}
                        {searchParams.get('color') && ` • ${searchParams.get('color')}`}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => window.history.pushState({}, '', '/catalog')}
                      className="text-xs"
                    >
                      Ver Todo
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Advanced filters */}
          <AdvancedFilters
            onFiltersChange={updateFilters}
            availableModels={availableModels}
            availableColors={availableColors}
            availableStorage={availableStorage}
            className="mb-6"
          />

          {/* Results header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-4">
              <h2 className="text-xl font-semibold text-foreground">
                {isFiltering ? `${resultsCount} productos encontrados` : `${resultsCount} productos disponibles`}
              </h2>
              {isFiltering && (
                <Badge variant="secondary">
                  Filtros aplicados
                </Badge>
              )}
            </div>

            {/* View mode toggle */}
            <div className="hidden md:flex items-center space-x-2">
              <Button
                variant={viewMode === 'grid' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewMode('grid')}
                data-testid="view-grid"
              >
                <Grid className="w-4 h-4" />
              </Button>
              <Button
                variant={viewMode === 'list' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewMode('list')}
                data-testid="view-list"
              >
                <List className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Products grid/list */}
          {filteredProducts.length > 0 ? (
            <div 
              className={cn(
                "gap-6",
                viewMode === 'grid' 
                  ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" 
                  : "flex flex-col space-y-4"
              )}
              data-testid="products-container"
            >
              {filteredProducts.map((product) => (
                viewMode === 'grid' ? (
                  <ProductCard key={product.id} product={product} />
                ) : (
                  <ProductListItem key={product.id} product={product} />
                )
              ))}
            </div>
          ) : (
            // Empty state
            <Card className="text-center py-16">
              <CardContent>
                <div className="space-y-4">
                  <div className="text-6xl text-muted-foreground">📱</div>
                  <h3 className="text-xl font-semibold text-foreground">
                    {isFiltering ? 'No se encontraron productos' : 'No hay productos disponibles'}
                  </h3>
                  <p className="text-muted-foreground max-w-md mx-auto">
                    {isFiltering 
                      ? 'Intenta ajustar tus filtros para encontrar más productos que coincidan con tus preferencias.'
                      : 'En este momento no hay productos disponibles. Vuelve pronto para ver nuevas ofertas.'
                    }
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Load more button for future pagination */}
          {filteredProducts.length > 0 && filteredProducts.length < products.length && (
            <div className="flex justify-center mt-12">
              <Button variant="outline" size="lg" disabled>
                Mostrando todos los resultados
              </Button>
            </div>
          )}
        </div>
      </div>
    </PullToRefresh>
  );
}