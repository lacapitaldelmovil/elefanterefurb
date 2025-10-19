import { Link, useLocation } from "wouter";
import { useState } from "react";
import { ShoppingCart, Menu, X, User, LogOut } from "lucide-react";
import { useCartStore } from "@/lib/cart-store";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { RegionSwitcher } from "@/components/layout/region-switcher";
import logoElefante from "@assets/logo final elefante_1759643391495.png";

export default function Header() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [location] = useLocation();
  const { getItemCount, toggleCart } = useCartStore();
  const { user, logoutMutation } = useAuth();

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  const navigation = [
    { name: "Comprar", href: "/catalog" },
    { name: "Configurador", href: "/configurator" },
    { name: "Renting", href: "/renting" },
    { name: "Empresas", href: "/enterprise" },
    { name: "Intercambiar", href: "/trade-in" },
    { name: "Contacto", href: "/contacto" },
  ];

  return (
    <header className="sticky top-0 z-50 bg-card/95 backdrop-blur-md border-b border-border shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-2 sm:space-x-3 group" data-testid="link-home">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full overflow-hidden flex items-center justify-center shadow-lg group-hover:shadow-xl transition-all duration-200 group-hover:scale-105 bg-white dark:bg-slate-800">
              <img src={logoElefante} alt="RefurbSwap Logo" className="w-full h-full object-cover" />
            </div>
            <span className="text-lg sm:text-xl lg:text-2xl font-bold text-foreground tracking-tight">RefurbSwap</span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-1">
            {navigation.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "px-4 py-2 rounded-xl font-semibold transition-all duration-200 hover:bg-accent/10 hover:text-accent",
                  location === item.href && "text-accent bg-accent/10 font-semibold shadow-sm"
                )}
                data-testid={`link-${item.name.toLowerCase()}`}
              >
                {item.name}
              </Link>
            ))}
          </nav>

          {/* Cart, Comparison, User Menu & Mobile Menu */}
          <div className="flex items-center space-x-2">
            {/* Region Switcher */}
            <RegionSwitcher />
            
            <Button
              variant="ghost"
              size="sm"
              className="relative rounded-xl hover:bg-accent/10 hover:shadow-sm transition-all duration-200"
              onClick={toggleCart}
              data-testid="button-cart"
            >
              <ShoppingCart className="w-5 h-5" />
              {getItemCount() > 0 && (
                <span 
                  className="absolute -top-1 -right-1 bg-secondary text-secondary-foreground text-xs rounded-full w-5 h-5 flex items-center justify-center font-semibold shadow-lg"
                  data-testid="text-cart-count"
                >
                  {getItemCount()}
                </span>
              )}
            </Button>

            {/* Notification Bell */}
            <NotificationBell />
            
            {/* User Authentication */}
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" data-testid="button-user-menu">
                    <User className="w-6 h-6" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem disabled>
                    <User className="mr-2 h-4 w-4" />
                    {user.firstName} {user.lastName}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard" data-testid="link-dashboard">
                      Mi Cuenta
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleLogout} data-testid="button-logout">
                    <LogOut className="mr-2 h-4 w-4" />
                    Cerrar Sesión
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button asChild variant="ghost" size="sm" data-testid="button-login">
                <Link href="/auth">Iniciar Sesión</Link>
              </Button>
            )}
            
            <Button
              variant="ghost"
              size="sm"
              className="md:hidden"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              data-testid="button-mobile-menu"
            >
              {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </Button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation */}
      {isMobileMenuOpen && (
        <div className="md:hidden bg-card border-t border-border">
          <div className="px-4 py-4 space-y-4">
            {navigation.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "block py-2 text-foreground hover:text-accent transition-colors",
                  location === item.href && "text-accent font-medium"
                )}
                onClick={() => setIsMobileMenuOpen(false)}
                data-testid={`link-mobile-${item.name.toLowerCase()}`}
              >
                {item.name}
              </Link>
            ))}
            
            {/* Mobile User Menu */}
            {user ? (
              <>
                <div className="border-t border-border pt-4">
                  <div className="text-sm text-muted-foreground mb-2">
                    {user.firstName} {user.lastName}
                  </div>
                  <Link
                    href="/dashboard"
                    className="block py-2 text-foreground hover:text-accent transition-colors"
                    onClick={() => setIsMobileMenuOpen(false)}
                    data-testid="link-mobile-dashboard"
                  >
                    Mi Cuenta
                  </Link>
                  <button
                    onClick={() => {
                      handleLogout();
                      setIsMobileMenuOpen(false);
                    }}
                    className="block w-full text-left py-2 text-foreground hover:text-accent transition-colors"
                    data-testid="button-mobile-logout"
                  >
                    Cerrar Sesión
                  </button>
                </div>
              </>
            ) : (
              <div className="border-t border-border pt-4">
                <Link
                  href="/auth"
                  className="block py-2 text-foreground hover:text-accent transition-colors"
                  onClick={() => setIsMobileMenuOpen(false)}
                  data-testid="link-mobile-auth"
                >
                  Iniciar Sesión
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
