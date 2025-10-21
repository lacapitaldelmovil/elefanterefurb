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
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { Smartphone, Battery, Package, Info, CheckCircle2 } from "lucide-react";

const valuationSchema = z.object({
  deviceModel: z.string().min(1, "Selecciona un modelo"),
  deviceStorage: z.string().min(1, "Selecciona la capacidad"),
  deviceCondition: z.string().min(1, "Selecciona la condición"),
  batteryHealth: z.string().min(1, "Indica el estado de la batería"),
  screenCondition: z.string().min(1, "Selecciona el estado de la pantalla"),
  hasOriginalBox: z.boolean().default(false),
  hasCharger: z.boolean().default(false),
  hasCable: z.boolean().default(false),
  hasEarphones: z.boolean().default(false),
  imei: z.string().optional(),
  additionalNotes: z.string().optional(),
});

type ValuationFormData = z.infer<typeof valuationSchema>;

export default function ValuationForm() {
  const [estimatedValue, setEstimatedValue] = useState<number | null>(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<ValuationFormData | null>(null);
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const form = useForm<ValuationFormData>({
    resolver: zodResolver(valuationSchema),
    defaultValues: {
      deviceModel: "",
      deviceStorage: "",
      deviceCondition: "",
      batteryHealth: "",
      screenCondition: "",
      hasOriginalBox: false,
      hasCharger: false,
      hasCable: false,
      hasEarphones: false,
      imei: "",
      additionalNotes: "",
    },
  });

  const calculateMutation = useMutation({
    mutationFn: async (data: ValuationFormData) => {
      const response = await apiRequest("POST", "/api/trade-ins/calculate", data);
      return response.json();
    },
    onSuccess: (data, variables) => {
      setEstimatedValue(data.estimatedValue);
      setFormData(variables);
      setCurrentStep(3);
    },
  });

  const createTradeInMutation = useMutation({
    mutationFn: async (data: ValuationFormData & { estimatedValue: number }) => {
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
      setLocation("/auth");
      return;
    }

    if (formData && estimatedValue) {
      createTradeInMutation.mutate({
        ...formData,
        estimatedValue,
      });
    }
  };

  const onSubmit = (data: ValuationFormData) => {
    calculateMutation.mutate(data);
  };

  const nextStep = () => {
    if (currentStep < 2) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  return (
    <Card className="shadow-2xl border-0 overflow-hidden">
      <div className="bg-gradient-to-r from-secondary/10 to-accent/10 p-6 border-b">
        <CardHeader className="p-0">
          <div className="flex items-center justify-between mb-2">
            <CardTitle className="text-2xl">Calculadora de valoración</CardTitle>
            <div className="flex items-center space-x-2">
              {[1, 2, 3].map((step) => (
                <div
                  key={step}
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                    step === currentStep
                      ? "bg-gradient-to-r from-secondary to-accent text-white shadow-lg scale-110"
                      : step < currentStep
                      ? "bg-secondary text-white"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {step < currentStep ? <CheckCircle2 className="w-4 h-4" /> : step}
                </div>
              ))}
            </div>
          </div>
          <CardDescription>
            {currentStep === 1 && "Información básica del dispositivo"}
            {currentStep === 2 && "Detalles adicionales y accesorios"}
            {currentStep === 3 && "Valoración y confirmación"}
          </CardDescription>
        </CardHeader>
      </div>

      <CardContent className="p-6">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Step 1: Basic Information */}
            {currentStep === 1 && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
                <div className="flex items-center space-x-2 text-sm text-secondary font-semibold mb-4">
                  <Smartphone className="w-4 h-4" />
                  <span>INFORMACIÓN DEL DISPOSITIVO</span>
                </div>

                <FormField
                  control={form.control}
                  name="deviceModel"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-base font-semibold">Modelo de iPhone</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-model" className="h-12">
                            <SelectValue placeholder="Selecciona tu modelo" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="iphone-15-pro-max">iPhone 15 Pro Max</SelectItem>
                          <SelectItem value="iphone-15-pro">iPhone 15 Pro</SelectItem>
                          <SelectItem value="iphone-15-plus">iPhone 15 Plus</SelectItem>
                          <SelectItem value="iphone-15">iPhone 15</SelectItem>
                          <SelectItem value="iphone-14-pro-max">iPhone 14 Pro Max</SelectItem>
                          <SelectItem value="iphone-14-pro">iPhone 14 Pro</SelectItem>
                          <SelectItem value="iphone-14-plus">iPhone 14 Plus</SelectItem>
                          <SelectItem value="iphone-14">iPhone 14</SelectItem>
                          <SelectItem value="iphone-13-pro-max">iPhone 13 Pro Max</SelectItem>
                          <SelectItem value="iphone-13-pro">iPhone 13 Pro</SelectItem>
                          <SelectItem value="iphone-13">iPhone 13</SelectItem>
                          <SelectItem value="iphone-13-mini">iPhone 13 Mini</SelectItem>
                          <SelectItem value="iphone-12-pro-max">iPhone 12 Pro Max</SelectItem>
                          <SelectItem value="iphone-12-pro">iPhone 12 Pro</SelectItem>
                          <SelectItem value="iphone-12">iPhone 12</SelectItem>
                          <SelectItem value="iphone-12-mini">iPhone 12 Mini</SelectItem>
                          <SelectItem value="iphone-11-pro-max">iPhone 11 Pro Max</SelectItem>
                          <SelectItem value="iphone-11-pro">iPhone 11 Pro</SelectItem>
                          <SelectItem value="iphone-11">iPhone 11</SelectItem>
                          <SelectItem value="iphone-se-2022">iPhone SE (2022)</SelectItem>
                          <SelectItem value="iphone-se-2020">iPhone SE (2020)</SelectItem>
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
                      <FormLabel className="text-base font-semibold">Capacidad de almacenamiento</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-storage" className="h-12">
                            <SelectValue placeholder="Selecciona la capacidad" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="64GB">64GB</SelectItem>
                          <SelectItem value="128GB">128GB</SelectItem>
                          <SelectItem value="256GB">256GB</SelectItem>
                          <SelectItem value="512GB">512GB</SelectItem>
                          <SelectItem value="1TB">1TB</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="deviceCondition"
                  render={({ field }) => (
                    <FormItem className="space-y-3">
                      <FormLabel className="text-base font-semibold">Condición general del dispositivo</FormLabel>
                      <FormControl>
                        <RadioGroup
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                          className="grid gap-3"
                        >
                          <div className="relative">
                            <RadioGroupItem value="excellent" id="excellent" className="peer sr-only" />
                            <Label 
                              htmlFor="excellent" 
                              className="flex flex-col p-4 rounded-lg border-2 cursor-pointer transition-all hover:border-secondary peer-data-[state=checked]:border-secondary peer-data-[state=checked]:bg-secondary/5"
                            >
                              <span className="font-semibold text-foreground mb-1">⭐ Excelente - Como nuevo</span>
                              <span className="text-sm text-muted-foreground">
                                Sin daños visibles, sin rayones, funciona perfectamente
                              </span>
                            </Label>
                          </div>
                          <div className="relative">
                            <RadioGroupItem value="good" id="good" className="peer sr-only" />
                            <Label 
                              htmlFor="good" 
                              className="flex flex-col p-4 rounded-lg border-2 cursor-pointer transition-all hover:border-secondary peer-data-[state=checked]:border-secondary peer-data-[state=checked]:bg-secondary/5"
                            >
                              <span className="font-semibold text-foreground mb-1">✓ Bueno</span>
                              <span className="text-sm text-muted-foreground">
                                Algunos rayones menores, funciona correctamente
                              </span>
                            </Label>
                          </div>
                          <div className="relative">
                            <RadioGroupItem value="fair" id="fair" className="peer sr-only" />
                            <Label 
                              htmlFor="fair" 
                              className="flex flex-col p-4 rounded-lg border-2 cursor-pointer transition-all hover:border-secondary peer-data-[state=checked]:border-secondary peer-data-[state=checked]:bg-secondary/5"
                            >
                              <span className="font-semibold text-foreground mb-1">○ Regular</span>
                              <span className="text-sm text-muted-foreground">
                                Daños visibles (rayones, abolladuras) pero funciona
                              </span>
                            </Label>
                          </div>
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
                      <FormLabel className="text-base font-semibold">Estado de la pantalla</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className="h-12">
                            <SelectValue placeholder="Selecciona el estado" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="perfect">Perfecta - Sin rayones</SelectItem>
                          <SelectItem value="minor-scratches">Rayones menores - Apenas visibles</SelectItem>
                          <SelectItem value="visible-scratches">Rayones visibles - No afectan uso</SelectItem>
                          <SelectItem value="cracked">Pantalla agrietada - Pero funciona</SelectItem>
                          <SelectItem value="damaged">Pantalla dañada - No funciona bien</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button
                  type="button"
                  onClick={nextStep}
                  className="w-full h-12 bg-gradient-to-r from-secondary to-accent hover:opacity-90 text-white font-semibold shadow-lg"
                >
                  Continuar →
                </Button>
              </div>
            )}

            {/* Step 2: Additional Details */}
            {currentStep === 2 && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
                <div className="flex items-center space-x-2 text-sm text-secondary font-semibold mb-4">
                  <Battery className="w-4 h-4" />
                  <span>DETALLES ADICIONALES</span>
                </div>

                <FormField
                  control={form.control}
                  name="batteryHealth"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-base font-semibold">Estado de la batería</FormLabel>
                      <FormDescription>
                        Puedes verificarlo en Ajustes → Batería → Estado de la batería
                      </FormDescription>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className="h-12">
                            <SelectValue placeholder="Selecciona el porcentaje" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="100">100% - Como nueva</SelectItem>
                          <SelectItem value="90-99">90-99% - Excelente</SelectItem>
                          <SelectItem value="80-89">80-89% - Muy buena</SelectItem>
                          <SelectItem value="70-79">70-79% - Buena</SelectItem>
                          <SelectItem value="60-69">60-69% - Aceptable</SelectItem>
                          <SelectItem value="below-60">Menos de 60% - Necesita reemplazo</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="space-y-4">
                  <div className="flex items-center space-x-2 mb-2">
                    <Package className="w-4 h-4 text-secondary" />
                    <Label className="text-base font-semibold">Accesorios incluidos</Label>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <FormField
                      control={form.control}
                      name="hasOriginalBox"
                      render={({ field }) => (
                        <FormItem className="flex items-center space-x-2 space-y-0 p-3 rounded-lg border hover:border-secondary transition-colors">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <Label className="cursor-pointer font-normal">Caja original</Label>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="hasCharger"
                      render={({ field }) => (
                        <FormItem className="flex items-center space-x-2 space-y-0 p-3 rounded-lg border hover:border-secondary transition-colors">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <Label className="cursor-pointer font-normal">Cargador</Label>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="hasCable"
                      render={({ field }) => (
                        <FormItem className="flex items-center space-x-2 space-y-0 p-3 rounded-lg border hover:border-secondary transition-colors">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <Label className="cursor-pointer font-normal">Cable USB</Label>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="hasEarphones"
                      render={({ field }) => (
                        <FormItem className="flex items-center space-x-2 space-y-0 p-3 rounded-lg border hover:border-secondary transition-colors">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <Label className="cursor-pointer font-normal">Auriculares</Label>
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                <FormField
                  control={form.control}
                  name="imei"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-base font-semibold">IMEI (Opcional)</FormLabel>
                      <FormDescription>
                        Marca *#06# para ver tu IMEI
                      </FormDescription>
                      <FormControl>
                        <Input 
                          {...field} 
                          placeholder="123456789012345" 
                          className="h-12"
                          maxLength={15}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="additionalNotes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-base font-semibold">Notas adicionales (Opcional)</FormLabel>
                      <FormControl>
                        <Textarea 
                          {...field}
                          placeholder="¿Algo más que debamos saber sobre tu dispositivo?"
                          className="min-h-[100px] resize-none"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex gap-3">
                  <Button
                    type="button"
                    onClick={prevStep}
                    variant="outline"
                    className="flex-1 h-12"
                  >
                    ← Atrás
                  </Button>
                  <Button
                    type="submit"
                    disabled={calculateMutation.isPending}
                    className="flex-1 h-12 bg-gradient-to-r from-secondary to-accent hover:opacity-90 text-white font-semibold shadow-lg"
                  >
                    {calculateMutation.isPending ? "Calculando..." : "Obtener valoración"}
                  </Button>
                </div>
              </div>
            )}

            {/* Step 3: Valuation Result */}
            {currentStep === 3 && estimatedValue && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
                <div className="flex items-center justify-center mb-6">
                  <div className="w-16 h-16 bg-gradient-to-br from-secondary to-accent rounded-full flex items-center justify-center shadow-lg">
                    <CheckCircle2 className="w-8 h-8 text-white" />
                  </div>
                </div>

                <div className="text-center space-y-2">
                  <h3 className="text-2xl font-bold text-foreground">¡Valoración completada!</h3>
                  <p className="text-muted-foreground">
                    Hemos calculado el valor de tu dispositivo
                  </p>
                </div>

                <div className="bg-gradient-to-br from-secondary/10 via-accent/5 to-secondary/10 rounded-2xl p-8 text-center space-y-4">
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                      Valor estimado
                    </p>
                    <div className="flex items-center justify-center">
                      <span className="text-6xl font-bold bg-gradient-to-r from-secondary to-accent bg-clip-text text-transparent" data-testid="text-estimated-value">
                        €{estimatedValue}
                      </span>
                    </div>
                  </div>
                  
                  <div className="pt-4 border-t border-border/50">
                    <div className="flex items-start space-x-2 text-sm text-muted-foreground">
                      <Info className="w-4 h-4 mt-0.5 flex-shrink-0" />
                      <p className="text-left">
                        Esta es una valoración preliminar. El precio final se confirmará después de la inspección física del dispositivo en nuestras instalaciones.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <Button
                    type="button"
                    onClick={handleAcceptOffer}
                    disabled={createTradeInMutation.isPending}
                    className="w-full h-12 bg-gradient-to-r from-secondary to-accent hover:opacity-90 text-white font-semibold shadow-lg"
                    data-testid="button-accept-offer"
                  >
                    {createTradeInMutation.isPending ? "Procesando..." : "Aceptar oferta y continuar"}
                  </Button>
                  <Button
                    type="button"
                    onClick={() => {
                      setCurrentStep(1);
                      setEstimatedValue(null);
                      form.reset();
                    }}
                    variant="outline"
                    className="w-full h-12"
                  >
                    Hacer otra valoración
                  </Button>
                </div>
              </div>
            )}
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
