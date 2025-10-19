import { useState, useMemo } from "react";
import { Product } from "@shared/schema";
import { FilterState } from "@/components/catalog/advanced-filters";

interface UseAdvancedFiltersProps {
  products: Product[];
  initialFilters?: Partial<FilterState>;
}

interface UseAdvancedFiltersReturn {
  filteredProducts: Product[];
  availableModels: string[];
  availableColors: string[];
  availableStorage: string[];
  filters: FilterState;
  updateFilters: (filters: FilterState) => void;
  resultsCount: number;
  isFiltering: boolean;
}

export function useAdvancedFilters({ products, initialFilters = {} }: UseAdvancedFiltersProps): UseAdvancedFiltersReturn {
  // Initialize filters only once with initialFilters
  const [filters, setFilters] = useState<FilterState>(() => ({
    searchQuery: "",
    model: [],
    condition: [],
    storage: [],
    color: [],
    priceRange: [0, 2000],
    batteryHealth: [80, 100],
    sortBy: "price-low",
    onlyInStock: false,
    category: "all",
    ...initialFilters
  }));

  // Extract available options from products
  const { availableModels, availableColors, availableStorage } = useMemo(() => {
    const models = new Set<string>();
    const colors = new Set<string>();
    const storage = new Set<string>();

    products.forEach(product => {
      if (product.name) models.add(product.name);
      if (product.color) colors.add(product.color);
      if (product.storage) storage.add(product.storage);
    });

    return {
      availableModels: Array.from(models).sort(),
      availableColors: Array.from(colors).sort(),
      availableStorage: Array.from(storage).sort((a, b) => {
        // Sort storage by capacity
        const getValue = (str: string) => {
          const match = str.match(/(\d+)(GB|TB)/i);
          if (!match) return 0;
          const size = parseInt(match[1]);
          const unit = match[2].toUpperCase();
          return unit === 'TB' ? size * 1024 : size;
        };
        return getValue(a) - getValue(b);
      })
    };
  }, [products]);

  // Apply all filters
  const filteredProducts = useMemo(() => {
    let filtered = [...products];

    // Search query filter
    if (filters.searchQuery) {
      const query = filters.searchQuery.toLowerCase();
      filtered = filtered.filter(product =>
        product.name?.toLowerCase().includes(query) ||
        product.model?.toLowerCase().includes(query) ||
        product.color?.toLowerCase().includes(query) ||
        product.storage?.toLowerCase().includes(query) ||
        product.description?.toLowerCase().includes(query)
      );
    }

    // Model filter
    if (filters.model.length > 0) {
      filtered = filtered.filter(product =>
        filters.model.includes(product.name || "")
      );
    }

    // Condition filter
    if (filters.condition.length > 0) {
      filtered = filtered.filter(product =>
        filters.condition.includes(product.condition || "")
      );
    }

    // Storage filter
    if (filters.storage.length > 0) {
      filtered = filtered.filter(product =>
        filters.storage.includes(product.storage || "")
      );
    }

    // Color filter
    if (filters.color.length > 0) {
      filtered = filtered.filter(product =>
        filters.color.includes(product.color || "")
      );
    }

    // Price range filter
    filtered = filtered.filter(product => {
      const price = parseFloat(product.priceEur || product.price || "0");
      return price >= filters.priceRange[0] && price <= filters.priceRange[1];
    });

    // Battery health filter
    filtered = filtered.filter(product => {
      const battery = product.batteryHealth || 0;
      return battery >= filters.batteryHealth[0] && battery <= filters.batteryHealth[1];
    });

    // Stock filter
    if (filters.onlyInStock) {
      filtered = filtered.filter(product =>
        (product.stockQuantity || 0) > 0
      );
    }

    // Category filter
    if (filters.category !== "all") {
      filtered = filtered.filter(product =>
        product.category === filters.category
      );
    }

    // Sort results
    filtered.sort((a, b) => {
      const getPriceValue = (product: Product) => parseFloat(product.priceEur || product.price || "0");
      const getBatteryValue = (product: Product) => product.batteryHealth || 0;
      const getConditionValue = (product: Product) => {
        const conditionOrder = { 'A': 3, 'B': 2, 'C': 1 };
        return conditionOrder[product.condition as keyof typeof conditionOrder] || 0;
      };

      switch (filters.sortBy) {
        case "price-low":
          return getPriceValue(a) - getPriceValue(b);
        case "price-high":
          return getPriceValue(b) - getPriceValue(a);
        case "name-az":
          return (a.name || "").localeCompare(b.name || "");
        case "name-za":
          return (b.name || "").localeCompare(a.name || "");
        case "battery-high":
          return getBatteryValue(b) - getBatteryValue(a);
        case "battery-low":
          return getBatteryValue(a) - getBatteryValue(b);
        case "condition-best":
          return getConditionValue(b) - getConditionValue(a);
        case "newest":
          return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
        default:
          return 0;
      }
    });

    return filtered;
  }, [products, filters]);

  // Check if any filters are active
  const isFiltering = useMemo(() => {
    return filters.searchQuery !== "" ||
           filters.model.length > 0 ||
           filters.condition.length > 0 ||
           filters.storage.length > 0 ||
           filters.color.length > 0 ||
           filters.priceRange[0] > 0 ||
           filters.priceRange[1] < 2000 ||
           filters.batteryHealth[0] > 80 ||
           filters.batteryHealth[1] < 100 ||
           filters.onlyInStock ||
           filters.category !== "all";
  }, [filters]);

  const updateFilters = (newFilters: FilterState) => {
    setFilters(newFilters);
  };

  return {
    filteredProducts,
    availableModels,
    availableColors,
    availableStorage,
    filters,
    updateFilters,
    resultsCount: filteredProducts.length,
    isFiltering
  };
}