import { useLocation, Link } from "wouter";
import { Home, Grid3X3, Search, GitCompareArrows, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useCartStore } from "@/lib/cart-store";
import { useComparisonStore } from "@/lib/comparison-store";
import { cn } from "@/lib/utils";

export default function BottomNav() {
  const [location, navigate] = useLocation();
  const { getItemCount, toggleCart } = useCartStore();
  const { getComparisonCount } = useComparisonStore();

  const cartCount = getItemCount();
  const comparisonCount = getComparisonCount();

  // Handle search by navigating to catalog
  const handleSearchClick = () => {
    navigate('/catalog');
  };

  // Handle cart click by opening cart drawer
  const handleCartClick = () => {
    toggleCart();
  };

  // Navigation items configuration
  const navItems = [
    {
      id: 'home',
      label: 'Inicio',
      icon: Home,
      path: '/',
      testId: 'button-nav-home',
      onClick: () => navigate('/'),
    },
    {
      id: 'catalog',
      label: 'Catálogo',
      icon: Grid3X3,
      path: '/catalog',
      testId: 'button-nav-catalog',
      onClick: () => navigate('/catalog'),
    },
    {
      id: 'search',
      label: 'Buscar',
      icon: Search,
      path: null, // No path - it's a functional button, not a route
      testId: 'button-nav-search',
      onClick: handleSearchClick,
    },
    {
      id: 'compare',
      label: 'Comparar',
      icon: GitCompareArrows,
      path: '/comparison',
      testId: 'button-nav-compare',
      onClick: () => navigate('/comparison'),
      badge: comparisonCount > 0 ? comparisonCount : null,
    },
    {
      id: 'cart',
      label: 'Carrito',
      icon: ShoppingCart,
      path: undefined, // Cart doesn't have a dedicated page, opens drawer
      testId: 'button-nav-cart',
      onClick: handleCartClick,
      badge: cartCount > 0 ? cartCount : null,
    },
  ];

  const isActive = (item: typeof navItems[0]) => {
    if (item.id === 'cart') {
      return false; // Cart doesn't have an active state since it opens a drawer
    }
    if (item.id === 'search') {
      return false; // Search is always non-active - it's a functional button, not a route indicator
    }
    if (item.path === '/') {
      return location === '/';
    }
    return item.path && location.startsWith(item.path);
  };

  return (
    <nav
      role="navigation"
      aria-label="Mobile navigation"
      className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-background/95 backdrop-blur-sm border-t border-border"
      style={{
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
    >
      <div className="flex items-center justify-around px-2 py-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item);

          return (
            <Button
              key={item.id}
              variant="ghost"
              size="sm"
              onClick={item.onClick}
              data-testid={item.testId}
              aria-label={`${item.label}${item.badge ? ` (${item.badge})` : ''}`}
              className={cn(
                "flex flex-col items-center justify-center min-h-[44px] min-w-[44px] px-2 py-1 h-auto rounded-lg transition-colors",
                active 
                  ? "bg-primary/10 text-primary" 
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              )}
            >
              <div className="relative flex items-center justify-center">
                <Icon className="w-5 h-5" />
                {item.badge && (
                  <Badge
                    variant="destructive"
                    className="absolute -top-2 -right-2 h-5 w-5 flex items-center justify-center p-0 text-xs font-medium min-w-[20px]"
                  >
                    {item.badge > 99 ? '99+' : item.badge}
                  </Badge>
                )}
              </div>
              <span className="text-xs mt-1 font-medium leading-tight">
                {item.label}
              </span>
            </Button>
          );
        })}
      </div>
    </nav>
  );
}