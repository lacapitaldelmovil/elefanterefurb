import { useState, useMemo } from "react";
import { Search, Filter, X, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import { usePrice } from "@/hooks/use-price";

interface AdvancedFiltersProps {
  onFiltersChange: (filters: FilterState) => void;
  availableModels: string[];
  availableColors: string[];
  availableStorage: string[];
  className?: string;
}

export interface FilterState {
  searchQuery: string;
  model: string[];
  condition: string[];
  storage: string[];
  color: string[];
  priceRange: [number, number];
  batteryHealth: [number, number];
  sortBy: string;
  onlyInStock: boolean;
  category: string;
}

const initialFilters: FilterState = {
  searchQuery: "",
  model: [],
  condition: [],
  storage: [],
  color: [],
  priceRange: [0, 2000],
  batteryHealth: [80, 100],
  sortBy: "price-low",
  onlyInStock: false,
  category: "all"
};

export default function AdvancedFilters({ 
  onFiltersChange, 
  availableModels, 
  availableColors, 
  availableStorage,
  className 
}: AdvancedFiltersProps) {
  const [filters, setFilters] = useState<FilterState>(initialFilters);
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeFiltersCount, setActiveFiltersCount] = useState(0);
  const { format: formatPrice } = usePrice();

  // Count active filters
  const countActiveFilters = useMemo(() => {
    let count = 0;
    if (filters.searchQuery) count++;
    if (filters.model.length > 0) count++;
    if (filters.condition.length > 0) count++;
    if (filters.storage.length > 0) count++;
    if (filters.color.length > 0) count++;
    if (filters.priceRange[0] > 0 || filters.priceRange[1] < 2000) count++;
    if (filters.batteryHealth[0] > 80 || filters.batteryHealth[1] < 100) count++;
    if (filters.onlyInStock) count++;
    if (filters.category !== "all") count++;
    return count;
  }, [filters]);

  // Update filters and notify parent
  const updateFilters = (newFilters: Partial<FilterState>) => {
    const updatedFilters = { ...filters, ...newFilters };
    setFilters(updatedFilters);
    onFiltersChange(updatedFilters);
  };

  // Clear all filters
  const clearAllFilters = () => {
    setFilters(initialFilters);
    onFiltersChange(initialFilters);
  };

  // Toggle array filter (for multi-select)
  const toggleArrayFilter = (key: keyof FilterState, value: string) => {
    const currentArray = filters[key] as string[];
    const newArray = currentArray.includes(value)
      ? currentArray.filter(item => item !== value)
      : [...currentArray, value];
    
    updateFilters({ [key]: newArray });
  };

  // Remove specific filter
  const removeFilter = (key: keyof FilterState, value?: string) => {
    if (value && Array.isArray(filters[key])) {
      const newArray = (filters[key] as string[]).filter(item => item !== value);
      updateFilters({ [key]: newArray });
    } else {
      updateFilters({ [key]: key === 'priceRange' ? [0, 2000] : key === 'batteryHealth' ? [80, 100] : '' });
    }
  };

  const conditionOptions = [
    { value: "A", label: "Grado A - Como nuevo" },
    { value: "B", label: "Grado B - Muy bueno" },
    { value: "C", label: "Grado C - Bueno" }
  ];

  const sortOptions = [
    { value: "price-low", label: "Precio: Menor a mayor" },
    { value: "price-high", label: "Precio: Mayor a menor" },
    { value: "name-az", label: "Nombre: A-Z" },
    { value: "name-za", label: "Nombre: Z-A" },
    { value: "battery-high", label: "Batería: Mayor porcentaje" },
    { value: "battery-low", label: "Batería: Menor porcentaje" },
    { value: "newest", label: "Más recientes" },
    { value: "condition-best", label: "Mejor condición" }
  ];

  const categoryOptions = [
    { value: "all", label: "Todas las categorías" },
    { value: "cameras", label: "Cámaras y fotografía" },
    { value: "budget", label: "Económicos" },
    { value: "laptops", label: "Laptops y trabajo" },
    { value: "parents", label: "Para padres" },
    { value: "storage", label: "Almacenamiento" }
  ];

  // Active filters display
  const activeFilters = useMemo(() => {
    const active = [];
    
    if (filters.searchQuery) {
      active.push({ key: 'searchQuery', label: `"${filters.searchQuery}"`, value: filters.searchQuery });
    }
    
    filters.model.forEach(model => {
      active.push({ key: 'model', label: model, value: model });
    });
    
    filters.condition.forEach(condition => {
      active.push({ key: 'condition', label: `Grado ${condition}`, value: condition });
    });
    
    filters.storage.forEach(storage => {
      active.push({ key: 'storage', label: storage, value: storage });
    });
    
    filters.color.forEach(color => {
      active.push({ key: 'color', label: color, value: color });
    });
    
    if (filters.priceRange[0] > 0 || filters.priceRange[1] < 2000) {
      active.push({ 
        key: 'priceRange', 
        label: `${formatPrice(filters.priceRange[0])} - ${formatPrice(filters.priceRange[1])}`,
        value: 'priceRange'
      });
    }
    
    if (filters.batteryHealth[0] > 80 || filters.batteryHealth[1] < 100) {
      active.push({ 
        key: 'batteryHealth', 
        label: `Batería: ${filters.batteryHealth[0]}% - ${filters.batteryHealth[1]}%`,
        value: 'batteryHealth'
      });
    }
    
    if (filters.onlyInStock) {
      active.push({ key: 'onlyInStock', label: 'Solo en stock', value: 'true' });
    }
    
    if (filters.category !== 'all') {
      const categoryLabel = categoryOptions.find(c => c.value === filters.category)?.label || filters.category;
      active.push({ key: 'category', label: categoryLabel, value: filters.category });
    }
    
    return active;
  }, [filters, formatPrice]);

  return (
    <Card className={cn("mb-6", className)}>
      <CardContent className="p-6">
        {/* Search and quick filters */}
        <div className="space-y-4">
          {/* Search bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              placeholder="Buscar iPhone por modelo, color, almacenamiento..."
              value={filters.searchQuery}
              onChange={(e) => updateFilters({ searchQuery: e.target.value })}
              className="pl-10 pr-4"
              data-testid="search-input"
            />
          </div>

          {/* Quick filters row */}
          <div className="flex flex-wrap gap-3 items-center">
            <Select value={filters.sortBy} onValueChange={(value) => updateFilters({ sortBy: value })}>
              <SelectTrigger className="w-48" data-testid="sort-select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {sortOptions.map(option => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={filters.category} onValueChange={(value) => updateFilters({ category: value })}>
              <SelectTrigger className="w-48" data-testid="category-select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {categoryOptions.map(option => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="only-in-stock"
                checked={filters.onlyInStock}
                onCheckedChange={(checked) => updateFilters({ onlyInStock: checked as boolean })}
                data-testid="stock-checkbox"
              />
              <label htmlFor="only-in-stock" className="text-sm font-medium">
                Solo productos en stock
              </label>
            </div>

            <Button
              variant="outline"
              onClick={() => setIsExpanded(!isExpanded)}
              className="ml-auto"
              data-testid="expand-filters"
            >
              <Filter className="w-4 h-4 mr-2" />
              Filtros avanzados
              {countActiveFilters > 0 && (
                <Badge variant="secondary" className="ml-2">
                  {countActiveFilters}
                </Badge>
              )}
              {isExpanded ? <ChevronUp className="w-4 h-4 ml-2" /> : <ChevronDown className="w-4 h-4 ml-2" />}
            </Button>
          </div>

          {/* Active filters */}
          {activeFilters.length > 0 && (
            <div className="flex flex-wrap gap-2 items-center pt-2 border-t">
              <span className="text-sm font-medium text-muted-foreground">Filtros activos:</span>
              {activeFilters.map((filter, index) => (
                <Badge
                  key={`${filter.key}-${filter.value}-${index}`}
                  variant="secondary"
                  className="cursor-pointer hover:bg-destructive hover:text-destructive-foreground"
                  onClick={() => removeFilter(filter.key as keyof FilterState, filter.value)}
                  data-testid={`active-filter-${filter.key}-${index}`}
                >
                  {filter.label}
                  <X className="w-3 h-3 ml-1" />
                </Badge>
              ))}
              <Button
                variant="ghost"
                size="sm"
                onClick={clearAllFilters}
                className="text-muted-foreground hover:text-foreground"
                data-testid="clear-all-filters"
              >
                Limpiar todo
              </Button>
            </div>
          )}
        </div>

        {/* Advanced filters */}
        <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
          <CollapsibleContent className="space-y-6 pt-6 border-t mt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Model filter */}
              <div>
                <label className="text-sm font-medium mb-3 block">Modelo</label>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {availableModels.map(model => (
                    <div key={model} className="flex items-center space-x-2">
                      <Checkbox
                        id={`model-${model}`}
                        checked={filters.model.includes(model)}
                        onCheckedChange={() => toggleArrayFilter('model', model)}
                        data-testid={`model-filter-${model}`}
                      />
                      <label htmlFor={`model-${model}`} className="text-sm">
                        {model}
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              {/* Condition filter */}
              <div>
                <label className="text-sm font-medium mb-3 block">Condición</label>
                <div className="space-y-2">
                  {conditionOptions.map(condition => (
                    <div key={condition.value} className="flex items-center space-x-2">
                      <Checkbox
                        id={`condition-${condition.value}`}
                        checked={filters.condition.includes(condition.value)}
                        onCheckedChange={() => toggleArrayFilter('condition', condition.value)}
                        data-testid={`condition-filter-${condition.value}`}
                      />
                      <label htmlFor={`condition-${condition.value}`} className="text-sm">
                        {condition.label}
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              {/* Storage filter */}
              <div>
                <label className="text-sm font-medium mb-3 block">Almacenamiento</label>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {availableStorage.map(storage => (
                    <div key={storage} className="flex items-center space-x-2">
                      <Checkbox
                        id={`storage-${storage}`}
                        checked={filters.storage.includes(storage)}
                        onCheckedChange={() => toggleArrayFilter('storage', storage)}
                        data-testid={`storage-filter-${storage}`}
                      />
                      <label htmlFor={`storage-${storage}`} className="text-sm">
                        {storage}
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              {/* Color filter */}
              <div>
                <label className="text-sm font-medium mb-3 block">Color</label>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {availableColors.map(color => (
                    <div key={color} className="flex items-center space-x-2">
                      <Checkbox
                        id={`color-${color}`}
                        checked={filters.color.includes(color)}
                        onCheckedChange={() => toggleArrayFilter('color', color)}
                        data-testid={`color-filter-${color}`}
                      />
                      <label htmlFor={`color-${color}`} className="text-sm">
                        {color}
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              {/* Price range filter */}
              <div>
                <label className="text-sm font-medium mb-3 block">
                  Rango de precio: {formatPrice(filters.priceRange[0])} - {formatPrice(filters.priceRange[1])}
                </label>
                <Slider
                  value={filters.priceRange}
                  onValueChange={(value) => updateFilters({ priceRange: value as [number, number] })}
                  min={0}
                  max={2000}
                  step={50}
                  className="w-full"
                  data-testid="price-range-slider"
                />
              </div>

              {/* Battery health filter */}
              <div>
                <label className="text-sm font-medium mb-3 block">
                  Salud de batería: {filters.batteryHealth[0]}% - {filters.batteryHealth[1]}%
                </label>
                <Slider
                  value={filters.batteryHealth}
                  onValueChange={(value) => updateFilters({ batteryHealth: value as [number, number] })}
                  min={70}
                  max={100}
                  step={5}
                  className="w-full"
                  data-testid="battery-health-slider"
                />
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
    </Card>
  );
}