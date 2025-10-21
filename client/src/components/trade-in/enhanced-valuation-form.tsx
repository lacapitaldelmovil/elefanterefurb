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
import { usePrice } from "@/hooks/use-price";
import { 
  Smartphone, Battery, Package, Info, CheckCircle2, AlertCircle,
  Camera, Volume2, Mic, Bluetooth, Wifi, Zap, Check, X, ChevronRight, 
  ChevronLeft, Sparkles, Shield, Clock, DollarSign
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
  iCloudRemoved: z.boolean({
    required_error: "Debes confirmar que iCloud está desactivado",
  }),
  hasOriginalBox: z.boolean().default(false),
  hasCharger: z.boolean().default(false),
  hasCable: z.boolean().default(false),
  hasEarphones: z.boolean().default(false),
  
  // Paso 5: Información adicional
  imei: z.string().optional(),
  additionalNotes: z.string().optional(),
}).refine((data) => {
  if (data.hasBeenRepaired && (!data.repairDetails || data.repairDetails.trim() === '')) {
    return false;
  }
  return true;
}, {
  message: "Por favor, describe las reparaciones realizadas",
  path: ["repairDetails"],
}).refine((data) => {
  if (!data.iCloudRemoved) {
    return false;
  }
  return true;
}, {
  message: "Debes desactivar iCloud antes de intercambiar tu dispositivo. Es obligatorio.",
  path: ["iCloudRemoved"],
});

type EnhancedValuationFormData = z.infer<typeof enhancedValuationSchema>;

const TOTAL_STEPS = 5;

const iPhoneModels = [
  { value: "iphone-15-pro-max", label: "iPhone 15 Pro Max", icon: "📱" },
  { value: "iphone-15-pro", label: "iPhone 15 Pro", icon: "📱" },
  { value: "iphone-15-plus", label: "iPhone 15 Plus", icon: "📱" },
  { value: "iphone-15", label: "iPhone 15", icon: "📱" },
  { value: "iphone-14-pro-max", label: "iPhone 14 Pro Max", icon: "📱" },
  { value: "iphone-14-pro", label: "iPhone 14 Pro", icon: "📱" },
  { value: "iphone-14-plus", label: "iPhone 14 Plus", icon: "📱" },
  { value: "iphone-14", label: "iPhone 14", icon: "📱" },
  { value: "iphone-13-pro-max", label: "iPhone 13 Pro Max", icon: "📱" },
  { value: "iphone-13-pro", label: "iPhone 13 Pro", icon: "📱" },
  { value: "iphone-13-mini", label: "iPhone 13 Mini", icon: "📱" },
  { value: "iphone-13", label: "iPhone 13", icon: "📱" },
  { value: "iphone-12-pro-max", label: "iPhone 12 Pro Max", icon: "📱" },
  { value: "iphone-12-pro", label: "iPhone 12 Pro", icon: "📱" },
  { value: "iphone-12-mini", label: "iPhone 12 Mini", icon: "📱" },
  { value: "iphone-12", label: "iPhone 12", icon: "📱" },
  { value: "iphone-11-pro-max", label: "iPhone 11 Pro Max", icon: "📱" },
  { value: "iphone-11-pro", label: "iPhone 11 Pro", icon: "📱" },
  { value: "iphone-11", label: "iPhone 11", icon: "📱" },
  { value: "iphone-xs-max", label: "iPhone XS Max", icon: "📱" },
  { value: "iphone-xs", label: "iPhone XS", icon: "📱" },
  { value: "iphone-xr", label: "iPhone XR", icon: "📱" },
  { value: "iphone-x", label: "iPhone X", icon: "📱" },
  { value: "iphone-se-2022", label: "iPhone SE (2022)", icon: "📱" },
  { value: "iphone-se-2020", label: "iPhone SE (2020)", icon: "📱" },
  { value: "iphone-8-plus", label: "iPhone 8 Plus", icon: "📱" },
  { value: "iphone-8", label: "iPhone 8", icon: "📱" },
];

type PriceBreakdown = {
  basePrice: number;
  storageAdjustment: number;
  conditionAdjustment: number;
  penalties: number;
  bonuses: number;
};

export default function EnhancedValuationForm() {
  const [estimatedValue, setEstimatedValue] = useState<number | null>(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<EnhancedValuationFormData | null>(null);
  const [breakdown, setBreakdown] = useState<PriceBreakdown | null>(null);
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const { format: formatPrice } = usePrice();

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
  const progress = (currentStep / (TOTAL_STEPS + 1)) * 100;

  const calculateMutation = useMutation({
    mutationFn: async (data: EnhancedValuationFormData) => {
      console.log("📤 Enviando datos para cálculo:", data);
      const response = await apiRequest("POST", "/api/trade-ins/calculate", data);
      const result = await response.json();
      console.log("📥 Respuesta recibida:", result);
      return result;
    },
    onSuccess: (data, variables) => {
      console.log("✅ Cálculo exitoso:", data);
      setEstimatedValue(data.estimatedValue);
      setBreakdown(data.breakdown);
      setFormData(variables);
      setCurrentStep(6);
      toast({
        title: "¡Valoración completada!",
        description: `Tu iPhone vale aproximadamente ${formatPrice(data.estimatedValue)}`,
      });
    },
    onError: (error: any) => {
      console.error("❌ Error en cálculo:", error);
      toast({
        title: "Error al calcular",
        description: error.message || "No se pudo calcular el valor. Verifica todos los campos e intenta de nuevo.",
        variant: "destructive",
      });
    },
  });

  const createTradeInMutation = useMutation({
    mutationFn: async (data: EnhancedValuationFormData & { estimatedValue: number }) => {
      // Map form data to backend schema
      const tradeInPayload = {
        deviceModel: data.deviceModel,
        deviceStorage: data.deviceStorage,
        deviceCondition: data.deviceCondition,
        estimatedValue: data.estimatedValue.toString(),
        batteryHealth: data.batteryHealth,
        screenCondition: data.screenCondition,
        hasOriginalBox: data.hasOriginalBox,
        hasCharger: data.hasCharger,
        hasCable: data.hasCable,
        hasEarphones: data.hasEarphones,
        imei: data.imei || null,
        additionalNotes: data.additionalNotes || null,
        // Store additional details in notes for now
        notes: JSON.stringify({
          deviceColor: data.deviceColor,
          purchaseYear: data.purchaseYear,
          bodyCondition: data.bodyCondition,
          hasScreenProtector: data.hasScreenProtector,
          hasCase: data.hasCase,
          camerasWorking: data.camerasWorking,
          buttonsWorking: data.buttonsWorking,
          speakersWorking: data.speakersWorking,
          microphoneWorking: data.microphoneWorking,
          faceIdTouchIdWorking: data.faceIdTouchIdWorking,
          chargingPortWorking: data.chargingPortWorking,
          wifiWorking: data.wifiWorking,
          bluetoothWorking: data.bluetoothWorking,
          vibrationWorking: data.vibrationWorking,
          hasBeenRepaired: data.hasBeenRepaired,
          repairDetails: data.repairDetails,
          hasWaterDamage: data.hasWaterDamage,
          iCloudRemoved: data.iCloudRemoved,
        }),
      };
      
      console.log("📤 Enviando trade-in:", tradeInPayload);
      const response = await apiRequest("POST", "/api/trade-ins", tradeInPayload);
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
      console.error("❌ Error creando trade-in:", error);
      toast({
        title: "Error",
        description: error.message || "No se pudo crear el trade-in.",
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
    const fieldsToValidate = getFieldsForStep(currentStep);
    const isValid = await form.trigger(fieldsToValidate);
    
    if (!isValid) {
      const errors = form.formState.errors;
      const errorFields = Object.keys(errors);
      console.log("❌ Validación fallida. Campos con error:", errorFields);
      toast({
        title: "Completa los campos requeridos",
        description: `Por favor, verifica los campos marcados en rojo.`,
        variant: "destructive",
      });
      return;
    }
    
    if (currentStep === TOTAL_STEPS) {
      console.log("🚀 Enviando datos para cálculo...");
      const formData = form.getValues();
      console.log("📋 Datos del formulario:", formData);
      calculateMutation.mutate(formData);
    } else {
      setCurrentStep(currentStep + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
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

  return (
    <div className="max-w-3xl mx-auto p-4 sm:p-6">
      {/* Header con Progress */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
            <Sparkles className="w-7 h-7 text-primary" />
            Valora tu iPhone
          </h2>
          <Badge variant="secondary" className="text-sm px-4 py-2">
            Paso {Math.min(currentStep, TOTAL_STEPS)} de {TOTAL_STEPS}
          </Badge>
        </div>
        <Progress value={progress} className="h-2.5" />
        <p className="text-sm text-muted-foreground mt-2">
          Completa todos los pasos para obtener una valoración precisa
        </p>
      </div>

      <Form {...form}>
        <form className="space-y-6">
          
          {/* PASO 1: Información Básica */}
          {currentStep === 1 && (
            <Card className="border-2 border-primary/20 shadow-lg animate-in fade-in-50 slide-in-from-right-5 duration-500">
              <CardHeader className="bg-gradient-to-r from-primary/5 to-primary/10">
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 bg-primary/20 rounded-full flex items-center justify-center">
                    <Smartphone className="w-7 h-7 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-xl">Información del Dispositivo</CardTitle>
                    <CardDescription>Cuéntanos qué modelo de iPhone tienes</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6 pt-6">
                
                <FormField
                  control={form.control}
                  name="deviceModel"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-base font-semibold flex items-center gap-2">
                        <Smartphone className="w-4 h-4" />
                        Modelo de iPhone *
                      </FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger className="h-12 text-base">
                            <SelectValue placeholder="Selecciona tu modelo de iPhone" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="max-h-[300px]">
                          {iPhoneModels.map((model) => (
                            <SelectItem key={model.value} value={model.value} className="text-base py-3">
                              <span className="flex items-center gap-2">
                                <span>{model.icon}</span>
                                <span>{model.label}</span>
                              </span>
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
                      <FormLabel className="text-base font-semibold flex items-center gap-2">
                        <Package className="w-4 h-4" />
                        Capacidad de Almacenamiento *
                      </FormLabel>
                      <FormControl>
                        <RadioGroup
                          onValueChange={field.onChange}
                          value={field.value}
                          className="grid grid-cols-2 sm:grid-cols-5 gap-3"
                        >
                          {["64GB", "128GB", "256GB", "512GB", "1TB"].map((storage) => (
                            <div
                              key={storage}
                              onClick={() => field.onChange(storage)}
                              className={cn(
                                "flex items-center justify-center p-4 rounded-lg border-2 cursor-pointer transition-all hover:scale-105",
                                field.value === storage 
                                  ? "border-primary bg-primary/10 shadow-md" 
                                  : "border-gray-200 hover:border-primary/50"
                              )}
                            >
                              <RadioGroupItem value={storage} id={`storage-${storage}`} className="sr-only" />
                              <span className="font-semibold text-lg pointer-events-none">{storage}</span>
                            </div>
                          ))}
                        </RadioGroup>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="deviceColor"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-base font-semibold">Color *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger className="h-12 text-base">
                            <SelectValue placeholder="Selecciona el color" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {["Negro", "Blanco", "Azul", "Rojo", "Verde", "Morado", "Rosa", "Amarillo", "Grafito", "Oro", "Plata", "Azul Pacifico", "Verde Alpino", "Otro"].map((color) => (
                            <SelectItem key={color} value={color} className="text-base">
                              {color}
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
                      <FormLabel className="text-base font-semibold flex items-center gap-2">
                        <Clock className="w-4 h-4" />
                        Año de Compra (opcional)
                      </FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger className="h-12 text-base">
                            <SelectValue placeholder="¿Cuándo lo compraste?" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {["2025", "2024", "2023", "2022", "2021", "2020", "2019", "2018", "2017", "Antes de 2017"].map((year) => (
                            <SelectItem key={year} value={year} className="text-base">
                              {year}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormDescription className="flex items-center gap-1 text-xs">
                        <Info className="w-3 h-3" />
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
            <Card className="border-2 border-primary/20 shadow-lg animate-in fade-in-50 slide-in-from-right-5 duration-500">
              <CardHeader className="bg-gradient-to-r from-amber-500/5 to-amber-500/10">
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 bg-amber-500/20 rounded-full flex items-center justify-center">
                    <Shield className="w-7 h-7 text-amber-600" />
                  </div>
                  <div>
                    <CardTitle className="text-xl">Condición Física</CardTitle>
                    <CardDescription>¿En qué estado se encuentra el dispositivo?</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6 pt-6">
                
                <FormField
                  control={form.control}
                  name="deviceCondition"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-base font-semibold">Condición General *</FormLabel>
                      <FormControl>
                        <RadioGroup
                          onValueChange={field.onChange}
                          value={field.value}
                          className="grid gap-3"
                        >
                          {[
                            { value: "Excelente", label: "Excelente", desc: "Como nuevo, sin rayones ni marcas visibles", icon: CheckCircle2, color: "text-green-600", bg: "bg-green-50 border-green-200" },
                            { value: "Bueno", label: "Bueno", desc: "Algunos signos menores de uso, funciona perfectamente", icon: Check, color: "text-blue-600", bg: "bg-blue-50 border-blue-200" },
                            { value: "Aceptable", label: "Aceptable", desc: "Marcas de uso visibles, completamente funcional", icon: AlertCircle, color: "text-amber-600", bg: "bg-amber-50 border-amber-200" },
                          ].map((condition) => (
                            <div
                              key={condition.value}
                              onClick={() => field.onChange(condition.value)}
                              className={cn(
                                "flex items-start space-x-3 p-4 rounded-lg border-2 cursor-pointer transition-all hover:scale-[1.02]",
                                field.value === condition.value 
                                  ? `${condition.bg} shadow-md` 
                                  : "border-gray-200 hover:border-gray-300"
                              )}
                            >
                              <RadioGroupItem value={condition.value} id={`condition-${condition.value}`} className="pointer-events-none" />
                              <div className="flex-1 pointer-events-none">
                                <div className="flex items-center gap-2">
                                  <condition.icon className={cn("w-5 h-5", condition.color)} />
                                  <span className="font-semibold text-base">{condition.label}</span>
                                </div>
                                <p className="text-sm text-muted-foreground mt-1">{condition.desc}</p>
                              </div>
                            </div>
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
                      <FormLabel className="text-base font-semibold">Estado de la Pantalla *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger className="h-12 text-base">
                            <SelectValue placeholder="Selecciona el estado" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="Perfecta" className="text-base py-3">✨ Perfecta - Sin rayones ni marcas</SelectItem>
                          <SelectItem value="Rayones Menores" className="text-base py-3">📱 Rayones Menores - Apenas visibles</SelectItem>
                          <SelectItem value="Rayones Visibles" className="text-base py-3">⚠️ Rayones Visibles - Se notan al usar</SelectItem>
                          <SelectItem value="Grietas" className="text-base py-3">❌ Grietas o Roturas</SelectItem>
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
                      <FormLabel className="text-base font-semibold">Estado del Cuerpo/Marco *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger className="h-12 text-base">
                            <SelectValue placeholder="Selecciona el estado" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="Perfecto" className="text-base py-3">✨ Perfecto - Como nuevo</SelectItem>
                          <SelectItem value="Rayones Leves" className="text-base py-3">📱 Rayones Leves</SelectItem>
                          <SelectItem value="Rayones Notorios" className="text-base py-3">⚠️ Rayones o Marcas Notorias</SelectItem>
                          <SelectItem value="Abolladuras" className="text-base py-3">❌ Abolladuras o Daños</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-muted/50 rounded-lg border-2 border-dashed">
                  <FormField
                    control={form.control}
                    name="hasScreenProtector"
                    render={({ field }) => (
                      <FormItem className="flex items-center space-x-3 space-y-0">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            className="w-5 h-5"
                          />
                        </FormControl>
                        <FormLabel className="font-normal cursor-pointer text-base">
                          Tiene protector de pantalla
                        </FormLabel>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="hasCase"
                    render={({ field }) => (
                      <FormItem className="flex items-center space-x-3 space-y-0">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            className="w-5 h-5"
                          />
                        </FormControl>
                        <FormLabel className="font-normal cursor-pointer text-base">
                          Tiene funda/carcasa
                        </FormLabel>
                      </FormItem>
                    )}
                  />
                </div>

              </CardContent>
            </Card>
          )}

          {/* PASO 3: Funcionalidad Técnica */}
          {currentStep === 3 && (
            <Card className="border-2 border-primary/20 shadow-lg animate-in fade-in-50 slide-in-from-right-5 duration-500">
              <CardHeader className="bg-gradient-to-r from-violet-500/5 to-violet-500/10">
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 bg-violet-500/20 rounded-full flex items-center justify-center">
                    <Zap className="w-7 h-7 text-violet-600" />
                  </div>
                  <div>
                    <CardTitle className="text-xl">Funcionalidad Técnica</CardTitle>
                    <CardDescription>Verifica que todo funcione correctamente</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6 pt-6">
                
                <FormField
                  control={form.control}
                  name="batteryHealth"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-base font-semibold flex items-center gap-2">
                        <Battery className="w-4 h-4" />
                        Estado de la Batería *
                      </FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger className="h-12 text-base">
                            <SelectValue placeholder="Selecciona el estado" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="Excelente" className="text-base py-3">🟢 Excelente (100-90%) - Carga perfecta</SelectItem>
                          <SelectItem value="Muy Bueno" className="text-base py-3">🟢 Muy Bueno (90-80%) - Funciona muy bien</SelectItem>
                          <SelectItem value="Bueno" className="text-base py-3">🟡 Bueno (80-70%) - Carga aceptable</SelectItem>
                          <SelectItem value="Regular" className="text-base py-3">🟠 Regular (70-60%) - Dura menos</SelectItem>
                          <SelectItem value="Pobre" className="text-base py-3">🔴 Pobre (&lt;60%) - Necesita cambio</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormDescription className="text-xs">
                        Puedes ver el estado en Ajustes → Batería → Estado de la Batería
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  
                  <FormField
                    control={form.control}
                    name="camerasWorking"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-base font-semibold flex items-center gap-2">
                          <Camera className="w-4 h-4" />
                          Cámaras *
                        </FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger className="h-11">
                              <SelectValue placeholder="Estado" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Todas funcionan">✅ Todas funcionan</SelectItem>
                            <SelectItem value="Alguna con problemas">⚠️ Alguna con problemas</SelectItem>
                            <SelectItem value="No funcionan">❌ No funcionan</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="buttonsWorking"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-base font-semibold">Botones Físicos *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger className="h-11">
                              <SelectValue placeholder="Estado" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Todos">✅ Todos funcionan</SelectItem>
                            <SelectItem value="Algunos">⚠️ Algunos con problemas</SelectItem>
                            <SelectItem value="No funcionan">❌ No funcionan</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="speakersWorking"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-base font-semibold flex items-center gap-2">
                          <Volume2 className="w-4 h-4" />
                          Altavoces *
                        </FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger className="h-11">
                              <SelectValue placeholder="Estado" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Perfecto">✅ Perfecto</SelectItem>
                            <SelectItem value="Bajo volumen">⚠️ Bajo volumen</SelectItem>
                            <SelectItem value="No funciona">❌ No funciona</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="microphoneWorking"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-base font-semibold flex items-center gap-2">
                          <Mic className="w-4 h-4" />
                          Micrófono *
                        </FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger className="h-11">
                              <SelectValue placeholder="Estado" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Perfecto">✅ Perfecto</SelectItem>
                            <SelectItem value="Con ruido">⚠️ Con ruido/interferencia</SelectItem>
                            <SelectItem value="No funciona">❌ No funciona</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="faceIdTouchIdWorking"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-base font-semibold">Face ID / Touch ID *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger className="h-11">
                              <SelectValue placeholder="Estado" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Funciona">✅ Funciona perfectamente</SelectItem>
                            <SelectItem value="No funciona">❌ No funciona</SelectItem>
                            <SelectItem value="No aplica">➖ No aplica a este modelo</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="chargingPortWorking"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-base font-semibold">Puerto de Carga *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger className="h-11">
                              <SelectValue placeholder="Estado" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Perfecto">✅ Perfecto</SelectItem>
                            <SelectItem value="Con dificultad">⚠️ Funciona con dificultad</SelectItem>
                            <SelectItem value="No funciona">❌ No funciona</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="wifiWorking"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-base font-semibold flex items-center gap-2">
                          <Wifi className="w-4 h-4" />
                          WiFi *
                        </FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger className="h-11">
                              <SelectValue placeholder="Estado" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Perfecto">✅ Perfecto</SelectItem>
                            <SelectItem value="Intermitente">⚠️ Intermitente</SelectItem>
                            <SelectItem value="No funciona">❌ No funciona</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="bluetoothWorking"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-base font-semibold flex items-center gap-2">
                          <Bluetooth className="w-4 h-4" />
                          Bluetooth *
                        </FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger className="h-11">
                              <SelectValue placeholder="Estado" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Perfecto">✅ Perfecto</SelectItem>
                            <SelectItem value="Intermitente">⚠️ Intermitente</SelectItem>
                            <SelectItem value="No funciona">❌ No funciona</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="vibrationWorking"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-base font-semibold">Motor de Vibración *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger className="h-11">
                              <SelectValue placeholder="Estado" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Funciona">✅ Funciona</SelectItem>
                            <SelectItem value="No funciona">❌ No funciona</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                </div>

                <div className="p-4 bg-blue-50 border-2 border-blue-200 rounded-lg">
                  <p className="text-sm text-blue-800 flex items-start gap-2">
                    <Info className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>
                      Prueba todas estas funciones antes de continuar. Una valoración honesta nos ayuda a ofrecerte el mejor precio.
                    </span>
                  </p>
                </div>

              </CardContent>
            </Card>
          )}

          {/* PASO 4: Historial y Accesorios */}
          {currentStep === 4 && (
            <Card className="border-2 border-primary/20 shadow-lg animate-in fade-in-50 slide-in-from-right-5 duration-500">
              <CardHeader className="bg-gradient-to-r from-emerald-500/5 to-emerald-500/10">
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 bg-emerald-500/20 rounded-full flex items-center justify-center">
                    <Package className="w-7 h-7 text-emerald-600" />
                  </div>
                  <div>
                    <CardTitle className="text-xl">Historial y Accesorios</CardTitle>
                    <CardDescription>Información importante sobre el dispositivo</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6 pt-6">
                
                <div className="space-y-5 p-5 bg-muted/50 rounded-lg border-2">
                  <h3 className="font-semibold text-base flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" />
                    Historial del Dispositivo
                  </h3>
                  
                  <FormField
                    control={form.control}
                    name="hasBeenRepaired"
                    render={({ field }) => (
                      <FormItem className="flex items-center justify-between space-y-0 p-4 bg-background rounded-lg border">
                        <FormLabel className="font-normal cursor-pointer text-base">
                          ¿Ha sido reparado?
                        </FormLabel>
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            className="w-5 h-5"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  {form.watch("hasBeenRepaired") && (
                    <FormField
                      control={form.control}
                      name="repairDetails"
                      render={({ field }) => (
                        <FormItem className="animate-in fade-in-50 slide-in-from-top-2">
                          <FormLabel className="text-sm font-semibold">Describe las reparaciones *</FormLabel>
                          <FormControl>
                            <Textarea
                              {...field}
                              placeholder="Ej: Cambio de pantalla en servicio oficial, reemplazo de batería..."
                              className="min-h-[100px] resize-none"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}

                  <FormField
                    control={form.control}
                    name="hasWaterDamage"
                    render={({ field }) => (
                      <FormItem className="flex items-center justify-between space-y-0 p-4 bg-background rounded-lg border">
                        <FormLabel className="font-normal cursor-pointer text-base">
                          ¿Tiene daño por agua?
                        </FormLabel>
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            className="w-5 h-5"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="iCloudRemoved"
                    render={({ field }) => (
                      <FormItem className="space-y-0">
                        <div className={cn(
                          "flex items-center justify-between p-4 rounded-lg border-2 transition-colors",
                          field.value 
                            ? "bg-amber-50 border-amber-300" 
                            : "bg-red-50 border-red-300"
                        )}>
                          <div className="flex flex-col flex-1">
                            <FormLabel className="font-semibold cursor-pointer text-base text-amber-900">
                              ¿iCloud está desactivado? *
                            </FormLabel>
                            <FormDescription className="text-xs text-amber-800 mt-1">
                              Esto es obligatorio para aceptar tu dispositivo
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              className="w-5 h-5 ml-4"
                            />
                          </FormControl>
                        </div>
                        <FormMessage className="mt-2" />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="space-y-4">
                  <h3 className="font-semibold text-base flex items-center gap-2">
                    <Sparkles className="w-4 h-4" />
                    Accesorios Incluidos (Aumentan el valor)
                  </h3>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <FormField
                      control={form.control}
                      name="hasOriginalBox"
                      render={({ field }) => (
                        <FormItem className="flex items-center justify-between space-y-0 p-4 bg-emerald-50/50 rounded-lg border-2 border-dashed border-emerald-300">
                          <FormLabel className="font-normal cursor-pointer flex items-center gap-2">
                            <Package className="w-4 h-4 text-emerald-600" />
                            <span>Caja Original <span className="text-emerald-600 font-semibold">(+€20)</span></span>
                          </FormLabel>
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              className="w-5 h-5"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="hasCharger"
                      render={({ field }) => (
                        <FormItem className="flex items-center justify-between space-y-0 p-4 bg-emerald-50/50 rounded-lg border-2 border-dashed border-emerald-300">
                          <FormLabel className="font-normal cursor-pointer flex items-center gap-2">
                            <Zap className="w-4 h-4 text-emerald-600" />
                            <span>Cargador <span className="text-emerald-600 font-semibold">(+€15)</span></span>
                          </FormLabel>
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              className="w-5 h-5"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="hasCable"
                      render={({ field }) => (
                        <FormItem className="flex items-center justify-between space-y-0 p-4 bg-emerald-50/50 rounded-lg border-2 border-dashed border-emerald-300">
                          <FormLabel className="font-normal cursor-pointer flex items-center gap-2">
                            <span className="text-emerald-600 text-lg">🔌</span>
                            <span>Cable <span className="text-emerald-600 font-semibold">(+€10)</span></span>
                          </FormLabel>
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              className="w-5 h-5"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="hasEarphones"
                      render={({ field }) => (
                        <FormItem className="flex items-center justify-between space-y-0 p-4 bg-emerald-50/50 rounded-lg border-2 border-dashed border-emerald-300">
                          <FormLabel className="font-normal cursor-pointer flex items-center gap-2">
                            <span className="text-emerald-600 text-lg">🎧</span>
                            <span>Auriculares <span className="text-emerald-600 font-semibold">(+€25)</span></span>
                          </FormLabel>
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              className="w-5 h-5"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

              </CardContent>
            </Card>
          )}

          {/* PASO 5: Información Adicional */}
          {currentStep === 5 && (
            <Card className="border-2 border-primary/20 shadow-lg animate-in fade-in-50 slide-in-from-right-5 duration-500">
              <CardHeader className="bg-gradient-to-r from-cyan-500/5 to-cyan-500/10">
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 bg-cyan-500/20 rounded-full flex items-center justify-center">
                    <Info className="w-7 h-7 text-cyan-600" />
                  </div>
                  <div>
                    <CardTitle className="text-xl">Información Adicional</CardTitle>
                    <CardDescription>Últimos detalles para completar la valoración</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6 pt-6">
                
                <FormField
                  control={form.control}
                  name="imei"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-base font-semibold flex items-center gap-2">
                        <Smartphone className="w-4 h-4" />
                        IMEI (opcional)
                      </FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          placeholder="Marca *#06# para ver tu IMEI"
                          className="h-12 text-base"
                          maxLength={15}
                        />
                      </FormControl>
                      <FormDescription className="flex items-start gap-2 text-xs">
                        <Info className="w-3 h-3 mt-0.5 flex-shrink-0" />
                        <span>
                          Proporcionar el IMEI nos ayuda a verificar el dispositivo y ofrecerte una valoración más precisa.
                        </span>
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="additionalNotes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-base font-semibold">Notas Adicionales (opcional)</FormLabel>
                      <FormControl>
                        <Textarea
                          {...field}
                          placeholder="¿Algo más que debamos saber sobre tu dispositivo? Ej: Incluye funda especial, está en garantía, etc."
                          className="min-h-[120px] resize-none text-base"
                        />
                      </FormControl>
                      <FormDescription className="text-xs">
                        Cualquier información adicional que consideres relevante
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="p-5 bg-gradient-to-br from-primary/5 to-primary/10 rounded-lg border-2 border-primary/20">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-6 h-6 text-primary mt-1 flex-shrink-0" />
                    <div>
                      <h4 className="font-semibold text-base mb-2">¡Todo listo para calcular!</h4>
                      <p className="text-sm text-muted-foreground">
                        Has completado toda la información. Haz clic en "Calcular Valor" para obtener una estimación instantánea del valor de tu dispositivo.
                      </p>
                    </div>
                  </div>
                </div>

              </CardContent>
            </Card>
          )}

          {/* PASO 6: Resultado de la Valoración */}
          {currentStep === 6 && estimatedValue !== null && (
            <Card className="border-2 border-primary shadow-2xl animate-in fade-in-50 zoom-in-95 duration-500">
              <CardHeader className="bg-gradient-to-br from-green-500/10 via-emerald-500/10 to-green-500/5 pb-8">
                <div className="flex flex-col items-center text-center">
                  <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mb-4 animate-in zoom-in-50 duration-700 delay-150">
                    <CheckCircle2 className="w-10 h-10 text-green-600 animate-pulse" />
                  </div>
                  <CardTitle className="text-3xl font-bold mb-2">
                    ¡Valoración Completada!
                  </CardTitle>
                  <CardDescription className="text-base">
                    Basada en la información proporcionada
                  </CardDescription>
                </div>
              </CardHeader>
              
              <CardContent className="space-y-6 pt-8">
                
                {/* Precio Estimado */}
                <div className="text-center p-8 bg-gradient-to-br from-primary/5 to-primary/10 rounded-2xl border-2 border-primary/20 animate-in fade-in-50 slide-in-from-bottom-5 duration-700 delay-300">
                  <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                    Valor Estimado
                  </p>
                  <div className="flex items-center justify-center gap-3">
                    <DollarSign className="w-12 h-12 text-primary" />
                    <p className="text-6xl font-bold text-primary animate-in zoom-in-50 duration-500 delay-500">
                      {formatPrice(estimatedValue)}
                    </p>
                  </div>
                  <p className="text-sm text-muted-foreground mt-3">
                    Precio final sujeto a inspección física
                  </p>
                </div>

                {/* Desglose Detallado */}
                {breakdown && (
                  <div className="space-y-3 animate-in fade-in-50 slide-in-from-bottom-5 duration-700 delay-500">
                    <h3 className="font-semibold text-lg flex items-center gap-2">
                      <Info className="w-5 h-5" />
                      Desglose de la Valoración
                    </h3>
                    
                    <div className="space-y-2 p-5 bg-muted/50 rounded-lg border-2">
                      <div className="flex justify-between items-center py-2 border-b">
                        <span className="text-muted-foreground">Precio base del modelo</span>
                        <span className="font-semibold">{formatPrice(breakdown.basePrice)}</span>
                      </div>
                      
                      {breakdown.storageAdjustment !== 0 && (
                        <div className="flex justify-between items-center py-2 border-b">
                          <span className="text-muted-foreground">Ajuste por almacenamiento</span>
                          <span className={cn("font-semibold", breakdown.storageAdjustment > 0 ? "text-green-600" : "text-red-600")}>
                            {breakdown.storageAdjustment > 0 ? "+" : ""}{formatPrice(breakdown.storageAdjustment)}
                          </span>
                        </div>
                      )}
                      
                      {breakdown.conditionAdjustment !== 0 && (
                        <div className="flex justify-between items-center py-2 border-b">
                          <span className="text-muted-foreground">Ajuste por condición</span>
                          <span className={cn("font-semibold", breakdown.conditionAdjustment > 0 ? "text-green-600" : "text-red-600")}>
                            {breakdown.conditionAdjustment > 0 ? "+" : ""}{formatPrice(breakdown.conditionAdjustment)}
                          </span>
                        </div>
                      )}
                      
                      {breakdown.penalties > 0 && (
                        <div className="flex justify-between items-center py-2 border-b">
                          <span className="text-muted-foreground">Penalizaciones por defectos</span>
                          <span className="font-semibold text-red-600">-{formatPrice(breakdown.penalties)}</span>
                        </div>
                      )}
                      
                      {breakdown.bonuses > 0 && (
                        <div className="flex justify-between items-center py-2 border-b">
                          <span className="text-muted-foreground flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-amber-500" />
                            Bonificaciones por accesorios
                          </span>
                          <span className="font-semibold text-green-600">+{formatPrice(breakdown.bonuses)}</span>
                        </div>
                      )}
                      
                      <div className="flex justify-between items-center pt-3 mt-2 border-t-2">
                        <span className="font-bold text-lg">Total Estimado</span>
                        <span className="font-bold text-2xl text-primary">{formatPrice(estimatedValue)}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Resumen del Dispositivo */}
                <div className="p-5 bg-blue-50 rounded-lg border-2 border-blue-200 animate-in fade-in-50 slide-in-from-bottom-5 duration-700 delay-700">
                  <h4 className="font-semibold mb-3 flex items-center gap-2">
                    <Smartphone className="w-4 h-4" />
                    Resumen del Dispositivo
                  </h4>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <span className="text-muted-foreground">Modelo:</span>
                      <p className="font-semibold">{formData?.deviceModel}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Almacenamiento:</span>
                      <p className="font-semibold">{formData?.deviceStorage}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Condición:</span>
                      <p className="font-semibold">{formData?.deviceCondition}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Batería:</span>
                      <p className="font-semibold">{formData?.batteryHealth}</p>
                    </div>
                  </div>
                </div>

                {/* Botones de Acción */}
                <div className="flex flex-col sm:flex-row gap-3 pt-4 animate-in fade-in-50 slide-in-from-bottom-5 duration-700 delay-1000">
                  <Button
                    type="button"
                    onClick={handleAcceptOffer}
                    disabled={createTradeInMutation.isPending}
                    className="flex-1 h-14 text-lg gap-2 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
                  >
                    {createTradeInMutation.isPending ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Enviando...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-5 h-5" />
                        Aceptar Oferta
                      </>
                    )}
                  </Button>
                  
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setCurrentStep(1);
                      setEstimatedValue(null);
                      setBreakdown(null);
                      setFormData(null);
                      form.reset();
                    }}
                    className="flex-1 h-14 text-lg gap-2 border-2"
                  >
                    <X className="w-5 h-5" />
                    Nueva Valoración
                  </Button>
                </div>

                {/* Nota Legal */}
                <p className="text-xs text-center text-muted-foreground p-4 bg-muted/30 rounded-lg">
                  <AlertCircle className="w-3 h-3 inline mr-1" />
                  Esta valoración es estimada y está sujeta a una inspección física del dispositivo. 
                  El precio final puede variar si las condiciones no coinciden con lo declarado.
                </p>

              </CardContent>
            </Card>
          )}
          
          {/* Navigation Buttons */}
          {currentStep <= TOTAL_STEPS && (
            <div className="flex justify-between items-center pt-6">
              <Button
                type="button"
                variant="outline"
                onClick={prevStep}
                disabled={currentStep === 1}
                className="gap-2 h-11 px-6"
              >
                <ChevronLeft className="w-4 h-4" />
                Anterior
              </Button>
              
              <Button
                type="button"
                onClick={nextStep}
                disabled={calculateMutation.isPending}
                className="gap-2 h-11 px-6"
              >
                {currentStep === TOTAL_STEPS ? (
                  calculateMutation.isPending ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Calculando...
                    </>
                  ) : (
                    <>
                      <DollarSign className="w-4 h-4" />
                      Calcular Valor
                    </>
                  )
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
