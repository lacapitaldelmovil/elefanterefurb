import { useComparisonStore } from "@/lib/comparison-store";
import { useCartStore } from "@/lib/cart-store";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  ArrowLeft, 
  X, 
  ShoppingCart, 
  GitCompareArrows, 
  Check, 
  Star,
  Shield,
  Package,
  Battery,
  Camera,
  Smartphone,
  Palette,
  HardDrive,
  Zap
} from "lucide-react";
import { Link } from "wouter";
import { cn } from "@/lib/utils";
import { useSEO, SEOTemplates } from "@/hooks/use-seo";
import { useToast } from "@/hooks/use-toast";
import { isProductInStock } from "@/lib/product-stock";

export default function ComparisonPage() {
  const { comparisonProducts, removeFromComparison, clearComparison } = useComparisonStore();
  const { addItem } = useCartStore();
  const { toast } = useToast();

  // SEO for comparison page
  useSEO(SEOTemplates.catalog({ 
    search: "comparación de productos",
    model: comparisonProducts.map(p => p.model).join(", ")
  }));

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

  const getBatteryColor = (health: number) => {
    if (health >= 90) return "text-green-600";
    if (health >= 80) return "text-yellow-600";
    return "text-orange-600";
  };

  const handleAddToCart = (product: any) => {
    if (!isProductInStock(product)) {
      toast({
        variant: "destructive",
        title: "Sin stock",
        description: "Este producto no está disponible en este momento.",
      });
      return;
    }

    addItem(product);
    toast({
      title: "¡Agregado al carrito!",
      description: `${product.name} se agregó al carrito`,
    });
  };

  const handleRemoveFromComparison = (productId: string) => {
    removeFromComparison(productId);
  };

  const specificationCategories = [
    {
      title: "Información Básica",
      icon: <Smartphone className="w-4 h-4" />,
      specs: [
        { key: "name", label: "Modelo", icon: <Smartphone className="w-3 h-3" /> },
        { key: "storage", label: "Almacenamiento", icon: <HardDrive className="w-3 h-3" /> },
        { key: "color", label: "Color", icon: <Palette className="w-3 h-3" /> },
        { key: "condition", label: "Condición", icon: <Star className="w-3 h-3" /> },
        { key: "price", label: "Precio", icon: <Package className="w-3 h-3" /> },
      ]
    },
    {
      title: "Estado del Dispositivo",
      icon: <Battery className="w-4 h-4" />,
      specs: [
        { key: "batteryHealth", label: "Salud de Batería", icon: <Battery className="w-3 h-3" /> },
        { key: "deviceCondition", label: "Estado Físico", icon: <Shield className="w-3 h-3" /> },
      ]
    },
    {
      title: "Especificaciones Técnicas",
      icon: <Zap className="w-4 h-4" />,
      specs: [
        { key: "screenSize", label: "Tamaño Pantalla", icon: <Smartphone className="w-3 h-3" /> },
        { key: "processor", label: "Procesador", icon: <Zap className="w-3 h-3" /> },
        { key: "camera", label: "Cámara", icon: <Camera className="w-3 h-3" /> },
        { key: "ram", label: "RAM", icon: <HardDrive className="w-3 h-3" /> },
      ]
    }
  ];

  const getSpecValue = (product: any, key: string) => {
    switch (key) {
      case "name":
        return product.name;
      case "storage":
        return product.storage;
      case "color":
        return product.color;
      case "condition":
        return getConditionText(product.condition);
      case "price":
        return `€${product.price}`;
      case "batteryHealth":
        return `${product.batteryHealth}%`;
      case "deviceCondition":
        return product.deviceCondition || "Excelente";
      // Technical specs from product.specs JSON
      case "screenSize":
        return product.specs?.screenSize || product.specs?.display || "6.1 pulgadas";
      case "processor":
        return product.specs?.processor || product.specs?.chip || "A15 Bionic";
      case "camera":
        return product.specs?.camera || product.specs?.mainCamera || "48MP";
      case "ram":
        return product.specs?.ram || product.specs?.memory || "6GB";
      default:
        return product.specs?.[key] || "-";
    }
  };

  const isValueDifferent = (products: any[], key: string) => {
    if (products.length <= 1) return false;
    const values = products.map(p => getSpecValue(p, key));
    return new Set(values).size > 1;
  };

  if (comparisonProducts.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="mb-8">
            <Link href="/catalog">
              <Button variant="ghost" className="mb-4" data-testid="button-back-catalog">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Volver al catálogo
              </Button>
            </Link>
            <h1 className="text-3xl font-bold text-foreground" data-testid="text-comparison-title">
              Comparación de Productos
            </h1>
          </div>

          {/* Empty State */}
          <div className="text-center py-16">
            <GitCompareArrows className="w-16 h-16 mx-auto text-muted-foreground mb-6" />
            <h2 className="text-2xl font-semibold text-foreground mb-4">
              No hay productos para comparar
            </h2>
            <p className="text-muted-foreground mb-8 max-w-md mx-auto">
              Añade productos desde el catálogo o las páginas de detalle para comenzar tu comparación. 
              Puedes comparar hasta 3 productos al mismo tiempo.
            </p>
            <Link href="/catalog">
              <Button size="lg" data-testid="button-browse-products">
                <Package className="w-4 h-4 mr-2" />
                Explorar Productos
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <Link href="/catalog">
            <Button variant="ghost" className="mb-4" data-testid="button-back-catalog">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Volver al catálogo
            </Button>
          </Link>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground mb-2" data-testid="text-comparison-title">
                Comparación de Productos
              </h1>
              <p className="text-muted-foreground">
                Compara las especificaciones de {comparisonProducts.length} producto{comparisonProducts.length > 1 ? 's' : ''}
              </p>
            </div>
            <Button
              variant="outline"
              onClick={clearComparison}
              data-testid="button-clear-all-comparison"
            >
              <X className="w-4 h-4 mr-2" />
              Limpiar todo
            </Button>
          </div>
        </div>

        {/* Product Grid */}
        <div className={cn(
          "grid gap-6 mb-8",
          comparisonProducts.length === 1 ? "grid-cols-1 max-w-md mx-auto" :
          comparisonProducts.length === 2 ? "grid-cols-1 md:grid-cols-2" :
          "grid-cols-1 lg:grid-cols-3"
        )}>
          {comparisonProducts.map((product) => (
            <Card key={product.id} className="overflow-hidden" data-testid={`comparison-product-${product.id}`}>
              <div className="relative">
                <img
                  src={product.images[0]}
                  alt={product.name}
                  className="w-full h-48 object-cover"
                  data-testid={`comparison-product-img-${product.id}`}
                />
                <Button
                  variant="secondary"
                  size="sm"
                  className="absolute top-2 right-2 h-8 w-8 p-0"
                  onClick={() => handleRemoveFromComparison(product.id)}
                  data-testid={`button-remove-${product.id}`}
                >
                  <X className="w-4 h-4" />
                </Button>
                <div className="absolute top-2 left-2">
                  <Badge className={cn("text-xs font-medium border", getConditionBadgeClass(product.condition))}>
                    {getConditionText(product.condition).split(" - ")[0]}
                  </Badge>
                </div>
              </div>
              <CardHeader className="pb-4">
                <CardTitle className="text-lg" data-testid={`comparison-product-name-${product.id}`}>
                  {product.name}
                </CardTitle>
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-bold text-foreground" data-testid={`comparison-product-price-${product.id}`}>
                    €{product.price}
                  </span>
                  <div className="flex items-center space-x-1">
                    <Battery className="w-4 h-4" />
                    <span className={cn("text-sm font-medium", getBatteryColor(product.batteryHealth))}>
                      {product.batteryHealth}%
                    </span>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <Button
                  className="w-full mb-2"
                  onClick={() => handleAddToCart(product)}
                  data-testid={`button-add-cart-${product.id}`}
                >
                  <ShoppingCart className="w-4 h-4 mr-2" />
                  Añadir al carrito
                </Button>
                <Link href={`/product/${product.id}`}>
                  <Button variant="outline" className="w-full" size="sm">
                    Ver detalles
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Comparison Matrix */}
        <div className="space-y-6">
          {specificationCategories.map((category) => (
            <Card key={category.title} className="overflow-hidden">
              <CardHeader className="bg-muted/50">
                <CardTitle className="flex items-center gap-2 text-lg">
                  {category.icon}
                  {category.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-4 min-w-[200px] bg-muted/30">Especificación</th>
                        {comparisonProducts.map((product) => (
                          <th 
                            key={product.id} 
                            className="text-center p-4 min-w-[200px]"
                            data-testid={`header-${product.id}`}
                          >
                            <div className="flex flex-col items-center">
                              <img
                                src={product.images[0]}
                                alt={product.name}
                                className="w-12 h-12 object-cover rounded-lg mb-2"
                              />
                              <span className="text-sm font-medium truncate">
                                {product.name}
                              </span>
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {category.specs.map((spec) => {
                        const isDifferent = isValueDifferent(comparisonProducts, spec.key);
                        return (
                          <tr key={spec.key} className="border-b hover:bg-muted/30 transition-colors">
                            <td className="p-4 font-medium bg-muted/20">
                              <div className="flex items-center gap-2">
                                {spec.icon}
                                {spec.label}
                              </div>
                            </td>
                            {comparisonProducts.map((product) => (
                              <td 
                                key={product.id} 
                                className={cn(
                                  "p-4 text-center",
                                  isDifferent && "bg-blue-50 dark:bg-blue-950/20"
                                )}
                                data-testid={`spec-${spec.key}-${product.id}`}
                              >
                                <span className={cn(
                                  "font-medium",
                                  isDifferent && "text-blue-700 dark:text-blue-300"
                                )}>
                                  {getSpecValue(product, spec.key)}
                                </span>
                              </td>
                            ))}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Legend */}
        <div className="mt-8 p-4 bg-blue-50 dark:bg-blue-950/20 rounded-lg">
          <div className="flex items-center gap-2 text-sm text-blue-700 dark:text-blue-300">
            <div className="w-3 h-3 bg-blue-100 dark:bg-blue-950/40 rounded"></div>
            Las especificaciones resaltadas muestran diferencias entre productos
          </div>
        </div>
      </div>
    </div>
  );
}