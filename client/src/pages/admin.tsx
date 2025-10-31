import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { usePrice } from "@/hooks/use-price";
import { useRegion } from "@/hooks/use-region";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { 
  KpiCard, 
  DateRangePicker, 
  LineChart, 
  BarChart, 
  PieChart, 
  AnalyticsLoadingState,
  dateRangeToQueryParams,
  exportToCSV,
  type KpiData,
  type DateRange,
  type AnalyticsFilters 
} from "@/components/analytics/analytics-components";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertProductSchema, type Product, type Order, type User, type TradeIn, type StockMovement, type EnterpriseRequest, type EnterpriseQuote, type Subscription, type RentingPlan } from "@shared/schema";
import { z } from "zod";
import { 
  BarChart3, 
  Users, 
  ShoppingBag, 
  Smartphone, 
  Plus, 
  Edit, 
  Trash2, 
  TrendingUp,
  Package,
  Eye,
  AlertCircle,
  Calendar,
  Warehouse,
  History,
  Upload,
  FileText,
  Image as ImageIcon,
  Truck,
  CreditCard,
  Star,
  Settings
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import useStockMonitor from "@/hooks/use-stock-monitor";
import { ObjectUploader } from "@/components/ObjectUploader";
import { ShippingMethodsManager } from "@/components/admin/shipping-methods-manager";
import { PaymentMethodsManager } from "@/components/admin/payment-methods-manager";
import { TradeInPricingConfigManager } from "@/components/admin/tradein-pricing-config";
import { IPhoneImagesManager } from "@/components/admin/iphone-images-manager";
import { usePreventScrollOnAction } from "@/hooks/use-preserve-scroll";

const createProductFormSchema = insertProductSchema.extend({
  images: z.string(),
  specs: z.string(),
  price: z.string(),
  priceEur: z.string(),
  priceMxn: z.string().optional(),
  originalPrice: z.string().optional(),
  originalPriceEur: z.string().optional(),
  originalPriceMxn: z.string().optional(),
  batteryHealth: z.number().min(0).max(100),
  availableInRegions: z.array(z.enum(['spain', 'mexico'])).default(['spain', 'mexico']),
  financingEnabled: z.boolean().default(true),
  financingMonths: z.number().optional(),
  financingInterestRate: z.string().optional(),
  minFinancingAmount: z.string().optional(),
});

const createProductSchema = createProductFormSchema.extend({
  images: z.string().transform((val) => val.split(',').map(url => url.trim())),
  specs: z.string().transform((val) => {
    try {
      return JSON.parse(val);
    } catch {
      return {};
    }
  }),
  price: z.string().transform((val) => parseFloat(val) || 0),
  priceEur: z.string().transform((val) => parseFloat(val) || 0),
  priceMxn: z.string().optional().transform((val) => val ? parseFloat(val) : undefined),
  originalPrice: z.string().optional().transform((val) => val ? parseFloat(val) : undefined),
  originalPriceEur: z.string().optional().transform((val) => val ? parseFloat(val) : undefined),
  originalPriceMxn: z.string().optional().transform((val) => val ? parseFloat(val) : undefined),
  financingInterestRate: z.string().optional().transform((val) => val ? parseFloat(val) : undefined),
  minFinancingAmount: z.string().optional().transform((val) => val ? parseFloat(val) : undefined),
});

type CreateProductFormData = z.infer<typeof createProductFormSchema>;
type CreateProductData = z.infer<typeof createProductSchema>;

type DashboardStats = {
  totalRevenue: number;
  totalOrders: number;
  totalProducts: number;
  totalUsers: number;
  revenueGrowth: number;
  ordersGrowth: number;
  avgOrderValue: number;
  topSellingProducts: Array<{ productName: string; totalSold: number; revenue: number }>;
  recentOrders: Order[];
  salesByMonth: Array<{ month: string; revenue: number; orders: number }>;
  productsByCategory: Array<{ category: string; count: number }>;
  ordersByStatus: Array<{ status: string; count: number }>;
};

type UploadUrlResponse = {
  uploadURL: string;
};

type ImageRegistrationResponse = {
  objectPath: string;
};

const resolveStockStatus = (product: Product) => {
  const quantity = product.stockQuantity ?? 0;
  const threshold = product.lowStockThreshold ?? 5;

  if (quantity <= 0) return "out_of_stock" as const;
  if (quantity <= threshold) return "low_stock" as const;
  return "in_stock" as const;
};

const toNumber = (value: unknown): number => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const formatAmount = (value: unknown): string => toNumber(value).toFixed(2);

const getStringField = (value: unknown): string => (typeof value === 'string' ? value : '');

// ERROR MESSAGES CONSTANTS
const ERROR_MESSAGES = {
  STOCK_UPDATE: "Error al actualizar stock",
  IMAGE_REGISTER: "Error registrando la imagen subida",
  IMAGE_UPLOAD: "No se pudieron registrar las imágenes subidas",
  NO_FILES: "No se encontraron archivos subidos para registrar",
} as const;

// Reusable image upload handler
const createImageUploadHandler = (
  field: any,
  setUploadedImages: (images: string[]) => void,
  toast: any,
  registerUploadedImage: (url: string) => Promise<string>
) => {
  return async (result: any) => {
    console.log('📤 Procesando resultado de subida:', result);
    
    const successful = Array.isArray(result?.successful) ? result.successful : [];
    const failed = Array.isArray(result?.failed) ? result.failed : [];
    
    if (failed.length > 0) {
      console.error('❌ Archivos que fallaron:', failed);
      toast({ 
        variant: 'destructive', 
        title: 'Error en subida',
        description: `${failed.length} archivo(s) fallaron al subir`,
      });
    }
    
    if (!successful.length) {
      console.error('❌ No hay archivos exitosos');
      toast({ variant: 'destructive', description: ERROR_MESSAGES.NO_FILES });
      return;
    }

    console.log(`✅ ${successful.length} archivo(s) subidos, registrando...`);
    
    const uploadedPaths = await Promise.all(
      successful.map(async (file: any) => {
        const uploadUrl = typeof (file as any).uploadURL === 'string' ? (file as any).uploadURL : '';
        if (!uploadUrl) {
          console.warn('⚠️ Archivo sin uploadURL:', file);
          return null;
        }

        try {
          const path = await registerUploadedImage(uploadUrl);
          console.log('✅ Ruta registrada:', path);
          return path;
        } catch (error) {
          console.error(ERROR_MESSAGES.IMAGE_REGISTER, error);
          return null;
        }
      })
    );

    const newImages = uploadedPaths.filter((path): path is string => Boolean(path));
    if (!newImages.length) {
      toast({ variant: 'destructive', description: ERROR_MESSAGES.IMAGE_UPLOAD });
      return;
    }

    const currentImages = field.value ? field.value.split(',').map((s: string) => s.trim()).filter(Boolean) : [];
    const allImages = [...currentImages, ...newImages];
    field.onChange(allImages.join(', '));
    setUploadedImages(allImages);

    toast({
      title: 'Imágenes subidas',
      description: `${newImages.length} imagen(es) subida(s) correctamente`,
    });
  };
};

const MODEL_OPTIONS = [
  { value: "iphone-15-pro-max", label: "iPhone 15 Pro Max" },
  { value: "iphone-15-pro", label: "iPhone 15 Pro" },
  { value: "iphone-15-plus", label: "iPhone 15 Plus" },
  { value: "iphone-15", label: "iPhone 15" },
  { value: "iphone-14-pro-max", label: "iPhone 14 Pro Max" },
  { value: "iphone-14-pro", label: "iPhone 14 Pro" },
  { value: "iphone-14-plus", label: "iPhone 14 Plus" },
  { value: "iphone-14", label: "iPhone 14" },
  { value: "iphone-13-pro-max", label: "iPhone 13 Pro Max" },
  { value: "iphone-13-pro", label: "iPhone 13 Pro" },
  { value: "iphone-13-mini", label: "iPhone 13 mini" },
  { value: "iphone-13", label: "iPhone 13" },
  { value: "iphone-12-pro-max", label: "iPhone 12 Pro Max" },
  { value: "iphone-12-pro", label: "iPhone 12 Pro" },
  { value: "iphone-12-mini", label: "iPhone 12 mini" },
  { value: "iphone-12", label: "iPhone 12" },
  { value: "iphone-11-pro-max", label: "iPhone 11 Pro Max" },
  { value: "iphone-11-pro", label: "iPhone 11 Pro" },
  { value: "iphone-11", label: "iPhone 11" },
  { value: "iphone-xs-max", label: "iPhone XS Max" },
  { value: "iphone-xs", label: "iPhone XS" },
  { value: "iphone-xr", label: "iPhone XR" },
  { value: "iphone-x", label: "iPhone X" },
  { value: "iphone-8-plus", label: "iPhone 8 Plus" },
  { value: "iphone-8", label: "iPhone 8" },
  { value: "iphone-se-2022", label: "iPhone SE (2022)" },
];

const COLOR_OPTIONS = [
  // iPhone 15 Pro / Pro Max
  "Titanio Natural",
  "Titanio Azul",
  "Titanio Blanco",
  "Titanio Negro",
  // iPhone 15 / Plus y colores estándar
  "Rosa",
  "Amarillo",
  "Verde",
  "Azul",
  "Negro",
  // iPhone 14 Pro / Pro Max
  "Dorado",
  "Plata",
  "Grafito",
  "Morado",
  // iPhone 14 / 13 / 12
  "Midnight",
  "Starlight",
  "Medianoche",
  "Rojo",
  // iPhone 12 Pro / 13 Pro exclusivos
  "Pacific Blue",
  "Sierra Blue",
  // iPhone 11
  "Blanco",
  // iPhone 11 Pro
  "Midnight Green",
  "Oro",
  // iPhone XR
  "Coral",
  // Modelos clásicos
  "Gris Espacial",
  "Plata",
];

const CATEGORY_OPTIONS = [
  { value: "flagship", label: "Flagship - Gama Alta" },
  { value: "mid-range", label: "Mid-range - Gama Media" },
  { value: "budget", label: "Budget - Económico" },
  { value: "compact", label: "Compact - Compacto" },
];

export default function AdminDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { format: formatPrice, currency } = usePrice();
  const { region } = useRegion();

  // Real-time stock monitoring for admin
  const { 
    stockSummary: realtimeStockSummary,
    lowStockCount,
    outOfStockCount,
    hasLowStockAlerts
  } = useStockMonitor(true, true); // Enable real-time monitoring for admin
  const preventScrollOnAction = usePreventScrollOnAction();
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isOrderDetailOpen, setIsOrderDetailOpen] = useState(false);
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [trackingNumber, setTrackingNumber] = useState<string>("");
  const [orderStatus, setOrderStatus] = useState<string>("");
  const [showOnlyFeatured, setShowOnlyFeatured] = useState(false);

  // Enterprise filters state
  const [enterpriseStatusFilter, setEnterpriseStatusFilter] = useState<string>("all");
  const [enterpriseSearchTerm, setEnterpriseSearchTerm] = useState<string>("");
  const [quotesStatusFilter, setQuotesStatusFilter] = useState<string>("all");
  const [quotesSearchTerm, setQuotesSearchTerm] = useState<string>("");

  // Analytics state
  const [analyticsDateRange, setAnalyticsDateRange] = useState<DateRange>({
    from: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
    to: new Date(),
  });
  const [analyticsInterval, setAnalyticsInterval] = useState<'day' | 'week' | 'month'>('day');

  // Check if user is admin
  if (!user?.isAdmin) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Alert variant="destructive" className="max-w-md">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Acceso denegado. Se requieren privilegios de administrador.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  // Fetch admin data
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['/api/admin/stats'],
  });

  const { data: users = [], isLoading: usersLoading } = useQuery<User[]>({
    queryKey: ['/api/admin/users'],
  });

  const { data: orders = [], isLoading: ordersLoading } = useQuery<Order[]>({
    queryKey: ['/api/admin/orders'],
  });

  const { data: products = [], isLoading: productsLoading } = useQuery<Product[]>({
    queryKey: ['/api/products'],
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    staleTime: 0, // Always consider data stale in admin to ensure fresh data
  });

  const { data: tradeIns = [], isLoading: tradeInsLoading } = useQuery<TradeIn[]>({
    queryKey: ['/api/admin/trade-ins'],
  });

  const { data: enterpriseRequests = [], isLoading: enterpriseRequestsLoading } = useQuery<EnterpriseRequest[]>({
    queryKey: ['/api/admin/enterprise/requests'],
  });

  const { data: adminTradeIns = [], isLoading: adminTradeInsLoading } = useQuery<TradeIn[]>({
    queryKey: ['/api/admin/trade-ins'],
  });

  const { data: enterpriseQuotes = [], isLoading: enterpriseQuotesLoading } = useQuery<EnterpriseQuote[]>({
    queryKey: ['/api/admin/enterprise/quotes'],
  });

  const { data: rentingPlans = [], isLoading: rentingPlansLoading } = useQuery<RentingPlan[]>({
    queryKey: ['/api/renting/plans'],
  });

  const { data: subscriptions = [], isLoading: subscriptionsLoading } = useQuery<Subscription[]>({
    queryKey: ['/api/admin/subscriptions'],
  });

  // Analytics queries
  const analyticsFilters: AnalyticsFilters = {
    from: analyticsDateRange.from,
    to: analyticsDateRange.to,
    interval: analyticsInterval,
  };

  const { data: revenueData = [], isLoading: revenueLoading } = useQuery({
    queryKey: ['/api/admin/analytics/revenue', analyticsFilters],
    queryFn: () => {
      const params = new URLSearchParams(dateRangeToQueryParams(analyticsFilters));
      return fetch(`/api/admin/analytics/revenue?${params}`).then(res => res.json());
    },
  });

  const { data: ordersKpiData, isLoading: ordersKpiLoading } = useQuery({
    queryKey: ['/api/admin/analytics/orders/kpi', analyticsFilters],
    queryFn: () => {
      const params = new URLSearchParams(dateRangeToQueryParams(analyticsFilters));
      return fetch(`/api/admin/analytics/orders/kpi?${params}`).then(res => res.json());
    },
  });

  const { data: topProductsData = [], isLoading: topProductsLoading } = useQuery({
    queryKey: ['/api/admin/analytics/products/top', analyticsFilters],
    queryFn: () => {
      const params = new URLSearchParams({
        ...dateRangeToQueryParams(analyticsFilters),
        by: 'revenue',
        limit: '10',
      });
      return fetch(`/api/admin/analytics/products/top?${params}`).then(res => res.json());
    },
  });

  const { data: userRegistrationsData = [], isLoading: userRegistrationsLoading } = useQuery({
    queryKey: ['/api/admin/analytics/users/registrations', analyticsFilters],
    queryFn: () => {
      const params = new URLSearchParams(dateRangeToQueryParams(analyticsFilters));
      return fetch(`/api/admin/analytics/users/registrations?${params}`).then(res => res.json());
    },
  });

  const { data: lowInventoryData = [], isLoading: lowInventoryLoading } = useQuery({
    queryKey: ['/api/admin/analytics/inventory/low'],
    queryFn: () => {
      const params = new URLSearchParams({ threshold: '5' });
      return fetch(`/api/admin/analytics/inventory/low?${params}`).then(res => res.json());
    },
  });

  const { data: tradeInSeriesData = [], isLoading: tradeInSeriesLoading } = useQuery({
    queryKey: ['/api/admin/analytics/tradeins/series', analyticsFilters],
    queryFn: () => {
      const params = new URLSearchParams(dateRangeToQueryParams(analyticsFilters));
      return fetch(`/api/admin/analytics/tradeins/series?${params}`).then(res => res.json());
    },
  });

  const { data: reviewsSummaryData, isLoading: reviewsSummaryLoading } = useQuery({
    queryKey: ['/api/admin/analytics/reviews/summary', analyticsFilters],
    queryFn: () => {
      const params = new URLSearchParams(dateRangeToQueryParams(analyticsFilters));
      return fetch(`/api/admin/analytics/reviews/summary?${params}`).then(res => res.json());
    },
  });

  // Dashboard Analytics Query (New comprehensive endpoint)
  const { data: dashboardStats, isLoading: dashboardStatsLoading } = useQuery<DashboardStats>({
    queryKey: ['/api/admin/analytics/dashboard'],
  });

  // Stock Management Queries
  const { data: stockSummary, isLoading: stockSummaryLoading } = useQuery<{
    totalProducts: number;
    inStock: number;
    lowStock: number;
    outOfStock: number;
  }>({
    queryKey: ['/api/admin/stock/summary'],
  });

  const { data: stockMovements = { data: [], total: 0 }, isLoading: stockMovementsLoading } = useQuery<{
    data: StockMovement[];
    total: number;
  }>({
    queryKey: ['/api/admin/stock/movements'],
  });

  const requestUploadParameters = async () => {
    try {
      const res = await apiRequest('POST', '/api/objects/upload');
      
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        console.error('Error getting upload URL:', errorData);
        throw new Error(errorData.message || `Error del servidor: ${res.status}`);
      }
      
      const data = (await res.json()) as UploadUrlResponse;

      if (!data?.uploadURL) {
        throw new Error('No se pudo obtener la URL de subida del servidor');
      }

      console.log('✅ URL de subida obtenida correctamente');
      return {
        method: 'PUT' as const,
        url: data.uploadURL,
      };
    } catch (error) {
      console.error('❌ Error en requestUploadParameters:', error);
      toast({
        variant: 'destructive',
        title: 'Error al preparar subida',
        description: error instanceof Error ? error.message : 'No se pudo obtener la URL de subida',
      });
      throw error;
    }
  };

  const registerUploadedImage = async (uploadUrl: string) => {
    try {
      console.log('📝 Registrando imagen:', uploadUrl.substring(0, 50) + '...');
      
      const res = await apiRequest('PUT', '/api/product-images', { imageURL: uploadUrl });
      
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        console.error('Error registrando imagen:', errorData);
        throw new Error(errorData.error || `Error del servidor: ${res.status}`);
      }
      
      const data = (await res.json()) as ImageRegistrationResponse;

      if (!data?.objectPath) {
        throw new Error('No se pudo registrar la imagen - respuesta inválida del servidor');
      }

      console.log('✅ Imagen registrada:', data.objectPath);
      return data.objectPath;
    } catch (error) {
      console.error('❌ Error en registerUploadedImage:', error);
      toast({
        variant: 'destructive',
        title: 'Error al registrar imagen',
        description: error instanceof Error ? error.message : 'No se pudo registrar la imagen',
      });
      throw error;
    }
  };

  // Product form
  const form = useForm<CreateProductFormData>({
    resolver: zodResolver(createProductFormSchema),
    defaultValues: {
      name: "",
      model: "iphone-15-pro",
      storage: "128GB",
      color: "Titanio Negro",
      condition: "A",
      batteryHealth: 85,
      price: "",
      originalPrice: "",
      stockQuantity: 0,
      lowStockThreshold: 5,
      images: "",
      description: "",
      specs: "",
      category: "flagship",
      availableInRegions: ['spain', 'mexico'] as ('spain' | 'mexico')[],
      financingEnabled: true,
      financingMonths: 6,
      financingInterestRate: "9.00",
      minFinancingAmount: "100.00",
    },
  });

  // Create product mutation
  const createProductMutation = useMutation({
    mutationFn: (data: CreateProductData) => apiRequest('POST', '/api/admin/products', data),
    onSuccess: async () => {
      // Force immediate refetch to ensure sync
      await queryClient.refetchQueries({ queryKey: ['/api/products'] });
      toast({ description: "Producto creado exitosamente" });
      setIsCreateDialogOpen(false);
      setUploadedImages([]);
      form.reset();
    },
    onError: () => {
      toast({ variant: "destructive", description: "Error al crear producto" });
    },
  });

  // Delete product mutation
  const deleteProductMutation = useMutation({
    mutationFn: (productId: string) => apiRequest('DELETE', `/api/admin/products/${productId}`),
    onSuccess: async () => {
      // Force immediate refetch to ensure sync
      await queryClient.refetchQueries({ queryKey: ['/api/products'] });
      toast({ description: "Producto eliminado exitosamente" });
    },
    onError: () => {
      toast({ variant: "destructive", description: "Error al eliminar producto" });
    },
  });

  // Toggle featured/favorite product
  const toggleFeaturedMutation = useMutation({
    mutationFn: ({ productId, isFeatured }: { productId: string; isFeatured: boolean }) => 
      apiRequest('PATCH', `/api/admin/products/${productId}`, { isFeatured }),
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ['/api/products'] });
      toast({ description: "Estado de destacado actualizado" });
    },
    onError: () => {
      toast({ variant: "destructive", description: "Error al actualizar producto" });
    },
  });

  // Stock management mutations
  const updateStockMutation = useMutation({
    mutationFn: ({ productId, stockQuantity, lowStockThreshold, reason }: { 
      productId: string; 
      stockQuantity?: number; 
      lowStockThreshold?: number; 
      reason?: string;
    }) => apiRequest('PATCH', `/api/admin/products/${productId}/stock`, { 
      stockQuantity, 
      lowStockThreshold, 
      reason 
    }),
    onMutate: async ({ productId, stockQuantity, lowStockThreshold }) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['/api/products'] });
      
      // Snapshot previous value
      const previousProducts = queryClient.getQueryData<Product[]>(['/api/products']);
      
      // Optimistically update
      if (previousProducts) {
        queryClient.setQueryData<Product[]>(['/api/products'], (old) => 
          old?.map(p => 
            p.id === productId 
              ? { 
                  ...p, 
                  stockQuantity: stockQuantity !== undefined ? stockQuantity : p.stockQuantity,
                  lowStockThreshold: lowStockThreshold !== undefined ? lowStockThreshold : p.lowStockThreshold 
                }
              : p
          )
        );
      }
      
      return { previousProducts };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/products'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/stock/summary'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/stock/movements'] });
      toast({ description: "Stock actualizado exitosamente" });
    },
    onError: (error: any, variables, context) => {
      // Rollback on error
      if (context?.previousProducts) {
        queryClient.setQueryData(['/api/products'], context.previousProducts);
      }
      const message = error?.message || ERROR_MESSAGES.STOCK_UPDATE;
      toast({ variant: "destructive", description: message });
    },
  });

  const bulkUpdateStockMutation = useMutation({
    mutationFn: (updates: Array<{ productId: string; newQuantity: number; reason?: string }>) => 
      apiRequest('POST', '/api/admin/stock/bulk-update', { updates }),
    onSuccess: async () => {
      // Force immediate refetch to ensure all data is in sync
      await queryClient.refetchQueries({ queryKey: ['/api/products'] });
      await queryClient.refetchQueries({ queryKey: ['/api/admin/stock/summary'] });
      await queryClient.refetchQueries({ queryKey: ['/api/admin/stock/movements'] });
      toast({ description: "Stock actualizado masivamente" });
    },
    onError: () => {
      toast({ variant: "destructive", description: "Error en actualización masiva" });
    },
  });

  // Update product mutation
  const updateProductMutation = useMutation({
    mutationFn: ({ productId, data }: { productId: string; data: Partial<CreateProductData> }) => 
      apiRequest('PUT', `/api/admin/products/${productId}`, data),
    onSuccess: async () => {
      // Force immediate refetch instead of just invalidating
      await queryClient.refetchQueries({ queryKey: ['/api/products'] });
      toast({ description: "Producto actualizado exitosamente" });
      setIsEditDialogOpen(false);
      setSelectedProduct(null);
    },
    onError: () => {
      toast({ variant: "destructive", description: "Error al actualizar producto" });
    },
  });

  // Update order mutation
  const updateOrderMutation = useMutation({
    mutationFn: ({ orderId, data }: { orderId: string; data: { status?: string; trackingNumber?: string } }) => 
      apiRequest('PATCH', `/api/admin/orders/${orderId}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/orders'] });
      toast({ description: "Orden actualizada exitosamente" });
      setIsOrderDetailOpen(false);
      setSelectedOrder(null);
      setTrackingNumber("");
      setOrderStatus("");
    },
    onError: () => {
      toast({ variant: "destructive", description: "Error al actualizar orden" });
    },
  });

  const onCreateProduct = (data: CreateProductFormData) => {
    const transformedData = createProductSchema.parse(data);
    createProductMutation.mutate(transformedData);
  };

  const onDeleteProduct = (productId: string) => {
    if (confirm("¿Estás seguro de que quieres eliminar este producto?")) {
      deleteProductMutation.mutate(productId);
    }
  };

  const onUpdateProduct = (data: CreateProductFormData) => {
    if (selectedProduct) {
      // Transform form data to API format
      const transformedData = createProductSchema.parse(data);
      updateProductMutation.mutate({
        productId: selectedProduct.id,
        data: transformedData,
      });
    }
  };

  // Pre-fill form when editing
  const prefillFormForEdit = (product: any) => {
    const imageUrls = product.images?.join(', ') || "";
    const imageArray = product.images || [];
    
    form.reset({
      name: product.name || "",
      model: product.model || "",
      storage: product.storage || "",
      color: product.color || "",
      condition: product.condition || "",
      price: product.price || "",
      originalPrice: product.originalPrice || "",
      batteryHealth: product.batteryHealth ?? 0,
      stockQuantity: product.stockQuantity ?? 0,
      lowStockThreshold: product.lowStockThreshold ?? 5,
      images: imageUrls,
      description: product.description || "",
      specs: JSON.stringify(product.specs || {}),
      category: product.category || "",
      availableInRegions: product.availableInRegions || ['spain', 'mexico'] as ('spain' | 'mexico')[],
    });
    
    setUploadedImages(imageArray);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8">
        {/* Header */}
        <div className="mb-4 sm:mb-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-gradient-to-r from-primary/10 via-primary/5 to-transparent p-4 sm:p-6 rounded-xl border mb-4 sm:mb-6 gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent" data-testid="text-admin-dashboard-title">
                Panel de Administración
              </h1>
              <p className="text-muted-foreground mt-2 sm:mt-3 text-sm sm:text-base lg:text-lg" data-testid="text-admin-welcome">
                Gestiona tu tienda ElefanteRefurb
              </p>
            </div>
            
            {/* Real-time Stock Alerts */}
            {hasLowStockAlerts && (
              <div className="flex items-center gap-2 px-3 sm:px-4 py-2 sm:py-3 bg-orange-50 dark:bg-orange-950 border border-orange-200 dark:border-orange-800 rounded-lg w-full sm:w-auto" data-testid="alert-stock-status">
                <AlertCircle className="w-4 sm:w-5 h-4 sm:h-5 text-orange-600 flex-shrink-0" />
                <div className="text-xs sm:text-sm">
                  <span className="font-medium text-orange-700 dark:text-orange-300">
                    {lowStockCount} productos con stock bajo
                  </span>
                  {outOfStockCount > 0 && (
                    <span className="ml-2 font-medium text-red-600 dark:text-red-400">
                      • {outOfStockCount} agotados
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card data-testid="card-total-orders">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Órdenes</CardTitle>
              <ShoppingBag className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-total-orders">
                {statsLoading ? "..." : (stats as any)?.orders?.totalOrders || 0}
              </div>
            </CardContent>
          </Card>

          <Card data-testid="card-total-revenue">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Ingresos Totales</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-total-revenue">
                €{statsLoading ? "..." : (stats as any)?.orders?.totalRevenue || 0}
              </div>
            </CardContent>
          </Card>

          <Card data-testid="card-total-users">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Usuarios</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-total-users">
                {statsLoading ? "..." : (stats as any)?.users?.totalUsers || 0}
              </div>
            </CardContent>
          </Card>

          <Card data-testid="card-pending-orders">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Órdenes Pendientes</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-pending-orders">
                {statsLoading ? "..." : (stats as any)?.orders?.pendingOrders || 0}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs for different admin sections */}
        <Tabs defaultValue="products" className="w-full">
          <div className="overflow-x-auto -mx-3 sm:mx-0 px-3 sm:px-0 mb-4">
            <TabsList className="inline-flex w-auto min-w-full sm:grid sm:w-full sm:grid-cols-6 lg:grid-cols-12 gap-1 bg-muted/50 p-1.5">
              <TabsTrigger value="products" data-testid="tab-products" className="data-[state=active]:bg-background flex-shrink-0 text-xs sm:text-sm">
                <Package className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                Productos
              </TabsTrigger>
              <TabsTrigger value="orders" data-testid="tab-orders" className="data-[state=active]:bg-background flex-shrink-0 text-xs sm:text-sm">
                <ShoppingBag className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                Órdenes
              </TabsTrigger>
              <TabsTrigger value="users" data-testid="tab-users" className="data-[state=active]:bg-background flex-shrink-0 text-xs sm:text-sm">
                <Users className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                Usuarios
              </TabsTrigger>
              <TabsTrigger value="trade-ins" data-testid="tab-trade-ins" className="data-[state=active]:bg-background flex-shrink-0 text-xs sm:text-sm">
                <Smartphone className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                Trade-ins
              </TabsTrigger>
              <TabsTrigger value="enterprise" data-testid="tab-enterprise" className="data-[state=active]:bg-background flex-shrink-0 text-xs sm:text-sm">
                <Package className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                Empresas
              </TabsTrigger>
              <TabsTrigger value="quotes" data-testid="tab-quotes" className="data-[state=active]:bg-background flex-shrink-0 text-xs sm:text-sm">
                <FileText className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                Cotizaciones
              </TabsTrigger>
              <TabsTrigger value="subscriptions" data-testid="tab-subscriptions" className="data-[state=active]:bg-background flex-shrink-0 text-xs sm:text-sm">
                <Calendar className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                Suscripciones
              </TabsTrigger>
              <TabsTrigger value="renting-plans" data-testid="tab-renting-plans" className="data-[state=active]:bg-background flex-shrink-0 text-xs sm:text-sm">
                <TrendingUp className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                Planes
              </TabsTrigger>
              <TabsTrigger value="shipping" data-testid="tab-shipping" className="data-[state=active]:bg-background flex-shrink-0 text-xs sm:text-sm">
                <Truck className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                Envíos
              </TabsTrigger>
              <TabsTrigger value="payments" data-testid="tab-payments" className="data-[state=active]:bg-background flex-shrink-0 text-xs sm:text-sm">
                <CreditCard className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                Pagos
              </TabsTrigger>
              <TabsTrigger value="stock" data-testid="tab-stock" className="data-[state=active]:bg-background flex-shrink-0 text-xs sm:text-sm">
                <Warehouse className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                Stock
              </TabsTrigger>
              <TabsTrigger value="tradein-config" data-testid="tab-tradein-config" className="data-[state=active]:bg-background flex-shrink-0 text-xs sm:text-sm">
                <Settings className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                Trade-In Config
              </TabsTrigger>
              <TabsTrigger value="product-images" data-testid="tab-product-images" className="data-[state=active]:bg-background flex-shrink-0 text-xs sm:text-sm">
                <ImageIcon className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                Imágenes iPhone
              </TabsTrigger>
              <TabsTrigger value="analytics" data-testid="tab-analytics" className="data-[state=active]:bg-background flex-shrink-0 text-xs sm:text-sm">
                <BarChart3 className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                Analytics
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Products Tab */}
          <TabsContent value="products" className="space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 flex-1">
                <h2 className="text-lg sm:text-xl font-semibold">Gestión de Productos</h2>
                <Button
                  variant={showOnlyFeatured ? "default" : "outline"}
                  size="sm"
                  onClick={() => setShowOnlyFeatured(!showOnlyFeatured)}
                  className="gap-2"
                >
                  <Star className={`h-4 w-4 ${showOnlyFeatured ? 'fill-white' : ''}`} />
                  {showOnlyFeatured ? 'Mostrando Destacados' : 'Mostrar Destacados'}
                </Button>
              </div>
              <Dialog open={isCreateDialogOpen} onOpenChange={(open) => {
                setIsCreateDialogOpen(open);
                if (!open) {
                  setUploadedImages([]);
                }
              }}>
                <DialogTrigger asChild>
                  <Button data-testid="button-create-product" onClick={() => setUploadedImages([])}>
                    <Plus className="w-4 h-4 mr-2" />
                    Crear Producto
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle className="text-xl font-bold">Crear Nuevo Producto</DialogTitle>
                    <DialogDescription>
                      Agrega un nuevo iPhone reacondicionado al catálogo
                    </DialogDescription>
                  </DialogHeader>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onCreateProduct)} className="space-y-6">
                      {/* Información Básica */}
                      <div className="space-y-4 p-4 bg-muted/30 rounded-lg border">
                        <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Información Básica</h3>
                        <div className="grid grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Nombre *</FormLabel>
                                <FormControl>
                                  <Input placeholder="iPhone 14 Pro" {...field} data-testid="input-product-name" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="model"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Modelo *</FormLabel>
                                <FormControl>
                                  <Select value={field.value || undefined} onValueChange={field.onChange}>
                                    <SelectTrigger data-testid="select-product-model">
                                      <SelectValue placeholder="Seleccionar modelo" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {MODEL_OPTIONS.map((option) => (
                                        <SelectItem key={option.value} value={option.value}>
                                          {option.label}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      </div>
                      
                      {/* Especificaciones Técnicas */}
                      <div className="space-y-4 p-4 bg-muted/30 rounded-lg border">
                        <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Especificaciones Técnicas</h3>
                        <div className="grid grid-cols-3 gap-4">
                        <FormField
                          control={form.control}
                          name="storage"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Almacenamiento *</FormLabel>
                              <FormControl>
                                <Select value={field.value || undefined} onValueChange={field.onChange}>
                                  <SelectTrigger data-testid="select-product-storage">
                                    <SelectValue placeholder="Seleccionar" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="64GB">64GB</SelectItem>
                                    <SelectItem value="128GB">128GB</SelectItem>
                                    <SelectItem value="256GB">256GB</SelectItem>
                                    <SelectItem value="512GB">512GB</SelectItem>
                                    <SelectItem value="1TB">1TB</SelectItem>
                                  </SelectContent>
                                </Select>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="color"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Color *</FormLabel>
                              <FormControl>
                                <Select value={field.value || undefined} onValueChange={field.onChange}>
                                  <SelectTrigger data-testid="select-product-color">
                                    <SelectValue placeholder="Seleccionar color" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {COLOR_OPTIONS.map((option) => (
                                      <SelectItem key={option} value={option}>
                                        {option}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="condition"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Condición</FormLabel>
                              <FormControl>
                                <Select value={field.value || undefined} onValueChange={field.onChange}>
                                  <SelectTrigger data-testid="select-product-condition">
                                    <SelectValue placeholder="Seleccionar" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="A">A - Excelente</SelectItem>
                                    <SelectItem value="B">B - Muy Bueno</SelectItem>
                                    <SelectItem value="C">C - Bueno</SelectItem>
                                  </SelectContent>
                                </Select>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      </div>

                      {/* Precios y Stock */}
                      <div className="space-y-4 p-4 bg-muted/30 rounded-lg border">
                        <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Precios y Stock</h3>
                        <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="priceEur"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Precio España (EUR €) *</FormLabel>
                              <FormControl>
                                <Input placeholder="649.00" {...field} data-testid="input-product-price-eur" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="priceMxn"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Precio México (MX$) - Opcional</FormLabel>
                              <FormControl>
                                <Input placeholder="13299.00" {...field} value={field.value || ""} data-testid="input-product-price-mxn" />
                              </FormControl>
                              <FormMessage />
                              <p className="text-xs text-muted-foreground mt-1">
                                Si no se especifica, se usará el precio EUR
                              </p>
                            </FormItem>
                          )}
                        />
                      </div>

                        <div className="grid grid-cols-3 gap-4">
                        <FormField
                          control={form.control}
                          name="price"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Precio Legacy (EUR €)</FormLabel>
                              <FormControl>
                                <Input placeholder="649.00" {...field} data-testid="input-product-price" />
                              </FormControl>
                              <FormMessage />
                              <p className="text-xs text-muted-foreground mt-1">
                                Para compatibilidad - usar priceEur
                              </p>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="originalPriceEur"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Precio Original EUR (€)</FormLabel>
                              <FormControl>
                                <Input placeholder="999.00" {...field} value={field.value || ""} data-testid="input-product-original-price-eur" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="originalPriceMxn"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Precio Original MXN ($) - Opcional</FormLabel>
                              <FormControl>
                                <Input placeholder="19999.00" {...field} value={field.value || ""} data-testid="input-product-original-price-mxn" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                        <div className="grid grid-cols-1 gap-4">
                        <FormField
                          control={form.control}
                          name="batteryHealth"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Salud Batería (%)</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  placeholder="95"
                                  {...field}
                                  value={field.value ?? ""}
                                  onChange={(e) => {
                                    const nextValue = e.target.value === "" ? 0 : Number(e.target.value);
                                    field.onChange(Number.isFinite(nextValue) ? nextValue : 0);
                                  }}
                                  data-testid="input-product-battery"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                        <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="stockQuantity"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Cantidad en Stock *</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  placeholder="10"
                                  {...field}
                                  value={field.value ?? ""}
                                  onChange={(e) => {
                                    const nextValue = e.target.value === "" ? 0 : Number(e.target.value);
                                    field.onChange(Number.isFinite(nextValue) ? nextValue : 0);
                                  }}
                                  data-testid="input-product-stock"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="lowStockThreshold"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Umbral de Stock Bajo</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  placeholder="5"
                                  {...field}
                                  value={field.value ?? ""}
                                  onChange={(e) => {
                                    const nextValue = e.target.value === "" ? 0 : Number(e.target.value);
                                    field.onChange(Number.isFinite(nextValue) ? nextValue : 0);
                                  }}
                                  data-testid="input-product-low-stock"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      </div>

                      {/* Financiación */}
                      <div className="space-y-4 p-4 bg-muted/30 rounded-lg border">
                        <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide flex items-center gap-2">
                          <CreditCard className="w-4 h-4" />
                          Opciones de Financiación
                        </h3>
                        
                        <FormField
                          control={form.control}
                          name="financingEnabled"
                          render={({ field }) => (
                            <FormItem className="flex items-center justify-between rounded-lg border p-4">
                              <div className="space-y-0.5">
                                <FormLabel className="text-base">
                                  Habilitar Financiación
                                </FormLabel>
                                <p className="text-sm text-muted-foreground">
                                  Permitir compra a plazos para este producto
                                </p>
                              </div>
                              <FormControl>
                                <Switch
                                  checked={field.value ?? true}
                                  onCheckedChange={field.onChange}
                                />
                              </FormControl>
                            </FormItem>
                          )}
                        />

                        <div className="grid grid-cols-3 gap-4">
                          <FormField
                            control={form.control}
                            name="financingMonths"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Plazos por Defecto</FormLabel>
                                <FormControl>
                                  <Select 
                                    value={field.value?.toString() || "6"} 
                                    onValueChange={(val) => field.onChange(parseInt(val))}
                                  >
                                    <SelectTrigger>
                                      <SelectValue placeholder="6 meses" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="3">3 meses</SelectItem>
                                      <SelectItem value="6">6 meses</SelectItem>
                                      <SelectItem value="12">12 meses</SelectItem>
                                      <SelectItem value="24">24 meses</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name="financingInterestRate"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>TAE (%)</FormLabel>
                                <FormControl>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    placeholder="9.00"
                                    {...field}
                                    value={field.value || ""}
                                  />
                                </FormControl>
                                <FormMessage />
                                <p className="text-xs text-muted-foreground">
                                  Tasa anual equivalente
                                </p>
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name="minFinancingAmount"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Importe Mínimo (€)</FormLabel>
                                <FormControl>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    placeholder="100.00"
                                    {...field}
                                    value={field.value || ""}
                                  />
                                </FormControl>
                                <FormMessage />
                                <p className="text-xs text-muted-foreground">
                                  Precio mínimo para financiar
                                </p>
                              </FormItem>
                            )}
                          />
                        </div>

                        <Alert>
                          <AlertCircle className="h-4 w-4" />
                          <AlertDescription className="text-xs">
                            La financiación se mostrará automáticamente en la página del producto si el precio supera el importe mínimo configurado.
                          </AlertDescription>
                        </Alert>
                      </div>

                      {/* Categoría */}
                      <div className="space-y-4 p-4 bg-muted/30 rounded-lg border">
                        <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Categoría</h3>
                      <FormField
                        control={form.control}
                        name="category"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Categoría *</FormLabel>
                            <FormControl>
                              <Select value={field.value || undefined} onValueChange={field.onChange}>
                                <SelectTrigger data-testid="select-product-category">
                                  <SelectValue placeholder="Seleccionar" />
                                </SelectTrigger>
                                <SelectContent>
                                  {CATEGORY_OPTIONS.map((option) => (
                                    <SelectItem key={option.value} value={option.value}>
                                      {option.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      </div>

                      {/* Imágenes */}
                      <div className="space-y-4 p-4 bg-muted/30 rounded-lg border">
                        <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Imágenes del Producto</h3>
                      <FormField
                        control={form.control}
                        name="images"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Cargar Imágenes</FormLabel>
                            <div className="space-y-2">
                              <ObjectUploader
                                maxNumberOfFiles={5}
                                maxFileSize={10485760}
                                allowedFileTypes={['image/*']}
                                onGetUploadParameters={requestUploadParameters}
                                onComplete={createImageUploadHandler(field, setUploadedImages, toast, registerUploadedImage)}
                                buttonVariant="outline"
                              >
                                <Upload className="w-4 h-4 mr-2" />
                                Subir Imágenes
                              </ObjectUploader>
                              
                              {uploadedImages.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                  {uploadedImages.map((img, idx) => (
                                    <div key={idx} className="relative w-20 h-20 border rounded">
                                      <img src={img} alt={`Product ${idx + 1}`} className="w-full h-full object-cover rounded" />
                                    </div>
                                  ))}
                                </div>
                              )}
                              
                              <FormControl>
                                <Input 
                                  placeholder="O introduce URLs separadas por comas..." 
                                  {...field} 
                                  value={String(field.value || "")} 
                                  onChange={(e) => {
                                    field.onChange(e.target.value);
                                    const urls = e.target.value.split(',').map(s => s.trim()).filter(Boolean);
                                    setUploadedImages(urls);
                                  }}
                                  data-testid="input-product-images" 
                                />
                              </FormControl>
                            </div>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      </div>

                      {/* Descripción y Especificaciones */}
                      <div className="space-y-4 p-4 bg-muted/30 rounded-lg border">
                        <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Descripción y Especificaciones</h3>
                      <FormField
                        control={form.control}
                        name="description"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Descripción *</FormLabel>
                            <FormControl>
                              <Textarea placeholder="Descripción del producto..." {...field} value={field.value || ""} data-testid="textarea-product-description" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="specs"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Especificaciones (JSON)</FormLabel>
                            <FormControl>
                              <Textarea 
                                placeholder='{"display": "6.1 pulgadas", "chip": "A16 Bionic"}'
                                {...field} 
                                data-testid="textarea-product-specs"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      </div>

                      {/* Disponibilidad por Región */}
                      <div className="space-y-4 p-4 bg-muted/30 rounded-lg border">
                        <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Disponibilidad</h3>
                      <FormField
                        control={form.control}
                        name="availableInRegions"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Regiones Disponibles *</FormLabel>
                            <FormControl>
                              <div className="space-y-2">
                                <div className="flex items-center space-x-4">
                                  <label className="flex items-center space-x-2 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={field.value?.includes('spain')}
                                      onChange={(e) => {
                                        const current = field.value || [];
                                        if (e.target.checked) {
                                          field.onChange([...current.filter(r => r !== 'spain'), 'spain']);
                                        } else {
                                          field.onChange(current.filter(r => r !== 'spain'));
                                        }
                                      }}
                                      className="w-4 h-4"
                                      data-testid="checkbox-region-spain"
                                    />
                                    <span className="text-sm">🇪🇸 España</span>
                                  </label>
                                  
                                  <label className="flex items-center space-x-2 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={field.value?.includes('mexico')}
                                      onChange={(e) => {
                                        const current = field.value || [];
                                        if (e.target.checked) {
                                          field.onChange([...current.filter(r => r !== 'mexico'), 'mexico']);
                                        } else {
                                          field.onChange(current.filter(r => r !== 'mexico'));
                                        }
                                      }}
                                      className="w-4 h-4"
                                      data-testid="checkbox-region-mexico"
                                    />
                                    <span className="text-sm">🇲🇽 México</span>
                                  </label>
                                </div>
                                <p className="text-xs text-muted-foreground">
                                  Selecciona en qué regiones estará disponible este producto
                                </p>
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      </div>

                      {/* Botones de Acción */}
                      <div className="flex justify-end space-x-2 pt-4 border-t">
                        <Button 
                          type="button" 
                          variant="outline" 
                          onClick={() => setIsCreateDialogOpen(false)}
                          data-testid="button-cancel-create-product"
                        >
                          Cancelar
                        </Button>
                        <Button 
                          type="submit" 
                          disabled={createProductMutation.isPending}
                          data-testid="button-submit-create-product"
                        >
                          {createProductMutation.isPending ? "Creando..." : "Crear Producto"}
                        </Button>
                      </div>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
            </div>

            {/* Edit Product Dialog */}
            <Dialog open={isEditDialogOpen} onOpenChange={(open) => {
              setIsEditDialogOpen(open);
              if (!open) {
                setSelectedProduct(null);
                setUploadedImages([]);
              }
            }}>
              <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle className="text-xl font-bold">Editar Producto</DialogTitle>
                  <DialogDescription>
                    Actualiza la información del producto
                  </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onUpdateProduct)} className="space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Nombre *</FormLabel>
                            <FormControl>
                              <Input placeholder="iPhone 14 Pro" {...field} data-testid="input-edit-product-name" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="model"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Modelo</FormLabel>
                            <FormControl>
                              <Select value={field.value || undefined} onValueChange={field.onChange}>
                                <SelectTrigger data-testid="select-edit-product-model">
                                  <SelectValue placeholder="Seleccionar modelo" />
                                </SelectTrigger>
                                <SelectContent>
                                  {MODEL_OPTIONS.map((option) => (
                                    <SelectItem key={option.value} value={option.value}>
                                      {option.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    
                    <div className="grid grid-cols-3 gap-4">
                      <FormField
                        control={form.control}
                        name="storage"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Almacenamiento</FormLabel>
                            <FormControl>
                              <Select onValueChange={field.onChange} value={field.value ?? undefined}>
                                <SelectTrigger data-testid="select-edit-product-storage">
                                  <SelectValue placeholder="Seleccionar" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="64GB">64GB</SelectItem>
                                  <SelectItem value="128GB">128GB</SelectItem>
                                  <SelectItem value="256GB">256GB</SelectItem>
                                  <SelectItem value="512GB">512GB</SelectItem>
                                  <SelectItem value="1TB">1TB</SelectItem>
                                </SelectContent>
                              </Select>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="color"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Color</FormLabel>
                            <FormControl>
                              <Select onValueChange={field.onChange} value={field.value ?? undefined}>
                                <SelectTrigger data-testid="select-edit-product-color">
                                  <SelectValue placeholder="Seleccionar" />
                                </SelectTrigger>
                                <SelectContent>
                                  {COLOR_OPTIONS.map((option) => (
                                    <SelectItem key={option} value={option}>
                                      {option}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="condition"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Condición</FormLabel>
                            <FormControl>
                              <Select onValueChange={field.onChange} value={field.value ?? undefined}>
                                <SelectTrigger data-testid="select-edit-product-condition">
                                  <SelectValue placeholder="Seleccionar" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="A">A - Excelente</SelectItem>
                                  <SelectItem value="B">B - Muy bueno</SelectItem>
                                  <SelectItem value="C">C - Bueno</SelectItem>
                                </SelectContent>
                              </Select>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="priceEur"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Precio España (EUR €)</FormLabel>
                            <FormControl>
                              <Input placeholder="599.00" {...field} data-testid="input-edit-product-price-eur" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="priceMxn"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Precio México (MX$) - Opcional</FormLabel>
                            <FormControl>
                              <Input placeholder="12299.00" {...field} value={field.value || ""} data-testid="input-edit-product-price-mxn" />
                            </FormControl>
                            <FormMessage />
                            <p className="text-xs text-muted-foreground mt-1">
                              Si no se especifica, se usará el precio EUR
                            </p>
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                      <FormField
                        control={form.control}
                        name="price"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Precio Legacy (EUR €)</FormLabel>
                            <FormControl>
                              <Input placeholder="599" {...field} data-testid="input-edit-product-price" />
                            </FormControl>
                            <FormMessage />
                            <p className="text-xs text-muted-foreground mt-1">
                              Para compatibilidad - usar priceEur
                            </p>
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="originalPriceEur"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Precio Original EUR (€) - Opcional</FormLabel>
                            <FormControl>
                              <Input placeholder="899.00" {...field} value={field.value || ""} data-testid="input-edit-product-original-price-eur" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="originalPriceMxn"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Precio Original MXN ($) - Opcional</FormLabel>
                            <FormControl>
                              <Input placeholder="17999.00" {...field} value={field.value || ""} data-testid="input-edit-product-original-price-mxn" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                      <FormField
                        control={form.control}
                        name="batteryHealth"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Batería (%)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                placeholder="85"
                                {...field}
                                value={field.value ?? ""}
                                onChange={(e) => {
                                  const nextValue = e.target.value === "" ? 0 : Number(e.target.value);
                                  field.onChange(Number.isFinite(nextValue) ? nextValue : 0);
                                }}
                                data-testid="input-edit-product-battery"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="stockQuantity"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Cantidad en Stock</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                placeholder="10"
                                {...field}
                                value={field.value ?? ""}
                                onChange={(e) => {
                                  const nextValue = e.target.value === "" ? 0 : Number(e.target.value);
                                  field.onChange(Number.isFinite(nextValue) ? nextValue : 0);
                                }}
                                data-testid="input-edit-product-stock"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="lowStockThreshold"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Umbral de Stock Bajo</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                placeholder="5"
                                {...field}
                                value={field.value ?? ""}
                                onChange={(e) => {
                                  const nextValue = e.target.value === "" ? 0 : Number(e.target.value);
                                  field.onChange(Number.isFinite(nextValue) ? nextValue : 0);
                                }}
                                data-testid="input-edit-product-low-stock"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                      <FormField
                        control={form.control}
                        name="category"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Categoría</FormLabel>
                            <FormControl>
                              <Select onValueChange={field.onChange} value={field.value ?? undefined}>
                                <SelectTrigger data-testid="select-edit-product-category">
                                  <SelectValue placeholder="Seleccionar categoría" />
                                </SelectTrigger>
                                <SelectContent>
                                  {CATEGORY_OPTIONS.map((option) => (
                                    <SelectItem key={option.value} value={option.value}>
                                      {option.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />                    <FormField
                      control={form.control}
                      name="images"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Imágenes del Producto</FormLabel>
                          <div className="space-y-2">
                            <ObjectUploader
                              maxNumberOfFiles={5}
                              maxFileSize={10485760}
                              allowedFileTypes={['image/*']}
                              onGetUploadParameters={requestUploadParameters}
                              onComplete={createImageUploadHandler(field, setUploadedImages, toast, registerUploadedImage)}
                              buttonVariant="outline"
                            >
                              <Upload className="w-4 h-4 mr-2" />
                              Subir Imágenes
                            </ObjectUploader>
                            
                            {uploadedImages.length > 0 && (
                              <div className="flex flex-wrap gap-2">
                                {uploadedImages.map((img, idx) => (
                                  <div key={idx} className="relative w-20 h-20 border rounded">
                                    <img src={img} alt={`Product ${idx + 1}`} className="w-full h-full object-cover rounded" />
                                    <Button
                                      size="sm"
                                      variant="destructive"
                                      className="absolute -top-2 -right-2 h-6 w-6 p-0 rounded-full"
                                      onClick={() => {
                                        const newImages = uploadedImages.filter((_, i) => i !== idx);
                                        setUploadedImages(newImages);
                                        field.onChange(newImages.join(', '));
                                      }}
                                    >
                                      ×
                                    </Button>
                                  </div>
                                ))}
                              </div>
                            )}
                            
                            <FormControl>
                              <Input 
                                placeholder="O introduce URLs separadas por comas..." 
                                {...field}
                                value={field.value || ""}
                                onChange={(e) => {
                                  field.onChange(e.target.value);
                                  const urls = e.target.value.split(',').map(s => s.trim()).filter(Boolean);
                                  setUploadedImages(urls);
                                }}
                                data-testid="input-edit-product-images"
                              />
                            </FormControl>
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Descripción</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Descripción del producto"
                              {...field}
                              value={field.value ?? ""}
                              data-testid="input-edit-product-description"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="specs"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Especificaciones (JSON)</FormLabel>
                          <FormControl>
                            <Input
                              placeholder='{"pantalla": "6.1 pulgadas"}'
                              {...field}
                              value={field.value ?? ""}
                              data-testid="input-edit-product-specs"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="flex justify-end space-x-2">
                      <Button 
                        type="button" 
                        variant="outline" 
                        onClick={() => {
                          setIsEditDialogOpen(false);
                          setSelectedProduct(null);
                        }}
                        data-testid="button-cancel-edit-product"
                      >
                        Cancelar
                      </Button>
                      <Button 
                        type="submit" 
                        disabled={updateProductMutation.isPending}
                        data-testid="button-submit-edit-product"
                      >
                        {updateProductMutation.isPending ? "Guardando..." : "Guardar Cambios"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>

            <Card>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[50px]">★</TableHead>
                        <TableHead className="min-w-[200px]">Producto</TableHead>
                        <TableHead className="min-w-[100px]">Modelo</TableHead>
                        <TableHead className="min-w-[100px]">Variantes</TableHead>
                        <TableHead className="min-w-[120px]">Precio EUR</TableHead>
                        <TableHead className="min-w-[120px]">Precio MXN</TableHead>
                        <TableHead className="min-w-[100px]">Condición</TableHead>
                        <TableHead className="min-w-[80px]">Stock</TableHead>
                        <TableHead className="min-w-[150px]">Acciones</TableHead>
                      </TableRow>
                    </TableHeader>
                  <TableBody>
                    {productsLoading ? (
                      <TableRow>
                        <TableCell colSpan={9} className="text-center">Cargando productos...</TableCell>
                      </TableRow>
                    ) : (
                      (products as any[])
                        .filter(product => !showOnlyFeatured || product.isFeatured)
                        .map((product: any) => {
                        // Count variants with same model
                        const variantCount = (products as any[]).filter((p: any) => p.model === product.model).length;
                        
                        return (
                          <TableRow key={product.id} data-testid={`product-row-${product.id}`} className={product.isFeatured ? "bg-yellow-50/50 dark:bg-yellow-950/20" : ""}>
                            <TableCell>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0"
                                onClick={() => toggleFeaturedMutation.mutate({ 
                                  productId: product.id, 
                                  isFeatured: !product.isFeatured 
                                })}
                                disabled={toggleFeaturedMutation.isPending}
                              >
                                <Star 
                                  className={`h-5 w-5 ${product.isFeatured ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`}
                                />
                              </Button>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center space-x-3">
                                <div className="relative">
                                  <img 
                                    src={product.images[0]} 
                                    alt={product.name}
                                    className="w-12 h-12 rounded-lg object-cover border-2 border-border"
                                  />
                                  {product.isFeatured && (
                                    <div className="absolute -top-1 -right-1 bg-yellow-400 rounded-full p-0.5">
                                      <Star className="h-3 w-3 fill-white text-white" />
                                    </div>
                                  )}
                                </div>
                                <div>
                                  <div className="font-medium">{product.name}</div>
                                  <div className="text-sm text-muted-foreground flex items-center gap-1">
                                    <span>{product.storage}</span>
                                    <span>•</span>
                                    <span>{product.color}</span>
                                  </div>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>{product.model}</TableCell>
                            <TableCell>
                              <Badge variant="secondary" className="font-mono">{variantCount} var.</Badge>
                            </TableCell>
                            <TableCell>
                              <div className="space-y-1">
                                <div className="font-semibold text-lg">€{product.priceEur || product.price}</div>
                                {product.originalPriceEur && (
                                  <div className="flex items-center gap-1">
                                    <span className="text-xs text-muted-foreground line-through">€{product.originalPriceEur}</span>
                                    <Badge variant="destructive" className="text-[10px] px-1 py-0">
                                      -{Math.round((1 - parseFloat(product.priceEur || product.price) / parseFloat(product.originalPriceEur)) * 100)}%
                                    </Badge>
                                  </div>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="space-y-1">
                                <div className="font-semibold">
                                  {product.priceMxn ? `$${product.priceMxn}` : '-'}
                                </div>
                                {product.originalPriceMxn && product.priceMxn && (
                                  <div className="text-xs text-muted-foreground line-through">
                                    ${product.originalPriceMxn}
                                  </div>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge 
                                variant={product.condition === 'A' ? 'default' : product.condition === 'B' ? 'secondary' : 'outline'}
                                className="font-semibold"
                              >
                                Grado {product.condition}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-col gap-1">
                                <Badge 
                                  variant={product.stockQuantity > product.lowStockThreshold ? 'default' : product.stockQuantity > 0 ? 'secondary' : 'destructive'}
                                  className="justify-center font-semibold"
                                >
                                  {product.stockQuantity} uds
                                </Badge>
                                {product.stockQuantity <= product.lowStockThreshold && product.stockQuantity > 0 && (
                                  <span className="text-[10px] text-orange-600 dark:text-orange-400 flex items-center gap-1">
                                    <AlertCircle className="h-3 w-3" />
                                    Stock bajo
                                  </span>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex space-x-2">
                                <Button 
                                  size="sm" 
                                  variant="outline"
                                  onClick={preventScrollOnAction(() => {
                                    setSelectedProduct(product);
                                    prefillFormForEdit(product);
                                    setIsEditDialogOpen(true);
                                  })}
                                  data-testid={`button-edit-product-${product.id}`}
                                >
                                  <Edit className="w-4 h-4" />
                                </Button>
                                <Button 
                                  size="sm" 
                                  variant="destructive"
                                  onClick={preventScrollOnAction(() => onDeleteProduct(product.id))}
                                  disabled={deleteProductMutation.isPending}
                                  data-testid={`button-delete-product-${product.id}`}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Orders Tab */}
          <TabsContent value="orders" className="space-y-4">
            <h2 className="text-lg sm:text-xl font-semibold">Gestión de Órdenes</h2>
            <Card>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="min-w-[200px]">ID Orden</TableHead>
                        <TableHead className="min-w-[150px]">Cliente</TableHead>
                        <TableHead className="min-w-[100px]">Total</TableHead>
                        <TableHead className="min-w-[100px]">Estado</TableHead>
                        <TableHead className="min-w-[100px]">Pago</TableHead>
                        <TableHead className="min-w-[120px]">Fecha</TableHead>
                        <TableHead className="min-w-[100px]">Acciones</TableHead>
                      </TableRow>
                    </TableHeader>
                  <TableBody>
                    {ordersLoading ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center">Cargando órdenes...</TableCell>
                      </TableRow>
                    ) : (
                      (orders as any[]).map((order: any) => (
                        <TableRow key={order.id} data-testid={`order-row-${order.id}`}>
                          <TableCell className="font-mono text-sm">
                            #{order.id.slice(-8).toUpperCase()}
                          </TableCell>
                          <TableCell>
                            <div>
                              <div className="font-medium">{order.customerName}</div>
                              <div className="text-sm text-muted-foreground">{order.customerEmail}</div>
                            </div>
                          </TableCell>
                          <TableCell>€{order.total}</TableCell>
                          <TableCell>
                            <Badge variant={
                              order.status === 'delivered' ? 'default' : 
                              order.status === 'processing' ? 'secondary' : 
                              order.status === 'shipped' ? 'secondary' : 'outline'
                            }>
                              {order.status === 'pending' && 'Pendiente'}
                              {order.status === 'processing' && 'Procesando'}
                              {order.status === 'shipped' && 'Enviado'}
                              {order.status === 'delivered' && 'Entregado'}
                              {order.status === 'cancelled' && 'Cancelado'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={
                              order.paymentStatus === 'paid' ? 'default' : 
                              order.paymentStatus === 'failed' ? 'destructive' : 'outline'
                            }>
                              {order.paymentStatus === 'pending' && 'Pendiente'}
                              {order.paymentStatus === 'paid' && 'Pagado'}
                              {order.paymentStatus === 'failed' && 'Fallido'}
                              {order.paymentStatus === 'refunded' && 'Reembolsado'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {new Date(order.createdAt).toLocaleDateString()}
                          </TableCell>
                          <TableCell>
                            <Button 
                              size="sm" 
                              variant="outline" 
                              onClick={preventScrollOnAction(() => {
                                setSelectedOrder(order);
                                setTrackingNumber(order.trackingNumber || "");
                                setOrderStatus(order.status);
                                setIsOrderDetailOpen(true);
                              })}
                              data-testid={`button-view-order-${order.id}`}
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Users Tab */}
          <TabsContent value="users" className="space-y-4">
            <h2 className="text-lg sm:text-xl font-semibold">Gestión de Usuarios</h2>
            <Card>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="min-w-[150px]">Usuario</TableHead>
                        <TableHead className="min-w-[200px]">Email</TableHead>
                        <TableHead className="min-w-[120px]">Teléfono</TableHead>
                        <TableHead className="min-w-[100px]">Admin</TableHead>
                        <TableHead className="min-w-[130px]">Fecha Registro</TableHead>
                      </TableRow>
                    </TableHeader>
                  <TableBody>
                    {usersLoading ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center">Cargando usuarios...</TableCell>
                      </TableRow>
                    ) : (
                      (users as any[]).map((user: any) => (
                        <TableRow key={user.id} data-testid={`user-row-${user.id}`}>
                          <TableCell>
                            <div className="font-medium">{user.firstName} {user.lastName}</div>
                          </TableCell>
                          <TableCell>{user.email}</TableCell>
                          <TableCell>{user.phone || "-"}</TableCell>
                          <TableCell>
                            <Badge variant={user.isAdmin ? 'default' : 'outline'}>
                              {user.isAdmin ? 'Admin' : 'Usuario'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {new Date(user.createdAt).toLocaleDateString()}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Trade-ins Tab */}
          <TabsContent value="trade-ins" className="space-y-4">
            <h2 className="text-lg sm:text-xl font-semibold">Gestión de Trade-ins</h2>
            <Card>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="min-w-[150px]">Cliente</TableHead>
                        <TableHead className="min-w-[150px]">Dispositivo</TableHead>
                        <TableHead className="min-w-[100px]">Condición</TableHead>
                        <TableHead className="min-w-[120px]">Valor Estimado</TableHead>
                        <TableHead className="min-w-[100px]">Estado</TableHead>
                        <TableHead className="min-w-[120px]">Fecha</TableHead>
                      </TableRow>
                    </TableHeader>
                  <TableBody>
                    {tradeInsLoading ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center">Cargando trade-ins...</TableCell>
                      </TableRow>
                    ) : (
                      (tradeIns as any[]).map((tradeIn: any) => (
                        <TableRow key={tradeIn.id} data-testid={`trade-in-row-${tradeIn.id}`}>
                          <TableCell>{tradeIn.customerEmail}</TableCell>
                          <TableCell>
                            <div>
                              <div className="font-medium">{tradeIn.deviceModel}</div>
                              <div className="text-sm text-muted-foreground">{tradeIn.deviceStorage}</div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={
                              tradeIn.deviceCondition === 'excellent' ? 'default' :
                              tradeIn.deviceCondition === 'good' ? 'secondary' : 'outline'
                            }>
                              {tradeIn.deviceCondition === 'excellent' && 'Excelente'}
                              {tradeIn.deviceCondition === 'good' && 'Bueno'}
                              {tradeIn.deviceCondition === 'fair' && 'Regular'}
                            </Badge>
                          </TableCell>
                          <TableCell>€{tradeIn.estimatedValue}</TableCell>
                          <TableCell>
                            <Badge variant={
                              tradeIn.status === 'completed' ? 'default' :
                              tradeIn.status === 'approved' ? 'secondary' :
                              tradeIn.status === 'rejected' ? 'destructive' : 'outline'
                            }>
                              {tradeIn.status === 'pending' && 'Pendiente'}
                              {tradeIn.status === 'approved' && 'Aprobado'}
                              {tradeIn.status === 'completed' && 'Completado'}
                              {tradeIn.status === 'rejected' && 'Rechazado'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {new Date(tradeIn.createdAt).toLocaleDateString()}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Trade-In Pricing Config Tab */}
          <TabsContent value="tradein-config" className="space-y-4">
            <TradeInPricingConfigManager />
          </TabsContent>

          {/* Product Images Manager Tab */}
          <TabsContent value="product-images" className="space-y-4">
            <IPhoneImagesManager />
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-lg sm:text-xl font-semibold">Dashboard de Analytics</h2>
            </div>

            {dashboardStatsLoading ? (
              <div className="text-center py-12">
                <div className="text-muted-foreground">Cargando analytics...</div>
              </div>
            ) : (
              <>
                {/* KPI Cards Row */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <Card className="border-l-4 border-l-green-500 bg-gradient-to-br from-green-50/50 to-transparent dark:from-green-950/20">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Ingresos Totales</CardTitle>
                      <div className="p-2 bg-green-100 dark:bg-green-900 rounded-lg">
                        <TrendingUp className="h-4 w-4 text-green-600 dark:text-green-400" />
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="text-3xl font-bold text-green-700 dark:text-green-400">
                        €{dashboardStats?.totalRevenue?.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}
                      </div>
                      <p className={`text-xs font-medium mt-1 ${(dashboardStats?.revenueGrowth || 0) >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                        {(dashboardStats?.revenueGrowth || 0) >= 0 ? '↑' : '↓'} {Math.abs(dashboardStats?.revenueGrowth || 0).toFixed(1)}% vs mes anterior
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="border-l-4 border-l-blue-500 bg-gradient-to-br from-blue-50/50 to-transparent dark:from-blue-950/20">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Total Órdenes</CardTitle>
                      <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
                        <ShoppingBag className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="text-3xl font-bold text-blue-700 dark:text-blue-400">{dashboardStats?.totalOrders || 0}</div>
                      <p className={`text-xs font-medium mt-1 ${(dashboardStats?.ordersGrowth || 0) >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                        {(dashboardStats?.ordersGrowth || 0) >= 0 ? '↑' : '↓'} {Math.abs(dashboardStats?.ordersGrowth || 0).toFixed(1)}% vs mes anterior
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="border-l-4 border-l-purple-500 bg-gradient-to-br from-purple-50/50 to-transparent dark:from-purple-950/20">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Valor Promedio Orden</CardTitle>
                      <div className="p-2 bg-purple-100 dark:bg-purple-900 rounded-lg">
                        <Package className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="text-3xl font-bold text-purple-700 dark:text-purple-400">
                        €{dashboardStats?.avgOrderValue?.toFixed(2) || '0.00'}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">Por orden completada</p>
                    </CardContent>
                  </Card>

                  <Card className="border-l-4 border-l-orange-500 bg-gradient-to-br from-orange-50/50 to-transparent dark:from-orange-950/20">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Total Productos</CardTitle>
                      <div className="p-2 bg-orange-100 dark:bg-orange-900 rounded-lg">
                        <Smartphone className="h-4 w-4 text-orange-600 dark:text-orange-400" />
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="text-3xl font-bold text-orange-700 dark:text-orange-400">{dashboardStats?.totalProducts || 0}</div>
                      <p className="text-xs text-muted-foreground mt-1">{dashboardStats?.totalUsers || 0} usuarios registrados</p>
                    </CardContent>
                  </Card>
                </div>

                {/* Top Selling Products */}
                <Card>
                  <CardHeader>
                    <CardTitle>Top 5 Productos Más Vendidos</CardTitle>
                    <CardDescription>Productos ordenados por ingresos generados</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {dashboardStats?.topSellingProducts && dashboardStats.topSellingProducts.length > 0 ? (
                      <div className="space-y-3">
                        {dashboardStats.topSellingProducts.map((product: any, index: number) => (
                          <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                            <div className="flex items-center gap-3">
                              <div className="flex items-center justify-center w-8 h-8 bg-primary/10 rounded-full">
                                <span className="text-sm font-bold text-primary">#{index + 1}</span>
                              </div>
                              <div>
                                <p className="font-medium">{product.productName}</p>
                                <p className="text-sm text-muted-foreground">{product.totalSold} unidades vendidas</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="font-semibold">€{product.revenue.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-muted-foreground">
                        <Package className="w-12 h-12 mx-auto mb-2 opacity-50" />
                        <p>No hay datos de productos vendidos</p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Recent Orders */}
                <Card>
                  <CardHeader>
                    <CardTitle>Órdenes Recientes</CardTitle>
                    <CardDescription>Últimas 10 órdenes recibidas</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {dashboardStats?.recentOrders && dashboardStats.recentOrders.length > 0 ? (
                      <div className="overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="min-w-[150px]">Cliente</TableHead>
                              <TableHead className="min-w-[100px]">Total</TableHead>
                              <TableHead className="min-w-[100px]">Estado</TableHead>
                              <TableHead className="min-w-[120px]">Fecha</TableHead>
                            </TableRow>
                          </TableHeader>
                        <TableBody>
                          {dashboardStats.recentOrders.map((order: any) => (
                            <TableRow key={order.id}>
                              <TableCell>{order.email}</TableCell>
                              <TableCell className="font-medium">€{formatAmount(order.total)}</TableCell>
                              <TableCell>
                                <Badge variant={order.paymentStatus === 'paid' ? 'default' : 'secondary'}>
                                  {order.paymentStatus}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-sm text-muted-foreground">
                                {order.createdAt ? new Date(order.createdAt).toLocaleDateString('es-ES') : 'N/A'}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                        </Table>
                      </div>
                    ) : (
                      <div className="text-center py-8 text-muted-foreground">
                        <ShoppingBag className="w-12 h-12 mx-auto mb-2 opacity-50" />
                        <p>No hay órdenes recientes</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </>
            )}
          </TabsContent>

          {/* Stock Management Tab */}
          <TabsContent value="stock" className="space-y-6">
            {/* Stock Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card data-testid="card-total-products">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Productos</CardTitle>
                  <Package className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold" data-testid="text-total-products">
                    {stockSummaryLoading ? "..." : stockSummary?.totalProducts || 0}
                  </div>
                </CardContent>
              </Card>

              <Card data-testid="card-in-stock">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">En Stock</CardTitle>
                  <div className="h-4 w-4 rounded-full bg-green-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600" data-testid="text-in-stock">
                    {stockSummaryLoading ? "..." : stockSummary?.inStock || 0}
                  </div>
                </CardContent>
              </Card>

              <Card data-testid="card-low-stock">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Stock Bajo</CardTitle>
                  <div className="h-4 w-4 rounded-full bg-yellow-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-yellow-600" data-testid="text-low-stock">
                    {stockSummaryLoading ? "..." : stockSummary?.lowStock || 0}
                  </div>
                </CardContent>
              </Card>

              <Card data-testid="card-out-stock">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Agotado</CardTitle>
                  <div className="h-4 w-4 rounded-full bg-red-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-red-600" data-testid="text-out-stock">
                    {stockSummaryLoading ? "..." : stockSummary?.outOfStock || 0}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Product Stock Management */}
            <Card data-testid="card-product-stock-management">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Warehouse className="w-5 h-5" />
                  Gestión de Stock por Producto
                </CardTitle>
                <CardDescription>
                  Actualiza la cantidad de stock y umbrales de cada producto
                </CardDescription>
              </CardHeader>
              <CardContent>
                {productsLoading ? (
                  <div className="space-y-4">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <div key={i} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="space-y-2">
                          <div className="h-4 w-48 bg-muted rounded animate-pulse" />
                          <div className="h-3 w-32 bg-muted rounded animate-pulse" />
                        </div>
                        <div className="flex gap-2">
                          <div className="h-8 w-20 bg-muted rounded animate-pulse" />
                          <div className="h-8 w-20 bg-muted rounded animate-pulse" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {products.map((product: Product) => {
                      const stockStatus = resolveStockStatus(product);

                      return (
                        <div key={product.id} className="flex items-center justify-between p-4 border rounded-lg">
                          <div className="flex-1">
                            <h3 className="font-medium" data-testid={`text-product-name-${product.id}`}>
                              {product.name}
                            </h3>
                            <p className="text-sm text-muted-foreground">
                              {product.model} • {product.storage} • {product.color}
                            </p>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge
                                variant={
                                  stockStatus === 'in_stock' ? 'default' :
                                  stockStatus === 'low_stock' ? 'secondary' : 'destructive'
                                }
                                data-testid={`badge-stock-status-${product.id}`}
                              >
                                {stockStatus === 'in_stock' ? 'En Stock' :
                                 stockStatus === 'low_stock' ? 'Stock Bajo' : 'Agotado'}
                              </Badge>
                              <span className="text-sm text-muted-foreground">
                                Stock: {product.stockQuantity || 0} • Umbral: {product.lowStockThreshold || 5}
                              </span>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  data-testid={`button-edit-stock-${product.id}`}
                                >
                                  <Edit className="w-4 h-4 mr-1" />
                                  Editar Stock
                                </Button>
                              </DialogTrigger>
                              <DialogContent>
                                <DialogHeader>
                                  <DialogTitle>Actualizar Stock - {product.name}</DialogTitle>
                                  <DialogDescription>
                                    Modifica la cantidad de stock y el umbral de alerta
                                  </DialogDescription>
                                </DialogHeader>
                                <div className="space-y-4">
                                  <div className="grid grid-cols-2 gap-4">
                                    <div>
                                      <label className="text-sm font-medium">Cantidad de Stock</label>
                                      <Input
                                        type="number"
                                        defaultValue={product.stockQuantity || 0}
                                        min="0"
                                        id={`stock-quantity-${product.id}`}
                                        data-testid={`input-stock-quantity-${product.id}`}
                                      />
                                    </div>
                                    <div>
                                      <label className="text-sm font-medium">Umbral de Alerta</label>
                                      <Input
                                        type="number"
                                        defaultValue={product.lowStockThreshold || 5}
                                        min="1"
                                        id={`low-stock-threshold-${product.id}`}
                                        data-testid={`input-threshold-${product.id}`}
                                      />
                                    </div>
                                  </div>
                                  <div>
                                    <label className="text-sm font-medium">Razón del Cambio</label>
                                    <Textarea
                                      placeholder="Describe el motivo del ajuste de stock..."
                                      id={`reason-${product.id}`}
                                      data-testid={`textarea-reason-${product.id}`}
                                    />
                                  </div>
                                  <div className="flex gap-2">
                                    <Button
                                      onClick={() => {
                                        const stockQuantity = parseInt((document.getElementById(`stock-quantity-${product.id}`) as HTMLInputElement)?.value || '0', 10);
                                        const lowStockThreshold = parseInt((document.getElementById(`low-stock-threshold-${product.id}`) as HTMLInputElement)?.value || '5', 10);
                                        const reason = (document.getElementById(`reason-${product.id}`) as HTMLTextAreaElement)?.value || '';

                                        updateStockMutation.mutate({
                                          productId: product.id,
                                          stockQuantity,
                                          lowStockThreshold,
                                          reason,
                                        });
                                      }}
                                      disabled={updateStockMutation.isPending}
                                      data-testid={`button-save-stock-${product.id}`}
                                    >
                                      {updateStockMutation.isPending ? 'Guardando...' : 'Guardar Cambios'}
                                    </Button>
                                  </div>
                                </div>
                              </DialogContent>
                            </Dialog>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Stock Movement History */}
            <Card data-testid="card-stock-movements">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <History className="w-5 h-5" />
                  Historial de Movimientos de Stock
                </CardTitle>
                <CardDescription>
                  Registro completo de todos los cambios de inventario
                </CardDescription>
              </CardHeader>
              <CardContent>
                {stockMovementsLoading ? (
                  <div className="space-y-4">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <div key={i} className="flex items-center justify-between p-3 border rounded">
                        <div className="space-y-2">
                          <div className="h-4 w-40 bg-muted rounded animate-pulse" />
                          <div className="h-3 w-24 bg-muted rounded animate-pulse" />
                        </div>
                        <div className="h-6 w-16 bg-muted rounded animate-pulse" />
                      </div>
                    ))}
                  </div>
                ) : stockMovements.data?.length > 0 ? (
                  <div className="space-y-2">
                    {stockMovements.data.map((movement: StockMovement, index: number) => (
                      <div key={movement.id || index} className="flex items-center justify-between p-3 border rounded" data-testid={`row-movement-${index}`}>
                        <div className="flex-1">
                          <p className="font-medium">{movement.movementType}</p>
                          <p className="text-sm text-muted-foreground">
                            {movement.reason || 'Sin razón especificada'}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {movement.createdAt ? new Date(movement.createdAt).toLocaleDateString('es-ES', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            }) : 'Fecha no disponible'}
                          </p>
                        </div>
                        <div className="text-right">
                          <Badge variant={movement.quantityChange > 0 ? 'default' : 'secondary'}>
                            {movement.quantityChange > 0 ? '+' : ''}{movement.quantityChange}
                          </Badge>
                          <p className="text-sm text-muted-foreground mt-1">
                            Nuevo: {movement.newQuantity}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <History className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>No hay movimientos de stock registrados</p>
                    <p className="text-sm">Los cambios de inventario aparecerán aquí</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Enterprise Requests Tab */}
          <TabsContent value="enterprise" className="space-y-6">
            {/* Header con Estadísticas Empresariales */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900 border-blue-200 dark:border-blue-800">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-blue-700 dark:text-blue-300">
                    Solicitudes Totales
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-blue-900 dark:text-blue-100">
                    {enterpriseRequests.length}
                  </div>
                  <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                    {enterpriseRequests.filter(r => r.status === 'pending').length} pendientes
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950 dark:to-green-900 border-green-200 dark:border-green-800">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-green-700 dark:text-green-300">
                    Cotizaciones Activas
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-green-900 dark:text-green-100">
                    {enterpriseQuotes.filter(q => q.status === 'pending' || q.status === 'sent').length}
                  </div>
                  <p className="text-xs text-green-600 dark:text-green-400 mt-1">
                    {enterpriseQuotes.length} totales
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900 border-purple-200 dark:border-purple-800">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-purple-700 dark:text-purple-300">
                    Volumen Estimado
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-purple-900 dark:text-purple-100">
                    {enterpriseRequests.reduce((sum, r) => sum + (r.estimatedQuantity || 0), 0)}
                  </div>
                  <p className="text-xs text-purple-600 dark:text-purple-400 mt-1">
                    dispositivos solicitados
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-950 dark:to-orange-900 border-orange-200 dark:border-orange-800">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-orange-700 dark:text-orange-300">
                    Valor Potencial
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-orange-900 dark:text-orange-100">
                    {formatPrice(enterpriseQuotes.reduce((sum, q) => sum + (parseFloat(q.total) || 0), 0))}
                  </div>
                  <p className="text-xs text-orange-600 dark:text-orange-400 mt-1">
                    en cotizaciones
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Panel de Análisis y Métricas Avanzadas */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Gráfico de Estado de Solicitudes */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <BarChart3 className="w-5 h-5" />
                    Estado de Solicitudes
                  </CardTitle>
                  <CardDescription>Distribución por estado</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {[
                      { status: 'pending', label: 'Pendientes', color: 'bg-yellow-500', textColor: 'text-yellow-600' },
                      { status: 'contacted', label: 'Contactados', color: 'bg-blue-500', textColor: 'text-blue-600' },
                      { status: 'completed', label: 'Completados', color: 'bg-green-500', textColor: 'text-green-600' },
                      { status: 'rejected', label: 'Rechazados', color: 'bg-red-500', textColor: 'text-red-600' },
                    ].map(({ status, label, color, textColor }) => {
                      const count = enterpriseRequests.filter(r => r.status === status).length;
                      const percentage = enterpriseRequests.length > 0 
                        ? ((count / enterpriseRequests.length) * 100).toFixed(0)
                        : 0;
                      
                      return (
                        <div key={status}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-sm font-medium">{label}</span>
                            <span className={`text-sm font-bold ${textColor}`}>
                              {count} ({percentage}%)
                            </span>
                          </div>
                          <div className="w-full bg-muted rounded-full h-2.5">
                            <div 
                              className={`${color} h-2.5 rounded-full transition-all duration-500`}
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              {/* Top Empresas por Volumen */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <TrendingUp className="w-5 h-5" />
                    Top Empresas por Volumen
                  </CardTitle>
                  <CardDescription>Mayores solicitudes de dispositivos</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {enterpriseRequests
                      .sort((a, b) => (b.estimatedQuantity || 0) - (a.estimatedQuantity || 0))
                      .slice(0, 5)
                      .map((request, index) => (
                        <div key={request.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                          <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                              index === 0 ? 'bg-yellow-500 text-white' :
                              index === 1 ? 'bg-gray-400 text-white' :
                              index === 2 ? 'bg-orange-600 text-white' :
                              'bg-muted text-muted-foreground'
                            }`}>
                              #{index + 1}
                            </div>
                            <div>
                              <div className="font-medium text-sm">{request.companyName}</div>
                              <div className="text-xs text-muted-foreground">
                                {request.contactName}
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-bold text-lg">{request.estimatedQuantity}</div>
                            <div className="text-xs text-muted-foreground">dispositivos</div>
                          </div>
                        </div>
                      ))}
                    {enterpriseRequests.length === 0 && (
                      <div className="text-center py-8 text-muted-foreground text-sm">
                        No hay datos disponibles
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Métricas de Conversión */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Package className="w-5 h-5" />
                    Tasa de Conversión
                  </CardTitle>
                  <CardDescription>De solicitud a cotización</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {(() => {
                      const totalRequests = enterpriseRequests.length;
                      const completedRequests = enterpriseRequests.filter(r => r.status === 'completed').length;
                      const totalQuotes = enterpriseQuotes.length;
                      const acceptedQuotes = enterpriseQuotes.filter(q => q.status === 'accepted').length;
                      
                      const conversionRate = totalRequests > 0 
                        ? ((completedRequests / totalRequests) * 100).toFixed(1)
                        : 0;
                      
                      const acceptanceRate = totalQuotes > 0
                        ? ((acceptedQuotes / totalQuotes) * 100).toFixed(1)
                        : 0;

                      return (
                        <>
                          <div className="p-4 rounded-lg bg-gradient-to-r from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900">
                            <div className="text-sm text-blue-700 dark:text-blue-300 mb-1">
                              Solicitudes Completadas
                            </div>
                            <div className="flex items-baseline gap-2">
                              <span className="text-3xl font-bold text-blue-900 dark:text-blue-100">
                                {conversionRate}%
                              </span>
                              <span className="text-sm text-blue-600 dark:text-blue-400">
                                {completedRequests} de {totalRequests}
                              </span>
                            </div>
                          </div>

                          <div className="p-4 rounded-lg bg-gradient-to-r from-green-50 to-green-100 dark:from-green-950 dark:to-green-900">
                            <div className="text-sm text-green-700 dark:text-green-300 mb-1">
                              Cotizaciones Aceptadas
                            </div>
                            <div className="flex items-baseline gap-2">
                              <span className="text-3xl font-bold text-green-900 dark:text-green-100">
                                {acceptanceRate}%
                              </span>
                              <span className="text-sm text-green-600 dark:text-green-400">
                                {acceptedQuotes} de {totalQuotes}
                              </span>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <div className="p-3 rounded-lg bg-muted">
                              <div className="text-xs text-muted-foreground mb-1">Promedio Dispositivos</div>
                              <div className="text-xl font-bold">
                                {totalRequests > 0 
                                  ? Math.round(enterpriseRequests.reduce((sum, r) => sum + (r.estimatedQuantity || 0), 0) / totalRequests)
                                  : 0}
                              </div>
                            </div>
                            <div className="p-3 rounded-lg bg-muted">
                              <div className="text-xs text-muted-foreground mb-1">Valor Promedio</div>
                              <div className="text-xl font-bold">
                                {totalQuotes > 0 
                                  ? formatPrice(enterpriseQuotes.reduce((sum, q) => sum + (parseFloat(q.total) || 0), 0) / totalQuotes)
                                  : formatPrice(0)}
                              </div>
                            </div>
                          </div>
                        </>
                      );
                    })()}
                  </div>
                </CardContent>
              </Card>

              {/* Actividad Reciente */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <History className="w-5 h-5" />
                    Actividad Reciente
                  </CardTitle>
                  <CardDescription>Últimas actualizaciones</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {[...enterpriseRequests]
                      .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
                      .slice(0, 5)
                      .map((request) => (
                        <div key={request.id} className="flex items-start gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors">
                          <div className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${
                            request.status === 'pending' ? 'bg-yellow-500' :
                            request.status === 'contacted' ? 'bg-blue-500' :
                            request.status === 'completed' ? 'bg-green-500' :
                            'bg-red-500'
                          }`} />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">
                              {request.companyName}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {request.estimatedQuantity} dispositivos • {
                                request.createdAt 
                                  ? new Date(request.createdAt).toLocaleDateString('es-ES', { 
                                      day: 'numeric', 
                                      month: 'short' 
                                    })
                                  : 'Fecha no disponible'
                              }
                            </p>
                          </div>
                          <Badge variant="outline" className="flex-shrink-0 text-xs">
                            {request.status === 'pending' ? '⏳' :
                             request.status === 'contacted' ? '📞' :
                             request.status === 'completed' ? '✅' : '❌'}
                          </Badge>
                        </div>
                      ))}
                    {enterpriseRequests.length === 0 && (
                      <div className="text-center py-8 text-muted-foreground text-sm">
                        No hay actividad reciente
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Solicitudes Empresariales Mejoradas */}
            <Card>
              <CardHeader>
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Package className="w-5 h-5" />
                      Solicitudes Empresariales
                    </CardTitle>
                    <CardDescription className="mt-1">
                      Gestiona las solicitudes de empresas interesadas en compras al por mayor
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Input
                      placeholder="🔍 Buscar empresa..."
                      className="w-[200px]"
                      value={enterpriseSearchTerm}
                      onChange={(e) => setEnterpriseSearchTerm(e.target.value)}
                    />
                    <Select 
                      value={enterpriseStatusFilter} 
                      onValueChange={setEnterpriseStatusFilter}
                    >
                      <SelectTrigger className="w-[180px]">
                        <SelectValue placeholder="Filtrar por estado" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">📋 Todos los estados</SelectItem>
                        <SelectItem value="pending">⏳ Pendientes</SelectItem>
                        <SelectItem value="contacted">📞 Contactados</SelectItem>
                        <SelectItem value="completed">✅ Completados</SelectItem>
                        <SelectItem value="rejected">❌ Rechazados</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => {
                        const csvData = enterpriseRequests.map(r => ({
                          Empresa: r.companyName,
                          Contacto: r.contactName,
                          Email: r.email,
                          Telefono: r.phone || '',
                          Empleados: r.employeeCount,
                          Cantidad: r.estimatedQuantity,
                          Presupuesto: (r as any).budget || '',
                          Estado: r.status,
                          Fecha: r.createdAt ? new Date(r.createdAt).toLocaleDateString() : ''
                        }));
                        
                        const csv = [
                          Object.keys(csvData[0] || {}).join(','),
                          ...csvData.map(row => Object.values(row).join(','))
                        ].join('\n');
                        
                        const blob = new Blob([csv], { type: 'text/csv' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `solicitudes_empresariales_${new Date().toISOString().split('T')[0]}.csv`;
                        a.click();
                        
                        toast({
                          title: "✅ Exportado",
                          description: "Datos exportados a CSV correctamente"
                        });
                      }}
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      Exportar CSV
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {enterpriseRequestsLoading ? (
                  <div className="text-center py-12">
                    <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
                    <p className="text-muted-foreground">Cargando solicitudes...</p>
                  </div>
                ) : (() => {
                  // Filtrar solicitudes
                  const filteredRequests = enterpriseRequests.filter(request => {
                    const matchesStatus = enterpriseStatusFilter === 'all' || request.status === enterpriseStatusFilter;
                    const matchesSearch = enterpriseSearchTerm === '' || 
                      request.companyName?.toLowerCase().includes(enterpriseSearchTerm.toLowerCase()) ||
                      request.contactName?.toLowerCase().includes(enterpriseSearchTerm.toLowerCase()) ||
                      request.email?.toLowerCase().includes(enterpriseSearchTerm.toLowerCase());
                    return matchesStatus && matchesSearch;
                  });

                  return filteredRequests.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <Package className="w-16 h-16 mx-auto mb-4 opacity-30" />
                      <h3 className="text-lg font-semibold mb-2">
                        {enterpriseSearchTerm || enterpriseStatusFilter !== 'all' 
                          ? 'No se encontraron resultados' 
                          : 'No hay solicitudes empresariales'}
                      </h3>
                      <p className="text-sm">
                        {enterpriseSearchTerm || enterpriseStatusFilter !== 'all'
                          ? 'Intenta ajustar los filtros de búsqueda'
                          : 'Las nuevas solicitudes aparecerán aquí'}
                      </p>
                      {(enterpriseSearchTerm || enterpriseStatusFilter !== 'all') && (
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="mt-4"
                          onClick={() => {
                            setEnterpriseSearchTerm('');
                            setEnterpriseStatusFilter('all');
                          }}
                        >
                          Limpiar filtros
                        </Button>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="mb-4 flex items-center justify-between px-2">
                        <div className="text-sm text-muted-foreground">
                          Mostrando <span className="font-semibold text-foreground">{filteredRequests.length}</span> de <span className="font-semibold text-foreground">{enterpriseRequests.length}</span> solicitudes
                        </div>
                        {(enterpriseSearchTerm || enterpriseStatusFilter !== 'all') && (
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => {
                              setEnterpriseSearchTerm('');
                              setEnterpriseStatusFilter('all');
                            }}
                          >
                            Limpiar filtros
                          </Button>
                        )}
                      </div>
                      <div className="overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="min-w-[200px]">Empresa</TableHead>
                              <TableHead className="min-w-[150px]">Contacto</TableHead>
                              <TableHead className="min-w-[180px]">Email / Teléfono</TableHead>
                              <TableHead className="min-w-[100px]">Empleados</TableHead>
                              <TableHead className="min-w-[120px]">Cantidad</TableHead>
                              <TableHead className="min-w-[150px]">Presupuesto</TableHead>
                              <TableHead className="min-w-[100px]">Estado</TableHead>
                              <TableHead className="min-w-[120px]">Fecha</TableHead>
                              <TableHead className="min-w-[250px]">Acciones</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {filteredRequests.map((request) => (
                          <TableRow key={request.id} data-testid={`row-enterprise-${request.id}`} className="hover:bg-muted/50">
                            <TableCell>
                              <div className="flex items-start gap-3">
                                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                                  <Package className="w-5 h-5 text-primary" />
                                </div>
                                <div>
                                  <div className="font-medium">{request.companyName}</div>
                                  {(request as any).industry && (
                                    <Badge variant="outline" className="mt-1 text-xs">
                                      {(request as any).industry}
                                    </Badge>
                                  )}
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="font-medium">{request.contactName}</div>
                              {(request as any).position && (
                                <div className="text-xs text-muted-foreground">{(request as any).position}</div>
                              )}
                            </TableCell>
                            <TableCell>
                              <div className="space-y-1">
                                <div className="text-sm">{request.email}</div>
                                {request.phone && (
                                  <div className="text-xs text-muted-foreground">{request.phone}</div>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary">
                                {request.employeeCount}+ empleados
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1">
                                <Smartphone className="w-4 h-4 text-muted-foreground" />
                                <span className="font-semibold">{request.estimatedQuantity}</span>
                              </div>
                            </TableCell>
                            <TableCell>
                              {(request as any).budget ? (
                                <div className="font-medium text-green-600 dark:text-green-400">
                                  {formatPrice((request as any).budget)}
                                </div>
                              ) : (
                                <span className="text-muted-foreground text-sm">No especificado</span>
                              )}
                            </TableCell>
                            <TableCell>
                              <Badge 
                                variant={
                                  request.status === 'pending' ? 'secondary' :
                                  request.status === 'contacted' ? 'default' :
                                  request.status === 'completed' ? 'default' : 
                                  request.status === 'rejected' ? 'destructive' : 'secondary'
                                }
                                className="min-w-[90px] justify-center"
                              >
                                {request.status === 'pending' ? '⏳ Pendiente' :
                                 request.status === 'contacted' ? '📞 Contactado' :
                                 request.status === 'completed' ? '✅ Completado' :
                                 request.status === 'rejected' ? '❌ Rechazado' : request.status}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div className="text-sm">
                                {request.createdAt ? new Date(request.createdAt).toLocaleDateString('es-ES', {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric'
                                }) : 'N/A'}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {request.createdAt ? new Date(request.createdAt).toLocaleTimeString('es-ES', {
                                  hour: '2-digit',
                                  minute: '2-digit'
                                }) : ''}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-col gap-2">
                                <Select
                                  defaultValue={request.status || 'pending'}
                                  onValueChange={(value) => {
                                    apiRequest('PATCH', `/api/admin/enterprise/requests/${request.id}`, { status: value })
                                      .then(() => {
                                        queryClient.invalidateQueries({ queryKey: ['/api/admin/enterprise/requests'] });
                                        toast({
                                          title: "✅ Estado actualizado",
                                          description: `La solicitud de ${request.companyName} ha sido actualizada`,
                                        });
                                      })
                                      .catch((error) => {
                                        toast({
                                          title: "❌ Error",
                                          description: error.message || "No se pudo actualizar el estado",
                                          variant: "destructive",
                                        });
                                      });
                                  }}
                                >
                                  <SelectTrigger className="w-full" data-testid={`select-status-${request.id}`}>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="pending">⏳ Pendiente</SelectItem>
                                    <SelectItem value="contacted">📞 Contactado</SelectItem>
                                    <SelectItem value="completed">✅ Completado</SelectItem>
                                    <SelectItem value="rejected">❌ Rechazado</SelectItem>
                                  </SelectContent>
                                </Select>
                                <div className="flex gap-1">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="flex-1"
                                    onClick={() => {
                                      toast({
                                        title: "📧 Enviar email",
                                        description: `Abriendo cliente de email para ${request.email}`,
                                      });
                                      window.location.href = `mailto:${request.email}?subject=Solicitud Empresarial - ${request.companyName}`;
                                    }}
                                  >
                                    <FileText className="w-3 h-3 mr-1" />
                                    Email
                                  </Button>
                                  <Button
                                    variant="default"
                                    size="sm"
                                    className="flex-1"
                                    onClick={() => {
                                      toast({
                                        title: "📝 Crear cotización",
                                        description: `Preparando cotización para ${request.companyName}`,
                                      });
                                    }}
                                  >
                                    <Plus className="w-3 h-3 mr-1" />
                                    Cotizar
                                  </Button>
                                </div>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </>
                  );
                })()}
              </CardContent>
            </Card>

            {/* Cotizaciones Empresariales Mejoradas */}
            <Card>
              <CardHeader>
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <FileText className="w-5 h-5" />
                      Cotizaciones Empresariales
                    </CardTitle>
                    <CardDescription className="mt-1">
                      Gestiona las cotizaciones enviadas a empresas
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Input
                      placeholder="🔍 Buscar cotización..."
                      className="w-[200px]"
                      value={quotesSearchTerm}
                      onChange={(e) => setQuotesSearchTerm(e.target.value)}
                    />
                    <Select 
                      value={quotesStatusFilter} 
                      onValueChange={setQuotesStatusFilter}
                    >
                      <SelectTrigger className="w-[180px]">
                        <SelectValue placeholder="Filtrar por estado" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">📋 Todos los estados</SelectItem>
                        <SelectItem value="draft">📝 Borradores</SelectItem>
                        <SelectItem value="sent">📤 Enviadas</SelectItem>
                        <SelectItem value="accepted">✅ Aceptadas</SelectItem>
                        <SelectItem value="rejected">❌ Rechazadas</SelectItem>
                        <SelectItem value="expired">⏰ Expiradas</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => {
                        toast({
                          title: "📝 Nueva Cotización",
                          description: "Funcionalidad para crear cotización en desarrollo"
                        });
                      }}
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Nueva
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => {
                        toast({
                          title: "📄 Exportar PDF",
                          description: "Funcionalidad de exportación en desarrollo"
                        });
                      }}
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      Exportar
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {enterpriseQuotesLoading ? (
                  <div className="text-center py-12">
                    <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
                    <p className="text-muted-foreground">Cargando cotizaciones...</p>
                  </div>
                ) : (() => {
                  // Filtrar cotizaciones
                  const filteredQuotes = enterpriseQuotes.filter(quote => {
                    const matchesStatus = quotesStatusFilter === 'all' || quote.status === quotesStatusFilter;
                    const matchesSearch = quotesSearchTerm === '' || 
                      quote.quoteNumber?.toLowerCase().includes(quotesSearchTerm.toLowerCase()) ||
                      quote.companyName?.toLowerCase().includes(quotesSearchTerm.toLowerCase()) ||
                      quote.email?.toLowerCase().includes(quotesSearchTerm.toLowerCase());
                    return matchesStatus && matchesSearch;
                  });

                  return filteredQuotes.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <FileText className="w-16 h-16 mx-auto mb-4 opacity-30" />
                      <h3 className="text-lg font-semibold mb-2">
                        {quotesSearchTerm || quotesStatusFilter !== 'all'
                          ? 'No se encontraron resultados'
                          : 'No hay cotizaciones empresariales'}
                      </h3>
                      <p className="text-sm mb-4">
                        {quotesSearchTerm || quotesStatusFilter !== 'all'
                          ? 'Intenta ajustar los filtros de búsqueda'
                          : 'Crea cotizaciones personalizadas para tus clientes empresariales'}
                      </p>
                      {(quotesSearchTerm || quotesStatusFilter !== 'all') ? (
                        <Button 
                          variant="outline" 
                          onClick={() => {
                            setQuotesSearchTerm('');
                            setQuotesStatusFilter('all');
                          }}
                        >
                          Limpiar filtros
                        </Button>
                      ) : (
                        <Button variant="default">
                          <Plus className="w-4 h-4 mr-2" />
                          Crear Primera Cotización
                        </Button>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="mb-4 flex items-center justify-between px-2">
                        <div className="text-sm text-muted-foreground">
                          Mostrando <span className="font-semibold text-foreground">{filteredQuotes.length}</span> de <span className="font-semibold text-foreground">{enterpriseQuotes.length}</span> cotizaciones
                        </div>
                        {(quotesSearchTerm || quotesStatusFilter !== 'all') && (
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => {
                              setQuotesSearchTerm('');
                              setQuotesStatusFilter('all');
                            }}
                          >
                            Limpiar filtros
                          </Button>
                        )}
                      </div>
                      <div className="overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="min-w-[150px]">Número</TableHead>
                              <TableHead className="min-w-[200px]">Empresa</TableHead>
                              <TableHead className="min-w-[100px]">Items</TableHead>
                              <TableHead className="min-w-[120px]">Subtotal</TableHead>
                              <TableHead className="min-w-[120px]">Descuento</TableHead>
                              <TableHead className="min-w-[140px]">Total</TableHead>
                              <TableHead className="min-w-[130px]">Válida hasta</TableHead>
                              <TableHead className="min-w-[120px]">Estado</TableHead>
                              <TableHead className="min-w-[120px]">Fecha</TableHead>
                              <TableHead className="min-w-[200px]">Acciones</TableHead>
                            </TableRow>
                          </TableHeader>
                      <TableBody>
                        {enterpriseQuotes.map((quote) => {
                          const isExpired = quote.validUntil && new Date(quote.validUntil) < new Date();
                          const discountPercent = quote.subtotal && quote.discount 
                            ? ((parseFloat(quote.discount) / parseFloat(quote.subtotal)) * 100).toFixed(0)
                            : 0;

                          return (
                            <TableRow key={quote.id} data-testid={`row-quote-${quote.id}`} className="hover:bg-muted/50">
                              <TableCell>
                                <div className="flex items-center gap-2">
                                  <div className="w-8 h-8 rounded bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center">
                                    <FileText className="w-4 h-4 text-primary" />
                                  </div>
                                  <div>
                                    <div className="font-mono text-sm font-bold">{quote.quoteNumber}</div>
                                    {isExpired && (
                                      <Badge variant="destructive" className="text-xs mt-1">
                                        Expirada
                                      </Badge>
                                    )}
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="font-medium">{quote.companyName || 'Sin especificar'}</div>
                                {quote.email && (
                                  <div className="text-xs text-muted-foreground">{quote.email}</div>
                                )}
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-1">
                                  <Package className="w-4 h-4 text-muted-foreground" />
                                  <span className="font-semibold">{Array.isArray(quote.items) ? quote.items.length : 0}</span>
                                  <span className="text-xs text-muted-foreground">items</span>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="text-sm text-muted-foreground">
                                  {formatPrice(quote.subtotal)}
                                </div>
                              </TableCell>
                              <TableCell>
                                {quote.discount && parseFloat(quote.discount) > 0 ? (
                                  <div>
                                    <div className="font-medium text-red-600 dark:text-red-400">
                                      -{formatPrice(quote.discount)}
                                    </div>
                                    <Badge variant="outline" className="text-xs mt-1">
                                      {discountPercent}% OFF
                                    </Badge>
                                  </div>
                                ) : (
                                  <span className="text-muted-foreground text-sm">Sin descuento</span>
                                )}
                              </TableCell>
                              <TableCell>
                                <div className="font-bold text-lg text-green-600 dark:text-green-400">
                                  {formatPrice(parseFloat(quote.total) || 0)}
                                </div>
                              </TableCell>
                              <TableCell>
                                {quote.validUntil ? (
                                  <div className={isExpired ? 'text-red-600 dark:text-red-400' : ''}>
                                    <div className="text-sm font-medium">
                                      {new Date(quote.validUntil).toLocaleDateString('es-ES', {
                                        day: '2-digit',
                                        month: 'short',
                                        year: 'numeric'
                                      })}
                                    </div>
                                    <div className="text-xs text-muted-foreground">
                                      {isExpired ? '⚠️ Expirada' : '✅ Vigente'}
                                    </div>
                                  </div>
                                ) : (
                                  <span className="text-muted-foreground text-sm">Sin fecha</span>
                                )}
                              </TableCell>
                              <TableCell>
                                <Badge
                                  variant={
                                    quote.status === 'draft' ? 'outline' :
                                    quote.status === 'sent' ? 'secondary' :
                                    quote.status === 'accepted' ? 'default' :
                                    quote.status === 'rejected' ? 'destructive' : 'outline'
                                  }
                                  className="min-w-[90px] justify-center"
                                >
                                  {quote.status === 'draft' ? '📝 Borrador' :
                                   quote.status === 'sent' ? '📤 Enviada' :
                                   quote.status === 'accepted' ? '✅ Aceptada' :
                                   quote.status === 'rejected' ? '❌ Rechazada' :
                                   quote.status === 'expired' ? '⏰ Expirada' : quote.status}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <div className="text-sm">
                                  {quote.createdAt ? new Date(quote.createdAt).toLocaleDateString('es-ES', {
                                    day: '2-digit',
                                    month: 'short',
                                    year: 'numeric'
                                  }) : 'N/A'}
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex flex-col gap-2">
                                  <Select
                                    defaultValue={quote.status || 'draft'}
                                    onValueChange={(value) => {
                                      apiRequest('PATCH', `/api/admin/enterprise/quotes/${quote.id}`, { status: value })
                                        .then(() => {
                                          queryClient.invalidateQueries({ queryKey: ['/api/admin/enterprise/quotes'] });
                                          toast({
                                            title: "✅ Estado actualizado",
                                            description: `Cotización ${quote.quoteNumber} actualizada`,
                                          });
                                        })
                                        .catch((error) => {
                                          toast({
                                            title: "❌ Error",
                                            description: error.message || "No se pudo actualizar el estado",
                                            variant: "destructive",
                                          });
                                        });
                                    }}
                                  >
                                    <SelectTrigger className="w-full">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="draft">📝 Borrador</SelectItem>
                                      <SelectItem value="sent">📤 Enviada</SelectItem>
                                      <SelectItem value="accepted">✅ Aceptada</SelectItem>
                                      <SelectItem value="rejected">❌ Rechazada</SelectItem>
                                      <SelectItem value="expired">⏰ Expirada</SelectItem>
                                    </SelectContent>
                                  </Select>
                                  <div className="flex gap-1">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="flex-1"
                                      onClick={() => {
                                        toast({
                                          title: "👁️ Ver detalles",
                                          description: `Mostrando cotización ${quote.quoteNumber}`,
                                        });
                                      }}
                                    >
                                      <Eye className="w-3 h-3 mr-1" />
                                      Ver
                                    </Button>
                                    <Button
                                      variant="default"
                                      size="sm"
                                      className="flex-1"
                                      onClick={() => {
                                        toast({
                                          title: "📄 Descargar PDF",
                                          description: `Generando PDF de ${quote.quoteNumber}`,
                                        });
                                      }}
                                    >
                                      <Upload className="w-3 h-3 mr-1" />
                                      PDF
                                    </Button>
                                  </div>
                                </div>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </>
                  );
                })()}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Trade-ins Tab */}
          <TabsContent value="trade-ins" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Solicitudes de Trade-in</CardTitle>
                <CardDescription>
                  Gestiona las solicitudes de intercambio de dispositivos de los usuarios
                </CardDescription>
              </CardHeader>
              <CardContent>
                {adminTradeInsLoading ? (
                  <div className="text-center py-8">Cargando solicitudes...</div>
                ) : adminTradeIns.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Smartphone className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>No hay solicitudes de trade-in</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>ID</TableHead>
                          <TableHead>Usuario</TableHead>
                          <TableHead>Dispositivo</TableHead>
                          <TableHead>Almacenamiento</TableHead>
                          <TableHead>Condición</TableHead>
                          <TableHead>Batería</TableHead>
                          <TableHead>Valor Estimado</TableHead>
                          <TableHead>Valor Aprobado</TableHead>
                          <TableHead>Estado</TableHead>
                          <TableHead>Fecha</TableHead>
                          <TableHead>Acciones</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {adminTradeIns.map((tradeIn) => (
                          <TableRow key={tradeIn.id} data-testid={`row-tradein-${tradeIn.id}`}>
                            <TableCell className="font-mono text-xs">
                              {tradeIn.id.slice(-8)}
                            </TableCell>
                            <TableCell className="text-sm">
                              {tradeIn.customerEmail}
                            </TableCell>
                            <TableCell className="font-medium">
                              {tradeIn.deviceModel.replace(/-/g, ' ').toUpperCase()}
                            </TableCell>
                            <TableCell>{tradeIn.deviceStorage}</TableCell>
                            <TableCell>
                              <Badge variant="outline" className="capitalize">
                                {tradeIn.deviceCondition === 'excellent' ? 'Excelente' :
                                 tradeIn.deviceCondition === 'good' ? 'Bueno' : 'Regular'}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-sm">
                              {tradeIn.batteryHealth || 'N/A'}
                            </TableCell>
                            <TableCell className="font-semibold text-secondary">
                              €{tradeIn.estimatedValue || '0.00'}
                            </TableCell>
                            <TableCell className="font-semibold text-green-600">
                              {tradeIn.approvedValue ? `€${tradeIn.approvedValue}` : '-'}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant={
                                  tradeIn.status === 'pending' ? 'secondary' :
                                  tradeIn.status === 'approved' ? 'default' :
                                  tradeIn.status === 'rejected' ? 'destructive' :
                                  tradeIn.status === 'completed' ? 'default' : 'outline'
                                }
                              >
                                {tradeIn.status === 'pending' ? 'Pendiente' :
                                 tradeIn.status === 'approved' ? 'Aprobado' :
                                 tradeIn.status === 'rejected' ? 'Rechazado' :
                                 tradeIn.status === 'shipped' ? 'Enviado' :
                                 tradeIn.status === 'received' ? 'Recibido' :
                                 tradeIn.status === 'completed' ? 'Completado' : tradeIn.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-sm">
                              {tradeIn.createdAt ? new Date(tradeIn.createdAt).toLocaleDateString('es-ES') : 'N/A'}
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-2">
                                <Dialog>
                                  <DialogTrigger asChild>
                                    <Button variant="outline" size="sm" data-testid={`btn-view-${tradeIn.id}`}>
                                      <Eye className="w-3 h-3" />
                                    </Button>
                                  </DialogTrigger>
                                  <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                                    <DialogHeader>
                                      <DialogTitle>Detalles del Trade-in</DialogTitle>
                                      <DialogDescription>
                                        Información completa del dispositivo
                                      </DialogDescription>
                                    </DialogHeader>
                                    <div className="grid grid-cols-2 gap-4 py-4">
                                      <div>
                                        <p className="text-sm text-muted-foreground">Usuario</p>
                                        <p className="font-medium">{tradeIn.customerEmail}</p>
                                      </div>
                                      <div>
                                        <p className="text-sm text-muted-foreground">ID Solicitud</p>
                                        <p className="font-mono text-sm">{tradeIn.id}</p>
                                      </div>
                                      <div>
                                        <p className="text-sm text-muted-foreground">Modelo</p>
                                        <p className="font-medium">{tradeIn.deviceModel.replace(/-/g, ' ')}</p>
                                      </div>
                                      <div>
                                        <p className="text-sm text-muted-foreground">Almacenamiento</p>
                                        <p className="font-medium">{tradeIn.deviceStorage}</p>
                                      </div>
                                      <div>
                                        <p className="text-sm text-muted-foreground">Condición General</p>
                                        <p className="font-medium capitalize">{tradeIn.deviceCondition}</p>
                                      </div>
                                      <div>
                                        <p className="text-sm text-muted-foreground">Batería</p>
                                        <p className="font-medium">{tradeIn.batteryHealth || 'No especificado'}</p>
                                      </div>
                                      <div>
                                        <p className="text-sm text-muted-foreground">Pantalla</p>
                                        <p className="font-medium capitalize">{tradeIn.screenCondition || 'No especificado'}</p>
                                      </div>
                                      <div>
                                        <p className="text-sm text-muted-foreground">IMEI</p>
                                        <p className="font-mono text-sm">{tradeIn.imei || 'No proporcionado'}</p>
                                      </div>
                                      <div className="col-span-2">
                                        <p className="text-sm text-muted-foreground mb-2">Accesorios incluidos</p>
                                        <div className="flex gap-2 flex-wrap">
                                          {tradeIn.hasOriginalBox && <Badge variant="outline">Caja original</Badge>}
                                          {tradeIn.hasCharger && <Badge variant="outline">Cargador</Badge>}
                                          {tradeIn.hasCable && <Badge variant="outline">Cable</Badge>}
                                          {tradeIn.hasEarphones && <Badge variant="outline">Auriculares</Badge>}
                                          {!tradeIn.hasOriginalBox && !tradeIn.hasCharger && !tradeIn.hasCable && !tradeIn.hasEarphones && (
                                            <span className="text-sm text-muted-foreground">Sin accesorios</span>
                                          )}
                                        </div>
                                      </div>
                                      {tradeIn.additionalNotes && (
                                        <div className="col-span-2">
                                          <p className="text-sm text-muted-foreground mb-1">Notas adicionales</p>
                                          <p className="text-sm p-3 bg-muted rounded-lg">{tradeIn.additionalNotes}</p>
                                        </div>
                                      )}
                                      <div className="col-span-2 border-t pt-4">
                                        <div className="grid grid-cols-2 gap-4">
                                          <div>
                                            <p className="text-sm text-muted-foreground">Valor estimado</p>
                                            <p className="text-2xl font-bold text-secondary">€{tradeIn.estimatedValue || '0.00'}</p>
                                          </div>
                                          {tradeIn.approvedValue && (
                                            <div>
                                              <p className="text-sm text-muted-foreground">Valor aprobado</p>
                                              <p className="text-2xl font-bold text-green-600">€{tradeIn.approvedValue}</p>
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  </DialogContent>
                                </Dialog>
                                
                                <Select
                                  defaultValue={tradeIn.status || 'pending'}
                                  onValueChange={(value) => {
                                    apiRequest('PATCH', `/api/admin/trade-ins/${tradeIn.id}`, { status: value })
                                      .then(() => {
                                        queryClient.invalidateQueries({ queryKey: ['/api/admin/trade-ins'] });
                                        toast({
                                          title: "Estado actualizado",
                                          description: "El estado del trade-in se ha actualizado correctamente",
                                        });
                                      })
                                      .catch((error) => {
                                        toast({
                                          title: "Error",
                                          description: error.message || "No se pudo actualizar el estado",
                                          variant: "destructive",
                                        });
                                      });
                                  }}
                                >
                                  <SelectTrigger className="w-32" data-testid={`select-status-${tradeIn.id}`}>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="pending">Pendiente</SelectItem>
                                    <SelectItem value="approved">Aprobado</SelectItem>
                                    <SelectItem value="rejected">Rechazado</SelectItem>
                                    <SelectItem value="shipped">Enviado</SelectItem>
                                    <SelectItem value="received">Recibido</SelectItem>
                                    <SelectItem value="completed">Completado</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Enterprise Quotes Tab */}
          <TabsContent value="quotes" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Cotizaciones Empresariales</CardTitle>
                <CardDescription>
                  Gestiona las cotizaciones generadas para solicitudes empresariales
                </CardDescription>
              </CardHeader>
              <CardContent>
                {enterpriseQuotesLoading ? (
                  <div className="text-center py-8">Cargando cotizaciones...</div>
                ) : enterpriseQuotes.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <FileText className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>No hay cotizaciones generadas</p>
                    <p className="text-sm mt-1">Las cotizaciones aparecerán aquí una vez sean creadas</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Número Cotización</TableHead>
                        <TableHead>Empresa</TableHead>
                        <TableHead>Total</TableHead>
                        <TableHead>Estado</TableHead>
                        <TableHead>Vigencia</TableHead>
                        <TableHead>Creada</TableHead>
                        <TableHead>Acciones</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {enterpriseQuotes.map((quote) => (
                        <TableRow key={quote.id} data-testid={`row-quote-${quote.id}`}>
                          <TableCell className="font-mono font-medium">{quote.quoteNumber}</TableCell>
                          <TableCell>
                            {enterpriseRequests.find(r => r.id === quote.enterpriseRequestId)?.companyName || 'N/A'}
                          </TableCell>
                          <TableCell className="font-semibold">
                            €{formatAmount(quote.total ?? 0)}
                          </TableCell>
                          <TableCell>
                            <Badge 
                              variant={
                                quote.status === 'draft' ? 'outline' :
                                quote.status === 'sent' ? 'secondary' :
                                quote.status === 'accepted' ? 'default' : 'destructive'
                              }
                            >
                              {quote.status === 'draft' && 'Borrador'}
                              {quote.status === 'sent' && 'Enviada'}
                              {quote.status === 'accepted' && 'Aceptada'}
                              {quote.status === 'rejected' && 'Rechazada'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {quote.validUntil ? new Date(quote.validUntil).toLocaleDateString('es-ES') : 'N/A'}
                          </TableCell>
                          <TableCell>
                            {quote.createdAt ? new Date(quote.createdAt).toLocaleDateString('es-ES') : 'N/A'}
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => {
                                  // TODO: Implement view/edit quote functionality
                                  toast({
                                    title: "Visualizar cotización",
                                    description: `Cotización ${quote.quoteNumber}`,
                                  });
                                }}
                                data-testid={`button-view-quote-${quote.id}`}
                              >
                                <Eye className="w-4 h-4" />
                              </Button>
                              <Select
                                defaultValue={quote.status || 'draft'}
                                onValueChange={(value) => {
                                  apiRequest('PATCH', `/api/admin/enterprise/quotes/${quote.id}`, { status: value })
                                    .then(() => {
                                      queryClient.invalidateQueries({ queryKey: ['/api/admin/enterprise/quotes'] });
                                      toast({
                                        title: "Estado actualizado",
                                        description: "El estado de la cotización se ha actualizado correctamente",
                                      });
                                    })
                                    .catch((error) => {
                                      toast({
                                        title: "Error",
                                        description: error.message || "No se pudo actualizar el estado",
                                        variant: "destructive",
                                      });
                                    });
                                }}
                              >
                                <SelectTrigger className="w-32" data-testid={`select-status-quote-${quote.id}`}>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="draft">Borrador</SelectItem>
                                  <SelectItem value="sent">Enviada</SelectItem>
                                  <SelectItem value="accepted">Aceptada</SelectItem>
                                  <SelectItem value="rejected">Rechazada</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Subscriptions Tab */}
          <TabsContent value="subscriptions" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Suscripciones Activas</CardTitle>
                <CardDescription>
                  Gestiona todas las suscripciones de renting activas
                </CardDescription>
              </CardHeader>
              <CardContent>
                {subscriptionsLoading ? (
                  <div className="text-center py-8">Cargando suscripciones...</div>
                ) : subscriptions.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <p className="mb-2">No hay suscripciones activas aún</p>
                    <p className="text-sm">Las suscripciones se mostrarán aquí cuando los usuarios comiencen a suscribirse</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>ID</TableHead>
                        <TableHead>Usuario</TableHead>
                        <TableHead>Plan</TableHead>
                        <TableHead>Estado</TableHead>
                        <TableHead>Inicio</TableHead>
                        <TableHead>Meses Activo</TableHead>
                        <TableHead>Acciones</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {subscriptions.map((subscription) => (
                        <TableRow key={subscription.id} data-testid={`row-subscription-${subscription.id}`}>
                          <TableCell className="font-mono text-xs">{subscription.id.substring(0, 8)}...</TableCell>
                          <TableCell className="font-mono text-xs">{subscription.userId.substring(0, 8)}...</TableCell>
                          <TableCell className="font-mono text-xs">{subscription.planId.substring(0, 8)}...</TableCell>
                          <TableCell>
                            <Badge 
                              variant={
                                subscription.status === 'active' ? 'default' :
                                subscription.status === 'paused' ? 'secondary' :
                                subscription.status === 'cancelled' ? 'destructive' :
                                'secondary'
                              }
                            >
                              {subscription.status === 'active' ? 'Activa' :
                               subscription.status === 'paused' ? 'Pausada' :
                               subscription.status === 'cancelled' ? 'Cancelada' :
                               subscription.status === 'expired' ? 'Expirada' : subscription.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {subscription.startDate ? new Date(subscription.startDate).toLocaleDateString('es-ES') : 'N/A'}
                          </TableCell>
                          <TableCell>
                            {subscription.monthsActive || 0} meses
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  // Ver detalles
                                  toast({
                                    title: "Detalles de suscripción",
                                    description: `ID: ${subscription.id}`,
                                  });
                                }}
                              >
                                Ver
                              </Button>
                              {subscription.status === 'active' && (
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => {
                                    if (confirm('¿Estás seguro de cancelar esta suscripción?')) {
                                      apiRequest('PATCH', `/api/subscriptions/${subscription.id}/cancel`, { cancelAtPeriodEnd: false })
                                        .then(() => {
                                          queryClient.invalidateQueries({ queryKey: ['/api/admin/subscriptions'] });
                                          toast({
                                            title: "Suscripción cancelada",
                                            description: "La suscripción ha sido cancelada correctamente",
                                          });
                                        })
                                        .catch((error) => {
                                          toast({
                                            title: "Error",
                                            description: error.message || "No se pudo cancelar la suscripción",
                                            variant: "destructive",
                                          });
                                        });
                                    }
                                  }}
                                >
                                  Cancelar
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Renting Plans Tab */}
          <TabsContent value="renting-plans" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Planes de Renting</CardTitle>
                <CardDescription>
                  Gestiona los planes de renting disponibles para los clientes
                </CardDescription>
              </CardHeader>
              <CardContent>
                {rentingPlansLoading ? (
                  <div className="text-center py-8">Cargando planes...</div>
                ) : rentingPlans.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No hay planes de renting configurados
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nombre</TableHead>
                        <TableHead>Descripción</TableHead>
                        <TableHead>Precio/Mes</TableHead>
                        <TableHead>Mínimo Meses</TableHead>
                        <TableHead>Dispositivo</TableHead>
                        <TableHead>Estado</TableHead>
                        <TableHead>Acciones</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rentingPlans.map((plan) => (
                        <TableRow key={plan.id} data-testid={`row-plan-${plan.id}`}>
                          <TableCell className="font-medium">{plan.name}</TableCell>
                          <TableCell className="max-w-xs truncate">{plan.description}</TableCell>
                          <TableCell>
                            <div>
                              <div className="font-medium">€{plan.priceMonthly}</div>
                              <div className="text-xs text-muted-foreground">{formatPrice(toNumber(plan.priceMonthly))}/mes</div>
                            </div>
                          </TableCell>
                          <TableCell>{plan.minimumMonths} meses</TableCell>
                          <TableCell>
                            <div className="text-sm">
                              <div>{plan.storage} • {plan.color}</div>
                              <Badge variant="secondary" className="mt-1">
                                Grado {plan.condition}
                              </Badge>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={plan.isActive ? 'default' : 'secondary'}>
                              {plan.isActive ? 'Activo' : 'Inactivo'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                const newStatus = !plan.isActive;
                                apiRequest('PATCH', `/api/admin/renting/plans/${plan.id}`, { isActive: newStatus })
                                  .then(() => {
                                    queryClient.invalidateQueries({ queryKey: ['/api/renting/plans'] });
                                    toast({
                                      title: "Plan actualizado",
                                      description: `El plan ha sido ${newStatus ? 'activado' : 'desactivado'} correctamente`,
                                    });
                                  })
                                  .catch((error) => {
                                    toast({
                                      title: "Error",
                                      description: error.message || "No se pudo actualizar el plan",
                                      variant: "destructive",
                                    });
                                  });
                              }}
                              data-testid={`button-toggle-plan-${plan.id}`}
                            >
                              {plan.isActive ? 'Desactivar' : 'Activar'}
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Shipping Methods Tab */}
          <TabsContent value="shipping" className="space-y-4">
            <ShippingMethodsManager />
          </TabsContent>

          {/* Payment Methods Tab */}
          <TabsContent value="payments" className="space-y-4">
            <PaymentMethodsManager />
          </TabsContent>
        </Tabs>

        {/* Order Detail Dialog */}
        <Dialog open={isOrderDetailOpen} onOpenChange={setIsOrderDetailOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Detalle de Orden #{selectedOrder?.id?.slice(-8).toUpperCase()}</DialogTitle>
              <DialogDescription>
                Gestiona el estado y tracking de esta orden
              </DialogDescription>
            </DialogHeader>
            {selectedOrder && (
              <div className="space-y-6">
                {/* Customer Information */}
                <div className="border rounded-lg p-4 space-y-2">
                  <h3 className="font-semibold text-lg mb-2">Información del Cliente</h3>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <span className="text-muted-foreground">Nombre:</span>
                      <p className="font-medium">{selectedOrder.customerName}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Email:</span>
                      <p className="font-medium">{selectedOrder.customerEmail}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Teléfono:</span>
                      <p className="font-medium">{selectedOrder.customerPhone || "No proporcionado"}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Fecha:</span>
                      <p className="font-medium">{new Date(selectedOrder.createdAt).toLocaleString()}</p>
                    </div>
                  </div>
                </div>

                {/* Shipping Address */}
                {selectedOrder.shippingAddress && (() => {
                  const shippingAddress = typeof selectedOrder.shippingAddress === 'object'
                    ? (selectedOrder.shippingAddress as Record<string, unknown>)
                    : null;
                  
                  return shippingAddress ? (
                    <div className="border rounded-lg p-4 space-y-2">
                      <h3 className="font-semibold text-lg mb-2">Dirección de Envío</h3>
                      <div className="text-sm space-y-1">
                        <div>
                          <strong>
                            {getStringField(shippingAddress['firstName'])} {getStringField(shippingAddress['lastName'])}
                          </strong>
                        </div>
                        <div>{getStringField(shippingAddress['address'])}</div>
                        <div>
                          {getStringField(shippingAddress['city'])}{getStringField(shippingAddress['city']) && getStringField(shippingAddress['postalCode']) ? ', ' : ''}{getStringField(shippingAddress['postalCode'])}
                        </div>
                        {getStringField(shippingAddress['country']) && (
                          <div>{getStringField(shippingAddress['country'])}</div>
                        )}
                        {getStringField(shippingAddress['phone']) && (
                          <div>Tel: {getStringField(shippingAddress['phone'])}</div>
                        )}
                      </div>
                    </div>
                  ) : null;
                })()}

                {/* Order Products */}
                <div className="border rounded-lg p-4">
                  <h3 className="font-semibold text-lg mb-3">Productos</h3>
                  <div className="space-y-2">
                    {selectedOrder.items?.map((item: any, idx: number) => (
                      <div key={idx} className="flex justify-between items-center p-2 bg-muted/30 rounded">
                        <div>
                          <p className="font-medium">{item.productName || `Producto ${idx + 1}`}</p>
                          <p className="text-sm text-muted-foreground">Cantidad: {item.quantity}</p>
                        </div>
                        <p className="font-semibold">€{(toNumber(item.price) * toNumber(item.quantity)).toFixed(2)}</p>
                      </div>
                    ))}
                    <div className="flex justify-between items-center pt-3 border-t font-bold text-lg">
                      <span>Total:</span>
                      <span>€{formatAmount(selectedOrder.total)}</span>
                    </div>
                  </div>
                </div>

                {/* Order Status */}
                <div className="border rounded-lg p-4 space-y-4">
                  <h3 className="font-semibold text-lg mb-2">Estado de la Orden</h3>
                  <div className="space-y-3">
                    <div>
                      <label className="text-sm font-medium mb-2 block">Estado Actual</label>
                      <Select value={orderStatus} onValueChange={setOrderStatus}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pending">Pendiente</SelectItem>
                          <SelectItem value="processing">Procesando</SelectItem>
                          <SelectItem value="shipped">Enviado</SelectItem>
                          <SelectItem value="delivered">Entregado</SelectItem>
                          <SelectItem value="cancelled">Cancelado</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label className="text-sm font-medium mb-2 block">Número de Seguimiento</label>
                      <Input
                        value={trackingNumber}
                        onChange={(e) => setTrackingNumber(e.target.value)}
                        placeholder="Ingresa el número de tracking"
                        data-testid="input-tracking-number"
                      />
                      {selectedOrder.trackingNumber && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Tracking actual: {selectedOrder.trackingNumber}
                        </p>
                      )}
                    </div>

                    <div>
                      <Badge variant={
                        selectedOrder.paymentStatus === 'paid' ? 'default' : 
                        selectedOrder.paymentStatus === 'failed' ? 'destructive' : 'secondary'
                      }>
                        Pago: {selectedOrder.paymentStatus === 'pending' && 'Pendiente'}
                        {selectedOrder.paymentStatus === 'paid' && 'Pagado'}
                        {selectedOrder.paymentStatus === 'failed' && 'Fallido'}
                        {selectedOrder.paymentStatus === 'refunded' && 'Reembolsado'}
                      </Badge>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex justify-end gap-3">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setIsOrderDetailOpen(false);
                      setSelectedOrder(null);
                    }}
                  >
                    Cancelar
                  </Button>
                  <Button
                    onClick={() => {
                      updateOrderMutation.mutate({
                        orderId: selectedOrder.id,
                        data: {
                          status: orderStatus,
                          trackingNumber: trackingNumber || undefined,
                        },
                      });
                    }}
                    disabled={updateOrderMutation.isPending}
                  >
                    {updateOrderMutation.isPending ? 'Guardando...' : 'Guardar Cambios'}
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}