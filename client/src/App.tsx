import { Switch, Route } from "wouter";
import { lazy, Suspense, useTransition } from "react";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Header from "@/components/layout/header";
import Footer from "@/components/layout/footer";
import BottomNav from "@/components/layout/bottom-nav";
import CartDrawer from "@/components/cart/cart-drawer";
import { AuthProvider } from "@/hooks/use-auth";
import { RegionProvider } from "@/hooks/use-region";
import { RegionSelector } from "@/components/region-selector";
import { ProtectedRoute } from "@/lib/protected-route";

// Import critical pages directly (no lazy loading to avoid suspense issues)
import Home from "@/pages/home";
import Catalog from "@/pages/catalog";
import Cart from "@/pages/cart";
import AuthPage from "@/pages/auth";
import TradeIn from "@/pages/trade-in";

// Lazy load less critical pages for better initial load performance
const NotFound = lazy(() => import("@/pages/not-found"));
const Configurator = lazy(() => import("@/pages/configurator"));
const ProductDetail = lazy(() => import("@/pages/product-detail"));
const Wishlist = lazy(() => import("@/pages/wishlist"));
const ComparisonPage = lazy(() => import("@/pages/comparison"));
const Dashboard = lazy(() => import("@/pages/dashboard"));
const OrdersPage = lazy(() => import("@/pages/orders"));
const OrderDetailPage = lazy(() => import("@/pages/order-detail"));
const OrderTrackingPage = lazy(() => import("@/pages/order-tracking"));
const AdminDashboard = lazy(() => import("@/pages/admin"));
const NotificationPreferencesPage = lazy(() => import("@/pages/notification-preferences"));
const Renting = lazy(() => import("@/pages/renting"));
const Enterprise = lazy(() => import("@/pages/enterprise"));
const Terms = lazy(() => import("@/pages/terms"));
const LegalTerms = lazy(() => import("@/pages/legal-terms"));
const Privacy = lazy(() => import("@/pages/privacy"));
const Shipping = lazy(() => import("@/pages/shipping"));
const Returns = lazy(() => import("@/pages/returns"));
const Contact = lazy(() => import("@/pages/contact"));
const Contacto = lazy(() => import("@/pages/contacto"));

// Loading fallback component
const PageLoader = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
  </div>
);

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
        <Suspense fallback={<PageLoader />}>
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
        </Suspense>
      </main>
      <Footer />
      <BottomNav />
      <CartDrawer />
    </div>
  );
}

export default App;
