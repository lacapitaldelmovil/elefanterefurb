import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Package, Smartphone, ShoppingCart, Trash2, CreditCard, DollarSign, History, AlertCircle, Check, Search, Barcode, Eye, Mail, MessageCircle, RotateCcw, FileText } from "lucide-react";
import { apiRequest } from "@/lib/api";

interface InventoryUnit {
  id: string;
  productId: string;
  sku: string;
  imei?: string;
  serialNumber?: string;
  sellingPriceWithoutTax: string;
  taxRate: string;
  sellingPriceWithTax: string;
  condition: string;
  batteryHealth?: number;
  status: string;
  location?: string;
  hasOriginalBox: boolean;
  hasCharger: boolean;
  hasCable: boolean;
  hasEarphones: boolean;
  productName: string;
  productModel: string;
  productStorage: string;
  productColor: string;
  productImages: string[];
}

interface CartItem extends InventoryUnit {
  quantity: number;
}

export default function UnifiedPosModuleSimple() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  
  // Estados
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<string | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [showCheckout, setShowCheckout] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [selectedUnitHistory, setSelectedUnitHistory] = useState<string | null>(null);
  const [showTicketInfo, setShowTicketInfo] = useState(false);
  const [completedSale, setCompletedSale] = useState<any>(null);

  // Consultas
  const { data: inventoryUnits = [], isLoading: loadingUnits } = useQuery<InventoryUnit[]>({
    queryKey: ['/api/pos/inventory-units', { status: 'available' }],
    queryFn: () => apiRequest('/api/pos/inventory-units?status=available'),
  });

  const { data: historyData = [] } = useQuery({
    queryKey: ['/api/pos/inventory-units', selectedUnitHistory, 'history'],
    queryFn: () => apiRequest(`/api/pos/inventory-units/${selectedUnitHistory}/history`),
    enabled: !!selectedUnitHistory,
  });

  // Mutación para crear venta
  const createSaleMutation = useMutation({
    mutationFn: (saleData: any) => apiRequest('/api/pos/sales', { method: 'POST', body: saleData }),
    onSuccess: (data: any) => {
      toast({
        title: "✅ Venta completada",
        description: "La venta se ha registrado correctamente en el sistema",
      });
      
      // Guardar datos de la venta completada CON los items del carrito
      setCompletedSale({
        ...data,
        customerName: customerName || "Cliente",
        customerEmail: customerEmail || "pos@refurbswap.com",
        customerPhone: customerPhone || "",
        paymentMethodName: getPaymentMethodName(paymentMethod),
        cartItems: [...cart], // ⭐ Guardar items antes de limpiar
      });
      
      // Mostrar diálogo de información del ticket
      setShowCheckout(false);
      setShowTicketInfo(true);
      
      // Limpiar carrito y formulario DESPUÉS de guardar
      setCart([]);
      setCustomerName("");
      setCustomerEmail("");
      setCustomerPhone("");
      setPaymentMethod("cash");
      
      // Refrescar inventario
      queryClient.invalidateQueries({ queryKey: ['/api/pos/inventory-units'] });
    },
    onError: (error: any) => {
      toast({
        title: "❌ Error en la venta",
        description: error.message || "No se pudo completar la venta",
        variant: "destructive",
      });
    },
  });

  // Obtener nombre del método de pago
  const getPaymentMethodName = (method: string): string => {
    const methods: Record<string, string> = {
      cash: "Efectivo",
      card: "Tarjeta",
      transfer: "Transferencia",
      bizum: "Bizum",
    };
    return methods[method] || method;
  };

  // Filtrar unidades por búsqueda
  const filteredUnits = inventoryUnits.filter(unit => {
    const search = searchTerm.toLowerCase();
    return (
      unit.productName.toLowerCase().includes(search) ||
      unit.sku.toLowerCase().includes(search) ||
      unit.productModel.toLowerCase().includes(search) ||
      unit.imei?.toLowerCase().includes(search) ||
      unit.serialNumber?.toLowerCase().includes(search)
    );
  });

  // Añadir al carrito
  const addToCart = (unit: InventoryUnit) => {
    // Verificar si ya está en el carrito
    if (cart.find(item => item.id === unit.id)) {
      toast({
        title: "⚠️ Ya en el carrito",
        description: "Esta unidad ya está añadida al carrito",
        variant: "destructive",
      });
      return;
    }

    setCart([...cart, { ...unit, quantity: 1 }]);
    toast({
      title: "✅ Añadido al carrito",
      description: `${unit.productName} - ${unit.sku}`,
    });
  };

  // Eliminar del carrito
  const removeFromCart = (unitId: string) => {
    setCart(cart.filter(item => item.id !== unitId));
  };

  // Calcular totales
  const subtotal = cart.reduce((sum, item) => sum + parseFloat(item.sellingPriceWithoutTax), 0);
  const tax = cart.reduce((sum, item) => {
    const priceWithoutTax = parseFloat(item.sellingPriceWithoutTax);
    const priceWithTax = parseFloat(item.sellingPriceWithTax);
    return sum + (priceWithTax - priceWithoutTax);
  }, 0);
  const total = cart.reduce((sum, item) => sum + parseFloat(item.sellingPriceWithTax), 0);

  // Procesar venta
  const handleCheckout = async () => {
    if (cart.length === 0) {
      toast({
        title: "⚠️ Carrito vacío",
        description: "Añade productos antes de proceder",
        variant: "destructive",
      });
      return;
    }

    // Procesar cada unidad en el carrito
    for (const item of cart) {
      await createSaleMutation.mutateAsync({
        unitId: item.id,
        customerName: customerName || "Cliente POS",
        customerEmail: customerEmail || "pos@refurbswap.com",
        customerPhone: customerPhone || "",
        paymentMethod,
        notes: `Venta POS - ${paymentMethod}`,
      });
    }
  };

  // Ver historial de unidad
  const viewUnitHistory = (unitId: string) => {
    setSelectedUnitHistory(unitId);
    setShowHistory(true);
  };

  return (
    <div className="container mx-auto p-4 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Sistema POS</h1>
          <p className="text-muted-foreground">Gestión de ventas e inventario</p>
        </div>
        <div className="flex gap-2">
          <Badge variant="outline" className="text-lg px-4 py-2">
            <Package className="w-4 h-4 mr-2" />
            {inventoryUnits.length} unidades disponibles
          </Badge>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Columna izquierda - Productos */}
        <div className="lg:col-span-2 space-y-4">
          {/* Búsqueda */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Search className="w-5 h-5" />
                Buscar Productos
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar por nombre, SKU, IMEI o serial..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Button variant="outline" size="icon">
                  <Barcode className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Lista de productos */}
          <Card>
            <CardHeader>
              <CardTitle>Inventario Disponible</CardTitle>
              <CardDescription>
                {filteredUnits.length} unidades {searchTerm && "encontradas"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[600px] pr-4">
                {loadingUnits ? (
                  <div className="text-center py-8 text-muted-foreground">
                    Cargando inventario...
                  </div>
                ) : filteredUnits.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <AlertCircle className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>No hay unidades disponibles</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredUnits.map((unit) => (
                      <Card key={unit.id} className="overflow-hidden">
                        <div className="flex gap-4 p-4">
                          {/* Imagen */}
                          <div className="flex-shrink-0">
                            <div className="w-20 h-20 bg-muted rounded-lg overflow-hidden">
                              {unit.productImages[0] ? (
                                <img 
                                  src={unit.productImages[0]} 
                                  alt={unit.productName}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center">
                                  <Smartphone className="w-8 h-8 text-muted-foreground" />
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Info */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h3 className="font-semibold truncate">{unit.productName}</h3>
                                <p className="text-sm text-muted-foreground">
                                  {unit.productStorage} • {unit.productColor}
                                </p>
                                <div className="flex gap-2 mt-1">
                                  <Badge variant="outline" className="text-xs">
                                    {unit.sku}
                                  </Badge>
                                  <Badge variant="secondary" className="text-xs">
                                    Estado {unit.condition}
                                  </Badge>
                                  {unit.batteryHealth && (
                                    <Badge variant="outline" className="text-xs">
                                      🔋 {unit.batteryHealth}%
                                    </Badge>
                                  )}
                                </div>
                                {unit.imei && (
                                  <p className="text-xs text-muted-foreground mt-1">
                                    IMEI: {unit.imei}
                                  </p>
                                )}
                                
                                {/* Accesorios */}
                                <div className="flex gap-2 mt-2">
                                  {unit.hasOriginalBox && (
                                    <Badge variant="outline" className="text-xs">📦 Caja</Badge>
                                  )}
                                  {unit.hasCharger && (
                                    <Badge variant="outline" className="text-xs">🔌 Cargador</Badge>
                                  )}
                                  {unit.hasCable && (
                                    <Badge variant="outline" className="text-xs">🔗 Cable</Badge>
                                  )}
                                  {unit.hasEarphones && (
                                    <Badge variant="outline" className="text-xs">🎧 Auriculares</Badge>
                                  )}
                                </div>
                              </div>

                              {/* Precio y acciones */}
                              <div className="text-right space-y-2">
                                <div>
                                  <p className="text-2xl font-bold text-primary">
                                    €{parseFloat(unit.sellingPriceWithTax).toFixed(2)}
                                  </p>
                                  <p className="text-xs text-muted-foreground">
                                    (IVA {unit.taxRate}% incl.)
                                  </p>
                                  <p className="text-xs text-muted-foreground">
                                    Base: €{parseFloat(unit.sellingPriceWithoutTax).toFixed(2)}
                                  </p>
                                </div>
                                <div className="flex gap-1">
                                  <Button
                                    size="sm"
                                    onClick={() => addToCart(unit)}
                                    disabled={cart.some(item => item.id === unit.id)}
                                  >
                                    {cart.some(item => item.id === unit.id) ? (
                                      <>
                                        <Check className="w-4 h-4 mr-1" />
                                        En carrito
                                      </>
                                    ) : (
                                      <>
                                        <ShoppingCart className="w-4 h-4 mr-1" />
                                        Añadir
                                      </>
                                    )}
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => viewUnitHistory(unit.id)}
                                  >
                                    <History className="w-4 h-4" />
                                  </Button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        {/* Columna derecha - Carrito y Checkout */}
        <div className="space-y-4">
          {/* Carrito */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5" />
                Carrito ({cart.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[300px]">
                {cart.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <ShoppingCart className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>Carrito vacío</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {cart.map((item) => (
                      <Card key={item.id} className="p-3">
                        <div className="flex justify-between items-start gap-2">
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-sm truncate">{item.productName}</p>
                            <p className="text-xs text-muted-foreground">{item.sku}</p>
                            <p className="text-lg font-bold text-primary mt-1">
                              €{parseFloat(item.sellingPriceWithTax).toFixed(2)}
                            </p>
                          </div>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => removeFromCart(item.id)}
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </ScrollArea>

              {cart.length > 0 && (
                <>
                  <Separator className="my-4" />
                  
                  {/* Totales */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Subtotal:</span>
                      <span className="font-medium">€{subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">IVA:</span>
                      <span className="font-medium">€{tax.toFixed(2)}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between text-lg font-bold">
                      <span>Total:</span>
                      <span className="text-primary">€{total.toFixed(2)}</span>
                    </div>
                  </div>

                  <Button 
                    className="w-full mt-4" 
                    size="lg"
                    onClick={() => setShowCheckout(true)}
                  >
                    <CreditCard className="w-5 h-5 mr-2" />
                    Procesar Venta
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Dialog de Checkout */}
      <Dialog open={showCheckout} onOpenChange={setShowCheckout}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Completar Venta</DialogTitle>
            <DialogDescription>
              Ingresa los datos del cliente y método de pago
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="customerName">Nombre del Cliente</Label>
                <Input
                  id="customerName"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Juan Pérez"
                />
              </div>
              <div>
                <Label htmlFor="customerEmail">Email (opcional)</Label>
                <Input
                  id="customerEmail"
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="cliente@email.com"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="customerPhone">Teléfono (opcional)</Label>
              <Input
                id="customerPhone"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+34 600 000 000"
              />
            </div>

            <div>
              <Label htmlFor="paymentMethod">Método de Pago</Label>
              <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                <SelectTrigger id="paymentMethod">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">💵 Efectivo</SelectItem>
                  <SelectItem value="card">💳 Tarjeta</SelectItem>
                  <SelectItem value="transfer">🏦 Transferencia</SelectItem>
                  <SelectItem value="bizum">📱 Bizum</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Separator />

            {/* Resumen */}
            <div className="bg-muted p-4 rounded-lg space-y-2">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span className="font-medium">€{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>IVA:</span>
                <span className="font-medium">€{tax.toFixed(2)}</span>
              </div>
              <Separator />
              <div className="flex justify-between text-xl font-bold">
                <span>Total a cobrar:</span>
                <span className="text-primary">€{total.toFixed(2)}</span>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCheckout(false)}>
              Cancelar
            </Button>
            <Button 
              onClick={handleCheckout}
              disabled={createSaleMutation.isPending}
            >
              {createSaleMutation.isPending ? (
                "Procesando..."
              ) : (
                <>
                  <DollarSign className="w-4 h-4 mr-2" />
                  Confirmar Venta
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog de Historial */}
      <Dialog open={showHistory} onOpenChange={setShowHistory}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Historial de Unidad</DialogTitle>
            <DialogDescription>
              Historial completo de movimientos y cambios
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="h-[400px]">
            {historyData.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <History className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>Sin historial</p>
              </div>
            ) : (
              <div className="space-y-3">
                {historyData.map((entry: any) => (
                  <Card key={entry.id} className="p-3">
                    <div className="flex gap-3">
                      <div className="flex-1">
                        <p className="font-semibold text-sm">{entry.action}</p>
                        {entry.notes && (
                          <p className="text-xs text-muted-foreground">{entry.notes}</p>
                        )}
                        {entry.previousStatus && entry.newStatus && (
                          <p className="text-xs text-muted-foreground">
                            {entry.previousStatus} → {entry.newStatus}
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground mt-1">
                          {new Date(entry.createdAt).toLocaleString('es-ES')}
                        </p>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </ScrollArea>

          <DialogFooter>
            <Button onClick={() => setShowHistory(false)}>Cerrar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog de Información del Ticket */}
      <Dialog open={showTicketInfo} onOpenChange={setShowTicketInfo}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">Información del Ticket</DialogTitle>
            <DialogDescription>
              Detalles completos de la venta realizada
            </DialogDescription>
          </DialogHeader>

          {completedSale && (
            <div className="space-y-6">
              {/* Información del Ticket */}
              <div className="grid grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
                <div>
                  <p className="text-sm text-muted-foreground">Número de Ticket</p>
                  <p className="font-bold text-lg">{completedSale.ticketNumber || completedSale.id}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Cliente</p>
                  <p className="font-bold text-lg">{completedSale.customerName}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Fecha y Hora</p>
                  <p className="font-medium">
                    {new Date(completedSale.createdAt || Date.now()).toLocaleString('es-ES')}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total</p>
                  <p className="font-bold text-2xl text-primary">
                    €{parseFloat(completedSale.totalPrice || completedSale.sellingPriceWithTax || '0').toFixed(2)}
                  </p>
                </div>
              </div>

              {/* Método de Pago */}
              <div className="p-4 bg-muted rounded-lg">
                <p className="text-sm text-muted-foreground mb-1">Método de Pago</p>
                <p className="font-bold text-lg">{completedSale.paymentMethodName}</p>
              </div>

              {/* Productos/Servicios */}
              <div>
                <h3 className="font-semibold mb-3">Productos/Servicios</h3>
                <div className="space-y-2">
                  {(completedSale.cartItems || []).map((item: CartItem) => (
                    <div key={item.id} className="p-3 bg-muted rounded-lg">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <p className="font-semibold">{item.productName}</p>
                          <p className="text-sm text-muted-foreground">
                            {item.productModel} • {item.productStorage} • {item.productColor}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">SKU: {item.sku}</p>
                          {item.imei && (
                            <p className="text-xs text-muted-foreground">IMEI: {item.imei}</p>
                          )}
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-muted-foreground">Cantidad: 1</p>
                          <p className="text-sm text-muted-foreground">IVA {item.taxRate}%</p>
                          <p className="font-bold text-lg text-primary">
                            €{parseFloat(item.sellingPriceWithTax).toFixed(2)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            €{parseFloat(item.sellingPriceWithTax).toFixed(2)} c/u
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <Separator />

              {/* Botones de Acción */}
              <div className="grid grid-cols-2 gap-3">
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    toast({
                      title: "🎫 Ver Ticket",
                      description: "Navegando al ticket...",
                    });
                    // Cerrar el diálogo primero
                    setShowTicketInfo(false);
                    // Navegar internamente después de un pequeño delay
                    setTimeout(() => {
                      setLocation(`/pos/ticket/${completedSale.ticketNumber || completedSale.id}`);
                      setCompletedSale(null);
                    }, 100);
                  }}
                >
                  <FileText className="w-4 h-4 mr-2" />
                  Ver Ticket
                </Button>

                <Button
                  variant="outline"
                  className="w-full"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    // Si el ticket tiene un ID de reparación asociado
                    if (completedSale.repairId) {
                      toast({
                        title: "🔧 Ver Reparación",
                        description: `Navegando a reparación #REP-${completedSale.repairId}...`,
                      });
                      // Cerrar el diálogo primero
                      setShowTicketInfo(false);
                      // Navegar internamente después de un pequeño delay
                      setTimeout(() => {
                        setLocation(`/repairs/${completedSale.repairId}`);
                        setCompletedSale(null);
                      }, 100);
                    } else {
                      toast({
                        title: "ℹ️ Sin reparación asociada",
                        description: "Este ticket no tiene una reparación vinculada",
                        variant: "destructive",
                      });
                    }
                  }}
                >
                  <Eye className="w-4 h-4 mr-2" />
                  Ver Reparación
                  {completedSale.repairId && (
                    <span className="ml-1 text-xs">#{`REP-${completedSale.repairId}`}</span>
                  )}
                </Button>

                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    toast({
                      title: "💳 Cambiar Método Pago",
                      description: "Función en desarrollo",
                    });
                  }}
                >
                  <CreditCard className="w-4 h-4 mr-2" />
                  Cambiar Método Pago
                </Button>

                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    toast({
                      title: "↩️ Devolución",
                      description: "Procesando devolución...",
                    });
                  }}
                >
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Devolución
                </Button>

                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    const email = completedSale.customerEmail || customerEmail;
                    if (email) {
                      toast({
                        title: "📧 Enviar Correo",
                        description: `Abriendo cliente de email para ${email}`,
                      });
                      window.location.href = `mailto:${email}?subject=Ticket ${completedSale.ticketNumber || completedSale.id}`;
                    } else {
                      toast({
                        title: "⚠️ Sin email",
                        description: "No hay email registrado para este cliente",
                        variant: "destructive",
                      });
                    }
                  }}
                >
                  <Mail className="w-4 h-4 mr-2" />
                  Correo
                </Button>

                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    const phone = completedSale.customerPhone || customerPhone;
                    if (phone) {
                      toast({
                        title: "💬 WhatsApp",
                        description: `Abriendo WhatsApp para ${phone}`,
                      });
                      window.open(`https://wa.me/${phone.replace(/\D/g, '')}?text=Hola, referente al ticket ${completedSale.ticketNumber || completedSale.id}`, '_blank');
                    } else {
                      toast({
                        title: "⚠️ Sin teléfono",
                        description: "No hay teléfono registrado para este cliente",
                        variant: "destructive",
                      });
                    }
                  }}
                >
                  <MessageCircle className="w-4 h-4 mr-2" />
                  WhatsApp
                </Button>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button 
              onClick={() => {
                setShowTicketInfo(false);
                setCompletedSale(null);
              }}
              className="w-full"
            >
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
