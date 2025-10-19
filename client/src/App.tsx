import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import Catalog from "@/pages/catalog";
import Configurator from "@/pages/configurator";
import ProductDetail from "@/pages/product-detail";
import TradeIn from "@/pages/trade-in";
import Cart from "@/pages/cart";
import Wishlist from "@/pages/wishlist";
import ComparisonPage from "@/pages/comparison";
import AuthPage from "@/pages/auth";
import Dashboard from "@/pages/dashboard";
import OrdersPage from "@/pages/orders";
import OrderDetailPage from "@/pages/order-detail";
import OrderTrackingPage from "@/pages/order-tracking";
import AdminDashboard from "@/pages/admin";
import NotificationPreferencesPage from "@/pages/notification-preferences";
import Renting from "@/pages/renting";
import Enterprise from "@/pages/enterprise";
import Terms from "@/pages/terms";
import LegalTerms from "@/pages/legal-terms";
import Privacy from "@/pages/privacy";
import Shipping from "@/pages/shipping";
import Returns from "@/pages/returns";
import Contact from "@/pages/contact";
import Contacto from "@/pages/contacto";
import Header from "@/components/layout/header";
import Footer from "@/components/layout/footer";
import BottomNav from "@/components/layout/bottom-nav";
import CartDrawer from "@/components/cart/cart-drawer";
import { AuthProvider } from "@/hooks/use-auth";
import { RegionProvider } from "@/hooks/use-region";
import { RegionSelector } from "@/components/region-selector";
import { ProtectedRoute } from "@/lib/protected-route";

function Router() {
  return (
    <Switch>
      <Route path="/auth" component={AuthPage} />
      <Route path="*" component={AppWithAuth} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RegionProvider>
        <AuthProvider>
          <TooltipProvider>
            <RegionSelector />
            <Router />
            <Toaster />
          </TooltipProvider>
        </AuthProvider>
      </RegionProvider>
    </QueryClientProvider>
  );
}

function AppWithAuth() {
  return (
    <div className="min-h-screen flex flex-col w-full overflow-x-hidden">
      <Header />
      <main className="flex-1 w-full overflow-x-hidden pb-[calc(64px+env(safe-area-inset-bottom))] md:pb-0">
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/catalog" component={Catalog} />
          <Route path="/configurator" component={Configurator} />
          <Route path="/product/:id" component={ProductDetail} />
          <Route path="/trade-in" component={TradeIn} />
          <Route path="/cart" component={Cart} />
          <Route path="/wishlist" component={Wishlist} />
          <Route path="/comparison" component={ComparisonPage} />
          <Route path="/track" component={OrderTrackingPage} />
          <Route path="/renting" component={Renting} />
          <Route path="/enterprise" component={Enterprise} />
          <Route path="/terms" component={Terms} />
          <Route path="/legal-terms" component={LegalTerms} />
          <Route path="/privacy" component={Privacy} />
          <Route path="/shipping" component={Shipping} />
          <Route path="/returns" component={Returns} />
          <Route path="/contact" component={Contact} />
          <Route path="/contacto" component={Contacto} />
          <ProtectedRoute path="/dashboard" component={Dashboard} />
          <ProtectedRoute path="/orders" component={OrdersPage} />
          <ProtectedRoute path="/orders/:id" component={OrderDetailPage} />
          <ProtectedRoute path="/notification-preferences" component={NotificationPreferencesPage} />
          <ProtectedRoute path="/admin" component={AdminDashboard} />
          <Route component={NotFound} />
        </Switch>
      </main>
      <Footer />
      <BottomNav />
      <CartDrawer />
    </div>
  );
}

export default App;
