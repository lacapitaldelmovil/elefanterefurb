import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import ProductCard from "@/components/product/product-card";
import { Product } from "@shared/schema";

export default function Catalog() {
  const [location, navigate] = useLocation();
  const searchParams = new URLSearchParams(location.split('?')[1] || '');
  
  const [filters, setFilters] = useState({
    model: searchParams.get('model') || '',
    condition: searchParams.get('condition') || '',
    category: searchParams.get('category') || '',
    priceRange: searchParams.get('priceRange') || '',
  });

  // Construct query string from filters
  const queryString = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value) queryString.set(key, value);
  });
  const apiUrl = `/api/products${queryString.toString() ? '?' + queryString.toString() : ''}`;

  const { data: products = [], isLoading } = useQuery<Product[]>({
    queryKey: [apiUrl],
  });

  const updateFilter = (key: string, value: string) => {
    // Convert "all" back to empty string for filtering
    const filterValue = value === "all" ? "" : value;
    const newFilters = { ...filters, [key]: filterValue };
    setFilters(newFilters);
    
    // Update URL
    const params = new URLSearchParams();
    Object.entries(newFilters).forEach(([k, v]) => {
      if (v) params.set(k, v);
    });
    navigate(`/catalog${params.toString() ? '?' + params.toString() : ''}`);
  };

  const clearFilters = () => {
    setFilters({
      model: '',
      condition: '',
      category: '',
      priceRange: '',
    });
    navigate('/catalog');
  };

  return (
    <div className="min-h-screen bg-muted">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-4" data-testid="text-catalog-title">
              Catálogo de iPhones
            </h1>
            <p className="text-lg text-muted-foreground">
              Todos los modelos disponibles con diferentes condiciones
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-4 mt-6 lg:mt-0">
            <Select value={filters.model || "all"} onValueChange={(value) => updateFilter('model', value)}>
              <SelectTrigger className="w-full sm:w-48" data-testid="select-model-filter">
                <SelectValue placeholder="Todos los modelos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los modelos</SelectItem>
                <SelectItem value="iphone-14">iPhone 14</SelectItem>
                <SelectItem value="iphone-13">iPhone 13</SelectItem>
                <SelectItem value="iphone-12">iPhone 12</SelectItem>
                <SelectItem value="iphone-se">iPhone SE</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filters.condition || "all"} onValueChange={(value) => updateFilter('condition', value)}>
              <SelectTrigger className="w-full sm:w-48" data-testid="select-condition-filter">
                <SelectValue placeholder="Todas las condiciones" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las condiciones</SelectItem>
                <SelectItem value="A">Grado A - Como nuevo</SelectItem>
                <SelectItem value="B">Grado B - Muy bueno</SelectItem>
                <SelectItem value="C">Grado C - Bueno</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filters.priceRange || "all"} onValueChange={(value) => updateFilter('priceRange', value)}>
              <SelectTrigger className="w-full sm:w-48" data-testid="select-price-filter">
                <SelectValue placeholder="Precio" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Precio</SelectItem>
                <SelectItem value="low">€200 - €400</SelectItem>
                <SelectItem value="mid">€400 - €600</SelectItem>
                <SelectItem value="high">€600+</SelectItem>
              </SelectContent>
            </Select>

            {(filters.model || filters.condition || filters.category || filters.priceRange) && (
              <Button 
                variant="outline" 
                onClick={clearFilters}
                data-testid="button-clear-filters"
              >
                Limpiar filtros
              </Button>
            )}
          </div>
        </div>

        {/* Results count */}
        <div className="mb-6">
          <p className="text-muted-foreground" data-testid="text-results-count">
            {isLoading ? "Cargando..." : `${products.length} productos encontrados`}
          </p>
        </div>

        {/* Products Grid */}
        {isLoading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {Array.from({ length: 8 }, (_, i) => (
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
            <Filter className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-foreground mb-2" data-testid="text-no-products">
              No se encontraron productos
            </h3>
            <p className="text-muted-foreground mb-4">
              Intenta ajustar los filtros para ver más resultados
            </p>
            <Button onClick={clearFilters} data-testid="button-clear-filters-empty">
              Limpiar filtros
            </Button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
