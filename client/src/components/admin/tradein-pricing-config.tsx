import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { usePrice } from "@/hooks/use-price";
import { Settings, Save, RefreshCw, ChevronDown, ChevronRight, DollarSign } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TradeInPricingConfig } from "@shared/schema";

export function TradeInPricingConfigManager() {
  const { toast } = useToast();
  const { format: formatPrice } = usePrice();
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [editingValues, setEditingValues] = useState<Record<string, Record<string, string>>>({});

  const { data: configs, isLoading } = useQuery<TradeInPricingConfig[]>({
    queryKey: ['/api/admin/pricing-configs'],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/admin/pricing-configs");
      return response.json();
    },
  });

  const updateConfigMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<TradeInPricingConfig> }) => {
      const response = await apiRequest("PATCH", `/api/admin/pricing-configs/${id}`, updates);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/pricing-configs'] });
      toast({
        title: "✅ Actualizado",
        description: "Configuración de precios actualizada exitosamente.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "❌ Error",
        description: error.message || "No se pudo actualizar la configuración.",
        variant: "destructive",
      });
    },
  });

  const toggleRow = (id: string) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedRows(newExpanded);
  };

  const handleFieldChange = (configId: string, field: string, value: string) => {
    setEditingValues(prev => ({
      ...prev,
      [configId]: {
        ...(prev[configId] || {}),
        [field]: value
      }
    }));
  };

  const handleSave = (config: TradeInPricingConfig) => {
    const edits = editingValues[config.id];
    if (!edits || Object.keys(edits).length === 0) {
      toast({
        title: "Sin cambios",
        description: "No hay cambios para guardar.",
      });
      return;
    }

    // Convert string values to appropriate types
    const updates: Partial<TradeInPricingConfig> = {};
    Object.entries(edits).forEach(([key, value]) => {
      (updates as any)[key] = value;
    });

    updateConfigMutation.mutate({ id: config.id, updates });
    
    // Clear editing state for this config
    setEditingValues(prev => {
      const newState = { ...prev };
      delete newState[config.id];
      return newState;
    });
  };

  const getFieldValue = (config: TradeInPricingConfig, field: keyof TradeInPricingConfig): string => {
    const editedValue = editingValues[config.id]?.[field];
    if (editedValue !== undefined) return editedValue;
    
    const originalValue = config[field];
    return originalValue?.toString() || '';
  };

  const hasChanges = (configId: string): boolean => {
    return editingValues[configId] && Object.keys(editingValues[configId]).length > 0;
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-8">
          <div className="flex items-center justify-center">
            <RefreshCw className="w-6 h-6 animate-spin text-primary" />
            <span className="ml-2 text-muted-foreground">Cargando configuraciones...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-background">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center">
              <Settings className="w-6 h-6 text-primary" />
            </div>
            <div>
              <CardTitle className="text-2xl">Configuración de Precios Trade-In</CardTitle>
              <CardDescription className="text-base mt-1">
                Gestiona los precios base, multiplicadores y penalizaciones para cada modelo de iPhone
              </CardDescription>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Instructions */}
      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="p-4">
          <div className="flex items-start gap-2">
            <DollarSign className="w-5 h-5 text-blue-600 mt-0.5" />
            <div className="text-sm text-blue-800">
              <p className="font-semibold mb-1">Instrucciones:</p>
              <ul className="list-disc list-inside space-y-1">
                <li>Haz clic en una fila para expandir y ver todos los campos configurables</li>
                <li>Edita los valores directamente en los campos de texto</li>
                <li>Haz clic en "Guardar Cambios" para aplicar las modificaciones</li>
                <li>Los multiplicadores deben ser decimales (ej: 1.00, 0.80)</li>
                <li>Las penalizaciones y bonificaciones son montos en euros (ej: 50.00)</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Pricing Config Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="w-12"></TableHead>
                  <TableHead className="font-bold">Modelo</TableHead>
                  <TableHead className="font-bold text-right">Precio Base EUR</TableHead>
                  <TableHead className="font-bold text-right">Precio Base MXN</TableHead>
                  <TableHead className="font-bold text-center">Estado</TableHead>
                  <TableHead className="font-bold text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {configs?.map((config) => (
                  <>
                    {/* Main Row */}
                    <TableRow 
                      key={config.id}
                      className={cn(
                        "cursor-pointer hover:bg-muted/50 transition-colors",
                        expandedRows.has(config.id) && "bg-muted/30"
                      )}
                      onClick={() => toggleRow(config.id)}
                    >
                      <TableCell>
                        {expandedRows.has(config.id) ? (
                          <ChevronDown className="w-4 h-4" />
                        ) : (
                          <ChevronRight className="w-4 h-4" />
                        )}
                      </TableCell>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <span className="text-2xl">📱</span>
                          <span>{config.displayName || config.deviceModel}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        €{parseFloat(config.basePriceEur || '0').toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        ${parseFloat(config.basePriceMxn || '0').toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell className="text-center">
                        {config.isActive ? (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            Activo
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                            Inactivo
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                        <Button
                          size="sm"
                          onClick={() => handleSave(config)}
                          disabled={!hasChanges(config.id) || updateConfigMutation.isPending}
                          className="gap-2"
                        >
                          {updateConfigMutation.isPending ? (
                            <>
                              <RefreshCw className="w-4 h-4 animate-spin" />
                              Guardando...
                            </>
                          ) : (
                            <>
                              <Save className="w-4 h-4" />
                              Guardar
                            </>
                          )}
                        </Button>
                      </TableCell>
                    </TableRow>

                    {/* Expanded Details Row */}
                    {expandedRows.has(config.id) && (
                      <TableRow key={`${config.id}-details`} className="bg-muted/20">
                        <TableCell colSpan={6} className="p-6">
                          <div className="space-y-6">
                            {/* Precios Base */}
                            <div>
                              <h4 className="font-semibold text-lg mb-3 flex items-center gap-2">
                                <DollarSign className="w-5 h-5 text-primary" />
                                Precios Base
                              </h4>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                  <label className="text-sm font-medium text-muted-foreground">Precio Base EUR</label>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    value={getFieldValue(config, 'basePriceEur')}
                                    onChange={(e) => handleFieldChange(config.id, 'basePriceEur', e.target.value)}
                                    className="mt-1"
                                  />
                                </div>
                                <div>
                                  <label className="text-sm font-medium text-muted-foreground">Precio Base MXN</label>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    value={getFieldValue(config, 'basePriceMxn')}
                                    onChange={(e) => handleFieldChange(config.id, 'basePriceMxn', e.target.value)}
                                    className="mt-1"
                                  />
                                </div>
                              </div>
                            </div>

                            {/* Multiplicadores de Condición */}
                            <div>
                              <h4 className="font-semibold text-lg mb-3">Multiplicadores de Condición</h4>
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                  <label className="text-sm font-medium text-muted-foreground">Excelente</label>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    value={getFieldValue(config, 'conditionExcellentMultiplier')}
                                    onChange={(e) => handleFieldChange(config.id, 'conditionExcellentMultiplier', e.target.value)}
                                    className="mt-1"
                                  />
                                </div>
                                <div>
                                  <label className="text-sm font-medium text-muted-foreground">Bueno</label>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    value={getFieldValue(config, 'conditionGoodMultiplier')}
                                    onChange={(e) => handleFieldChange(config.id, 'conditionGoodMultiplier', e.target.value)}
                                    className="mt-1"
                                  />
                                </div>
                                <div>
                                  <label className="text-sm font-medium text-muted-foreground">Aceptable</label>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    value={getFieldValue(config, 'conditionAcceptableMultiplier')}
                                    onChange={(e) => handleFieldChange(config.id, 'conditionAcceptableMultiplier', e.target.value)}
                                    className="mt-1"
                                  />
                                </div>
                              </div>
                            </div>

                            {/* Multiplicadores de Almacenamiento */}
                            <div>
                              <h4 className="font-semibold text-lg mb-3">Multiplicadores de Almacenamiento</h4>
                              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                                <div>
                                  <label className="text-sm font-medium text-muted-foreground">64GB</label>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    value={getFieldValue(config, 'storage64gbMultiplier')}
                                    onChange={(e) => handleFieldChange(config.id, 'storage64gbMultiplier', e.target.value)}
                                    className="mt-1"
                                  />
                                </div>
                                <div>
                                  <label className="text-sm font-medium text-muted-foreground">128GB</label>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    value={getFieldValue(config, 'storage128gbMultiplier')}
                                    onChange={(e) => handleFieldChange(config.id, 'storage128gbMultiplier', e.target.value)}
                                    className="mt-1"
                                  />
                                </div>
                                <div>
                                  <label className="text-sm font-medium text-muted-foreground">256GB</label>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    value={getFieldValue(config, 'storage256gbMultiplier')}
                                    onChange={(e) => handleFieldChange(config.id, 'storage256gbMultiplier', e.target.value)}
                                    className="mt-1"
                                  />
                                </div>
                                <div>
                                  <label className="text-sm font-medium text-muted-foreground">512GB</label>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    value={getFieldValue(config, 'storage512gbMultiplier')}
                                    onChange={(e) => handleFieldChange(config.id, 'storage512gbMultiplier', e.target.value)}
                                    className="mt-1"
                                  />
                                </div>
                                <div>
                                  <label className="text-sm font-medium text-muted-foreground">1TB</label>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    value={getFieldValue(config, 'storage1tbMultiplier')}
                                    onChange={(e) => handleFieldChange(config.id, 'storage1tbMultiplier', e.target.value)}
                                    className="mt-1"
                                  />
                                </div>
                              </div>
                            </div>

                            {/* Bonificaciones */}
                            <div>
                              <h4 className="font-semibold text-lg mb-3 text-green-600">Bonificaciones (€)</h4>
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <div>
                                  <label className="text-sm font-medium text-muted-foreground">Caja Original</label>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    value={getFieldValue(config, 'hasBoxBonus')}
                                    onChange={(e) => handleFieldChange(config.id, 'hasBoxBonus', e.target.value)}
                                    className="mt-1"
                                  />
                                </div>
                                <div>
                                  <label className="text-sm font-medium text-muted-foreground">Cargador</label>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    value={getFieldValue(config, 'hasChargerBonus')}
                                    onChange={(e) => handleFieldChange(config.id, 'hasChargerBonus', e.target.value)}
                                    className="mt-1"
                                  />
                                </div>
                                <div>
                                  <label className="text-sm font-medium text-muted-foreground">Cable</label>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    value={getFieldValue(config, 'hasCableBonus')}
                                    onChange={(e) => handleFieldChange(config.id, 'hasCableBonus', e.target.value)}
                                    className="mt-1"
                                  />
                                </div>
                                <div>
                                  <label className="text-sm font-medium text-muted-foreground">Auriculares</label>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    value={getFieldValue(config, 'hasEarphonesBonus')}
                                    onChange={(e) => handleFieldChange(config.id, 'hasEarphonesBonus', e.target.value)}
                                    className="mt-1"
                                  />
                                </div>
                              </div>
                            </div>

                            {/* Penalizaciones */}
                            <div>
                              <h4 className="font-semibold text-lg mb-3 text-red-600">Penalizaciones (€)</h4>
                              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                <div>
                                  <label className="text-sm font-medium text-muted-foreground">Batería Pobre</label>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    value={getFieldValue(config, 'batteryPoorPenalty')}
                                    onChange={(e) => handleFieldChange(config.id, 'batteryPoorPenalty', e.target.value)}
                                    className="mt-1"
                                  />
                                </div>
                                <div>
                                  <label className="text-sm font-medium text-muted-foreground">Batería Regular</label>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    value={getFieldValue(config, 'batteryFairPenalty')}
                                    onChange={(e) => handleFieldChange(config.id, 'batteryFairPenalty', e.target.value)}
                                    className="mt-1"
                                  />
                                </div>
                                <div>
                                  <label className="text-sm font-medium text-muted-foreground">Batería Buena</label>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    value={getFieldValue(config, 'batteryGoodPenalty')}
                                    onChange={(e) => handleFieldChange(config.id, 'batteryGoodPenalty', e.target.value)}
                                    className="mt-1"
                                  />
                                </div>
                                <div>
                                  <label className="text-sm font-medium text-muted-foreground">Pantalla Rayada</label>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    value={getFieldValue(config, 'screenScratchedPenalty')}
                                    onChange={(e) => handleFieldChange(config.id, 'screenScratchedPenalty', e.target.value)}
                                    className="mt-1"
                                  />
                                </div>
                                <div>
                                  <label className="text-sm font-medium text-muted-foreground">Pantalla Agrietada</label>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    value={getFieldValue(config, 'screenCrackedPenalty')}
                                    onChange={(e) => handleFieldChange(config.id, 'screenCrackedPenalty', e.target.value)}
                                    className="mt-1"
                                  />
                                </div>
                                <div>
                                  <label className="text-sm font-medium text-muted-foreground">Cuerpo Rayado</label>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    value={getFieldValue(config, 'bodyScratchedPenalty')}
                                    onChange={(e) => handleFieldChange(config.id, 'bodyScratchedPenalty', e.target.value)}
                                    className="mt-1"
                                  />
                                </div>
                                <div>
                                  <label className="text-sm font-medium text-muted-foreground">Cuerpo Abollado</label>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    value={getFieldValue(config, 'bodyDentedPenalty')}
                                    onChange={(e) => handleFieldChange(config.id, 'bodyDentedPenalty', e.target.value)}
                                    className="mt-1"
                                  />
                                </div>
                                <div>
                                  <label className="text-sm font-medium text-muted-foreground">Cámara Defectuosa</label>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    value={getFieldValue(config, 'cameraDefectPenalty')}
                                    onChange={(e) => handleFieldChange(config.id, 'cameraDefectPenalty', e.target.value)}
                                    className="mt-1"
                                  />
                                </div>
                                <div>
                                  <label className="text-sm font-medium text-muted-foreground">Botones Defectuosos</label>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    value={getFieldValue(config, 'buttonDefectPenalty')}
                                    onChange={(e) => handleFieldChange(config.id, 'buttonDefectPenalty', e.target.value)}
                                    className="mt-1"
                                  />
                                </div>
                              </div>
                            </div>

                            {hasChanges(config.id) && (
                              <div className="pt-4 border-t flex justify-end">
                                <Button
                                  onClick={() => handleSave(config)}
                                  disabled={updateConfigMutation.isPending}
                                  className="gap-2"
                                  size="lg"
                                >
                                  {updateConfigMutation.isPending ? (
                                    <>
                                      <RefreshCw className="w-4 h-4 animate-spin" />
                                      Guardando cambios...
                                    </>
                                  ) : (
                                    <>
                                      <Save className="w-4 h-4" />
                                      Guardar Todos los Cambios
                                    </>
                                  )}
                                </Button>
                              </div>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
