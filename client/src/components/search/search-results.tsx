import { useState } from "react";
import { Grid, List, ArrowUpDown, Filter, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import ProductCard from "@/components/product/product-card";
import { Product, SearchResult, SearchFilters } from "@shared/schema";
import { cn } from "@/lib/utils";

interface SearchResultsProps {
  searchResult: SearchResult;
  searchQuery?: string;
  filters: SearchFilters;
  onFilterChange: (key: string, value: string | number) => void;
  onClearFilters: () => void;
  onRemoveFilter: (key: string) => void;
  isLoading?: boolean;
  className?: string;
}

type ViewMode = 'grid' | 'list';

export function SearchResults({
  searchResult,
  searchQuery,
  filters,
  onFilterChange,
  onClearFilters,
  onRemoveFilter,
  isLoading = false,
  className
}: SearchResultsProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  const { products = [], totalCount = 0, facets, searchTime } = searchResult;

  const activeFiltersCount = Object.entries(filters)
    .filter(([key, value]) => 
      value && 
      value !== '' && 
      key !== 'sortBy' && 
      key !== 'sortOrder' && 
      !(key === 'minPrice' && value === 100) && 
      !(key === 'maxPrice' && value === 1000)
    ).length;

  const highlightText = (text: string, query?: string) => {
    if (!query?.trim()) return text;
    
    const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);
    
    return parts.map((part, index) =>
      regex.test(part) ? (
        <mark key={index} className="bg-yellow-200 text-yellow-900 font-medium rounded px-1">
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  const ProductCardWithHighlight = ({ product }: { product: Product }) => {
    if (!searchQuery) {
      return <ProductCard product={product} />;
    }

    // Create highlighted version of product for display
    const highlightedProduct = {
      ...product,
      name: highlightText(product.name, searchQuery),
      model: highlightText(product.model, searchQuery),
      storage: highlightText(product.storage, searchQuery),
      color: highlightText(product.color, searchQuery),
    };

    return (
      <Card className="phone-card overflow-hidden shadow-lg hover:shadow-xl cursor-pointer group" data-testid={`search-result-${product.id}`}>
        <div className="relative">
          <img
            src={product.images[0] || 'https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-1.jpg'}
            alt={`${product.name} refurbished`}
            className="w-full h-48 sm:h-64 object-cover group-hover:scale-105 transition-transform duration-300"
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              target.src = 'https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-1.jpg';
            }}
          />
          <div className="absolute top-3 left-3 flex flex-col gap-2">
            <Badge className="text-xs font-medium">
              {product.condition === 'A' ? 'Grado A' : product.condition === 'B' ? 'Grado B' : 'Grado C'}
            </Badge>
          </div>
        </div>
        
        <CardContent className="p-6">
          <div className="flex items-start justify-between mb-2">
            <h3 className="text-lg font-semibold text-foreground" data-testid={`highlighted-product-name-${product.id}`}>
              {highlightedProduct.name}
            </h3>
            <span className="text-xl font-bold text-foreground">
              €{product.price}
            </span>
          </div>
          
          <p className="text-sm text-muted-foreground mb-3">
            <span data-testid={`highlighted-storage-${product.id}`}>{highlightedProduct.storage}</span> • <span data-testid={`highlighted-color-${product.id}`}>{highlightedProduct.color}</span>
          </p>
          
          <div className="flex items-center space-x-4 mb-4">
            <div className="flex items-center">
              <div className="w-3 h-3 rounded-full bg-green-500 mr-2"></div>
              <span className="text-xs text-muted-foreground">
                Batería {product.batteryHealth}%
              </span>
            </div>
          </div>
          
          <Button className="w-full py-3 rounded-lg font-semibold bg-primary hover:bg-primary/90 text-primary-foreground">
            Añadir al carrito
          </Button>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className={cn("space-y-6", className)}>
      {/* Results Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-foreground" data-testid="search-results-title">
              {searchQuery ? `Resultados para "${searchQuery}"` : 'Productos'}
            </h2>
            {searchTime && (
              <Badge variant="outline" className="text-xs">
                {searchTime}ms
              </Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground" data-testid="search-results-count">
            {isLoading ? "Cargando..." : `${totalCount} productos encontrados`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* View Mode Toggle */}
          <div className="flex border rounded-lg">
            <Button
              variant={viewMode === 'grid' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('grid')}
              className="rounded-r-none"
              data-testid="grid-view-button"
            >
              <Grid className="w-4 h-4" />
            </Button>
            <Button
              variant={viewMode === 'list' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('list')}
              className="rounded-l-none"
              data-testid="list-view-button"
            >
              <List className="w-4 h-4" />
            </Button>
          </div>

          {/* Sort Dropdown */}
          <Select value={filters.sortBy || "relevance"} onValueChange={(value) => onFilterChange('sortBy', value)}>
            <SelectTrigger className="w-48" data-testid="sort-select">
              <ArrowUpDown className="w-4 h-4 mr-2" />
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

      {/* Active Filters */}
      {activeFiltersCount > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-foreground">Filtros activos:</span>
            <Button 
              variant="ghost" 
              size="sm"
              onClick={onClearFilters}
              data-testid="clear-all-filters"
              className="text-xs"
            >
              Limpiar todo
            </Button>
          </div>
          <div className="flex flex-wrap gap-2" data-testid="active-filters">
            {filters.search && (
              <Badge variant="outline" className="flex items-center gap-1">
                Búsqueda: "{filters.search}"
                <button
                  onClick={() => onRemoveFilter('search')}
                  className="ml-1 hover:bg-muted rounded-sm"
                  data-testid="remove-search-filter"
                >
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            )}
            {filters.model && (
              <Badge variant="outline" className="flex items-center gap-1">
                Modelo: {filters.model}
                <button
                  onClick={() => onRemoveFilter('model')}
                  className="ml-1 hover:bg-muted rounded-sm"
                  data-testid="remove-model-filter"
                >
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            )}
            {filters.storage && (
              <Badge variant="outline" className="flex items-center gap-1">
                Almacenamiento: {filters.storage}
                <button
                  onClick={() => onRemoveFilter('storage')}
                  className="ml-1 hover:bg-muted rounded-sm"
                  data-testid="remove-storage-filter"
                >
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            )}
            {filters.condition && (
              <Badge variant="outline" className="flex items-center gap-1">
                Condición: Grado {filters.condition}
                <button
                  onClick={() => onRemoveFilter('condition')}
                  className="ml-1 hover:bg-muted rounded-sm"
                  data-testid="remove-condition-filter"
                >
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            )}
            {filters.color && (
              <Badge variant="outline" className="flex items-center gap-1">
                Color: {filters.color}
                <button
                  onClick={() => onRemoveFilter('color')}
                  className="ml-1 hover:bg-muted rounded-sm"
                  data-testid="remove-color-filter"
                >
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            )}
            {filters.category && (
              <Badge variant="outline" className="flex items-center gap-1">
                Categoría: {filters.category}
                <button
                  onClick={() => onRemoveFilter('category')}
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

      {/* Search Facets */}
      {facets && !isLoading && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-muted/50 rounded-lg">
          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground">Modelos</span>
            <div className="space-y-1">
              {facets.models?.slice(0, 3).map((facet) => (
                <button
                  key={facet.value}
                  onClick={() => onFilterChange('model', facet.value)}
                  className="text-xs text-left hover:text-primary"
                  data-testid={`facet-model-${facet.value}`}
                >
                  {facet.value} ({facet.count})
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground">Almacenamiento</span>
            <div className="space-y-1">
              {facets.storage?.slice(0, 3).map((facet) => (
                <button
                  key={facet.value}
                  onClick={() => onFilterChange('storage', facet.value)}
                  className="text-xs text-left hover:text-primary"
                  data-testid={`facet-storage-${facet.value}`}
                >
                  {facet.value} ({facet.count})
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground">Colores</span>
            <div className="space-y-1">
              {facets.colors?.slice(0, 3).map((facet) => (
                <button
                  key={facet.value}
                  onClick={() => onFilterChange('color', facet.value)}
                  className="text-xs text-left hover:text-primary"
                  data-testid={`facet-color-${facet.value}`}
                >
                  {facet.value} ({facet.count})
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground">Condiciones</span>
            <div className="space-y-1">
              {facets.conditions?.slice(0, 3).map((facet) => (
                <button
                  key={facet.value}
                  onClick={() => onFilterChange('condition', facet.value)}
                  className="text-xs text-left hover:text-primary"
                  data-testid={`facet-condition-${facet.value}`}
                >
                  Grado {facet.value} ({facet.count})
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <Separator />

      {/* Results Grid/List */}
      {isLoading ? (
        <div className={cn(
          viewMode === 'grid' 
            ? "grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
            : "space-y-4"
        )}>
          {Array.from({ length: 8 }, (_, i) => (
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
          <Filter className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-foreground mb-2" data-testid="no-results-message">
            No se encontraron productos
          </h3>
          <p className="text-muted-foreground mb-4">
            {searchQuery 
              ? `No hay productos que coincidan con "${searchQuery}"`
              : "Intenta ajustar los filtros para ver más resultados"
            }
          </p>
          <div className="space-x-2">
            {searchQuery && (
              <Button variant="outline" onClick={() => onRemoveFilter('search')} data-testid="clear-search">
                Quitar búsqueda
              </Button>
            )}
            <Button onClick={onClearFilters} data-testid="clear-all-filters-no-results">
              Limpiar filtros
            </Button>
          </div>
        </div>
      ) : (
        <div 
          className={cn(
            viewMode === 'grid' 
              ? "grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
              : "space-y-4"
          )}
          data-testid="search-results-grid"
        >
          {products.map((product) => (
            <ProductCardWithHighlight key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}