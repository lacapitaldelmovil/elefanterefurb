import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Minus, Plus, Heart, Share2, Shield, Truck, ArrowLeft, Filter, Star, Package, GitCompareArrows, Check } from "lucide-react";
import { useState, useMemo, useCallback, useEffect } from "react";
import type { ReactNode } from "react";
import { useProductStockUpdates } from "@/hooks/use-stock-monitor";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from "@/components/ui/carousel";
import { useCartStore } from "@/lib/cart-store";
import { useComparisonStore } from "@/lib/comparison-store";
import { Product, Review } from "@shared/schema";
import ReviewCard from "@/components/reviews/review-card";
import { cn } from "@/lib/utils";
import { useSEO, SEOTemplates } from "@/hooks/use-seo";
import { usePrice } from "@/hooks/use-price";
import { useRegion } from "@/hooks/use-region";
import { getPriceForRegion } from "@/lib/i18n";

export default function ProductDetail() {
  const { id } = useParams();
  const [selectedImage, setSelectedImage] = useState(0);
  const [carouselApi, setCarouselApi] = useState<CarouselApi>();
  const [quantity, setQuantity] = useState(1);
  const [selectedStorage, setSelectedStorage] = useState<string>("");
  const [selectedColor, setSelectedColor] = useState<string>("");
  const [selectedCondition, setSelectedCondition] = useState<string>("");
  const [reviewFilters, setReviewFilters] = useState({
    rating: "all",
    verified: "all",
    sortBy: "newest"
  });
  const { addItem } = useCartStore();
  const { 
    addToComparison, 
    removeFromComparison, 
    isInComparison, 
    canAddToComparison 
  } = useComparisonStore();
  const { format: formatPrice } = usePrice();
  const { region } = useRegion();

  const { data: product, isLoading } = useQuery<Product>({
    queryKey: ["/api/products", id],
    enabled: !!id,
  });

  // Fetch all variants of this product model using the new endpoint
  const { data: modelVariants = [] } = useQuery<Product[]>({
    queryKey: ["/api/products/model", product?.model, "variants"],
    enabled: !!product?.model,
  });

  // Get available condition options for this model
  const conditionOptions = useMemo(() => {
    const conditions = new Set(modelVariants.map(p => p.condition));
    return Array.from(conditions).sort();
  }, [modelVariants]);

  // Get available storage options for selected condition
  const storageOptions = useMemo(() => {
    if (!selectedCondition) return [];
    const storages = new Set(
      modelVariants
        .filter(p => p.condition === selectedCondition)
        .map(p => p.storage)
    );
    return Array.from(storages).sort((a, b) => {
      // Normalize storage sizes to GB for comparison
      const normalizeStorage = (storage: string): number => {
        const match = storage.match(/(\d+)(GB|TB)/i);
        if (!match) return 0;
        const size = parseInt(match[1]);
        const unit = match[2].toUpperCase();
        return unit === 'TB' ? size * 1024 : size;
      };
      return normalizeStorage(a) - normalizeStorage(b);
    });
  }, [modelVariants, selectedCondition]);

  // Get available colors for selected condition and storage
  const colorOptions = useMemo(() => {
    if (!selectedCondition || !selectedStorage) return [];
    const colors = new Set(
      modelVariants
        .filter(p => p.condition === selectedCondition && p.storage === selectedStorage)
        .map(p => p.color)
    );
    return Array.from(colors);
  }, [modelVariants, selectedCondition, selectedStorage]);

  // Initialize selected condition, storage and color from current product
  useEffect(() => {
    if (product && !selectedCondition) {
      setSelectedCondition(product.condition);
      setSelectedStorage(product.storage);
      setSelectedColor(product.color);
    }
  }, [product, selectedCondition]);

  // Reset storage and color when condition changes (only if invalid)
  useEffect(() => {
    if (selectedCondition && storageOptions.length > 0) {
      // Only reset if current storage is not available for selected condition
      if (!storageOptions.includes(selectedStorage)) {
        const firstAvailableStorage = storageOptions[0];
        setSelectedStorage(firstAvailableStorage);
        
        // Find first available color for this storage
        const colorsForStorage = modelVariants
          .filter(p => p.condition === selectedCondition && p.storage === firstAvailableStorage)
          .map(p => p.color);
        if (colorsForStorage.length > 0) {
          setSelectedColor(colorsForStorage[0]);
        }
      }
    }
  }, [selectedCondition, storageOptions, modelVariants, selectedStorage]);

  // Reset color when storage changes to ensure color is available
  useEffect(() => {
    if (selectedStorage && colorOptions.length > 0) {
      // Only reset color if current color is not in the available options
      if (!colorOptions.includes(selectedColor)) {
        setSelectedColor(colorOptions[0]);
      }
    }
  }, [selectedStorage, colorOptions, selectedColor]);

  // Find the product variant that matches selected condition, storage and color
  const selectedVariant = useMemo(() => {
    if (!selectedCondition || !selectedStorage || !selectedColor) return product;
    return modelVariants.find(
      p => p.condition === selectedCondition && 
           p.storage === selectedStorage && 
           p.color === selectedColor
    ) || product;
  }, [modelVariants, selectedCondition, selectedStorage, selectedColor, product]);

  // Real-time stock updates for the selected variant
  const { data: updatedProduct } = useProductStockUpdates(selectedVariant?.id);
  
  // Use updated product data if available, fallback to selected variant
  const currentProduct = updatedProduct || selectedVariant;

  // Calculate regional price
  const currentPrice = useMemo(() => {
    if (!currentProduct) return 0;
    return getPriceForRegion(
      parseFloat(currentProduct.priceEur || currentProduct.price || '0'),
      currentProduct.priceMxn ? parseFloat(currentProduct.priceMxn) : null,
      region
    );
  }, [currentProduct, region]);

  const originalPrice = useMemo(() => {
    if (!currentProduct) return null;
    const eurOriginal = currentProduct.originalPriceEur || currentProduct.originalPrice;
    if (!eurOriginal) return null;
    return getPriceForRegion(
      parseFloat(eurOriginal),
      currentProduct.originalPriceMxn ? parseFloat(currentProduct.originalPriceMxn) : null,
      region
    );
  }, [currentProduct, region]);

  // Dynamic SEO configuration (computed safely)
  const seoConfig = useMemo(() => {
    if (product && !isLoading) {
      return SEOTemplates.product({
        name: product.name,
        price: getPriceForRegion(
          parseFloat(product.priceEur || product.price || '0'),
          product.priceMxn ? parseFloat(product.priceMxn) : null,
          region
        ),
        condition: product.condition,
        storage: product.storage,
        description: product.description || `iPhone ${product.name} reacondicionado en estado ${product.condition}`
      });
    }
    // Fallback to default SEO while loading
    return SEOTemplates.home();
  }, [product, isLoading, region]);

  // Apply SEO at top level (React Hooks rule compliance)
  useSEO(seoConfig);

  // Build query params for filtering
  const buildQueryParams = () => {
    const params = new URLSearchParams();
    if (id) params.set('productId', id);
    if (reviewFilters.rating && reviewFilters.rating !== 'all') params.set('rating', reviewFilters.rating);
    if (reviewFilters.verified && reviewFilters.verified !== 'all') params.set('verified', reviewFilters.verified);
    if (reviewFilters.sortBy) params.set('sortBy', reviewFilters.sortBy);
    return params.toString();
  };

  const { data: reviews = [] } = useQuery<Review[]>({
    queryKey: [`/api/reviews?${buildQueryParams()}`],
    enabled: !!id,
  });

  // Get review stats for this product
  const { data: reviewStats } = useQuery<{ averageRating: number; totalReviews: number; ratingDistribution: Record<string, number> }>({
    queryKey: [`/api/products/${id}/review-stats`],
    enabled: !!id,
  });

  if (isLoading || !product) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse">
            <div className="h-8 bg-muted rounded mb-8 w-32"></div>
            <div className="grid lg:grid-cols-2 gap-12">
              <div className="space-y-4">
                <div className="w-full h-96 bg-muted rounded-lg"></div>
                <div className="flex space-x-4">
                  {Array.from({ length: 3 }, (_, i) => (
                    <div key={i} className="w-20 h-20 bg-muted rounded-lg"></div>
                  ))}
                </div>
              </div>
              <div className="space-y-6">
                <div className="h-8 bg-muted rounded w-3/4"></div>
                <div className="h-6 bg-muted rounded w-1/2"></div>
                <div className="h-16 bg-muted rounded"></div>
                <div className="h-12 bg-muted rounded w-32"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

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
        return "Grado A - Como nuevo";
      case "B":
        return "Grado B - Muy bueno";
      case "C":
        return "Grado C - Bueno";
      default:
        return "Grado C - Bueno";
    }
  };

  const getBatteryColor = (health: number) => {
    if (health >= 90) return "bg-green-500";
    if (health >= 80) return "bg-yellow-500";
    return "bg-orange-500";
  };

  const getStockStatus = () => {
    const stockQuantity = currentProduct?.stockQuantity || 0;
    const threshold = currentProduct?.lowStockThreshold || 5;
    
    if (stockQuantity <= 0) return 'out_of_stock';
    if (stockQuantity <= threshold) return 'low_stock';
    return 'in_stock';
  };

  const getStockDisplay = (): { text: string; color: string; available: boolean } => {
    const status = getStockStatus();
    const stockQuantity = currentProduct?.stockQuantity || 0;
    
    switch (status) {
      case 'out_of_stock':
        return { text: 'Agotado', color: 'text-red-600', available: false };
      case 'low_stock':
        return { text: `Solo ${stockQuantity} disponibles`, color: 'text-yellow-600', available: true };
      default:
        return { text: 'En Stock', color: 'text-green-600', available: true };
    }
  };

  const isOutOfStock = () => {
    return (currentProduct?.stockQuantity || 0) <= 0;
  };

  const getMaxQuantity = () => {
    return isOutOfStock() ? 0 : Math.min(10, currentProduct?.stockQuantity || 0);
  };

  const handleAddToCart = () => {
    if (!currentProduct || isOutOfStock() || quantity > (currentProduct.stockQuantity || 0)) {
      return; // Don't add if out of stock or quantity exceeds available stock
    }
    
    for (let i = 0; i < quantity; i++) {
      addItem(currentProduct);
    }
  };

  const handleCompareToggle = () => {
    if (!currentProduct) return;
    
    if (isInComparison(currentProduct.id)) {
      removeFromComparison(currentProduct.id);
    } else if (canAddToComparison()) {
      addToComparison(currentProduct);
    }
  };

  const isProductInComparison: boolean = currentProduct ? isInComparison(currentProduct.id) : false;
  const canCompare: boolean = canAddToComparison();
  const isCompareDisabled: boolean = !isProductInComparison && !canCompare;

  const averageRating = reviews.length > 0 
    ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length 
    : 0;

  // Carousel handlers
  const handleDotClick = useCallback((index: number) => {
    if (carouselApi) {
      carouselApi.scrollTo(index);
    }
    setSelectedImage(index);
  }, [carouselApi]);

  const handleThumbnailClick = useCallback((index: number) => {
    if (carouselApi) {
      carouselApi.scrollTo(index);
    }
    setSelectedImage(index);
  }, [carouselApi]);

  // Sync carousel with selected image state
  useEffect(() => {
    if (!carouselApi) return;

    const onSelect = () => {
      const selectedIndex = carouselApi.selectedScrollSnap();
      setSelectedImage(selectedIndex);
    };

    carouselApi.on('select', onSelect);
    return () => {
      carouselApi.off('select', onSelect);
    };
  }, [carouselApi]);

  // Initialize selected image when carousel API is ready
  useEffect(() => {
    if (carouselApi && selectedImage !== undefined) {
      carouselApi.scrollTo(selectedImage, true);
    }
  }, [carouselApi, selectedImage]);

  // Keyboard navigation handler for carousel (scoped, not global)
  const handleCarouselKeyDown = useCallback((event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      carouselApi?.scrollPrev();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      carouselApi?.scrollNext();
    }
  }, [carouselApi]);

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8">
        {/* Back button */}
        <Link href="/catalog">
          <Button variant="ghost" className="mb-4 sm:mb-6 lg:mb-8" data-testid="button-back">
            <ArrowLeft className="w-4 h-4 mr-2" />
            <span className="hidden sm:inline">Volver al catálogo</span>
            <span className="sm:hidden">Volver</span>
          </Button>
        </Link>

        <div className="grid lg:grid-cols-2 gap-6 sm:gap-8 lg:gap-12">
          {/* Product Images */}
          <div className="space-y-4">
            {/* Swipeable Image Gallery */}
            <div 
              className="relative focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 rounded-lg" 
              tabIndex={0}
              onKeyDown={handleCarouselKeyDown}
              aria-label="Product image carousel. Use arrow keys to navigate."
            >
              <Carousel
                className="w-full max-w-full"
                setApi={setCarouselApi}
                opts={{
                  align: "start",
                  loop: true,
                }}
                data-testid="carousel-product"
              >
                <CarouselContent className="-ml-0">
                  {product.images.map((image, index) => (
                    <CarouselItem key={index} className="pl-0">
                      <div className="relative">
                        {index === selectedImage ? (
                          <div data-testid="img-main">
                            <img
                              src={image}
                              alt={`${product.name} - Image ${index + 1} of ${product.images.length}`}
                              className="w-full h-96 object-cover rounded-lg"
                              data-testid="img-product-main"
                              loading="eager"
                              fetchPriority="high"
                            />
                          </div>
                        ) : (
                          <img
                            src={image}
                            alt={`${product.name} - Image ${index + 1} of ${product.images.length}`}
                            className="w-full h-96 object-cover rounded-lg"
                            data-testid={`img-slide-${index}`}
                            loading="lazy"
                            decoding="async"
                          />
                        )}
                        <div className="absolute top-4 left-4">
                          <Badge className={cn("text-xs font-medium border", getConditionBadgeClass(currentProduct.condition))}>
                            {getConditionText(currentProduct.condition)}
                          </Badge>
                        </div>
                      </div>
                    </CarouselItem>
                  ))}
                </CarouselContent>
              </Carousel>
              
              {/* Pagination Dots */}
              {product.images.length > 1 && (
                <div className="flex justify-center mt-4 space-x-2" role="tablist" aria-label="Image gallery navigation">
                  {product.images.map((_, index) => (
                    <button
                      key={index}
                      onClick={() => handleDotClick(index)}
                      className={cn(
                        "w-2 h-2 rounded-full transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
                        selectedImage === index 
                          ? "bg-primary scale-125" 
                          : "bg-muted-foreground/30 hover:bg-muted-foreground/50"
                      )}
                      data-testid={`dot-${index}`}
                      role="tab"
                      aria-selected={selectedImage === index}
                      aria-label={`Go to image ${index + 1} of ${product.images.length}`}
                    />
                  ))}
                </div>
              )}
            </div>
            
            {/* Thumbnail images */}
            <div className="flex space-x-4 overflow-x-auto pb-2">
              {product.images.map((image, index) => (
                <button
                  key={index}
                  onClick={() => handleThumbnailClick(index)}
                  className={cn(
                    "flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
                    selectedImage === index ? "border-primary scale-105" : "border-transparent hover:border-muted-foreground/30"
                  )}
                  data-testid={`thumb-${index}`}
                  aria-label={`View image ${index + 1} of ${product.images.length}`}
                >
                  <img
                    src={image}
                    alt={`${product.name} thumbnail ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Product Info */}
          <div className="space-y-4 sm:space-y-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2" data-testid="text-product-name">
                {product.name}
              </h1>
              <p className="text-base sm:text-lg text-muted-foreground" data-testid="text-product-specs">
                {currentProduct.storage} • {currentProduct.color}
              </p>
            </div>

            {/* Rating */}
            {reviews.length > 0 && (
              <div className="flex items-center space-x-2">
                <div className="flex items-center space-x-1">
                  {Array.from({ length: 5 }, (_, i) => (
                    <svg
                      key={i}
                      className={cn(
                        "w-4 h-4",
                        i < Math.round(averageRating) ? "text-yellow-400 fill-current" : "text-gray-300"
                      )}
                      viewBox="0 0 20 20"
                    >
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                  ))}
                </div>
                <span className="text-sm text-muted-foreground" data-testid="text-review-count">
                  {averageRating.toFixed(1)} ({reviews.length} reseñas)
                </span>
              </div>
            )}

            {/* Variant Selectors */}
            {(conditionOptions.length > 1 || storageOptions.length > 0 || colorOptions.length > 0) && (
              <div className="space-y-4 p-4 bg-muted/30 rounded-lg border">
                {/* Condition Selector */}
                {conditionOptions.length > 1 && (
                  <div>
                    <label className="text-sm font-medium mb-2 block">Condición del Dispositivo</label>
                    <div className="grid grid-cols-3 gap-2">
                      {conditionOptions.map((condition) => {
                        const isAvailable = modelVariants.some(
                          v => v.condition === condition && v.stockQuantity && v.stockQuantity > 0
                        );
                        return (
                          <button
                            key={condition}
                            onClick={() => setSelectedCondition(condition)}
                            className={cn(
                              "py-2 px-3 rounded-lg border-2 font-medium transition-all",
                              selectedCondition === condition
                                ? "border-primary bg-primary text-primary-foreground"
                                : isAvailable
                                ? "border-muted-foreground/20 hover:border-primary/50"
                                : "border-muted-foreground/10 opacity-50 cursor-not-allowed",
                            )}
                            disabled={!isAvailable}
                            data-testid={`button-condition-${condition}`}
                          >
                            {getConditionText(condition)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Storage Selector */}
                {storageOptions.length > 0 && (
                  <div>
                    <label className="text-sm font-medium mb-2 block">Almacenamiento</label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {storageOptions.map((storage) => {
                        const isAvailable = modelVariants.some(
                          v => v.condition === selectedCondition && 
                               v.storage === storage && 
                               v.stockQuantity && v.stockQuantity > 0
                        );
                        return (
                          <button
                            key={storage}
                            onClick={() => setSelectedStorage(storage)}
                            className={cn(
                              "py-2 px-3 rounded-lg border-2 font-medium transition-all",
                              selectedStorage === storage
                                ? "border-primary bg-primary text-primary-foreground"
                                : isAvailable
                                ? "border-muted-foreground/20 hover:border-primary/50"
                                : "border-muted-foreground/10 opacity-50 cursor-not-allowed",
                            )}
                            disabled={!isAvailable}
                            data-testid={`button-storage-${storage}`}
                          >
                            {storage}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Color Selector */}
                {colorOptions.length > 0 && (
                  <div>
                    <label className="text-sm font-medium mb-2 block">Color</label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {colorOptions.map((color) => {
                        const variant = modelVariants.find(
                          v => v.condition === selectedCondition && 
                               v.storage === selectedStorage && 
                               v.color === color
                        );
                        const isAvailable = variant && variant.stockQuantity && variant.stockQuantity > 0;
                        return (
                          <button
                            key={color}
                            onClick={() => setSelectedColor(color)}
                            className={cn(
                              "py-2 px-3 rounded-lg border-2 font-medium transition-all text-sm",
                              selectedColor === color
                                ? "border-primary bg-primary text-primary-foreground"
                                : isAvailable
                                ? "border-muted-foreground/20 hover:border-primary/50"
                                : "border-muted-foreground/10 opacity-50 cursor-not-allowed",
                            )}
                            disabled={!isAvailable}
                            data-testid={`button-color-${color.toLowerCase().replace(/\s+/g, '-')}`}
                          >
                            {color}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-3 sm:space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <span className="text-2xl sm:text-3xl font-bold text-foreground" data-testid="text-product-price">
                    {formatPrice(currentPrice)}
                  </span>
                  {originalPrice && (
                    <span className="text-base sm:text-lg text-muted-foreground line-through ml-2" data-testid="text-original-price">
                      {formatPrice(originalPrice)}
                    </span>
                  )}
                </div>
                <div className="flex items-center space-x-2">
                  <Button variant="ghost" size="sm" data-testid="button-favorite">
                    <Heart className="w-4 h-4 sm:w-5 sm:h-5" />
                  </Button>
                  <Button variant="ghost" size="sm" data-testid="button-share">
                    <Share2 className="w-4 h-4 sm:w-5 sm:h-5" />
                  </Button>
                </div>
              </div>

              {/* Device condition details */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Estado de la batería:</span>
                  <div className="flex items-center space-x-2">
                    <div className={cn("w-3 h-3 rounded-full", getBatteryColor(currentProduct.batteryHealth))}></div>
                    <span className="font-medium" data-testid="text-battery-health">{currentProduct.batteryHealth}%</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Condición:</span>
                  <span className="font-medium" data-testid="text-condition">{getConditionText(currentProduct.condition)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Garantía:</span>
                  <span className="font-medium">12 meses</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Disponibilidad:</span>
                  <span className={cn("font-medium flex items-center gap-2", getStockDisplay().color)} data-testid="text-stock-status">
                    <Package className="w-4 h-4" />
                    {getStockDisplay().text}
                  </span>
                </div>
              </div>

              {/* Description */}
              {product.description && (
                <div>
                  <h3 className="font-semibold text-foreground mb-2">Descripción</h3>
                  <p className="text-muted-foreground" data-testid="text-description">
                    {product.description}
                  </p>
                </div>
              )}

              {/* Specs */}
              {product.specs && typeof product.specs === 'object' && product.specs !== null && (
                <div>
                  <h3 className="font-semibold text-foreground mb-2">Especificaciones</h3>
                  <div className="space-y-2">
                    {Object.entries(product.specs as Record<string, unknown>).map(([key, value]) => {
                      const displayValue: string = value !== null && value !== undefined ? String(value) : 'N/A';
                      return (
                        <div key={key} className="flex items-center justify-between">
                          <span className="text-muted-foreground capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}:</span>
                          <span className="font-medium" data-testid={`text-spec-${key}`}>
                            {displayValue}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Quantity selector */}
              {getStockDisplay().available && (
                <div className="flex items-center space-x-4">
                  <span className="text-muted-foreground">Cantidad:</span>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      disabled={quantity <= 1 || isOutOfStock()}
                      data-testid="button-decrease-quantity"
                    >
                      <Minus className="w-4 h-4" />
                    </Button>
                    <span className="w-12 text-center font-medium" data-testid="text-quantity">
                      {quantity}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setQuantity(Math.min(getMaxQuantity(), quantity + 1))}
                      disabled={quantity >= getMaxQuantity() || isOutOfStock()}
                      data-testid="button-increase-quantity"
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                  {!isOutOfStock() && (
                    <span className="text-xs text-muted-foreground">
                      Máximo {getMaxQuantity()} unidades
                    </span>
                  )}
                </div>
              )}

              {/* Action buttons */}
              <div className="space-y-3">
                <Button
                  className={cn(
                    "w-full py-4 rounded-lg text-lg font-semibold transition-colors",
                    isOutOfStock()
                      ? "bg-gray-300 hover:bg-gray-300 text-gray-600 cursor-not-allowed"
                      : "bg-primary hover:bg-primary/90 text-primary-foreground"
                  )}
                  onClick={handleAddToCart}
                  disabled={isOutOfStock() || quantity > (currentProduct.stockQuantity || 0)}
                  data-testid="button-add-to-cart"
                >
                  {isOutOfStock() 
                    ? 'Producto Agotado'
                    : `Añadir al carrito - ${formatPrice(currentPrice * quantity)}`
                  }
                </Button>
                
                <Button
                  variant={isProductInComparison ? "default" : "outline"}
                  className={cn(
                    "w-full py-3 rounded-lg font-semibold transition-colors",
                    isProductInComparison 
                      ? "bg-blue-600 hover:bg-blue-700 text-white" 
                      : "border-blue-600 text-blue-600 hover:bg-blue-50",
                    isCompareDisabled && "opacity-50 cursor-not-allowed"
                  )}
                  onClick={handleCompareToggle}
                  disabled={isCompareDisabled}
                  data-testid="button-compare-detail"
                >
                  {isProductInComparison ? (
                    <>
                      <Check className="w-5 h-5 mr-2" />
                      Añadido a comparación
                    </>
                  ) : (
                    <>
                      <GitCompareArrows className="w-5 h-5 mr-2" />
                      {canCompare ? 'Añadir a comparación' : 'Comparación llena (máx. 3)'}
                    </>
                  )}
                </Button>
              </div>

              {/* Out of stock message */}
              {isOutOfStock() && (
                <div className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg p-4 text-center">
                  <Package className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                  <p className="text-gray-600 dark:text-gray-400 font-medium">
                    Este producto está temporalmente agotado
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-500 mt-1">
                    Te notificaremos cuando vuelva a estar disponible
                  </p>
                </div>
              )}

              {/* Trust indicators */}
              <div className="flex items-center space-x-6 py-4 border-t border-border">
                <div className="flex items-center space-x-2">
                  <Shield className="w-5 h-5 text-secondary" />
                  <span className="text-sm text-muted-foreground">Garantía 12 meses</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Truck className="w-5 h-5 text-secondary" />
                  <span className="text-sm text-muted-foreground">Envío gratis</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Reviews Section */}
        <div className="mt-16">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-bold text-foreground" data-testid="text-reviews-title">
              Reseñas de clientes ({reviews.length})
            </h2>
            {reviewStats && (
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-1">
                  {Array.from({ length: 5 }, (_, i) => (
                    <Star
                      key={i}
                      className={`w-4 h-4 ${
                        i < Math.round(reviewStats.averageRating || 0) ? "text-yellow-400 fill-current" : "text-gray-300"
                      }`}
                    />
                  ))}
                  <span className="ml-2 font-medium" data-testid="text-average-rating">
                    {reviewStats.averageRating?.toFixed(1) || "0.0"}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Filter Controls */}
          <Card className="mb-8">
            <CardContent className="p-6">
              <div className="flex items-center space-x-4 mb-4">
                <Filter className="w-5 h-5 text-muted-foreground" />
                <span className="font-medium">Filtrar reseñas</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Rating Filter */}
                <div>
                  <label className="text-sm font-medium text-muted-foreground mb-2 block">
                    Calificación
                  </label>
                  <Select
                    value={reviewFilters.rating}
                    onValueChange={(value) => setReviewFilters(prev => ({ ...prev, rating: value }))}
                  >
                    <SelectTrigger data-testid="select-rating-filter">
                      <SelectValue placeholder="Todas las calificaciones" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas las calificaciones</SelectItem>
                      <SelectItem value="5">5 estrellas</SelectItem>
                      <SelectItem value="4">4 estrellas</SelectItem>
                      <SelectItem value="3">3 estrellas</SelectItem>
                      <SelectItem value="2">2 estrellas</SelectItem>
                      <SelectItem value="1">1 estrella</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Verified Filter */}
                <div>
                  <label className="text-sm font-medium text-muted-foreground mb-2 block">
                    Verificación
                  </label>
                  <Select
                    value={reviewFilters.verified}
                    onValueChange={(value) => setReviewFilters(prev => ({ ...prev, verified: value }))}
                  >
                    <SelectTrigger data-testid="select-verified-filter">
                      <SelectValue placeholder="Todas las reseñas" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas las reseñas</SelectItem>
                      <SelectItem value="true">Solo verificadas</SelectItem>
                      <SelectItem value="false">No verificadas</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Sort Filter */}
                <div>
                  <label className="text-sm font-medium text-muted-foreground mb-2 block">
                    Ordenar por
                  </label>
                  <Select
                    value={reviewFilters.sortBy}
                    onValueChange={(value) => setReviewFilters(prev => ({ ...prev, sortBy: value }))}
                  >
                    <SelectTrigger data-testid="select-sort-filter">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="newest">Más recientes</SelectItem>
                      <SelectItem value="oldest">Más antiguas</SelectItem>
                      <SelectItem value="helpful">Más útiles</SelectItem>
                      <SelectItem value="rating-high">Calificación alta</SelectItem>
                      <SelectItem value="rating-low">Calificación baja</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Reviews Grid */}
          {reviews.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {reviews.map((review) => (
                <ReviewCard key={review.id} review={review} />
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="p-12 text-center">
                <div className="space-y-4">
                  <div className="w-16 h-16 mx-auto bg-muted rounded-full flex items-center justify-center">
                    <Star className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground mb-2">No hay reseñas</h3>
                    <p className="text-muted-foreground">
                      No se encontraron reseñas con los filtros seleccionados.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
