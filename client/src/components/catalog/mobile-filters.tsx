import { useState } from "react";
import { X, Filter, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  DrawerClose,
} from "@/components/ui/drawer";

interface MobileFiltersProps {
  filters: {
    search: string;
    model: string;
    condition: string;
    category: string;
    storage: string;
    color: string;
    priceRange: string;
    minPrice?: number;
    maxPrice?: number;
    sortBy?: string;
    sortOrder?: string;
  };
  onFilterChange: (key: string, value: string | number) => void;
  onClearFilters: () => void;
  activeFiltersCount: number;
  productsCount: number;
  searchInput: string;
  onSearchInputChange: (value: string) => void;
}

export function MobileFilters({
  filters,
  onFilterChange,
  onClearFilters,
  activeFiltersCount,
  productsCount,
  searchInput,
  onSearchInputChange,
}: MobileFiltersProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [priceRange, setPriceRange] = useState<[number, number]>([
    filters.minPrice || 100,
    filters.maxPrice || 1000
  ]);

  const handlePriceRangeChange = (values: number[]) => {
    setPriceRange([values[0], values[1]]);
    onFilterChange('minPrice', values[0]);
    onFilterChange('maxPrice', values[1]);
  };

  const removeFilter = (key: string) => {
    if (key === 'priceRange') {
      onFilterChange('minPrice', '');
      onFilterChange('maxPrice', '');
      setPriceRange([100, 1000]);
    } else {
      onFilterChange(key, '');
    }
  };

  const applyFilters = () => {
    setIsOpen(false);
  };

  return (
    <>
      {/* Mobile Filter Button */}
      <div className="lg:hidden flex items-center gap-3 mb-6">
        <Drawer open={isOpen} onOpenChange={setIsOpen}>
          <DrawerTrigger asChild>
            <Button variant="outline" className="flex-1" data-testid="button-mobile-filters">
              <Filter className="w-4 h-4 mr-2" />
              Filtros
              {activeFiltersCount > 0 && (
                <Badge variant="secondary" className="ml-2 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs">
                  {activeFiltersCount}
                </Badge>
              )}
            </Button>
          </DrawerTrigger>
          <DrawerContent className="max-h-[90vh]" data-testid="drawer-mobile-filters">
            <DrawerHeader>
              <DrawerTitle className="flex items-center gap-2">
                <SlidersHorizontal className="w-5 h-5" />
                Filtrar Productos
              </DrawerTitle>
              <DrawerDescription>
                {productsCount} productos encontrados
              </DrawerDescription>
            </DrawerHeader>
            
            <div className="px-4 overflow-y-auto flex-1">
              <div className="space-y-6 pb-6">
                {/* Search */}
                <div>
                  <label className="text-sm font-medium mb-2 block">Buscar</label>
                  <Input
                    placeholder="Buscar por modelo, nombre..."
                    value={searchInput}
                    onChange={(e) => onSearchInputChange(e.target.value)}
                    data-testid="input-mobile-search"
                  />
                </div>

                {/* Price Range Slider */}
                <div>
                  <label className="text-sm font-medium mb-3 block">
                    Rango de Precio: €{priceRange[0]} - €{priceRange[1]}
                  </label>
                  <div className="px-2">
                    <Slider
                      value={priceRange}
                      onValueChange={handlePriceRangeChange}
                      max={1200}
                      min={50}
                      step={25}
                      className="w-full"
                      data-testid="slider-price-range"
                    />
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground mt-2">
                    <span>€50</span>
                    <span>€1200+</span>
                  </div>
                </div>

                <Separator />

                {/* Sorting */}
                <div>
                  <label className="text-sm font-medium mb-2 block">Ordenar por</label>
                  <Select value={filters.sortBy || "relevance"} onValueChange={(value) => onFilterChange('sortBy', value)}>
                    <SelectTrigger data-testid="select-mobile-sort">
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

                <Separator />

                {/* Model Filter */}
                <div>
                  <label className="text-sm font-medium mb-2 block">Modelo</label>
                  <Select value={filters.model || "all"} onValueChange={(value) => onFilterChange('model', value)}>
                    <SelectTrigger data-testid="select-mobile-model">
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
                </div>

                {/* Storage Filter */}
                <div>
                  <label className="text-sm font-medium mb-2 block">Almacenamiento</label>
                  <Select value={filters.storage || "all"} onValueChange={(value) => onFilterChange('storage', value)}>
                    <SelectTrigger data-testid="select-mobile-storage">
                      <SelectValue placeholder="Cualquier capacidad" />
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
                </div>

                {/* Condition Filter */}
                <div>
                  <label className="text-sm font-medium mb-2 block">Condición</label>
                  <Select value={filters.condition || "all"} onValueChange={(value) => onFilterChange('condition', value)}>
                    <SelectTrigger data-testid="select-mobile-condition">
                      <SelectValue placeholder="Todas las condiciones" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas</SelectItem>
                      <SelectItem value="A">Grado A - Como nuevo</SelectItem>
                      <SelectItem value="B">Grado B - Muy bueno</SelectItem>
                      <SelectItem value="C">Grado C - Bueno</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Color Filter */}
                <div>
                  <label className="text-sm font-medium mb-2 block">Color</label>
                  <Select value={filters.color || "all"} onValueChange={(value) => onFilterChange('color', value)}>
                    <SelectTrigger data-testid="select-mobile-color">
                      <SelectValue placeholder="Todos los colores" />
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
                </div>

                {/* Category Filter */}
                <div>
                  <label className="text-sm font-medium mb-2 block">Categoría</label>
                  <Select value={filters.category || "all"} onValueChange={(value) => onFilterChange('category', value)}>
                    <SelectTrigger data-testid="select-mobile-category">
                      <SelectValue placeholder="Todas las categorías" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas</SelectItem>
                      <SelectItem value="budget">Económico</SelectItem>
                      <SelectItem value="parents">Para Padres</SelectItem>
                      <SelectItem value="cameras">Fotografía</SelectItem>
                      <SelectItem value="storage">Almacenamiento</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            <DrawerFooter>
              <div className="flex gap-3">
                <Button 
                  variant="outline" 
                  onClick={onClearFilters}
                  className="flex-1"
                  data-testid="button-clear-filters-mobile"
                >
                  Limpiar
                </Button>
                <DrawerClose asChild>
                  <Button onClick={applyFilters} className="flex-1" data-testid="button-apply-filters-mobile">
                    Ver {productsCount} productos
                  </Button>
                </DrawerClose>
              </div>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>

        {/* Sort Button */}
        <Select value={filters.sortBy || "relevance"} onValueChange={(value) => onFilterChange('sortBy', value)}>
          <SelectTrigger className="w-40" data-testid="select-mobile-sort-quick">
            <SelectValue placeholder="Ordenar" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="relevance">Relevancia</SelectItem>
            <SelectItem value="price-asc">€ Menor</SelectItem>
            <SelectItem value="price-desc">€ Mayor</SelectItem>
            <SelectItem value="name">A-Z</SelectItem>
            <SelectItem value="condition">Condición</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Active Filters (Mobile) */}
      {activeFiltersCount > 0 && (
        <div className="lg:hidden mb-6">
          <div className="flex flex-wrap gap-2">
            {Object.entries(filters)
              .filter(([key, value]) => value && key !== 'search' && key !== 'sortBy' && key !== 'sortOrder')
              .map(([key, value]) => (
                <Badge
                  key={key}
                  variant="secondary"
                  className="gap-1"
                  data-testid={`badge-active-filter-${key}`}
                >
                  {key === 'priceRange' && '€'}
                  {value as string}
                  <button
                    onClick={() => removeFilter(key)}
                    className="ml-1 hover:bg-secondary-foreground/20 rounded-full p-0.5"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              ))}
          </div>
        </div>
      )}
    </>
  );
}