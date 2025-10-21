import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Image as ImageIcon, Plus, Trash2, Save, Upload, Check, X } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";

// Modelos de iPhone disponibles
const IPHONE_MODELS = [
  "iPhone 15 Pro Max",
  "iPhone 15 Pro",
  "iPhone 15 Plus",
  "iPhone 15",
  "iPhone 14 Pro Max",
  "iPhone 14 Pro",
  "iPhone 14 Plus",
  "iPhone 14",
  "iPhone 13 Pro Max",
  "iPhone 13 Pro",
  "iPhone 13",
  "iPhone 13 mini",
  "iPhone 12 Pro Max",
  "iPhone 12 Pro",
  "iPhone 12",
  "iPhone 12 mini",
  "iPhone 11 Pro Max",
  "iPhone 11 Pro",
  "iPhone 11",
  "iPhone SE (2020)",
];

// Colores por modelo
const COLORS_BY_MODEL: Record<string, string[]> = {
  "iPhone 15 Pro Max": ["Titanio Natural", "Titanio Azul", "Titanio Blanco", "Titanio Negro"],
  "iPhone 15 Pro": ["Titanio Natural", "Titanio Azul", "Titanio Blanco", "Titanio Negro"],
  "iPhone 15 Plus": ["Negro", "Azul", "Verde", "Amarillo", "Rosa"],
  "iPhone 15": ["Negro", "Azul", "Verde", "Amarillo", "Rosa"],
  "iPhone 14 Pro Max": ["Morado Oscuro", "Dorado", "Plata", "Negro Espacial"],
  "iPhone 14 Pro": ["Morado Oscuro", "Dorado", "Plata", "Negro Espacial"],
  "iPhone 14 Plus": ["Morado", "Azul", "Medianoche", "Luz de Estrellas", "Rojo"],
  "iPhone 14": ["Morado", "Azul", "Medianoche", "Luz de Estrellas", "Rojo"],
  "iPhone 13 Pro Max": ["Azul Sierra", "Grafito", "Oro", "Plata"],
  "iPhone 13 Pro": ["Azul Sierra", "Grafito", "Oro", "Plata"],
  "iPhone 13": ["Rosa", "Azul", "Medianoche", "Luz de Estrellas", "Rojo"],
  "iPhone 13 mini": ["Rosa", "Azul", "Medianoche", "Luz de Estrellas", "Rojo"],
  "iPhone 12 Pro Max": ["Azul Pacífico", "Grafito", "Oro", "Plata"],
  "iPhone 12 Pro": ["Azul Pacífico", "Grafito", "Oro", "Plata"],
  "iPhone 12": ["Morado", "Azul", "Verde", "Negro", "Blanco", "Rojo"],
  "iPhone 12 mini": ["Morado", "Azul", "Verde", "Negro", "Blanco", "Rojo"],
  "iPhone 11 Pro Max": ["Verde Noche", "Gris Espacial", "Plata", "Oro"],
  "iPhone 11 Pro": ["Verde Noche", "Gris Espacial", "Plata", "Oro"],
  "iPhone 11": ["Morado", "Amarillo", "Verde", "Negro", "Blanco", "Rojo"],
  "iPhone SE (2020)": ["Negro", "Blanco", "Rojo"],
};

interface ImageMapping {
  model: string;
  color: string;
  images: string[];
  affectedProducts: number;
}

export function IPhoneImagesManager() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [selectedModel, setSelectedModel] = useState<string>("");
  const [selectedColor, setSelectedColor] = useState<string>("");
  const [imageUrls, setImageUrls] = useState<string[]>([""]);
  const [newImageUrl, setNewImageUrl] = useState("");

  // Fetch existing image mappings
  const { data: imageMappings = [], isLoading } = useQuery<ImageMapping[]>({
    queryKey: ["/api/admin/image-mappings"],
  });

  // Mutation para guardar el mapping
  const saveMappingMutation = useMutation({
    mutationFn: async (data: { model: string; color: string; images: string[] }) => {
      const response = await fetch("/api/admin/image-mappings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error("Error al guardar las imágenes");
      }

      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/image-mappings"] });
      toast({
        title: "✅ Imágenes guardadas",
        description: `Actualizado ${data.affectedProducts} producto(s) con ${selectedModel} ${selectedColor}`,
      });
      // Reset form
      setImageUrls([""]);
      setNewImageUrl("");
    },
    onError: () => {
      toast({
        title: "❌ Error",
        description: "No se pudieron guardar las imágenes",
        variant: "destructive",
      });
    },
  });

  // Mutation para eliminar mapping
  const deleteMappingMutation = useMutation({
    mutationFn: async (data: { model: string; color: string }) => {
      const response = await fetch("/api/admin/image-mappings", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error("Error al eliminar las imágenes");
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/image-mappings"] });
      toast({
        title: "✅ Eliminado",
        description: "Mapping de imágenes eliminado correctamente",
      });
    },
  });

  const handleAddImageUrl = () => {
    if (newImageUrl.trim()) {
      setImageUrls([...imageUrls, newImageUrl.trim()]);
      setNewImageUrl("");
    }
  };

  const handleRemoveImage = (index: number) => {
    setImageUrls(imageUrls.filter((_, i) => i !== index));
  };

  const handleUpdateImage = (index: number, value: string) => {
    const updated = [...imageUrls];
    updated[index] = value;
    setImageUrls(updated);
  };

  const handleSaveMapping = () => {
    if (!selectedModel || !selectedColor) {
      toast({
        title: "⚠️ Faltan datos",
        description: "Selecciona modelo y color",
        variant: "destructive",
      });
      return;
    }

    const validImages = imageUrls.filter((url) => url.trim() !== "");
    if (validImages.length === 0) {
      toast({
        title: "⚠️ Sin imágenes",
        description: "Agrega al menos una URL de imagen",
        variant: "destructive",
      });
      return;
    }

    saveMappingMutation.mutate({
      model: selectedModel,
      color: selectedColor,
      images: validImages,
    });
  };

  const handleDeleteMapping = (model: string, color: string) => {
    if (confirm(`¿Eliminar imágenes de ${model} ${color}?`)) {
      deleteMappingMutation.mutate({ model, color });
    }
  };

  // Cargar imágenes existentes cuando se selecciona modelo+color
  const handleLoadExisting = () => {
    const existing = imageMappings.find(
      (m) => m.model === selectedModel && m.color === selectedColor
    );
    if (existing) {
      setImageUrls(existing.images.length > 0 ? existing.images : [""]);
    } else {
      setImageUrls([""]);
    }
  };

  const availableColors = selectedModel ? COLORS_BY_MODEL[selectedModel] || [] : [];

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-blue-600" />
            <CardTitle>Gestión de Imágenes por Modelo y Color</CardTitle>
          </div>
          <CardDescription>
            Configura las imágenes para cada combinación de modelo y color. Se aplicará automáticamente a todos los productos que coincidan.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Selector de Modelo */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="model">Modelo de iPhone</Label>
              <Select
                value={selectedModel}
                onValueChange={(value) => {
                  setSelectedModel(value);
                  setSelectedColor("");
                  setImageUrls([""]);
                }}
              >
                <SelectTrigger id="model">
                  <SelectValue placeholder="Selecciona un modelo" />
                </SelectTrigger>
                <SelectContent>
                  {IPHONE_MODELS.map((model) => (
                    <SelectItem key={model} value={model}>
                      {model}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Selector de Color */}
            <div className="space-y-2">
              <Label htmlFor="color">Color</Label>
              <Select
                value={selectedColor}
                onValueChange={(value) => {
                  setSelectedColor(value);
                  handleLoadExisting();
                }}
                disabled={!selectedModel}
              >
                <SelectTrigger id="color">
                  <SelectValue placeholder="Selecciona un color" />
                </SelectTrigger>
                <SelectContent>
                  {availableColors.map((color) => (
                    <SelectItem key={color} value={color}>
                      {color}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {selectedModel && selectedColor && (
            <>
              <Separator />

              {/* URLs de Imágenes */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label>URLs de Imágenes</Label>
                  <Badge variant="outline">{imageUrls.filter((u) => u.trim()).length} imágenes</Badge>
                </div>

                {imageUrls.map((url, index) => (
                  <div key={index} className="flex gap-2">
                    <Input
                      value={url}
                      onChange={(e) => handleUpdateImage(index, e.target.value)}
                      placeholder={`https://ejemplo.com/imagen-${index + 1}.jpg`}
                      className="flex-1"
                    />
                    {imageUrls.length > 1 && (
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => handleRemoveImage(index)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                ))}

                {/* Agregar nueva imagen */}
                <div className="flex gap-2">
                  <Input
                    value={newImageUrl}
                    onChange={(e) => setNewImageUrl(e.target.value)}
                    placeholder="https://ejemplo.com/nueva-imagen.jpg"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddImageUrl();
                      }
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleAddImageUrl}
                    disabled={!newImageUrl.trim()}
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Agregar
                  </Button>
                </div>
              </div>

              {/* Preview de Imágenes */}
              {imageUrls.some((url) => url.trim()) && (
                <div className="space-y-2">
                  <Label>Vista previa</Label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {imageUrls
                      .filter((url) => url.trim())
                      .map((url, index) => (
                        <div key={index} className="relative group">
                          <img
                            src={url}
                            alt={`Preview ${index + 1}`}
                            className="w-full h-32 object-cover rounded-lg border"
                            onError={(e) => {
                              e.currentTarget.src = "https://via.placeholder.com/150?text=Error";
                            }}
                          />
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* Botón de Guardar */}
              <Button
                onClick={handleSaveMapping}
                disabled={saveMappingMutation.isPending}
                className="w-full"
                size="lg"
              >
                {saveMappingMutation.isPending ? (
                  <>
                    <Upload className="w-4 h-4 mr-2 animate-spin" />
                    Guardando...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Guardar y Aplicar a Todos los Productos
                  </>
                )}
              </Button>
            </>
          )}
        </CardContent>
      </Card>

      {/* Lista de Mappings Existentes */}
      <Card>
        <CardHeader>
          <CardTitle>Configuraciones Existentes</CardTitle>
          <CardDescription>
            {imageMappings.length} combinación(es) de modelo/color configuradas
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-muted-foreground text-center py-8">Cargando...</p>
          ) : imageMappings.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">
              No hay configuraciones de imágenes. Crea la primera arriba.
            </p>
          ) : (
            <div className="space-y-3">
              {imageMappings.map((mapping, index) => (
                <div
                  key={`${mapping.model}-${mapping.color}`}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-start gap-4 flex-1">
                    {/* Thumbnails */}
                    <div className="flex gap-2">
                      {mapping.images.slice(0, 3).map((url, imgIndex) => (
                        <img
                          key={imgIndex}
                          src={url}
                          alt={`${mapping.model} ${mapping.color}`}
                          className="w-16 h-16 object-cover rounded border"
                          onError={(e) => {
                            e.currentTarget.src = "https://via.placeholder.com/64?text=?";
                          }}
                        />
                      ))}
                      {mapping.images.length > 3 && (
                        <div className="w-16 h-16 flex items-center justify-center bg-muted rounded border text-sm text-muted-foreground">
                          +{mapping.images.length - 3}
                        </div>
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex-1">
                      <div className="font-semibold">
                        {mapping.model}
                        <Badge variant="secondary" className="ml-2">
                          {mapping.color}
                        </Badge>
                      </div>
                      <div className="text-sm text-muted-foreground mt-1">
                        {mapping.images.length} imagen(es) • Aplicado a{" "}
                        <span className="font-medium text-green-600">
                          {mapping.affectedProducts} producto(s)
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Acciones */}
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedModel(mapping.model);
                        setSelectedColor(mapping.color);
                        setImageUrls(mapping.images);
                      }}
                    >
                      Editar
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteMapping(mapping.model, mapping.color)}
                      disabled={deleteMappingMutation.isPending}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
