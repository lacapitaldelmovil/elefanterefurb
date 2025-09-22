import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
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
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertProductSchema } from "@shared/schema";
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
  AlertCircle
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";

const createProductFormSchema = insertProductSchema.extend({
  images: z.string(),
  specs: z.string(),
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
});

type CreateProductFormData = z.infer<typeof createProductFormSchema>;
type CreateProductData = z.infer<typeof createProductSchema>;

export default function AdminDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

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

  const { data: users = [], isLoading: usersLoading } = useQuery({
    queryKey: ['/api/admin/users'],
  });

  const { data: orders = [], isLoading: ordersLoading } = useQuery({
    queryKey: ['/api/admin/orders'],
  });

  const { data: products = [], isLoading: productsLoading } = useQuery({
    queryKey: ['/api/products'],
  });

  const { data: tradeIns = [], isLoading: tradeInsLoading } = useQuery({
    queryKey: ['/api/admin/trade-ins'],
  });

  // Product form
  const form = useForm<CreateProductFormData>({
    resolver: zodResolver(createProductFormSchema),
    defaultValues: {
      name: "",
      model: "",
      storage: "",
      color: "",
      condition: "",
      price: "",
      originalPrice: "",
      batteryHealth: 0,
      images: "",
      description: "",
      specs: "",
      category: "",
    },
  });

  // Create product mutation
  const createProductMutation = useMutation({
    mutationFn: (data: CreateProductData) => apiRequest('POST', '/api/admin/products', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/products'] });
      toast({ description: "Producto creado exitosamente" });
      setIsCreateDialogOpen(false);
      form.reset();
    },
    onError: () => {
      toast({ variant: "destructive", description: "Error al crear producto" });
    },
  });

  // Delete product mutation
  const deleteProductMutation = useMutation({
    mutationFn: (productId: string) => apiRequest('DELETE', `/api/admin/products/${productId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/products'] });
      toast({ description: "Producto eliminado exitosamente" });
    },
    onError: () => {
      toast({ variant: "destructive", description: "Error al eliminar producto" });
    },
  });

  // Update product mutation
  const updateProductMutation = useMutation({
    mutationFn: ({ productId, data }: { productId: string; data: Partial<CreateProductData> }) => 
      apiRequest('PUT', `/api/admin/products/${productId}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/products'] });
      toast({ description: "Producto actualizado exitosamente" });
      setIsEditDialogOpen(false);
      setSelectedProduct(null);
    },
    onError: () => {
      toast({ variant: "destructive", description: "Error al actualizar producto" });
    },
  });

  const onCreateProduct = (data: CreateProductFormData) => {
    // Transform form data to API format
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
    form.reset({
      name: product.name || "",
      model: product.model || "",
      storage: product.storage || "",
      color: product.color || "",
      condition: product.condition || "",
      price: product.price || "",
      originalPrice: product.originalPrice || "",
      batteryHealth: product.batteryHealth || 0,
      images: product.images?.join(', ') || "",
      description: product.description || "",
      specs: JSON.stringify(product.specs || {}),
      category: product.category || "",
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground" data-testid="text-admin-dashboard-title">
            Panel de Administración
          </h1>
          <p className="text-muted-foreground mt-2" data-testid="text-admin-welcome">
            Gestiona tu tienda ElefanteRefurb
          </p>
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
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="products" data-testid="tab-products">Productos</TabsTrigger>
            <TabsTrigger value="orders" data-testid="tab-orders">Órdenes</TabsTrigger>
            <TabsTrigger value="users" data-testid="tab-users">Usuarios</TabsTrigger>
            <TabsTrigger value="trade-ins" data-testid="tab-trade-ins">Trade-ins</TabsTrigger>
          </TabsList>

          {/* Products Tab */}
          <TabsContent value="products" className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold">Gestión de Productos</h2>
              <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
                <DialogTrigger asChild>
                  <Button data-testid="button-create-product">
                    <Plus className="w-4 h-4 mr-2" />
                    Crear Producto
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>Crear Nuevo Producto</DialogTitle>
                    <DialogDescription>
                      Agrega un nuevo iPhone reacondicionado al catálogo
                    </DialogDescription>
                  </DialogHeader>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onCreateProduct)} className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="name"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Nombre</FormLabel>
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
                              <FormLabel>Modelo</FormLabel>
                              <FormControl>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                  <SelectTrigger data-testid="select-product-model">
                                    <SelectValue placeholder="Seleccionar modelo" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="iphone-14-pro">iPhone 14 Pro</SelectItem>
                                    <SelectItem value="iphone-14">iPhone 14</SelectItem>
                                    <SelectItem value="iphone-13-pro">iPhone 13 Pro</SelectItem>
                                    <SelectItem value="iphone-13">iPhone 13</SelectItem>
                                    <SelectItem value="iphone-12-pro">iPhone 12 Pro</SelectItem>
                                    <SelectItem value="iphone-12">iPhone 12</SelectItem>
                                    <SelectItem value="iphone-se">iPhone SE</SelectItem>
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
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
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
                              <FormLabel>Color</FormLabel>
                              <FormControl>
                                <Input placeholder="Space Black" {...field} data-testid="input-product-color" />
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
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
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

                      <div className="grid grid-cols-3 gap-4">
                        <FormField
                          control={form.control}
                          name="price"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Precio (€)</FormLabel>
                              <FormControl>
                                <Input placeholder="649.00" {...field} data-testid="input-product-price" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="originalPrice"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Precio Original (€)</FormLabel>
                              <FormControl>
                                <Input placeholder="999.00" {...field} value={field.value || ""} data-testid="input-product-original-price" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="batteryHealth"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Salud Batería (%)</FormLabel>
                              <FormControl>
                                <Input type="number" placeholder="95" {...field} onChange={(e) => field.onChange(parseInt(e.target.value))} data-testid="input-product-battery" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="category"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Categoría</FormLabel>
                              <FormControl>
                                <Select onValueChange={field.onChange} defaultValue={field.value ?? undefined}>
                                  <SelectTrigger data-testid="select-product-category">
                                    <SelectValue placeholder="Seleccionar" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="budget">Budget</SelectItem>
                                    <SelectItem value="parents">Parents</SelectItem>
                                    <SelectItem value="cameras">Cameras</SelectItem>
                                    <SelectItem value="storage">Storage</SelectItem>
                                  </SelectContent>
                                </Select>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="images"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>URLs de Imágenes (separadas por comas)</FormLabel>
                              <FormControl>
                                <Input placeholder="https://example.com/image1.jpg, ..." {...field} value={field.value || ""} data-testid="input-product-images" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <FormField
                        control={form.control}
                        name="description"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Descripción</FormLabel>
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

                      <div className="flex justify-end space-x-2">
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

            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Producto</TableHead>
                      <TableHead>Modelo</TableHead>
                      <TableHead>Precio</TableHead>
                      <TableHead>Condición</TableHead>
                      <TableHead>Stock</TableHead>
                      <TableHead>Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {productsLoading ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center">Cargando productos...</TableCell>
                      </TableRow>
                    ) : (
                      (products as any[]).map((product: any) => (
                        <TableRow key={product.id} data-testid={`product-row-${product.id}`}>
                          <TableCell>
                            <div className="flex items-center space-x-3">
                              <img 
                                src={product.images[0]} 
                                alt={product.name}
                                className="w-10 h-10 rounded object-cover"
                              />
                              <div>
                                <div className="font-medium">{product.name}</div>
                                <div className="text-sm text-muted-foreground">{product.storage} • {product.color}</div>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>{product.model}</TableCell>
                          <TableCell>€{product.price}</TableCell>
                          <TableCell>
                            <Badge variant={product.condition === 'A' ? 'default' : product.condition === 'B' ? 'secondary' : 'outline'}>
                              {product.condition}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={product.inStock ? 'default' : 'destructive'}>
                              {product.inStock ? 'En Stock' : 'Agotado'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex space-x-2">
                              <Button 
                                size="sm" 
                                variant="outline"
                                onClick={() => {
                                  setSelectedProduct(product);
                                  prefillFormForEdit(product);
                                  setIsEditDialogOpen(true);
                                }}
                                data-testid={`button-edit-product-${product.id}`}
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button 
                                size="sm" 
                                variant="destructive"
                                onClick={() => onDeleteProduct(product.id)}
                                disabled={deleteProductMutation.isPending}
                                data-testid={`button-delete-product-${product.id}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Orders Tab */}
          <TabsContent value="orders" className="space-y-4">
            <h2 className="text-xl font-semibold">Gestión de Órdenes</h2>
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID Orden</TableHead>
                      <TableHead>Cliente</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead>Pago</TableHead>
                      <TableHead>Fecha</TableHead>
                      <TableHead>Acciones</TableHead>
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
                            <Button size="sm" variant="outline" data-testid={`button-view-order-${order.id}`}>
                              <Eye className="w-4 h-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Users Tab */}
          <TabsContent value="users" className="space-y-4">
            <h2 className="text-xl font-semibold">Gestión de Usuarios</h2>
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Usuario</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Teléfono</TableHead>
                      <TableHead>Admin</TableHead>
                      <TableHead>Fecha Registro</TableHead>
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
              </CardContent>
            </Card>
          </TabsContent>

          {/* Trade-ins Tab */}
          <TabsContent value="trade-ins" className="space-y-4">
            <h2 className="text-xl font-semibold">Gestión de Trade-ins</h2>
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Cliente</TableHead>
                      <TableHead>Dispositivo</TableHead>
                      <TableHead>Condición</TableHead>
                      <TableHead>Valor Estimado</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead>Fecha</TableHead>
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
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}