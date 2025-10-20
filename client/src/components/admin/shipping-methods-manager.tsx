import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Pencil, Trash2, Plus, Truck } from "lucide-react";

interface ShippingMethod {
  id: string;
  name: string;
  carrier: string;
  region: string;
  estimatedDays: string;
  priceEur: string;
  priceMxn: string;
  isActive: boolean;
  displayOrder: number;
}

export function ShippingMethodsManager() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingMethod, setEditingMethod] = useState<ShippingMethod | null>(null);
  
  const [formData, setFormData] = useState({
    name: "",
    carrier: "",
    region: "spain",
    estimatedDays: "",
    priceEur: "0",
    priceMxn: "0",
    isActive: true,
    displayOrder: 1,
  });

  const { data: methods, isLoading } = useQuery<ShippingMethod[]>({
    queryKey: ["/api/admin/shipping-methods"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/admin/shipping-methods", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/shipping-methods"] });
      queryClient.invalidateQueries({ queryKey: ["/api/shipping-methods"] });
      toast({ title: "Método de envío creado" });
      setIsDialogOpen(false);
      resetForm();
    },
    onError: () => {
      toast({ title: "Error al crear método", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const response = await apiRequest("PUT", `/api/admin/shipping-methods/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/shipping-methods"] });
      queryClient.invalidateQueries({ queryKey: ["/api/shipping-methods"] });
      toast({ title: "Método de envío actualizado" });
      setIsDialogOpen(false);
      resetForm();
    },
    onError: () => {
      toast({ title: "Error al actualizar método", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/admin/shipping-methods/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/shipping-methods"] });
      queryClient.invalidateQueries({ queryKey: ["/api/shipping-methods"] });
      toast({ title: "Método de envío eliminado" });
    },
    onError: () => {
      toast({ title: "Error al eliminar método", variant: "destructive" });
    },
  });

  const resetForm = () => {
    setFormData({
      name: "",
      carrier: "",
      region: "spain",
      estimatedDays: "",
      priceEur: "0",
      priceMxn: "0",
      isActive: true,
      displayOrder: 1,
    });
    setEditingMethod(null);
  };

  const handleEdit = (method: ShippingMethod) => {
    setEditingMethod(method);
    setFormData({
      name: method.name,
      carrier: method.carrier,
      region: method.region,
      estimatedDays: method.estimatedDays,
      priceEur: method.priceEur,
      priceMxn: method.priceMxn,
      isActive: method.isActive,
      displayOrder: method.displayOrder,
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingMethod) {
      updateMutation.mutate({ id: editingMethod.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  if (isLoading) {
    return <div>Cargando métodos de envío...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Truck className="h-5 w-5" />
          <h3 className="text-lg font-semibold">Métodos de Envío</h3>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Nuevo Método
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {editingMethod ? "Editar Método de Envío" : "Nuevo Método de Envío"}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Nombre *</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Ej: Envío Express 24h"
                    required
                  />
                </div>
                <div>
                  <Label>Transportista *</Label>
                  <Input
                    value={formData.carrier}
                    onChange={(e) => setFormData({ ...formData, carrier: e.target.value })}
                    placeholder="Ej: SEUR, DHL, Fedex"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Región *</Label>
                  <Select value={formData.region} onValueChange={(value) => setFormData({ ...formData, region: value })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="spain">🇪🇸 España</SelectItem>
                      <SelectItem value="mexico">🇲🇽 México</SelectItem>
                      <SelectItem value="both">🌍 Ambas regiones</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Tiempo estimado *</Label>
                  <Input
                    value={formData.estimatedDays}
                    onChange={(e) => setFormData({ ...formData, estimatedDays: e.target.value })}
                    placeholder="Ej: 24-48 horas, 3-5 días"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Precio EUR *</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={formData.priceEur}
                    onChange={(e) => setFormData({ ...formData, priceEur: e.target.value })}
                    placeholder="0.00"
                    required
                  />
                </div>
                <div>
                  <Label>Precio MXN *</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={formData.priceMxn}
                    onChange={(e) => setFormData({ ...formData, priceMxn: e.target.value })}
                    placeholder="0.00"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Orden de visualización</Label>
                  <Input
                    type="number"
                    value={formData.displayOrder}
                    onChange={(e) => setFormData({ ...formData, displayOrder: parseInt(e.target.value) })}
                  />
                </div>
                <div className="flex items-center space-x-2 pt-6">
                  <Switch
                    checked={formData.isActive}
                    onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
                  />
                  <Label>Activo</Label>
                </div>
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                  {editingMethod ? "Actualizar" : "Crear"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4">
        {methods?.map((method) => (
          <Card key={method.id}>
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2">
                    <h4 className="font-semibold">{method.name}</h4>
                    <Badge variant={method.isActive ? "default" : "secondary"}>
                      {method.isActive ? "Activo" : "Inactivo"}
                    </Badge>
                    <Badge variant="outline">
                      {method.region === "spain" ? "🇪🇸 España" : method.region === "mexico" ? "🇲🇽 México" : "🌍 Ambas"}
                    </Badge>
                  </div>
                  <div className="text-sm text-muted-foreground space-y-1">
                    <p>📦 Transportista: {method.carrier}</p>
                    <p>⏱️ Tiempo: {method.estimatedDays}</p>
                    <p>
                      💰 Precio: €{parseFloat(method.priceEur).toFixed(2)} / ${parseFloat(method.priceMxn).toFixed(2)} MXN
                    </p>
                    <p>🔢 Orden: {method.displayOrder}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => handleEdit(method)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => {
                      if (confirm("¿Eliminar este método de envío?")) {
                        deleteMutation.mutate(method.id);
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
