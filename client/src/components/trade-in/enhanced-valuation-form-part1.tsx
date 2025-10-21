import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { 
  Smartphone, Battery, Package, Info, CheckCircle2, AlertCircle,
  Camera, Volume2, Mic, Bluetooth, Wifi, Zap, Check, X, ChevronRight, ChevronLeft
} from "lucide-react";
import { cn } from "@/lib/utils";

const enhancedValuationSchema = z.object({
  // Paso 1: Información básica
  deviceModel: z.string().min(1, "Selecciona un modelo"),
  deviceStorage: z.string().min(1, "Selecciona la capacidad"),
  deviceColor: z.string().min(1, "Selecciona el color"),
  purchaseYear: z.string().optional(),
  
  // Paso 2: Condición física
  deviceCondition: z.string().min(1, "Selecciona la condición"),
  screenCondition: z.string().min(1, "Selecciona el estado de la pantalla"),
  bodyCondition: z.string().min(1, "Selecciona el estado del cuerpo"),
  hasScreenProtector: z.boolean().default(false),
  hasCase: z.boolean().default(false),
  
  // Paso 3: Funcionalidad técnica
  batteryHealth: z.string().min(1, "Indica el estado de la batería"),
  camerasWorking: z.string().min(1, "¿Las cámaras funcionan?"),
  buttonsWorking: z.string().min(1, "¿Los botones funcionan?"),
  speakersWorking: z.string().min(1, "¿Los altavoces funcionan?"),
  microphoneWorking: z.string().min(1, "¿El micrófono funciona?"),
  faceIdTouchIdWorking: z.string().min(1, "¿Face ID/Touch ID funciona?"),
  chargingPortWorking: z.string().min(1, "¿El puerto de carga funciona?"),
  wifiWorking: z.string().min(1, "¿El WiFi funciona?"),
  bluetoothWorking: z.string().min(1, "¿El Bluetooth funciona?"),
  vibrationWorking: z.string().min(1, "¿La vibración funciona?"),
  
  // Paso 4: Historial y accesorios
  hasBeenRepaired: z.boolean().default(false),
  repairDetails: z.string().optional(),
  hasWaterDamage: z.boolean().default(false),
  iCloudRemoved: z.boolean().default(false),
  hasOriginalBox: z.boolean().default(false),
  hasCharger: z.boolean().default(false),
  hasCable: z.boolean().default(false),
  hasEarphones: z.boolean().default(false),
  
  // Paso 5: Información adicional
  imei: z.string().optional(),
  additionalNotes: z.string().optional(),
}).refine((data) => {
  // Si ha sido reparado, debe incluir detalles
  if (data.hasBeenRepaired && (!data.repairDetails || data.repairDetails.trim() === '')) {
    return false;
  }
  return true;
}, {
  message: "Por favor, describe las reparaciones realizadas",
  path: ["repairDetails"],
});

type EnhancedValuationFormData = z.infer<typeof enhancedValuationSchema>;

const TOTAL_STEPS = 5;

export default function EnhancedValuationForm() {
  const [estimatedValue, setEstimatedValue] = useState<number | null>(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<EnhancedValuationFormData | null>(null);
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const form = useForm<EnhancedValuationFormData>({
    resolver: zodResolver(enhancedValuationSchema),
    mode: "onChange",
    defaultValues: {
      deviceModel: "",
      deviceStorage: "",
      deviceColor: "",
      purchaseYear: "",
      deviceCondition: "",
      screenCondition: "",
      bodyCondition: "",
      hasScreenProtector: false,
      hasCase: false,
      batteryHealth: "",
      camerasWorking: "",
      buttonsWorking: "",
      speakersWorking: "",
      microphoneWorking: "",
      faceIdTouchIdWorking: "",
      chargingPortWorking: "",
      wifiWorking: "",
      bluetoothWorking: "",
      vibrationWorking: "",
      hasBeenRepaired: false,
      repairDetails: "",
      hasWaterDamage: false,
      iCloudRemoved: false,
      hasOriginalBox: false,
      hasCharger: false,
      hasCable: false,
      hasEarphones: false,
      imei: "",
      additionalNotes: "",
    },
  });

  const watchedValues = form.watch();
  const progress = (currentStep / TOTAL_STEPS) * 100;

  const calculateMutation = useMutation({
    mutationFn: async (data: EnhancedValuationFormData) => {
      const response = await apiRequest("POST", "/api/trade-ins/calculate", data);
      return response.json();
    },
    onSuccess: (data, variables) => {
      setEstimatedValue(data.estimatedValue);
      setFormData(variables);
      setCurrentStep(6); // Paso final: resultado
    },
  });

  const createTradeInMutation = useMutation({
    mutationFn: async (data: EnhancedValuationFormData & { estimatedValue: number }) => {
      const response = await apiRequest("POST", "/api/trade-ins", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/trade-ins'] });
      toast({
        title: "¡Trade-in creado!",
        description: "Tu solicitud ha sido enviada. Puedes verla en tu dashboard.",
      });
      setLocation("/dashboard");
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo crear el trade-in. Intenta de nuevo.",
        variant: "destructive",
      });
    },
  });

  const handleAcceptOffer = () => {
    if (!user) {
      toast({
        title: "Inicia sesión",
        description: "Necesitas iniciar sesión para aceptar la oferta.",
        variant: "destructive",
      });
      setLocation("/auth?redirect=/trade-in");
      return;
    }

    if (formData && estimatedValue) {
      createTradeInMutation.mutate({
        ...formData,
        estimatedValue,
      });
    }
  };

  const nextStep = async () => {
    // Validar campos del paso actual antes de avanzar
    const fieldsToValidate = getFieldsForStep(currentStep);
    const isValid = await form.trigger(fieldsToValidate);
    
    if (isValid) {
      if (currentStep === TOTAL_STEPS) {
        // Calcular valoración al final
        calculateMutation.mutate(form.getValues());
      } else {
        setCurrentStep(currentStep + 1);
      }
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const getFieldsForStep = (step: number): (keyof EnhancedValuationFormData)[] => {
    switch (step) {
      case 1:
        return ['deviceModel', 'deviceStorage', 'deviceColor'];
      case 2:
        return ['deviceCondition', 'screenCondition', 'bodyCondition'];
      case 3:
        return ['batteryHealth', 'camerasWorking', 'buttonsWorking', 'speakersWorking', 
                'microphoneWorking', 'faceIdTouchIdWorking', 'chargingPortWorking', 
                'wifiWorking', 'bluetoothWorking', 'vibrationWorking'];
      case 4:
        return ['iCloudRemoved'];
      case 5:
        return [];
      default:
        return [];
    }
  };

  const iPhoneModels = [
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
    { value: "iphone-13-mini", label: "iPhone 13 Mini" },
    { value: "iphone-13", label: "iPhone 13" },
    { value: "iphone-12-pro-max", label: "iPhone 12 Pro Max" },
    { value: "iphone-12-pro", label: "iPhone 12 Pro" },
    { value: "iphone-12-mini", label: "iPhone 12 Mini" },
    { value: "iphone-12", label: "iPhone 12" },
    { value: "iphone-11-pro-max", label: "iPhone 11 Pro Max" },
    { value: "iphone-11-pro", label: "iPhone 11 Pro" },
    { value: "iphone-11", label: "iPhone 11" },
    { value: "iphone-xs-max", label: "iPhone XS Max" },
    { value: "iphone-xs", label: "iPhone XS" },
    { value: "iphone-xr", label: "iPhone XR" },
    { value: "iphone-x", label: "iPhone X" },
    { value: "iphone-se-2022", label: "iPhone SE (2022)" },
    { value: "iphone-se-2020", label: "iPhone SE (2020)" },
    { value: "iphone-8-plus", label: "iPhone 8 Plus" },
    { value: "iphone-8", label: "iPhone 8" },
  ];

  const storageOptions = [
    { value: "64GB", label: "64 GB" },
    { value: "128GB", label: "128 GB" },
    { value: "256GB", label: "256 GB" },
    { value: "512GB", label: "512 GB" },
    { value: "1TB", label: "1 TB" },
  ];

  const colorOptions = [
    { value: "Negro", label: "Negro" },
    { value: "Blanco", label: "Blanco" },
    { value: "Azul", label: "Azul" },
    { value: "Rojo", label: "Rojo" },
    { value: "Verde", label: "Verde" },
    { value: "Morado", label: "Morado" },
    { value: "Rosa", label: "Rosa" },
    { value: "Amarillo", label: "Amarillo" },
    { value: "Grafito", label: "Grafito" },
    { value: "Oro", label: "Oro" },
    { value: "Plata", label: "Plata" },
    { value: "Azul Pacifico", label: "Azul Pacífico" },
    { value: "Verde Alpino", label: "Verde Alpino" },
    { value: "Otro", label: "Otro" },
  ];

  return (
    <div className="max-w-3xl mx-auto p-4 sm:p-6">
      {/* Progress Bar */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-2xl font-bold">Valora tu iPhone</h2>
          <Badge variant="secondary" className="text-sm">
            Paso {Math.min(currentStep, TOTAL_STEPS)} de {TOTAL_STEPS}
          </Badge>
        </div>
        <Progress value={progress} className="h-2" />
      </div>

      <Form {...form}>
        <form className="space-y-6">
          
          {/* PASO 1: Información Básica del Dispositivo */}
          {currentStep === 1 && (
            <Card className="border-2 border-primary/20 animate-in fade-in-50 slide-in-from-right-5 duration-500">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                    <Smartphone className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <CardTitle>Información del Dispositivo</CardTitle>
                    <CardDescription>Cuéntanos qué modelo tienes</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                
                <FormField
                  control={form.control}
                  name="deviceModel"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Modelo de iPhone *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger className="h-12">
                            <SelectValue placeholder="Selecciona tu modelo" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {iPhoneModels.map((model) => (
                            <SelectItem key={model.value} value={model.value}>
                              {model.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="deviceStorage"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Capacidad de Almacenamiento *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger className="h-12">
                            <SelectValue placeholder="Selecciona la capacidad" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {storageOptions.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="deviceColor"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Color *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger className="h-12">
                            <SelectValue placeholder="Selecciona el color" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {colorOptions.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="purchaseYear"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Año de Compra (opcional)</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger className="h-12">
                            <SelectValue placeholder="¿Cuándo lo compraste?" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {["2024", "2023", "2022", "2021", "2020", "2019", "2018", "2017", "Antes de 2017"].map((year) => (
                            <SelectItem key={year} value={year}>
                              {year}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        Esto nos ayuda a valorar mejor tu dispositivo
                      </FormDescription>
                    </FormItem>
                  )}
                />

              </CardContent>
            </Card>
          )}

          {/* PASO 2: Condición Física */}
          {currentStep === 2 && (
            <Card className="border-2 border-primary/20 animate-in fade-in-50 slide-in-from-right-5 duration-500">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-amber-500/10 rounded-full flex items-center justify-center">
                    <Package className="w-6 h-6 text-amber-600" />
                  </div>
                  <div>
                    <CardTitle>Condición Física</CardTitle>
                    <CardDescription>¿En qué estado se encuentra?</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                
                <FormField
                  control={form.control}
                  name="deviceCondition"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Condición General del Dispositivo *</FormLabel>
                      <FormControl>
                        <RadioGroup
                          onValueChange={field.onChange}
                          value={field.value}
                          className="grid gap-3"
                        >
                          {[
                            { value: "Excelente", label: "Excelente", desc: "Como nuevo, sin rayones ni marcas visibles", icon: CheckCircle2, color: "text-green-600" },
                            { value: "Bueno", label: "Bueno", desc: "Algunos signos menores de uso, pero funciona perfectamente", icon: Check, color: "text-blue-600" },
                            { value: "Aceptable", label: "Aceptable", desc: "Marcas de uso visibles, pero completamente funcional", icon: AlertCircle, color: "text-amber-600" },
                          ].map((condition) => (
                            <Label
                              key={condition.value}
                              htmlFor={`condition-${condition.value}`}
                              className={cn(
                                "flex items-start space-x-3 p-4 rounded-lg border-2 cursor-pointer transition-all",
                                field.value === condition.value 
                                  ? "border-primary bg-primary/5" 
                                  : "border-gray-200 hover:border-gray-300"
                              )}
                            >
                              <RadioGroupItem value={condition.value} id={`condition-${condition.value}`} />
                              <div className="flex-1">
                                <div className="flex items-center gap-2">
                                  <condition.icon className={cn("w-5 h-5", condition.color)} />
                                  <span className="font-semibold">{condition.label}</span>
                                </div>
                                <p className="text-sm text-muted-foreground mt-1">{condition.desc}</p>
                              </div>
                            </Label>
                          ))}
                        </RadioGroup>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="screenCondition"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Estado de la Pantalla *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger className="h-12">
                            <SelectValue placeholder="Selecciona el estado" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="Perfecta">✨ Perfecta - Sin rayones ni marcas</SelectItem>
                          <SelectItem value="Rayones Menores">📱 Rayones Menores - Apenas visibles</SelectItem>
                          <SelectItem value="Rayones Visibles">⚠️ Rayones Visibles - Se notan al usar</SelectItem>
                          <SelectItem value="Grietas">❌ Grietas o Roturas</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="bodyCondition"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Estado del Cuerpo/Marco *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger className="h-12">
                            <SelectValue placeholder="Selecciona el estado" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="Perfecto">✨ Perfecto - Como nuevo</SelectItem>
                          <SelectItem value="Rayones Leves">📱 Rayones Leves</SelectItem>
                          <SelectItem value="Rayones Notorios">⚠️ Rayones o Marcas Notorias</SelectItem>
                          <SelectItem value="Abolladuras">❌ Abolladuras o Daños</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4 p-4 bg-muted/50 rounded-lg">
                  <FormField
                    control={form.control}
                    name="hasScreenProtector"
                    render={({ field }) => (
                      <FormItem className="flex items-center space-x-2 space-y-0">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <FormLabel className="font-normal cursor-pointer">
                          Tiene protector de pantalla
                        </FormLabel>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="hasCase"
                    render={({ field }) => (
                      <FormItem className="flex items-center space-x-2 space-y-0">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <FormLabel className="font-normal cursor-pointer">
                          Tiene funda/carcasa
                        </FormLabel>
                      </FormItem>
                    )}
                  />
                </div>

              </CardContent>
            </Card>
          )}

          {/* CONTINUARÁ EN LA SIGUIENTE PARTE... */}
          
          {/* Navigation Buttons */}
          {currentStep <= TOTAL_STEPS && (
            <div className="flex justify-between items-center pt-6">
              <Button
                type="button"
                variant="outline"
                onClick={prevStep}
                disabled={currentStep === 1}
                className="gap-2"
              >
                <ChevronLeft className="w-4 h-4" />
                Anterior
              </Button>
              
              <Button
                type="button"
                onClick={nextStep}
                disabled={calculateMutation.isPending}
                className="gap-2"
              >
                {currentStep === TOTAL_STEPS ? (
                  calculateMutation.isPending ? "Calculando..." : "Calcular Valor"
                ) : (
                  <>
                    Siguiente
                    <ChevronRight className="w-4 h-4" />
                  </>
                )}
              </Button>
            </div>
          )}

        </form>
      </Form>
    </div>
  );
}
