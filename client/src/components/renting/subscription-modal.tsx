import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { Check, CreditCard, Calendar, Shield } from "lucide-react";
import type { RentingPlan } from "@shared/schema";

const subscriptionSchema = z.object({
  cardNumber: z.string().min(16, "Número de tarjeta inválido"),
  cardName: z.string().min(2, "Nombre del titular requerido"),
  expiryDate: z.string().regex(/^(0[1-9]|1[0-2])\/\d{2}$/, "Formato: MM/YY"),
  cvv: z.string().min(3, "CVV debe tener 3 dígitos"),
  acceptTerms: z.boolean().refine((val) => val === true, {
    message: "Debes aceptar los términos y condiciones",
  }),
});

type SubscriptionFormData = z.infer<typeof subscriptionSchema>;

interface SubscriptionModalProps {
  plan: RentingPlan | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SubscriptionModal({ plan, open, onOpenChange }: SubscriptionModalProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [step, setStep] = useState<"auth" | "payment" | "success">(user ? "payment" : "auth");

  const form = useForm<SubscriptionFormData>({
    resolver: zodResolver(subscriptionSchema),
    defaultValues: {
      cardNumber: "",
      cardName: "",
      expiryDate: "",
      cvv: "",
      acceptTerms: false,
    },
  });

  const createSubscriptionMutation = useMutation({
    mutationFn: async (data: SubscriptionFormData) => {
      if (!plan) throw new Error("No plan selected");
      
      const response = await apiRequest("POST", "/api/subscriptions", {
        planId: plan.id,
        // En producción aquí iría la integración real con Stripe
        paymentMethod: {
          cardNumber: data.cardNumber,
          cardName: data.cardName,
          expiryDate: data.expiryDate,
        },
      });
      return response.json();
    },
    onSuccess: () => {
      setStep("success");
      toast({
        title: "¡Suscripción creada!",
        description: "Tu suscripción de renting está activa",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo procesar tu suscripción",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: SubscriptionFormData) => {
    createSubscriptionMutation.mutate(data);
  };

  const handleClose = () => {
    onOpenChange(false);
    setTimeout(() => {
      setStep(user ? "payment" : "auth");
      form.reset();
    }, 300);
  };

  if (!plan) return null;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="text-2xl">
            {step === "success" ? "¡Suscripción Confirmada!" : `Suscripción - ${plan.name}`}
          </DialogTitle>
          <DialogDescription>
            {step === "auth" && "Inicia sesión o regístrate para continuar"}
            {step === "payment" && `€${plan.priceMonthly}/mes • Mínimo ${plan.minimumMonths} meses`}
            {step === "success" && "Tu suscripción de renting está activa"}
          </DialogDescription>
        </DialogHeader>

        {step === "auth" && (
          <div className="space-y-4 py-4">
            <p className="text-sm text-muted-foreground">
              Para suscribirte a un plan de renting necesitas tener una cuenta.
            </p>
            <div className="space-y-2">
              <Button 
                className="w-full" 
                onClick={() => {
                  window.location.href = "/auth?redirect=/renting";
                }}
              >
                Iniciar sesión
              </Button>
              <Button 
                variant="outline" 
                className="w-full"
                onClick={() => {
                  window.location.href = "/auth?mode=register&redirect=/renting";
                }}
              >
                Crear cuenta
              </Button>
            </div>
          </div>
        )}

        {step === "payment" && (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
              {/* Plan Summary */}
              <div className="bg-muted rounded-lg p-4 space-y-2">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-semibold">{plan.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {plan.storage} • {plan.color} • Grado {plan.condition}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold">€{plan.priceMonthly}</p>
                    <p className="text-xs text-muted-foreground">por mes</p>
                  </div>
                </div>
                
                {Array.isArray(plan.features) && plan.features.length > 0 && (
                  <div className="space-y-1 pt-2 border-t border-border">
                    {plan.features.slice(0, 3).map((feature: string, idx: number) => (
                      <div key={idx} className="flex items-center gap-2 text-xs">
                        <Check className="w-3 h-3 text-primary" />
                        <span>{feature}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Payment Form */}
              <FormField
                control={form.control}
                name="cardNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Número de tarjeta</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <CreditCard className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input 
                          {...field} 
                          placeholder="1234 5678 9012 3456"
                          className="pl-9"
                          maxLength={19}
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="cardName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nombre del titular</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="JUAN PÉREZ" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="expiryDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Fecha de expiración</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Calendar className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                          <Input 
                            {...field} 
                            placeholder="MM/YY"
                            className="pl-9"
                            maxLength={5}
                          />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="cvv"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>CVV</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Shield className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                          <Input 
                            {...field} 
                            type="password"
                            placeholder="123"
                            className="pl-9"
                            maxLength={3}
                          />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="acceptTerms"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel className="text-sm font-normal">
                        Acepto los{" "}
                        <a href="/terms" className="text-primary underline">
                          términos y condiciones
                        </a>{" "}
                        y la política de cancelación
                      </FormLabel>
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />

              <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3 text-sm">
                <p className="text-blue-900 dark:text-blue-100">
                  💳 <strong>Pago seguro:</strong> Tus datos están protegidos con encriptación SSL.
                  El primer cargo se realizará hoy y se renovará automáticamente cada mes.
                </p>
              </div>

              <Button 
                type="submit" 
                className="w-full" 
                disabled={createSubscriptionMutation.isPending}
              >
                {createSubscriptionMutation.isPending 
                  ? "Procesando..." 
                  : `Confirmar suscripción - €${plan.priceMonthly}/mes`
                }
              </Button>
            </form>
          </Form>
        )}

        {step === "success" && (
          <div className="text-center py-8 space-y-4">
            <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto">
              <Check className="w-8 h-8 text-green-600" />
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-semibold">¡Todo listo!</h3>
              <p className="text-muted-foreground">
                Tu suscripción a <strong>{plan.name}</strong> está activa.
                Recibirás un email con todos los detalles.
              </p>
            </div>
            <div className="space-y-2 pt-4">
              <Button 
                className="w-full" 
                onClick={() => {
                  window.location.href = "/dashboard";
                }}
              >
                Ver mis suscripciones
              </Button>
              <Button 
                variant="outline" 
                className="w-full"
                onClick={handleClose}
              >
                Cerrar
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
