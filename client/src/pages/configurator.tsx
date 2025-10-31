import { useState, useMemo, useRef, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Product } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Shield, Star, Battery, Package, ShoppingCart, Check, Search, Eye, Zap, AlertCircle } from "lucide-react";
import { useCartStore } from "@/lib/cart-store";
import { useToast } from "@/hooks/use-toast";
import { usePrice } from "@/hooks/use-price";
import { useRegion } from "@/hooks/use-region";
import { isProductInStock } from "@/lib/product-stock";
import ProductImageGallery from "@/components/product/product-image-gallery";
import { cn } from "@/lib/utils";
import { useLocation } from "wouter";
import { useProductStockUpdates } from "@/hooks/use-stock-monitor";
import FinancingCalculator from "@/components/product/financing-calculator";
import { generateFAQSchema, generateBreadcrumbSchema } from "@/lib/schema-org";
import { SchemaOrg } from "@/components/seo/schema-org";
import "./configurator.css";

const formatSpecValue = (value: unknown): string => {
  if (Array.isArray(value)) {
    return value.map((item) => formatSpecValue(item)).join(", ");
  }

  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .map(([innerKey, innerValue]) => `${innerKey}: ${formatSpecValue(innerValue)}`);
    return entries.join(" | ");
  }

  if (typeof value === "boolean") {
    return value ? "Sí" : "No";
  }

  if (value === null || value === undefined) {
    return "N/A";
  }

  return String(value);
};

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return !!value && typeof value === "object" && !Array.isArray(value);
};

interface ModelGroup {
  name: string;
  model: string;
  storageOptions: string[];
  colorOptions: string[];
  conditionOptions: string[];
  products: Product[];
}

// Mapeo de imágenes por modelo de iPhone
const MODEL_IMAGES: Record<string, string> = {
  "iPhone 15 Pro Max": "https://images.unsplash.com/photo-1695048064444-b37d08773a4c?w=200&h=200&fit=crop&auto=format",
  "iPhone 15 Pro": "https://images.unsplash.com/photo-1695048064444-b37d08773a4c?w=200&h=200&fit=crop&auto=format",
  "iPhone 15 Plus": "https://images.unsplash.com/photo-1695653422844-4bc40bf54440?w=200&h=200&fit=crop&auto=format",
  "iPhone 15": "https://images.unsplash.com/photo-1695653422844-4bc40bf54440?w=200&h=200&fit=crop&auto=format",
  "iPhone 14 Pro Max": "https://images.unsplash.com/photo-1678652197070-8d5955e46b8b?w=200&h=200&fit=crop&auto=format",
  "iPhone 14 Pro": "https://images.unsplash.com/photo-1678652197109-339d20d0087b?w=200&h=200&fit=crop&auto=format",
  "iPhone 14 Plus": "https://images.unsplash.com/photo-1663671409854-98f46ff28d94?w=200&h=200&fit=crop&auto=format",
  "iPhone 14": "https://images.unsplash.com/photo-1663671409854-98f46ff28d94?w=200&h=200&fit=crop&auto=format",
  "iPhone 13 Pro Max": "https://images.unsplash.com/photo-1632661674859-2a654e6b0a5e?w=200&h=200&fit=crop&auto=format",
  "iPhone 13 Pro": "https://images.unsplash.com/photo-1632661674859-2a654e6b0a5e?w=200&h=200&fit=crop&auto=format",
  "iPhone 13": "https://images.unsplash.com/photo-1632661674046-e14e876df65a?w=200&h=200&fit=crop&auto=format",
  "iPhone 13 mini": "https://images.unsplash.com/photo-1632661674046-e14e876df65a?w=200&h=200&fit=crop&auto=format",
  "iPhone 12 Pro Max": "https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=200&h=200&fit=crop&auto=format",
  "iPhone 12 Pro": "https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=200&h=200&fit=crop&auto=format",
  "iPhone 12": "https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=200&h=200&fit=crop&auto=format",
  "iPhone 12 mini": "https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=200&h=200&fit=crop&auto=format",
  "iPhone 11 Pro Max": "https://images.unsplash.com/photo-1574755393849-623942496936?w=200&h=200&fit=crop&auto=format",
  "iPhone 11 Pro": "https://images.unsplash.com/photo-1574755393849-623942496936?w=200&h=200&fit=crop&auto=format",
  "iPhone 11": "https://images.unsplash.com/photo-1574755393849-623942496936?w=200&h=200&fit=crop&auto=format",
  "iPhone SE (3rd generation)": "https://images.unsplash.com/photo-1556656793-08538906a9f8?w=200&h=200&fit=crop&auto=format",
  "iPhone SE (2nd generation)": "https://images.unsplash.com/photo-1556656793-08538906a9f8?w=200&h=200&fit=crop&auto=format",
};

export default function Configurator() {
  const { data: products = [], isLoading } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const { addItem } = useCartStore();
  const { toast } = useToast();
  const { format: formatPrice } = usePrice();
  const { region } = useRegion();
  const [, setLocation] = useLocation();

  // Referencias para auto-scroll
  const storageRef = useRef<HTMLDivElement>(null);
  const colorRef = useRef<HTMLDivElement>(null);
  const conditionRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  // Función de scroll suave mejorada
  const scrollToSection = (ref: React.RefObject<HTMLDivElement>, delay = 0) => {
    setTimeout(() => {
      if (ref.current) {
        const offset = 100; // Offset desde el top para mejor visibilidad
        const elementPosition = ref.current.getBoundingClientRect().top;
        const offsetPosition = elementPosition + window.pageYOffset - offset;

        window.scrollTo({
          top: offsetPosition,
          behavior: 'smooth'
        });
      }
    }, delay);
  };

  // Estado de selección
  const [selectedModel, setSelectedModel] = useState<string | null>(null);
  const [selectedStorage, setSelectedStorage] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [selectedCondition, setSelectedCondition] = useState<string>("A");

  // Auto-scroll cuando cambia el almacenamiento (sección se renderiza)
  useEffect(() => {
    if (selectedModel && currentGroup) {
      scrollToSection(storageRef, 400);
    }
  }, [selectedModel]);

  // Auto-scroll cuando cambia el color (sección se renderiza)
  useEffect(() => {
    if (selectedStorage && currentGroup) {
      scrollToSection(colorRef, 400);
    }
  }, [selectedStorage]);

  // Auto-scroll cuando cambia la condición (sección se renderiza)
  useEffect(() => {
    if (selectedColor && currentGroup) {
      scrollToSection(conditionRef, 400);
    }
  }, [selectedColor]);

  // Auto-scroll a preview cuando cambia la condición
  useEffect(() => {
    if (currentProduct) {
      scrollToSection(previewRef, 400);
    }
  }, [selectedCondition]);

  // Agrupar productos por modelo
  const modelGroups = useMemo(() => {
    const groups = new Map<string, ModelGroup>();

    products.forEach((product) => {
      const key = product.model;
      if (!groups.has(key)) {
        groups.set(key, {
          name: product.name,
          model: product.model,
          storageOptions: [],
          colorOptions: [],
          conditionOptions: [],
          products: [],
        });
      }

      const group = groups.get(key)!;
      group.products.push(product);

      if (!group.storageOptions.includes(product.storage)) {
        group.storageOptions.push(product.storage);
      }
      if (!group.colorOptions.includes(product.color)) {
        group.colorOptions.push(product.color);
      }
      if (!group.conditionOptions.includes(product.condition)) {
        group.conditionOptions.push(product.condition);
      }
    });

    // Ordenar opciones
    groups.forEach((group) => {
      group.storageOptions.sort((a, b) => {
        const aNum = parseInt(a);
        const bNum = parseInt(b);
        return aNum - bNum;
      });
      group.conditionOptions.sort();
    });

    return Array.from(groups.values());
  }, [products]);

  // Producto seleccionado actual
  const selectedProduct = useMemo(() => {
    if (!selectedModel || !selectedStorage || !selectedColor) return null;

    const group = modelGroups.find((g) => g.model === selectedModel);
    if (!group) return null;

    return group.products.find(
      (p) =>
        p.storage === selectedStorage &&
        p.color === selectedColor &&
        p.condition === selectedCondition
    );
  }, [selectedModel, selectedStorage, selectedColor, selectedCondition, modelGroups]);

  // Real-time stock updates for selected product
  const { data: updatedProduct } = useProductStockUpdates(selectedProduct?.id);
  const currentProduct = updatedProduct || selectedProduct;

  // Resetear selecciones cuando cambia el modelo
  const handleModelChange = (model: string) => {
    setSelectedModel(model);
    setSelectedStorage(null);
    setSelectedColor(null);
    setSelectedCondition("A");
    
    // Auto-seleccionar primera opción de almacenamiento si existe
    const group = modelGroups.find(g => g.model === model);
    if (group && group.storageOptions.length > 0) {
      // Pequeño delay para que el usuario vea el cambio
      setTimeout(() => {
        setSelectedStorage(group.storageOptions[0]);
      }, 300);
    }
  };

  // Auto-seleccionar primera opción disponible
  const currentGroup = modelGroups.find((g) => g.model === selectedModel);

  // Schema.org para SEO
  const faqSchema = useMemo(() => {
    return generateFAQSchema([
      {
        question: "¿Cómo funciona el configurador de iPhone?",
        answer: "El configurador te permite personalizar tu iPhone ideal seleccionando el modelo, capacidad de almacenamiento, color y condición (estado). Puedes ver en tiempo real el precio y disponibilidad de cada combinación."
      },
      {
        question: "¿Qué significan las condiciones A, B, C y D?",
        answer: "Grado A: Excelente estado, sin marcas visibles. Grado B: Muy buen estado, pequeñas marcas imperceptibles. Grado C: Buen estado, marcas leves de uso. Grado D: Estado aceptable, marcas visibles pero 100% funcional."
      },
      {
        question: "¿Puedo cambiar mi selección después de añadir al carrito?",
        answer: "Sí, puedes modificar las cantidades o eliminar productos desde el carrito de compra en cualquier momento antes de finalizar la compra."
      },
      {
        question: "¿Los precios incluyen IVA?",
        answer: "Sí, todos los precios mostrados incluyen IVA. El precio final que ves es el precio que pagas, sin cargos adicionales ocultos."
      },
      {
        question: "¿Qué incluye el producto?",
        answer: "Cada iPhone reacondicionado incluye: el dispositivo completamente funcional, cable de carga, garantía de 12 meses y embalaje seguro. El estado de la batería se indica en las especificaciones."
      }
    ]);
  }, []);

  const breadcrumbSchema = useMemo(() => {
    return generateBreadcrumbSchema([
      { name: 'Inicio', url: window.location.origin },
      { name: 'Configurador', url: `${window.location.origin}/configurator` }
    ]);
  }, []);

  // Handler para cambio de almacenamiento con auto-selección de color
  const handleStorageChange = (storage: string) => {
    setSelectedStorage(storage);
    setSelectedColor(null);
    
    // Auto-seleccionar primer color disponible
    if (currentGroup) {
      const availableColors = currentGroup.colorOptions.filter(color => {
        const variant = currentGroup.products.find(
          p => p.storage === storage && 
               p.color === color && 
               p.condition === selectedCondition
        );
        return variant && (variant.stockQuantity || 0) > 0;
      });
      
      if (availableColors.length > 0) {
        setTimeout(() => {
          setSelectedColor(availableColors[0]);
        }, 300);
      }
    }
  };

  // Handler para cambio de color
  const handleColorChange = (color: string) => {
    setSelectedColor(color);
  };

  // Handler para cambio de condición
  const handleConditionChange = (condition: string) => {
    setSelectedCondition(condition);
  };

  const handleAddToCart = () => {
    if (!currentProduct || !isProductInStock(currentProduct)) {
      toast({
        variant: "destructive",
        title: "Sin stock",
        description: "Este modelo no está disponible en este momento.",
      });
      return;
    }

    addItem(currentProduct);
    toast({
      title: "¡Agregado al carrito!",
      description: `${currentProduct.name} - ${currentProduct.storage} ${currentProduct.color}`,
    });
  };

  const goToCatalogFiltered = (inputModel?: string) => {
    const effectiveModel = inputModel ?? selectedModel ?? undefined;
    const params = new URLSearchParams();
    if (effectiveModel) params.set('model', effectiveModel);
    if (selectedStorage) params.set('storage', selectedStorage);
    if (selectedColor) params.set('color', selectedColor);
    if (selectedCondition) params.set('condition', selectedCondition);
    const query = params.toString();
    setLocation(query ? `/catalog?${query}` : "/catalog");
  };

  // Obtener productos similares/recomendados
  const getRecommendedProducts = useMemo(() => {
    if (!selectedModel) return [];
    
    const currentGroup = modelGroups.find(g => g.model === selectedModel);
    if (!currentGroup) return [];

    // Obtener productos del mismo modelo pero diferentes configuraciones
    return currentGroup.products
      .filter(p => p.id !== currentProduct?.id)
      .filter(p => (p.stockQuantity || 0) > 0)
      .sort((a, b) => parseFloat(a.price) - parseFloat(b.price))
      .slice(0, 3);
  }, [selectedModel, currentProduct, modelGroups]);

  const getConditionBadgeClass = (condition: string) => {
    switch (condition) {
      case "A":
        return "condition-a";
      case "B":
        return "condition-b";
      case "C":
        return "condition-c";
      default:
        return "condition-c";
    }
  };

  const getConditionText = (condition: string) => {
    switch (condition) {
      case "A":
        return "Grado A - Como Nuevo";
      case "B":
        return "Grado B - Muy Bueno";
      case "C":
        return "Grado C - Bueno";
      default:
        return "Grado C - Bueno";
    }
  };

  const getConditionDescription = (condition: string) => {
    switch (condition) {
      case "A":
        return "Sin rayones visibles, perfecto estado cosmético";
      case "B":
        return "Ligeros signos de uso, excelente funcionamiento";
      case "C":
        return "Signos moderados de uso, funciona perfectamente";
      default:
        return "Funciona perfectamente";
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-3 sm:px-4 md:px-6 py-4 sm:py-6 md:py-8">
        <div className="space-y-4 sm:space-y-6">
          {/* Header skeleton */}
          <div className="animate-pulse space-y-2 sm:space-y-3">
            <div className="h-8 sm:h-10 bg-gradient-to-r from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-600 rounded-lg w-3/4 sm:w-1/2"></div>
            <div className="h-5 sm:h-6 bg-gradient-to-r from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-600 rounded-lg w-full sm:w-2/3"></div>
          </div>
          
          {/* Grid skeleton */}
          <div className="grid lg:grid-cols-2 gap-4 sm:gap-6 lg:gap-8">
            {/* Left panel */}
            <div className="space-y-4 sm:space-y-6">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="animate-pulse">
                  <CardHeader className="pb-3 sm:pb-4">
                    <div className="h-5 sm:h-6 bg-gradient-to-r from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-600 rounded w-1/3"></div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-2 sm:gap-3">
                      {[1, 2, 3, 4].map((j) => (
                        <div key={j} className="h-16 sm:h-20 bg-gradient-to-r from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-600 rounded-lg"></div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            
            {/* Right panel */}
            <Card className="animate-pulse">
              <CardHeader className="pb-3 sm:pb-4">
                <div className="h-5 sm:h-6 bg-gradient-to-r from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-600 rounded w-1/4"></div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 sm:space-y-4">
                  <div className="h-48 sm:h-64 bg-gradient-to-r from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-600 rounded-lg"></div>
                  <div className="h-8 sm:h-10 bg-gradient-to-r from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-600 rounded w-1/2"></div>
                  <div className="h-5 sm:h-6 bg-gradient-to-r from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-600 rounded w-3/4"></div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="configurator-container w-full max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 py-4 sm:py-6 lg:py-8">
      {/* Schema.org JSON-LD */}
      <SchemaOrg schema={faqSchema} />
      <SchemaOrg schema={breadcrumbSchema} />
      
      <div className="mb-4 sm:mb-6 lg:mb-8">
        <h1 className="configurator-title text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold mb-2">
          Configurador de Productos
        </h1>
        <p className="text-xs sm:text-sm md:text-base text-muted-foreground">
          Personaliza tu iPhone ideal seleccionando el modelo, almacenamiento, color y condición
        </p>
      </div>

      <div className="configurator-grid grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 lg:gap-8">
        {/* Panel de Configuración */}
        <div className="w-full space-y-4 sm:space-y-6">
          {/* Selección de Modelo */}
          <Card className="configurator-card w-full">
            <CardHeader className="pb-3 sm:pb-4 px-3 sm:px-6">
              <CardTitle className="flex items-center gap-2 text-base sm:text-lg md:text-xl">
                <Package className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
                <span className="truncate">1. Selecciona tu Modelo</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="px-3 sm:px-6">
              <div className="grid grid-cols-1 gap-2 sm:gap-3">
                {modelGroups.map((group) => {
                  // Usar la primera imagen del primer producto del grupo si existe
                  const firstProduct = group.products[0];
                  const modelImage = (firstProduct?.images && firstProduct.images.length > 0) 
                    ? firstProduct.images[0]
                    : MODEL_IMAGES[group.name] || MODEL_IMAGES["iPhone 15"];
                  
                  return (
                    <button
                      key={group.model}
                      onClick={() => handleModelChange(group.model)}
                      className={cn(
                        "p-3 sm:p-4 rounded-lg border-2 transition-all duration-200 text-left hover:shadow-lg flex items-center gap-2 sm:gap-3",
                        selectedModel === group.model
                          ? "border-primary bg-primary/5 shadow-md ring-2 ring-primary/20"
                          : "border-gray-200 dark:border-gray-700 hover:border-primary/50 dark:hover:border-primary/50"
                      )}
                    >
                      {/* Imagen del modelo */}
                      <div className="flex-shrink-0">
                        <img 
                          src={modelImage} 
                          alt={group.name}
                          className="w-12 h-12 sm:w-16 sm:h-16 object-cover rounded-md"
                          loading="lazy"
                          onError={(e) => {
                            // Fallback a imagen por defecto si falla la carga
                            const target = e.target as HTMLImageElement;
                            target.src = MODEL_IMAGES["iPhone 15"] || "https://images.unsplash.com/photo-1695653422844-4bc40bf54440?w=200&h=200&fit=crop&auto=format";
                          }}
                        />
                      </div>
                      {/* Información del modelo */}
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-xs sm:text-sm truncate">{group.name}</div>
                        <div className="text-xs text-muted-foreground mt-1">
                          {group.products.length} configuraciones
                        </div>
                        <div className="text-xs text-muted-foreground truncate">
                          Desde {formatPrice(
                            Math.min(...group.products.map(p => {
                              const priceEur = typeof p.priceEur === 'number' 
                                ? p.priceEur 
                                : parseFloat(String(p.priceEur || p.price || '0'));
                              const priceMxn = p.priceMxn 
                                ? (typeof p.priceMxn === 'number' 
                                    ? p.priceMxn 
                                    : parseFloat(String(p.priceMxn)))
                                : null;
                              return region === 'mexico' && priceMxn !== null ? priceMxn : priceEur;
                            }))
                          )}
                        </div>
                      </div>
                      {/* Checkmark si está seleccionado */}
                      {selectedModel === group.model && (
                        <div className="flex-shrink-0">
                          <Check className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Selección de Almacenamiento */}
          {currentGroup && (
            <Card ref={storageRef} className="w-full">
              <CardHeader className="pb-3 sm:pb-4 px-3 sm:px-6">
                <CardTitle className="flex items-center gap-2 text-base sm:text-lg md:text-xl">
                  <Package className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
                  <span className="truncate">2. Elige el Almacenamiento</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="px-3 sm:px-6">
                <div className="grid grid-cols-2 gap-2 sm:gap-3">
                  {currentGroup.storageOptions.map((storage) => (
                    <button
                      key={storage}
                      onClick={() => handleStorageChange(storage)}
                      className={cn(
                        "p-3 sm:p-4 rounded-lg border-2 transition-all duration-200 hover:shadow-md relative min-h-[60px] sm:min-h-[80px]",
                        selectedStorage === storage
                          ? "border-primary bg-primary/5 shadow-md ring-2 ring-primary/20"
                          : "border-gray-200 dark:border-gray-700 hover:border-primary/50 dark:hover:border-primary/50"
                      )}
                    >
                      <div className="text-sm sm:text-base md:text-lg font-bold">{storage}</div>
                      {selectedStorage === storage && (
                        <Check className="w-3 h-3 sm:w-4 sm:h-4 text-primary absolute top-2 right-2" />
                      )}
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Selección de Color */}
          {currentGroup && selectedStorage && (
            <Card ref={colorRef} className="w-full">
              <CardHeader className="pb-3 sm:pb-4 px-3 sm:px-6">
                <CardTitle className="flex items-center gap-2 text-base sm:text-lg md:text-xl">
                  <Star className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
                  <span className="truncate">3. Selecciona el Color</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="px-3 sm:px-6">
                <div className="grid grid-cols-2 gap-2 sm:gap-3">
                  {currentGroup.colorOptions.map((color) => {
                    // Verificar disponibilidad real con la condición y almacenamiento seleccionados
                    const variant = currentGroup.products.find(
                      (p) =>
                        p.storage === selectedStorage &&
                        p.color === color &&
                        p.condition === selectedCondition
                    );
                    const isAvailable = variant && (variant.stockQuantity || 0) > 0;
                    const stockCount = variant?.stockQuantity || 0;
                    
                    return (
                      <button
                        key={color}
                        onClick={() => isAvailable && handleColorChange(color)}
                        disabled={!isAvailable}
                        className={cn(
                          "p-3 sm:p-4 rounded-lg border-2 transition-all duration-200 hover:shadow-md relative min-h-[70px] sm:min-h-[80px] w-full",
                          selectedColor === color
                            ? "border-primary bg-primary/5 shadow-md ring-2 ring-primary/20"
                            : "border-gray-200 dark:border-gray-700 hover:border-primary/50 dark:hover:border-primary/50",
                          !isAvailable && "opacity-50 cursor-not-allowed bg-gray-50 dark:bg-gray-900"
                        )}
                      >
                        <div className="font-medium text-xs sm:text-sm break-words">{color}</div>
                        {!isAvailable && (
                          <div className="text-xs text-red-600 mt-1 font-medium">Agotado</div>
                        )}
                        {isAvailable && stockCount <= (variant?.lowStockThreshold || 5) && (
                          <div className="text-xs text-yellow-600 mt-1 font-medium">
                            Solo {stockCount}
                          </div>
                        )}
                        {isAvailable && stockCount > (variant?.lowStockThreshold || 5) && (
                          <div className="text-xs text-green-600 mt-1">
                            {stockCount} disponibles
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Selección de Condición */}
          {currentGroup && selectedStorage && selectedColor && (
            <Card ref={conditionRef} className="w-full">
              <CardHeader className="pb-3 sm:pb-4 px-3 sm:px-6">
                <CardTitle className="flex items-center gap-2 text-base sm:text-lg md:text-xl">
                  <Shield className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
                  <span className="truncate">4. Elige la Condición</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="px-3 sm:px-6">
                <div className="space-y-2 sm:space-y-3">
                  {currentGroup.conditionOptions.map((condition) => {
                    const product = currentGroup.products.find(
                      (p) =>
                        p.storage === selectedStorage &&
                        p.color === selectedColor &&
                        p.condition === condition
                    );

                    if (!product) return null;

                    const priceEur = typeof product.priceEur === 'number'
                      ? product.priceEur
                      : parseFloat(String(product.priceEur || product.price || '0'));
                    const priceMxn = product.priceMxn
                      ? (typeof product.priceMxn === 'number'
                          ? product.priceMxn
                          : parseFloat(String(product.priceMxn)))
                      : null;
                    const price = region === 'mexico' && priceMxn !== null ? priceMxn : priceEur;

                    return (
                      <button
                        key={condition}
                        onClick={() => handleConditionChange(condition)}
                        className={cn(
                          "w-full p-3 sm:p-4 rounded-lg border-2 transition-all duration-200 hover:shadow-md text-left",
                          selectedCondition === condition
                            ? "border-primary bg-primary/5 shadow-md ring-2 ring-primary/20"
                            : "border-gray-200 dark:border-gray-700 hover:border-primary/50 dark:hover:border-primary/50"
                        )}
                      >
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-2 gap-2">
                          <Badge className={cn("text-xs font-medium", getConditionBadgeClass(condition))}>
                            {getConditionText(condition)}
                          </Badge>
                          <span className="text-lg sm:text-xl font-bold">{formatPrice(price)}</span>
                        </div>
                        <div className="text-xs sm:text-sm text-muted-foreground mb-2">
                          {getConditionDescription(condition)}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Battery className="w-3 h-3" />
                            Batería {product.batteryHealth}%
                          </div>
                          <div className="flex items-center gap-1">
                            <Package className="w-3 h-3" />
                            {product.stockQuantity} disponibles
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Panel de Vista Previa */}
        <div className="configurator-preview w-full lg:sticky lg:top-20 lg:self-start" ref={previewRef}>
          <Card className="configurator-card w-full">
            <CardHeader className="pb-3 sm:pb-4 px-3 sm:px-6">
              <CardTitle className="text-base sm:text-lg md:text-xl">Vista Previa</CardTitle>
            </CardHeader>
            <CardContent className="p-3 sm:p-4 lg:p-6">
              {currentProduct ? (
                <div className="space-y-4 sm:space-y-6">
                  {/* Galería de Imágenes */}
                  <div className="bg-white rounded-lg p-2 sm:p-4">
                    <ProductImageGallery
                      images={currentProduct.images || []}
                      productName={currentProduct.name}
                      productId={currentProduct.id}
                    />
                  </div>

                  {/* Información del Producto */}
                  <div className="w-full">
                    <h2 className="text-lg sm:text-xl md:text-2xl font-bold mb-2 break-words">{currentProduct.name}</h2>
                    <p className="text-xs sm:text-sm md:text-base text-muted-foreground mb-4">
                      {currentProduct.storage} • {currentProduct.color}
                    </p>

                    {/* Stock Status Badge */}
                    {(() => {
                      const stockQuantity = currentProduct.stockQuantity || 0;
                      const threshold = currentProduct.lowStockThreshold || 5;
                      
                      if (stockQuantity <= 0) {
                        return (
                          <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4 flex items-center gap-2">
                            <AlertCircle className="w-5 h-5 text-red-600" />
                            <div>
                              <p className="text-sm font-medium text-red-900">Agotado</p>
                              <p className="text-xs text-red-700">Este producto no está disponible actualmente</p>
                            </div>
                          </div>
                        );
                      } else if (stockQuantity <= threshold) {
                        return (
                          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4 flex items-center gap-2">
                            <AlertCircle className="w-5 h-5 text-yellow-600" />
                            <div>
                              <p className="text-sm font-medium text-yellow-900">Stock limitado</p>
                              <p className="text-xs text-yellow-700">Solo quedan {stockQuantity} unidades disponibles</p>
                            </div>
                          </div>
                        );
                      } else {
                        return (
                          <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4 flex items-center gap-2">
                            <Check className="w-5 h-5 text-green-600" />
                            <div>
                              <p className="text-sm font-medium text-green-900">Disponible</p>
                              <p className="text-xs text-green-700">{stockQuantity} unidades en stock</p>
                            </div>
                          </div>
                        );
                      }
                    })()}

                    <Separator className="my-4" />

                    {/* Especificaciones */}
                    {isRecord(currentProduct.specs) && (
                      <div className="space-y-2 mb-4">
                        <h3 className="font-semibold mb-2">Especificaciones:</h3>
                        {Object.entries(currentProduct.specs).map(([key, value]) => (
                          <div key={key} className="flex justify-between text-sm">
                            <span className="text-muted-foreground capitalize">{key}:</span>
                            <span className="font-medium text-right">{formatSpecValue(value)}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    <Separator className="my-4" />

                    {/* Precio y CTA */}
                    <div className="space-y-3 sm:space-y-4 w-full">
                      <div className="flex items-end justify-between flex-wrap gap-2 w-full">
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm text-muted-foreground mb-1">Precio</div>
                          <div className="text-xl sm:text-2xl md:text-3xl font-bold break-words">
                            {(() => {
                              const priceEur = typeof currentProduct.priceEur === 'number' 
                                ? currentProduct.priceEur 
                                : parseFloat(String(currentProduct.priceEur || currentProduct.price || '0'));
                              const priceMxn = currentProduct.priceMxn 
                                ? (typeof currentProduct.priceMxn === 'number' 
                                    ? currentProduct.priceMxn 
                                    : parseFloat(String(currentProduct.priceMxn)))
                                : null;
                              const price = region === 'mexico' && priceMxn !== null ? priceMxn : priceEur;
                              return formatPrice(price);
                            })()}
                          </div>
                        </div>
                        {(currentProduct.originalPriceEur || currentProduct.originalPrice) && (
                          <div className="text-right min-w-0">
                            <div className="text-xs sm:text-sm text-muted-foreground mb-1">Antes</div>
                            <div className="text-sm sm:text-base md:text-lg line-through text-muted-foreground break-words">
                              {(() => {
                                const origPriceEur = typeof currentProduct.originalPriceEur === 'number'
                                  ? currentProduct.originalPriceEur
                                  : parseFloat(String(currentProduct.originalPriceEur || currentProduct.originalPrice || '0'));
                                const origPriceMxn = currentProduct.originalPriceMxn
                                  ? (typeof currentProduct.originalPriceMxn === 'number'
                                      ? currentProduct.originalPriceMxn
                                      : parseFloat(String(currentProduct.originalPriceMxn)))
                                  : null;
                                const price = region === 'mexico' && origPriceMxn !== null ? origPriceMxn : origPriceEur;
                                return formatPrice(price);
                              })()}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Financing Calculator */}
                      <FinancingCalculator
                        totalPrice={(() => {
                          const priceEur = typeof currentProduct.priceEur === 'number' 
                            ? currentProduct.priceEur 
                            : parseFloat(String(currentProduct.priceEur || currentProduct.price || '0'));
                          const priceMxn = currentProduct.priceMxn 
                            ? (typeof currentProduct.priceMxn === 'number' 
                                ? currentProduct.priceMxn 
                                : parseFloat(String(currentProduct.priceMxn)))
                            : null;
                          return region === 'mexico' && priceMxn !== null ? priceMxn : priceEur;
                        })()}
                        financingEnabled={currentProduct.financingEnabled ?? true}
                        financingMonths={currentProduct.financingMonths ?? 6}
                        financingInterestRate={typeof currentProduct.financingInterestRate === 'number' 
                          ? currentProduct.financingInterestRate 
                          : parseFloat(String(currentProduct.financingInterestRate || '9.00'))}
                        minFinancingAmount={typeof currentProduct.minFinancingAmount === 'number'
                          ? currentProduct.minFinancingAmount
                          : parseFloat(String(currentProduct.minFinancingAmount || '100.00'))}
                      />

                      <div className="space-y-2 sm:space-y-3 w-full">
                        <Button
                          className="w-full py-3 sm:py-4 md:py-6 text-sm sm:text-base md:text-lg"
                          size="lg"
                          onClick={handleAddToCart}
                          disabled={(currentProduct.stockQuantity || 0) <= 0}
                        >
                          {(currentProduct.stockQuantity || 0) <= 0 ? (
                            "Agotado"
                          ) : (
                            <>
                              <ShoppingCart className="w-4 h-4 sm:w-5 sm:h-5 mr-2 flex-shrink-0" />
                              <span className="truncate">Añadir al Carrito</span>
                            </>
                          )}
                        </Button>

                        <div className="grid grid-cols-2 gap-2 w-full">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => goToCatalogFiltered(selectedModel ?? undefined)}
                            className="text-xs sm:text-sm w-full truncate"
                          >
                            <Search className="w-3 h-3 sm:w-4 sm:h-4 mr-1 flex-shrink-0" />
                            <span className="truncate">
                              <span className="hidden sm:inline">Ver en </span>Catálogo
                            </span>
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setLocation(`/product/${currentProduct.id}`)}
                            className="text-xs sm:text-sm w-full truncate"
                          >
                            <Eye className="w-3 h-3 sm:w-4 sm:h-4 mr-1 flex-shrink-0" />
                            <span className="truncate">
                              <span className="hidden sm:inline">Ver </span>Detalle
                            </span>
                          </Button>
                        </div>
                      </div>

                      {/* Características */}
                      <div className="grid grid-cols-2 gap-2 sm:gap-3 md:gap-4 pt-3 sm:pt-4 w-full">
                        <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm min-w-0">
                          <Shield className="w-3 h-3 sm:w-4 sm:h-4 text-secondary flex-shrink-0" />
                          <span className="truncate">Garantía 12m</span>
                        </div>
                        <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm min-w-0">
                          <Check className="w-3 h-3 sm:w-4 sm:h-4 text-accent flex-shrink-0" />
                          <span className="truncate">Envío gratis</span>
                        </div>
                        <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm min-w-0">
                          <Battery className="w-3 h-3 sm:w-4 sm:h-4 text-secondary flex-shrink-0" />
                          <span className="truncate">Batería {currentProduct.batteryHealth}%</span>
                        </div>
                        <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm min-w-0">
                          <Package className="w-3 h-3 sm:w-4 sm:h-4 text-accent flex-shrink-0" />
                          <span className="truncate">2-3 días</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 sm:py-12 text-muted-foreground">
                  <Package className="w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-4 opacity-20" />
                  <p className="text-sm sm:text-base">Selecciona un modelo para comenzar</p>
                  <p className="text-xs sm:text-sm mt-2">
                    Configura tu iPhone ideal eligiendo las opciones que más te gusten
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Productos Recomendados */}
          {getRecommendedProducts.length > 0 && selectedProduct && (
            <Card className="mt-4 sm:mt-6">
              <CardHeader className="pb-3 sm:pb-4">
                <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                  <Zap className="w-4 h-4 sm:w-5 sm:h-5" />
                  Otras Configuraciones Disponibles
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 sm:space-y-3">
                  {getRecommendedProducts.map((product) => {
                    const priceEur = typeof product.priceEur === 'number'
                      ? product.priceEur
                      : parseFloat(String(product.priceEur || product.price || '0'));
                    const priceMxn = product.priceMxn
                      ? (typeof product.priceMxn === 'number'
                          ? product.priceMxn
                          : parseFloat(String(product.priceMxn)))
                      : null;
                    const price = region === 'mexico' && priceMxn !== null ? priceMxn : priceEur;

                    return (
                      <div
                        key={product.id}
                        className="flex items-center justify-between p-2 sm:p-3 rounded-lg border hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors gap-2"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-xs sm:text-sm truncate">
                            {product.storage} • {product.color}
                          </div>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1 flex-wrap">
                            <Badge className={getConditionBadgeClass(product.condition)}>
                              Grado {product.condition}
                            </Badge>
                            <span className="whitespace-nowrap">Batería {product.batteryHealth}%</span>
                          </div>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <div className="font-bold text-base sm:text-lg">{formatPrice(price)}</div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedStorage(product.storage);
                              setSelectedColor(product.color);
                              setSelectedCondition(product.condition);
                            }}
                            className="mt-1 text-xs px-2 sm:px-3 py-1"
                          >
                            Seleccionar
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                
                <Separator className="my-3 sm:my-4" />
                
                <div className="text-center">
                  <Button
                    variant="outline"
                    onClick={() => goToCatalogFiltered(selectedModel ?? undefined)}
                    className="w-full text-xs sm:text-sm"
                  >
                    <Search className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
                    Ver Todas las Opciones en el Catálogo
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Sección de Ayuda/Información */}
      <div className="mt-8 sm:mt-12 grid sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
        <Card>
          <CardContent className="pt-4 sm:pt-6">
            <div className="text-center">
              <Shield className="w-10 h-10 sm:w-12 sm:h-12 mx-auto mb-3 sm:mb-4 text-secondary" />
              <h3 className="font-semibold mb-2 text-sm sm:text-base">Garantía Completa</h3>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Todos nuestros productos incluyen garantía de 12 meses para tu tranquilidad
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4 sm:pt-6">
            <div className="text-center">
              <Package className="w-10 h-10 sm:w-12 sm:h-12 mx-auto mb-3 sm:mb-4 text-accent" />
              <h3 className="font-semibold mb-2 text-sm sm:text-base">Envío Gratis</h3>
              <p className="text-xs sm:text-sm text-muted-foreground">
                {region === 'spain' 
                  ? 'Envío gratuito en 2-3 días hábiles a toda España'
                  : 'Envío gratuito en 2-3 días hábiles a todo México'
                }
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="sm:col-span-2 md:col-span-1">
          <CardContent className="pt-4 sm:pt-6">
            <div className="text-center">
              <Check className="w-10 h-10 sm:w-12 sm:h-12 mx-auto mb-3 sm:mb-4 text-green-600" />
              <h3 className="font-semibold mb-2 text-sm sm:text-base">Calidad Verificada</h3>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Cada dispositivo pasa por un proceso de verificación de 32 puntos
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
