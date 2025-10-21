import { useState, useRef, useEffect } from "react";
import { ChevronLeft, ChevronRight, ZoomIn, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ProductImageGalleryProps {
  images: string[];
  productName: string;
  productId: string;
  className?: string;
}

export default function ProductImageGallery({ 
  images, 
  productName, 
  productId,
  className 
}: ProductImageGalleryProps) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadedImages, setLoadedImages] = useState<Set<number>>(new Set());
  
  const mainImageRef = useRef<HTMLImageElement>(null);
  const thumbnailsRef = useRef<HTMLDivElement>(null);

  // Fallback para imágenes - usar Unsplash con CALIDAD ALTA
  const getDefaultImage = (productName: string) => {
    // Detectar modelo de iPhone del nombre del producto
    const name = productName.toLowerCase();
    
    // iPhone 15 Series
    if (name.includes('iphone 15 pro max') || name.includes('15 pro max')) {
      return 'https://images.unsplash.com/photo-1695048064444-b37d08773a4c?w=800&h=800&fit=crop&auto=format&q=80';
    } else if (name.includes('iphone 15 pro') || name.includes('15 pro')) {
      return 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=800&h=800&fit=crop&auto=format&q=80';
    } else if (name.includes('iphone 15 plus') || name.includes('15 plus')) {
      return 'https://images.unsplash.com/photo-1695653422844-4bc40bf54440?w=800&h=800&fit=crop&auto=format&q=80';
    } else if (name.includes('iphone 15') || name.includes('15')) {
      return 'https://images.unsplash.com/photo-1695653422844-4bc40bf54440?w=800&h=800&fit=crop&auto=format&q=80';
    } 
    // iPhone 14 Series
    else if (name.includes('iphone 14 pro max') || name.includes('14 pro max')) {
      return 'https://images.unsplash.com/photo-1678652197070-8d5955e46b8b?w=800&h=800&fit=crop&auto=format&q=80';
    } else if (name.includes('iphone 14 pro') || name.includes('14 pro')) {
      return 'https://images.unsplash.com/photo-1678652197109-339d20d0087b?w=800&h=800&fit=crop&auto=format&q=80';
    } else if (name.includes('iphone 14 plus') || name.includes('14 plus')) {
      return 'https://images.unsplash.com/photo-1663671409854-98f46ff28d94?w=800&h=800&fit=crop&auto=format&q=80';
    } else if (name.includes('iphone 14') || name.includes('14')) {
      return 'https://images.unsplash.com/photo-1663671409854-98f46ff28d94?w=800&h=800&fit=crop&auto=format&q=80';
    } 
    // iPhone 13 Series
    else if (name.includes('iphone 13 pro max') || name.includes('13 pro max')) {
      return 'https://images.unsplash.com/photo-1632661674859-2a654e6b0a5e?w=800&h=800&fit=crop&auto=format&q=80';
    } else if (name.includes('iphone 13 pro') || name.includes('13 pro')) {
      return 'https://images.unsplash.com/photo-1632661674859-2a654e6b0a5e?w=800&h=800&fit=crop&auto=format&q=80';
    } else if (name.includes('iphone 13 mini') || name.includes('13 mini')) {
      return 'https://images.unsplash.com/photo-1632661674046-e14e876df65a?w=800&h=800&fit=crop&auto=format&q=80';
    } else if (name.includes('iphone 13') || name.includes('13')) {
      return 'https://images.unsplash.com/photo-1632661674046-e14e876df65a?w=800&h=800&fit=crop&auto=format&q=80';
    } 
    // iPhone 12 Series
    else if (name.includes('iphone 12 pro max') || name.includes('12 pro max')) {
      return 'https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=800&h=800&fit=crop&auto=format&q=80';
    } else if (name.includes('iphone 12 pro') || name.includes('12 pro')) {
      return 'https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=800&h=800&fit=crop&auto=format&q=80';
    } else if (name.includes('iphone 12 mini') || name.includes('12 mini')) {
      return 'https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=800&h=800&fit=crop&auto=format&q=80';
    } else if (name.includes('iphone 12') || name.includes('12')) {
      return 'https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=800&h=800&fit=crop&auto=format&q=80';
    } 
    // iPhone 11 Series
    else if (name.includes('iphone 11 pro max') || name.includes('11 pro max')) {
      return 'https://images.unsplash.com/photo-1574755393849-623942496936?w=800&h=800&fit=crop&auto=format&q=80';
    } else if (name.includes('iphone 11 pro') || name.includes('11 pro')) {
      return 'https://images.unsplash.com/photo-1574755393849-623942496936?w=800&h=800&fit=crop&auto=format&q=80';
    } else if (name.includes('iphone 11') || name.includes('11')) {
      return 'https://images.unsplash.com/photo-1574755393849-623942496936?w=800&h=800&fit=crop&auto=format&q=80';
    } 
    // iPhone X Series
    else if (name.includes('iphone xs max') || name.includes('xs max')) {
      return 'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=800&h=800&fit=crop&auto=format&q=80';
    } else if (name.includes('iphone xs') || name.includes('xs')) {
      return 'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=800&h=800&fit=crop&auto=format&q=80';
    } else if (name.includes('iphone xr') || name.includes('xr')) {
      return 'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=800&h=800&fit=crop&auto=format&q=80';
    } else if (name.includes('iphone x') || name.includes(' x ')) {
      return 'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=800&h=800&fit=crop&auto=format&q=80';
    } 
    // iPhone SE
    else if (name.includes('iphone se')) {
      return 'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=800&h=800&fit=crop&auto=format&q=80';
    } 
    // iPhone 8 y anteriores
    else if (name.includes('iphone 8')) {
      return 'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=800&h=800&fit=crop&auto=format&q=80';
    } else if (name.includes('iphone 7')) {
      return 'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=800&h=800&fit=crop&auto=format&q=80';
    } else if (name.includes('iphone 6')) {
      return 'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=800&h=800&fit=crop&auto=format&q=80';
    }
    
    // Fallback genérico - iPhone moderno
    return 'https://images.unsplash.com/photo-1592286927505-34272c6d6d4a?w=800&h=800&fit=crop&auto=format&q=80';
  };

  const defaultImage = getDefaultImage(productName);
  
  // Función para verificar si una URL es válida
  const isValidImageUrl = (url: string): boolean => {
    if (!url || url.trim() === '') return false;
    
    // URLs que empiezan con http/https
    if (url.startsWith('http://') || url.startsWith('https://')) {
      // Bloquear URLs de Apple Store que suelen fallar
      if (url.includes('store.storeimages.cdn-apple.com')) {
        console.log('🚫 Bloqueando URL de Apple Store (suele fallar):', url.substring(0, 50) + '...');
        return false;
      }
      return true;
    }
    
    // URLs relativas
    if (url.startsWith('/')) {
      return true;
    }
    
    return false;
  };
  
  // Filtrar y validar imágenes, usar fallback si todas fallan
  const validImages = images.filter(img => isValidImageUrl(img));
  
  // Si no hay imágenes válidas o todas son de Apple Store, usar fallback de Unsplash
  const displayImages = validImages.length > 0 ? validImages : [defaultImage];
  
  console.log('🖼️ Imágenes para', productName, ':', {
    original: images.length,
    valid: validImages.length,
    display: displayImages.length,
    usingFallback: validImages.length === 0
  });

  // Función simplificada - ya no necesitamos proxy porque usamos Unsplash
  const getImageUrl = (url: string) => {
    return url;
  };

  // Pre-cargar imágenes
  useEffect(() => {
    displayImages.forEach((src, index) => {
      const img = new Image();
      img.onload = () => {
        setLoadedImages(prev => new Set(prev).add(index));
      };
      img.src = src;
    });
  }, [displayImages]);

  // Manejar el primer cargar
  useEffect(() => {
    if (loadedImages.has(currentImageIndex)) {
      setIsLoading(false);
    }
  }, [currentImageIndex, loadedImages]);

  const nextImage = () => {
    setCurrentImageIndex((prev) => 
      prev === displayImages.length - 1 ? 0 : prev + 1
    );
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) => 
      prev === 0 ? displayImages.length - 1 : prev - 1
    );
  };

  const goToImage = (index: number) => {
    setCurrentImageIndex(index);
  };

  // Touch handlers para swipe en móvil
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > 50;
    const isRightSwipe = distance < -50;

    if (isLeftSwipe) {
      nextImage();
    } else if (isRightSwipe) {
      prevImage();
    }
  };

  // Teclado navigation
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') prevImage();
      if (e.key === 'ArrowRight') nextImage();
      if (e.key === 'Escape') setIsZoomed(false);
    };

    if (isZoomed) {
      window.addEventListener('keydown', handleKeyPress);
      return () => window.removeEventListener('keydown', handleKeyPress);
    }
  }, [isZoomed]);

  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const target = e.target as HTMLImageElement;
    // Evitar bucle infinito de errores
    if (target.src !== defaultImage) {
      console.warn(`Failed to load image: ${target.src}, using fallback`);
      target.src = defaultImage;
    }
  };

  // Auto-scroll thumbnails cuando cambia la imagen
  useEffect(() => {
    if (thumbnailsRef.current) {
      const thumbnail = thumbnailsRef.current.children[currentImageIndex] as HTMLElement;
      if (thumbnail) {
        thumbnail.scrollIntoView({ 
          behavior: 'smooth', 
          block: 'nearest',
          inline: 'center'
        });
      }
    }
  }, [currentImageIndex]);

  return (
    <div className={cn("relative", className)}>
      {/* Imagen principal */}
      <div className="relative mb-4 bg-white rounded-lg overflow-hidden border border-gray-100">
        <div 
          className="relative aspect-square cursor-pointer group"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onClick={(e) => {
            // Solo hacer zoom si se hace clic en la imagen, no en los botones
            const target = e.target as HTMLElement;
            if (!target.closest('button')) {
              setIsZoomed(true);
            }
          }}
        >
          {/* Loading skeleton */}
          {isLoading && (
            <div className="absolute inset-0 bg-gradient-to-br from-gray-100 to-gray-200 animate-pulse flex items-center justify-center">
              <div className="w-16 h-16 bg-white/80 rounded-full animate-spin border-4 border-gray-300 border-t-primary"></div>
            </div>
          )}
          
          <img
            ref={mainImageRef}
            src={getImageUrl(displayImages[currentImageIndex])}
            alt={`${productName} - Imagen ${currentImageIndex + 1}`}
            className={cn(
              "w-full h-full object-contain transition-all duration-300 p-4",
              "group-hover:scale-105 group-hover:p-2",
              isLoading && "opacity-0"
            )}
            style={{
              objectFit: 'contain',
              maxHeight: '100%'
            }}
            onLoad={() => setIsLoading(false)}
            onError={handleImageError}
            data-testid={`main-image-${productId}`}
          />

          {/* Zoom indicator */}
          <div className="absolute top-4 right-4 bg-black/50 text-white p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
            <ZoomIn className="w-4 h-4" />
          </div>

          {/* Navigation arrows - solo si hay múltiples imágenes */}
          {displayImages.length > 1 && (
            <>
              <Button
                variant="secondary"
                size="sm"
                className="absolute left-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity p-2 rounded-full bg-white/80 hover:bg-white"
                onClick={(e) => {
                  e.stopPropagation();
                  prevImage();
                }}
                data-testid={`prev-image-${productId}`}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>

              <Button
                variant="secondary"
                size="sm"
                className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity p-2 rounded-full bg-white/80 hover:bg-white"
                onClick={(e) => {
                  e.stopPropagation();
                  nextImage();
                }}
                data-testid={`next-image-${productId}`}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </>
          )}

          {/* Indicadores de imagen */}
          {displayImages.length > 1 && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex space-x-2">
              {displayImages.map((_, index) => (
                <button
                  key={index}
                  className={cn(
                    "w-2 h-2 rounded-full transition-all duration-200",
                    index === currentImageIndex 
                      ? "bg-white" 
                      : "bg-white/50"
                  )}
                  onClick={(e) => {
                    e.stopPropagation();
                    goToImage(index);
                  }}
                  data-testid={`indicator-${productId}-${index}`}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Thumbnails - solo si hay múltiples imágenes */}
      {displayImages.length > 1 && (
        <div 
          ref={thumbnailsRef}
          className="flex space-x-2 overflow-x-auto scrollbar-hide pb-2 px-1"
          data-testid={`thumbnails-${productId}`}
        >
          {displayImages.map((image, index) => (
            <button
              key={index}
              className={cn(
                "relative flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-all duration-200 bg-white",
                index === currentImageIndex 
                  ? "border-primary shadow-lg scale-105 ring-2 ring-primary/30" 
                  : "border-gray-200 hover:border-gray-300 hover:scale-105"
              )}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                goToImage(index);
              }}
              data-testid={`thumbnail-${productId}-${index}`}
            >
              <img
                src={getImageUrl(image)}
                alt={`${productName} - Miniatura ${index + 1}`}
                className="w-full h-full object-contain p-2"
                style={{
                  objectFit: 'contain'
                }}
                onError={handleImageError}
              />
              {!loadedImages.has(index) && (
                <div className="absolute inset-0 bg-gradient-to-br from-gray-100 to-gray-200 animate-pulse" />
              )}
            </button>
          ))}
        </div>
      )}

      {/* Modal de zoom */}
      {isZoomed && (
        <div 
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setIsZoomed(false)}
        >
          <div className="relative max-w-4xl max-h-full">
            <img
              src={getImageUrl(displayImages[currentImageIndex])}
              alt={`${productName} - Zoom`}
              className="max-w-full max-h-full object-contain"
              onError={handleImageError}
            />
            <Button
              variant="secondary"
              size="sm"
              className="absolute top-4 right-4 rounded-full p-2"
              onClick={() => setIsZoomed(false)}
            >
              <X className="w-4 h-4" />
            </Button>

            {/* Navigation en zoom */}
            {displayImages.length > 1 && (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full p-3"
                  onClick={(e) => {
                    e.stopPropagation();
                    prevImage();
                  }}
                >
                  <ChevronLeft className="w-5 h-5" />
                </Button>

                <Button
                  variant="secondary"
                  size="sm"
                  className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full p-3"
                  onClick={(e) => {
                    e.stopPropagation();
                    nextImage();
                  }}
                >
                  <ChevronRight className="w-5 h-5" />
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}