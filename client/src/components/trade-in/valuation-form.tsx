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
import { apiRequest } from "@/lib/queryClient";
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
    onSuccess: (data) => {
      setEstimatedValue(data.estimatedValue);
      setCurrentStep(3);
    },
  });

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
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle>Calculadora de valoración</CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="deviceModel"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Modelo de iPhone</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-model">
                        <SelectValue placeholder="Selecciona tu modelo" />
                      </SelectTrigger>
                    </FormControl>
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
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="deviceStorage"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Capacidad de almacenamiento</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-storage">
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
                  <FormLabel>Condición del dispositivo</FormLabel>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      className="flex flex-col space-y-2"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="excellent" id="excellent" />
                        <Label htmlFor="excellent" className="flex flex-col cursor-pointer">
                          <span className="font-medium text-foreground">Excelente</span>
                          <span className="text-sm text-muted-foreground">Sin daños visibles, funciona perfectamente</span>
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="good" id="good" />
                        <Label htmlFor="good" className="flex flex-col cursor-pointer">
                          <span className="font-medium text-foreground">Bueno</span>
                          <span className="text-sm text-muted-foreground">Rayones menores, funciona correctamente</span>
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="fair" id="fair" />
                        <Label htmlFor="fair" className="flex flex-col cursor-pointer">
                          <span className="font-medium text-foreground">Regular</span>
                          <span className="text-sm text-muted-foreground">Daños visibles pero funciona</span>
                        </Label>
                      </div>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {estimatedValue && (
              <div className="bg-muted rounded-lg p-6">
                <div className="flex items-center justify-between">
                  <span className="text-lg font-semibold text-foreground">Valoración estimada:</span>
                  <span className="text-2xl font-bold text-accent" data-testid="text-estimated-value">
                    €{estimatedValue}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground mt-2">* Precio final sujeto a inspección física</p>
              </div>
            )}

            <Button
              type="submit"
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground py-3 rounded-lg font-semibold transition-colors"
              disabled={calculateMutation.isPending}
              data-testid="button-calculate-value"
            >
              {calculateMutation.isPending ? "Calculando..." : "Obtener cotización exacta"}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
