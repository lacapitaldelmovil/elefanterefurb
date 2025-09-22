import { useState, useEffect, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Filter, Search, X, SlidersHorizontal, ArrowUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import ProductCard from "@/components/product/product-card";
import { MobileFilters } from "@/components/catalog/mobile-filters";
import { PriceRangeFilter } from "@/components/catalog/price-range-filter";
import { Product } from "@shared/schema";
import { useSEO, SEOTemplates } from "@/hooks/use-seo";

export default function Catalog() {
  const [location, navigate] = useLocation();
  const searchParams = new URLSearchParams(location.split('?')[1] || '');
  
  // SEO optimization for catalog page
  useSEO(SEOTemplates.catalog({ 
    search: searchParams.get('search') || undefined,
    model: searchParams.get('model') || undefined 
  }));
  
  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    model: searchParams.get('model') || '',
    condition: searchParams.get('condition') || '',
    category: searchParams.get('category') || '',
    storage: searchParams.get('storage') || '',
    color: searchParams.get('color') || '',
    priceRange: searchParams.get('priceRange') || '',
    minPrice: parseInt(searchParams.get('minPrice') || '100'),
    maxPrice: parseInt(searchParams.get('maxPrice') || '1000'),
    sortBy: searchParams.get('sortBy') || '',
    sortOrder: searchParams.get('sortOrder') || 'asc',
  });

  const [searchInput, setSearchInput] = useState(filters.search);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== filters.search) {
        updateFilter('search', searchInput);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput]);

  // Construct query string from filters
  const queryString = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value) queryString.set(key, String(value));
  });
  const apiUrl = `/api/products${queryString.toString() ? '?' + queryString.toString() : ''}`;

  const { data: products = [], isLoading } = useQuery<Product[]>({
    queryKey: [apiUrl],
  });

  const updateFilter = (key: string, value: string | number) => {
    // Convert "all" back to empty string for filtering
    const filterValue = value === "all" ? "" : value;
    const newFilters = { ...filters, [key]: filterValue };
    setFilters(newFilters);
    
    // Update URL
    const params = new URLSearchParams();
    Object.entries(newFilters).forEach(([k, v]) => {
      if (v && v !== '') params.set(k, String(v));
    });
    navigate(`/catalog${params.toString() ? '?' + params.toString() : ''}`);
  };

  const clearFilters = () => {
    const newFilters = {
      search: '',
      model: '',
      condition: '',
      category: '',
      storage: '',
      color: '',
      priceRange: '',
      minPrice: 100,
      maxPrice: 1000,
      sortBy: '',
      sortOrder: 'asc',
    };
    setFilters(newFilters);
    setSearchInput('');
    navigate('/catalog');
  };

  const handlePriceRangeChange = (minPrice: number, maxPrice: number) => {
    updateFilter('minPrice', minPrice);
    updateFilter('maxPrice', maxPrice);
  };

  const activeFiltersCount = Object.entries(filters)
    .filter(([key, value]) => value && value !== '' && key !== 'sortBy' && key !== 'sortOrder' && !(key === 'minPrice' && value === 100) && !(key === 'maxPrice' && value === 1000))
    .length;

  const removeFilter = (key: string) => {
    updateFilter(key, '');
  };

  return (
    <div className="min-h-screen bg-muted">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-4" data-testid="text-catalog-title">
            Catálogo de iPhones
          </h1>
          <p className="text-lg text-muted-foreground">
            Todos los modelos disponibles con diferentes condiciones
          </p>
        </div>

        {/* Mobile Filters */}
        <MobileFilters
          filters={filters}
          onFilterChange={updateFilter}
          onClearFilters={clearFilters}
          activeFiltersCount={activeFiltersCount}
          productsCount={products.length}
          searchInput={searchInput}
          onSearchInputChange={(value: string) => setSearchInput(value)}
        />

        {/* Desktop Search Bar */}
        <div className="hidden lg:block mb-8">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              type="text"
              placeholder="Buscar por modelo, nombre o características..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="pl-10 pr-4 py-3 w-full"
              data-testid="input-search-desktop"
            />
          </div>
        </div>

        {/* Desktop Filters */}
        <div className="hidden lg:block mb-8">
          <div className="flex items-center gap-4 mb-4">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-medium text-muted-foreground">Filtros</span>
              {activeFiltersCount > 0 && (
                <Badge variant="secondary" className="text-xs">
                  {activeFiltersCount}
                </Badge>
              )}
            </div>
            {activeFiltersCount > 0 && (
              <Button 
                variant="ghost" 
                size="sm"
                onClick={clearFilters}
                data-testid="button-clear-all-filters"
                className="text-xs"
              >
                Limpiar todo
              </Button>
            )}
            
            {/* Sorting - Desktop */}
            <div className="ml-auto flex items-center gap-2">
              <ArrowUpDown className="w-4 h-4 text-muted-foreground" />
              <Select value={filters.sortBy || "relevance"} onValueChange={(value) => updateFilter('sortBy', value)}>
                <SelectTrigger className="w-48" data-testid="select-desktop-sort">
                  <SelectValue placeholder="Ordenar por" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="relevance">Relevancia</SelectItem>
                  <SelectItem value="price-asc">Precio: Menor a Mayor</SelectItem>
                  <SelectItem value="price-desc">Precio: Mayor a Menor</SelectItem>
                  <SelectItem value="name">Nombre A-Z</SelectItem>
                  <SelectItem value="condition">Mejor Condición</SelectItem>
                  <SelectItem value="battery">Mejor Batería</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            <Select value={filters.model || "all"} onValueChange={(value) => updateFilter('model', value)}>
              <SelectTrigger data-testid="select-model-filter">
                <SelectValue placeholder="Modelo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los modelos</SelectItem>
                <SelectItem value="iphone-14">iPhone 14</SelectItem>
                <SelectItem value="iphone-13">iPhone 13</SelectItem>
                <SelectItem value="iphone-12">iPhone 12</SelectItem>
                <SelectItem value="iphone-se">iPhone SE</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filters.storage || "all"} onValueChange={(value) => updateFilter('storage', value)}>
              <SelectTrigger data-testid="select-storage-filter">
                <SelectValue placeholder="Almacenamiento" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Cualquier capacidad</SelectItem>
                <SelectItem value="64GB">64GB</SelectItem>
                <SelectItem value="128GB">128GB</SelectItem>
                <SelectItem value="256GB">256GB</SelectItem>
                <SelectItem value="512GB">512GB</SelectItem>
                <SelectItem value="1TB">1TB</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filters.color || "all"} onValueChange={(value) => updateFilter('color', value)}>
              <SelectTrigger data-testid="select-color-filter">
                <SelectValue placeholder="Color" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los colores</SelectItem>
                <SelectItem value="Negro">Negro</SelectItem>
                <SelectItem value="Blanco">Blanco</SelectItem>
                <SelectItem value="Azul">Azul</SelectItem>
                <SelectItem value="Rosa">Rosa</SelectItem>
                <SelectItem value="Morado">Morado</SelectItem>
                <SelectItem value="Rojo">Rojo</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filters.condition || "all"} onValueChange={(value) => updateFilter('condition', value)}>
              <SelectTrigger data-testid="select-condition-filter">
                <SelectValue placeholder="Condición" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                <SelectItem value="A">Grado A</SelectItem>
                <SelectItem value="B">Grado B</SelectItem>
                <SelectItem value="C">Grado C</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filters.priceRange || "all"} onValueChange={(value) => updateFilter('priceRange', value)}>
              <SelectTrigger data-testid="select-price-filter">
                <SelectValue placeholder="Precio" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Cualquier precio</SelectItem>
                <SelectItem value="low">€200 - €400</SelectItem>
                <SelectItem value="mid">€400 - €600</SelectItem>
                <SelectItem value="high">€600+</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filters.category || "all"} onValueChange={(value) => updateFilter('category', value)}>
              <SelectTrigger data-testid="select-category-filter">
                <SelectValue placeholder="Categoría" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                <SelectItem value="budget">Económicos</SelectItem>
                <SelectItem value="cameras">Cámaras</SelectItem>
                <SelectItem value="storage">Almacenamiento</SelectItem>
                <SelectItem value="parents">Para padres</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Price Range Filter - Desktop */}
          <div className="mt-6">
            <PriceRangeFilter
              minPrice={filters.minPrice || 100}
              maxPrice={filters.maxPrice || 1000}
              onPriceChange={handlePriceRangeChange}
              disabled={isLoading}
            />
          </div>
        </div>

        {/* Active Filters Tags */}
        {activeFiltersCount > 0 && (
          <div className="mb-6">
            <div className="flex flex-wrap gap-2">
              {filters.search && (
                <Badge variant="outline" className="flex items-center gap-1">
                  <Search className="w-3 h-3" />
                  "{filters.search}"
                  <button
                    onClick={() => removeFilter('search')}
                    className="ml-1 hover:bg-muted rounded-sm"
                    data-testid="remove-search-filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              )}
              {filters.model && (
                <Badge variant="outline" className="flex items-center gap-1">
                  {filters.model}
                  <button
                    onClick={() => removeFilter('model')}
                    className="ml-1 hover:bg-muted rounded-sm"
                    data-testid="remove-model-filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              )}
              {filters.storage && (
                <Badge variant="outline" className="flex items-center gap-1">
                  {filters.storage}
                  <button
                    onClick={() => removeFilter('storage')}
                    className="ml-1 hover:bg-muted rounded-sm"
                    data-testid="remove-storage-filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              )}
              {filters.color && (
                <Badge variant="outline" className="flex items-center gap-1">
                  {filters.color}
                  <button
                    onClick={() => removeFilter('color')}
                    className="ml-1 hover:bg-muted rounded-sm"
                    data-testid="remove-color-filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              )}
              {filters.condition && (
                <Badge variant="outline" className="flex items-center gap-1">
                  Grado {filters.condition}
                  <button
                    onClick={() => removeFilter('condition')}
                    className="ml-1 hover:bg-muted rounded-sm"
                    data-testid="remove-condition-filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              )}
              {filters.priceRange && (
                <Badge variant="outline" className="flex items-center gap-1">
                  {filters.priceRange === 'low' && '€200-€400'}
                  {filters.priceRange === 'mid' && '€400-€600'}
                  {filters.priceRange === 'high' && '€600+'}
                  <button
                    onClick={() => removeFilter('priceRange')}
                    className="ml-1 hover:bg-muted rounded-sm"
                    data-testid="remove-price-filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              )}
              {filters.category && (
                <Badge variant="outline" className="flex items-center gap-1">
                  {filters.category === 'budget' && 'Económicos'}
                  {filters.category === 'cameras' && 'Cámaras'}
                  {filters.category === 'storage' && 'Almacenamiento'}
                  {filters.category === 'parents' && 'Para padres'}
                  <button
                    onClick={() => removeFilter('category')}
                    className="ml-1 hover:bg-muted rounded-sm"
                    data-testid="remove-category-filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              )}
            </div>
          </div>
        )}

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
